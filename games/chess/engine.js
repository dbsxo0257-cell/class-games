// 체스 규칙 엔진. 정식 규칙: 캐슬링, 앙파상, 프로모션, 체크·체크메이트·스테일메이트,
// 3회 반복, 50수, 기물 부족 무승부, 항복, 체스 시계(시간 초과).
//  - 칸 번호 0~63: 0 = a8(왼쪽 위), 7 = h8, 56 = a1, 63 = h1. 흰색이 아래쪽(큰 번호) 에서 위로 올라간다.
//  - 상태 s: { b: 64글자(대문자 흰 / 소문자 검정 / '.' 빈칸), t: 1 흰 | 2 검정(지금 둘 사람), cr: 캐슬링 권리 비트(1 흰K·2 흰Q·4 검K·8 검Q),
//    ep: 앙파상으로 잡을 수 있는 칸(없으면 -1), hm: 폰 이동·잡기 없이 지난 반수, n: 둔 수, last: 마지막 수(from | to<<6, 없으면 -1),
//    w: 0 진행 | 1 흰 승 | 2 검정 승 | 3 무승부, why: 끝난 이유, ps: 0(오델로와 맞춘 자리),
//    c: [흰 남은 ms, 검정 남은 ms] 또는 null(시계 없음), at: 마지막 수를 둔 시각(ms), inc: 한 수마다 늘어나는 ms, rep: 같은 판 반복 횟수 }
//  - act(상태, 수, 지금 시각): 수는 {f, t, p}(p: 프로모션할 기물 2 나이트·3 비숍·4 룩·5 퀸, 안 주면 퀸) 또는 {rs: 1}(항복). 못 두면 null.
(function (root) {
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const FILES = 'abcdefgh';
  const sqName = i => FILES[i & 7] + (8 - (i >> 3));
  const LET = ' PNBRQK';

  // ── 미리 계산해 두는 이동 표 ──
  const KN = [], KG = [], RAY = [];
  const DIRS = [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]]; // 0~3 직선(룩), 4~7 대각선(비숍)
  for (let i = 0; i < 64; i++) {
    const x = i & 7, y = i >> 3; KN[i] = []; KG[i] = []; RAY[i] = [];
    for (const [dx, dy] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx >= 0 && nx < 8 && ny >= 0 && ny < 8) KN[i].push(ny * 8 + nx);
    }
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && nx < 8 && ny >= 0 && ny < 8) KG[i].push(ny * 8 + nx);
    }
    for (const [dx, dy] of DIRS) { const r = []; let nx = x + dx, ny = y + dy; while (nx >= 0 && nx < 8 && ny >= 0 && ny < 8) { r.push(ny * 8 + nx); nx += dx; ny += dy; } RAY[i].push(r); }
  }
  const CRM = new Array(64).fill(15); // 이 칸에서 출발하거나 이 칸으로 오면 사라지는 캐슬링 권리
  CRM[60] = 12; CRM[63] = 14; CRM[56] = 13; CRM[4] = 3; CRM[7] = 11; CRM[0] = 7;

  // ── 판 변환 ──
  const toArr = str => { const a = new Int8Array(64); for (let i = 0; i < 64; i++) { const c = str[i]; if (c !== '.') { const k = LET.indexOf(c.toUpperCase()); a[i] = c === c.toUpperCase() ? k : -k; } } return a; };
  const toStr = a => { let s = ''; for (let i = 0; i < 64; i++) { const v = a[i]; s += !v ? '.' : v > 0 ? LET[v] : LET[-v].toLowerCase(); } return s; };

  function fromState(s) {
    const b = toArr(s.b), ks = [-1, -1];
    for (let i = 0; i < 64; i++) { if (b[i] === K) ks[0] = i; else if (b[i] === -K) ks[1] = i; }
    return { b, s: s.t === 1 ? 1 : -1, cr: s.cr, ep: s.ep, hm: s.hm, ks };
  }

  // 칸 sq가 by(1 흰 / -1 검정)의 기물에 공격받는가
  function attacked(b, sq, by) {
    const x = sq & 7, y = sq >> 3, py = y + (by === 1 ? 1 : -1);
    if (py >= 0 && py < 8) { if (x > 0 && b[py * 8 + x - 1] === by * P) return true; if (x < 7 && b[py * 8 + x + 1] === by * P) return true; }
    for (const t of KN[sq]) if (b[t] === by * N) return true;
    for (const t of KG[sq]) if (b[t] === by * K) return true;
    for (let d = 0; d < 8; d++) {
      for (const t of RAY[sq][d]) {
        const v = b[t];
        if (v) { if (v === by * Q || (d < 4 ? v === by * R : v === by * B)) return true; break; }
      }
    }
    return false;
  }

  // 수: from(0~5비트) | to<<6 | 프로모션 기물<<12 | 특수<<15 (1 앙파상, 2 캐슬링)
  const mf = m => m & 63, mt = m => (m >> 6) & 63, mp = m => (m >> 12) & 7, mx = m => (m >> 15) & 3;
  const side = v => (v > 0 ? 1 : -1);

  function gen(pos, caps) { // 규칙에 맞는 모양의 수 (자기 왕이 체크되는지는 아직 안 본다). caps: 잡기·프로모션만
    const b = pos.b, s = pos.s, out = [];
    for (let i = 0; i < 64; i++) {
      const v = b[i]; if (!v || side(v) !== s) continue;
      const p = v * s;
      if (p === P) {
        const x = i & 7, y = i >> 3, dir = -s, ny = y + dir, last = s === 1 ? 0 : 7, start = s === 1 ? 6 : 1;
        if (ny < 0 || ny > 7) continue;
        const f = ny * 8 + x;
        if (!b[f]) {
          if (ny === last) { for (let pr = Q; pr >= N; pr--) out.push(i | (f << 6) | (pr << 12)); }
          else if (!caps) { out.push(i | (f << 6)); if (y === start && !b[f + dir * 8]) out.push(i | ((f + dir * 8) << 6)); }
        }
        for (const dx of [-1, 1]) {
          const nx = x + dx; if (nx < 0 || nx > 7) continue;
          const t = ny * 8 + nx, tv = b[t];
          if (tv && side(tv) !== s) { if (ny === last) { for (let pr = Q; pr >= N; pr--) out.push(i | (t << 6) | (pr << 12)); } else out.push(i | (t << 6)); }
          else if (!tv && t === pos.ep) out.push(i | (t << 6) | (1 << 15));
        }
      } else if (p === N || p === K) {
        for (const t of (p === N ? KN : KG)[i]) { const tv = b[t]; if (!tv) { if (!caps) out.push(i | (t << 6)); } else if (side(tv) !== s) out.push(i | (t << 6)); }
        if (p === K && !caps) {
          const cr = pos.cr;
          if (s === 1 && i === 60 && !attacked(b, 60, -1)) {
            if ((cr & 1) && !b[61] && !b[62] && b[63] === R && !attacked(b, 61, -1) && !attacked(b, 62, -1)) out.push(60 | (62 << 6) | (2 << 15));
            if ((cr & 2) && !b[59] && !b[58] && !b[57] && b[56] === R && !attacked(b, 59, -1) && !attacked(b, 58, -1)) out.push(60 | (58 << 6) | (2 << 15));
          } else if (s === -1 && i === 4 && !attacked(b, 4, 1)) {
            if ((cr & 4) && !b[5] && !b[6] && b[7] === -R && !attacked(b, 5, 1) && !attacked(b, 6, 1)) out.push(4 | (6 << 6) | (2 << 15));
            if ((cr & 8) && !b[3] && !b[2] && !b[1] && b[0] === -R && !attacked(b, 3, 1) && !attacked(b, 2, 1)) out.push(4 | (2 << 6) | (2 << 15));
          }
        }
      } else {
        const d0 = p === B ? 4 : 0, d1 = p === R ? 4 : 8;
        for (let d = d0; d < d1; d++) {
          for (const t of RAY[i][d]) { const tv = b[t]; if (!tv) { if (!caps) out.push(i | (t << 6)); } else { if (side(tv) !== s) out.push(i | (t << 6)); break; } }
        }
      }
    }
    return out;
  }

  const ROOK_MOVE = { 62: [63, 61], 58: [56, 59], 6: [7, 5], 2: [0, 3] };
  function make(pos, m) {
    const b = pos.b, s = pos.s, f = mf(m), t = mt(m), pr = mp(m), fl = mx(m), pc = b[f];
    let capSq = t, cap = b[t];
    if (fl === 1) { capSq = t + 8 * s; cap = b[capSq]; b[capSq] = 0; }
    const u = { m, cap, capSq, cr: pos.cr, ep: pos.ep, hm: pos.hm };
    b[f] = 0; b[t] = pr ? s * pr : pc;
    if (fl === 2) { const [a, c] = ROOK_MOVE[t]; b[c] = b[a]; b[a] = 0; }
    pos.ep = (pc * s === P && Math.abs(t - f) === 16) ? (f + t) >> 1 : -1;
    pos.cr &= CRM[f] & CRM[t];
    pos.hm = (pc * s === P || cap) ? 0 : pos.hm + 1;
    if (pc * s === K) pos.ks[s === 1 ? 0 : 1] = t;
    pos.s = -s;
    return u;
  }
  function unmake(pos, u) {
    const b = pos.b, s = -pos.s, m = u.m, f = mf(m), t = mt(m), fl = mx(m);
    pos.s = s;
    const pc = mp(m) ? s * P : b[t];
    b[f] = pc; b[t] = 0;
    if (fl === 1) b[u.capSq] = u.cap; else b[t] = u.cap;
    if (fl === 2) { const [a, c] = ROOK_MOVE[t]; b[a] = b[c]; b[c] = 0; }
    pos.cr = u.cr; pos.ep = u.ep; pos.hm = u.hm;
    if (pc * s === K) pos.ks[s === 1 ? 0 : 1] = f;
  }
  const inCheck = pos => attacked(pos.b, pos.ks[pos.s === 1 ? 0 : 1], -pos.s);
  function legal(pos) {
    const out = [], s = pos.s, ki = s === 1 ? 0 : 1;
    for (const m of gen(pos, false)) { const u = make(pos, m); if (!attacked(pos.b, pos.ks[ki], -s)) out.push(m); unmake(pos, u); }
    return out;
  }
  function perft(pos, d) {
    if (!d) return 1;
    const ms = legal(pos); if (d === 1) return ms.length;
    let n = 0; for (const m of ms) { const u = make(pos, m); n += perft(pos, d - 1); unmake(pos, u); } return n;
  }

  // ── 무승부 판정 도우미 ──
  function material(b) { // 기물 수 세기
    const c = { 1: [0, 0, 0, 0, 0, 0, 0], '-1': [0, 0, 0, 0, 0, 0, 0] }, bishops = [];
    for (let i = 0; i < 64; i++) { const v = b[i]; if (!v) continue; c[side(v)][Math.abs(v)]++; if (Math.abs(v) === B) bishops.push(((i & 7) + (i >> 3)) & 1); }
    return { c, bishops };
  }
  function insufficient(b) { // 양쪽 모두 체크메이트를 만들 수 없는 기물만 남았는가
    const { c, bishops } = material(b);
    for (const sd of [1, -1]) { const m = c[sd]; if (m[P] || m[R] || m[Q]) return false; }
    const minors = [1, -1].map(sd => c[sd][N] + c[sd][B]);
    if (minors[0] + minors[1] <= 1) return true;
    if (c[1][N] + c[-1][N] === 0 && bishops.length && bishops.every(x => x === bishops[0])) return true; // 비숍만 있고 모두 같은 색 칸
    return false;
  }
  function canMate(b, sd) { // 시간 초과 때 이긴 쪽이 이길 수 있는 기물이 있는가 (대략: 폰·룩·퀸이 있거나 소형 기물 2개 이상)
    const m = material(b).c[sd];
    return !!(m[P] || m[R] || m[Q] || m[N] + m[B] >= 2);
  }
  function epUsable(pos) { // 앙파상으로 잡을 수 있는 폰이 옆에 있을 때만 위치 비교에 넣는다
    if (pos.ep < 0) return false;
    const x = pos.ep & 7, y = pos.ep >> 3, py = y + (pos.s === 1 ? 1 : -1);
    return (x > 0 && pos.b[py * 8 + x - 1] === pos.s * P) || (x < 7 && pos.b[py * 8 + x + 1] === pos.s * P);
  }
  const posKey = pos => toStr(pos.b) + (pos.s === 1 ? 'w' : 'b') + pos.cr + (epUsable(pos) ? pos.ep : '');

  // ── 새 게임·FEN ──
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  function posFromFen(fen) {
    const [pl, sd, cs, ep, hm] = fen.trim().split(/\s+/), b = new Int8Array(64), ks = [-1, -1];
    let i = 0;
    for (const ch of pl) {
      if (ch === '/') continue;
      if (/\d/.test(ch)) { i += +ch; continue; }
      const k = LET.indexOf(ch.toUpperCase()); b[i] = ch === ch.toUpperCase() ? k : -k;
      if (k === K) ks[ch === ch.toUpperCase() ? 0 : 1] = i;
      i++;
    }
    let cr = 0; for (const ch of cs || '') cr |= { K: 1, Q: 2, k: 4, q: 8 }[ch] || 0;
    return { b, s: sd === 'b' ? -1 : 1, cr, ep: ep && ep !== '-' ? (8 - +ep[1]) * 8 + FILES.indexOf(ep[0]) : -1, hm: +hm || 0, ks };
  }
  const stateFromPos = (pos, o) => {
    const clk = o && o.time ? [o.time * 60000, o.time * 60000] : null;
    const s = { b: toStr(pos.b), t: pos.s === 1 ? 1 : 2, cr: pos.cr, ep: pos.ep, hm: pos.hm, n: 0, last: -1, w: 0, why: '', ps: 0, c: clk, at: (o && o.now) || 0, inc: ((o && o.inc) || 0) * 1000, rep: {} };
    s.rep[posKey(pos)] = 1;
    return s;
  };
  // 새 게임. o: {time: 분(0이면 시계 없음), inc: 초, now: 시작 시각(ms)}
  const newGame = o => stateFromPos(posFromFen(START), o);
  const fromFen = (fen, o) => stateFromPos(posFromFen(fen), o);
  function toFen(s) {
    let r = '';
    for (let y = 0; y < 8; y++) { let e = 0; for (let x = 0; x < 8; x++) { const c = s.b[y * 8 + x]; if (c === '.') e++; else { if (e) r += e; e = 0; r += c; } } if (e) r += e; if (y < 7) r += '/'; }
    const cs = (s.cr & 1 ? 'K' : '') + (s.cr & 2 ? 'Q' : '') + (s.cr & 4 ? 'k' : '') + (s.cr & 8 ? 'q' : '');
    return `${r} ${s.t === 1 ? 'w' : 'b'} ${cs || '-'} ${s.ep >= 0 ? sqName(s.ep) : '-'} ${s.hm} ${1 + (s.n >> 1)}`;
  }

  // ── 상태에 대한 질문 ──
  const legalMoves = s => (s.w ? [] : legal(fromState(s)).map(m => ({ f: mf(m), t: mt(m), p: mp(m), x: mx(m) }))); // 지금 둘 수 있는 모든 수
  const inCheckS = s => !s.w && inCheck(fromState(s));
  const kingSq = (s, t) => s.b.indexOf(t === 1 ? 'K' : 'k');

  const clockOn = s => !!(s.c && !s.w);
  const timeLeft = (s, t, now) => { // t 쪽의 남은 ms (그 사람 차례면 흐르는 시간까지 뺀다)
    if (!s.c) return 0;
    return s.c[t - 1] - (s.t === t && !s.w ? Math.max(0, now - s.at) : 0);
  };
  const deadline = s => (clockOn(s) ? s.at + s.c[s.t - 1] : 0); // 지금 차례인 사람의 시간이 끝나는 시각
  const timeoutW = s => (canMate(toArr(s.b), s.t === 1 ? -1 : 1) ? 3 - s.t : 3); // 시간이 끝났을 때 결과: 이긴 쪽, 이길 기물이 없으면 무승부
  const timeoutState = s => { const w = timeoutW(s); return Object.assign({}, s, { w, why: '시간 초과', c: s.c && s.c.slice() }); };
  function flag(s, now) { // 시계가 0이 되었는지 확인해서 끝난 상태를 돌려준다 (안 끝났으면 s 그대로)
    return clockOn(s) && timeLeft(s, s.t, now) <= 0 ? timeoutState(s) : s;
  }

  function act(s, a, now) {
    if (!s || s.w || !a || typeof a !== 'object') return null;
    const mover = s.t, at = Number.isFinite(now) ? now : s.at;
    let c = s.c ? s.c.slice() : null;
    if (c && c[mover - 1] - Math.max(0, at - s.at) <= 0) return timeoutState(s);
    if (a.rs) return Object.assign({}, s, { w: 3 - mover, why: '항복', c });
    if (!Number.isInteger(a.f) || !Number.isInteger(a.t) || a.f < 0 || a.f > 63 || a.t < 0 || a.t > 63) return null;
    const pos = fromState(s);
    let mv = -1;
    for (const m of legal(pos)) {
      if (mf(m) !== a.f || mt(m) !== a.t) continue;
      if (mp(m) && mp(m) !== (a.p >= N && a.p <= Q ? a.p : Q)) continue; // 프로모션: 고른 기물과 같은 수 (안 고르면 퀸)
      mv = m; break;
    }
    if (mv < 0) return null;
    make(pos, mv);
    const n = s.n + 1;
    if (c) c[mover - 1] = c[mover - 1] - Math.max(0, at - s.at) + s.inc;
    const rep = pos.hm === 0 ? {} : Object.assign({}, s.rep), key = posKey(pos);
    rep[key] = (rep[key] || 0) + 1;
    let w = 0, why = '';
    if (!legal(pos).length) { if (inCheck(pos)) { w = mover; why = '체크메이트'; } else { w = 3; why = '스테일메이트'; } }
    else if (insufficient(pos.b)) { w = 3; why = '기물 부족'; }
    else if (rep[key] >= 3) { w = 3; why = '3회 반복'; }
    else if (pos.hm >= 100) { w = 3; why = '50수 규칙'; }
    return { b: toStr(pos.b), t: pos.s === 1 ? 1 : 2, cr: pos.cr, ep: pos.ep, hm: pos.hm, n, last: mf(mv) | (mt(mv) << 6), w, why, ps: 0, c, at, inc: s.inc, rep };
  }

  const Chess = {
    P, N, B, R, Q, K, sqName, newGame, fromFen, toFen, act, flag, deadline, timeoutW, timeLeft, clockOn, legalMoves, inCheck: inCheckS, kingSq,
    count: s => material(toArr(s.b)).c, // 기물 수
    core: { fromState, posFromFen, gen, make, unmake, legal, attacked, inCheck, perft, toStr, mf, mt, mp, mx, insufficient }
  };
  root.Chess = Chess;
  if (typeof module !== 'undefined') module.exports = Chess;
})(globalThis);
