// 수식 하이로우 도전모드(원본 규칙). 화면과 무관. 전역 HiloC, node에서도 require 가능.
// 한 판: 카드 받기 → 1차 베팅(콜·레이즈·폴드·체크) → 오픈 카드 1장 더 → 2차(최종) 베팅 → 수식 → 하이/로우/스윙 정산.
// 카드: 숫자 0~10을 무늬 4가지(흑·동·은·금)로 44장 + 곱하기 4장 (+ 루트 4장, 선택). 숫자 카드는 값*4+무늬 정수.
// 연산자 카드: 더하기·빼기·나누기는 모두 1장씩 받는다. 수식은 숫자 4장을 모두, 연산자 3장을 써서 만든다.
(function (root) {
  const SYM = { '+': '+', '-': '−', '/': '÷', '*': '×' };
  const NAME = { '+': '더하기', '-': '빼기', '/': '나누기', '*': '곱하기' };
  const SUIT = ['흑', '동', '은', '금'];
  const HI = 20, LO = 1, ANTE = 1, EPS = 1e-9, ACT_SEC = 30;
  const isNum = c => typeof c === 'number', val = c => c >> 2, suit = c => c & 3;
  const dist = (v, t) => Math.abs(v - t);
  const show = v => (Math.abs(v - Math.round(v)) < EPS ? String(Math.round(v)) : '≈' + v.toFixed(2));

  // 곱하기·나누기가 먼저. ns:[숫자 넷], os:[연산자 셋] → 값, 0으로 나누면 null
  function calc(ns, os) {
    const v = ns.slice(), o = os.slice();
    for (let i = 0; i < o.length;) {
      if (o[i] === '*' || o[i] === '/') {
        if (o[i] === '/' && Math.abs(v[i + 1]) < EPS) return null;
        v.splice(i, 2, o[i] === '*' ? v[i] * v[i + 1] : v[i] / v[i + 1]); o.splice(i, 1);
      } else i++;
    }
    let r = v[0]; for (let i = 0; i < o.length; i++) r = o[i] === '+' ? r + v[i + 1] : r - v[i + 1];
    return r;
  }

  // ── 카드 ──
  function deck(rnd, rootOn) {
    const d = []; for (let s = 0; s < 4; s++) { for (let v = 0; v <= 10; v++) d.push(v * 4 + s); d.push('*'); if (rootOn) d.push('r'); }
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  // 한 판의 손패. 비공개 1장은 숫자만, 오픈 2장에서 곱하기·루트가 나오면 숫자를 한 장 더 받는다.
  // 추가로 받는 카드는 기호가 나오면 버리고 숫자가 나올 때까지 뽑는다. ext는 1차 베팅 뒤에 공개할 카드(선생님만 가진다).
  function deal(ids, rnd, rootOn) {
    const dk = deck(rnd, rootOn), draw = () => { if (!dk.length) dk.push(...deck(rnd, rootOn)); return dk.pop(); };
    const num = () => { let c; do c = draw(); while (!isNum(c)); return c; };
    const hid = {}, ext = {}, open = {}, ops = {}, rt = {};
    for (const p of ids) {
      hid[p] = num(); open[p] = []; ops[p] = ['+', '-', '/']; rt[p] = 0;
      for (let i = 0; i < 2; i++) { const c = draw(); if (isNum(c)) open[p].push(c); else { if (c === '*') ops[p].push('*'); else rt[p]++; open[p].push(num()); } }
      ext[p] = num();
    }
    return { hid, ext, open, ops, rt };
  }
  const handOf = (T, p, h) => ({ cards: [h, ...T.open[p]], ops: T.ops[p], rt: T.rt[p] || 0 });

  // 낸 수식 eq: {n:[0~3을 섞은 순서], o:[연산자 카드 번호 셋], r:[숫자 칸마다 루트 씌움]} → {cards,o,r,v} 또는 null
  function build(hand, eq) {
    if (!eq || !Array.isArray(eq.n) || !Array.isArray(eq.o) || eq.n.length !== 4 || eq.o.length !== 3 || hand.cards.length !== 4) return null;
    if ([...eq.n].sort().join() !== '0,1,2,3' || new Set(eq.o).size !== 3) return null;
    if (!eq.o.every(i => Number.isInteger(i) && i >= 0 && i < hand.ops.length)) return null;
    const o = eq.o.map(i => hand.ops[i]); if (!o.includes('/')) return null; // 나누기 카드는 버릴 수 없다
    const r = [0, 1, 2, 3].map(i => !!(eq.r && eq.r[i])); if (r.filter(Boolean).length > hand.rt) return null;
    const cards = eq.n.map(i => hand.cards[i]), v = calc(cards.map((c, i) => (r[i] ? Math.sqrt(val(c)) : val(c))), o);
    return v == null ? null : { cards, o, r, v };
  }
  const eqText = e => e && e.cards.map((c, i) => (e.r[i] ? '√' : '') + val(c) + (i < 3 ? ' ' + SYM[e.o[i]] + ' ' : '')).join('') + ' = ' + show(e.v);
  // 가능한 수식을 모두 (컴퓨터 상대용)
  function all(hand) {
    const out = [], P = [];
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) for (let d = 0; d < 4; d++) if (new Set([a, b, c, d]).size === 4) P.push([a, b, c, d]);
    const n = hand.ops.length, masks = [0]; for (let m = 1; m < 16; m++) if ([0, 1, 2, 3].filter(i => m >> i & 1).length <= hand.rt) masks.push(m);
    for (const pm of P) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) {
      if (a === b || b === c || a === c) continue;
      for (const m of masks) { const eq = { n: pm, o: [a, b, c], r: [0, 1, 2, 3].map(i => !!(m >> i & 1)) }, e = build(hand, eq); if (e) out.push({ eq, ...e }); }
    }
    return out;
  }
  const best = (hand, t) => all(hand).reduce((x, y) => (!x || dist(y.v, t) < dist(x.v, t) ? y : x), null);

  // ── 한 판 ──
  // 공개 상태 T: {st:'bet'|'build'|'end'|'done', rd, rds, all, ord, chips, open, ops, rt, pot, paid, live, ph, put, cur, acted, cap, turn, ak, ts, dl, res}
  // 칩이 ANTE보다 적은 학생은 탈락. 탈락한 학생은 구경만 한다.
  const stopAt = n => (n > 3 ? 3 : 2); // 칩 있는 학생이 이만큼 남으면 끝 (원본: 3명이 남을 때까지)
  function start(ids, o) { // o: {chips, rounds, root, bs}
    const chips = {}; ids.forEach(p => { chips[p] = o.chips; });
    return { st: 'new', rd: 0, rds: o.rounds, all: ids.slice(), chips, carry: 0, root: !!o.root, bs: o.bs || 90 };
  }
  function nextRound(T, rnd, now) { // → {T, hid, ext}. hid·ext는 공개 상태에 넣지 않는다
    const act = T.all.filter(p => T.chips[p] >= ANTE);
    if (T.rd >= T.rds || act.length <= stopAt(T.all.length)) return { T: { ...T, st: 'done' }, hid: null, ext: null };
    const d = deal(act, rnd, T.root), chips = { ...T.chips }, paid = {}; act.forEach(p => { chips[p] -= ANTE; paid[p] = ANTE; });
    const N = { st: 'bet', rd: T.rd + 1, rds: T.rds, all: T.all, root: T.root, bs: T.bs, ord: act, chips, open: d.open, ops: d.ops, rt: d.rt, pot: act.length * ANTE + (T.carry || 0), paid, carry: 0, live: act.slice(), ph: 1 };
    return { T: step(beginBet(N, now), now, d.ext), hid: d.hid, ext: d.ext };
  }
  function beginBet(T, now) {
    const o = T.ord, s = (T.rd - 1) % o.length, live = T.live;
    const turn = [...o.slice(s), ...o.slice(0, s)].find(p => live.includes(p)), cap = Math.min(...live.map(p => T.chips[p]));
    const put = {}, acted = {}; live.forEach(p => { put[p] = 0; if (cap <= 0) acted[p] = true; }); // 걸 칩이 없으면 베팅 없이 넘어간다
    return { ...T, put, cur: 0, acted, cap, turn, ak: T.ak || 0, ts: now }; // ak는 한 판 동안 계속 늘어난다(지난 단계 선택이 다시 쓰이지 않게)
  }
  // 베팅이 끝났는지 보고, 끝났으면 다음 단계로
  function step(T, now, ext) {
    if (T.live.length === 1) return foldWin(T, T.live[0], now);
    if (T.live.every(p => T.acted[p] && T.put[p] === T.cur)) {
      if (T.ph === 1) { const open = { ...T.open }; T.live.forEach(p => { open[p] = [...open[p], ext[p]]; }); return step(beginBet({ ...T, open, ph: 2 }, now), now, ext); }
      return { ...T, st: 'build', dl: now + T.bs * 1000 };
    }
    return T;
  }
  // a: 'f' 폴드 · 'k' 체크 · 'c' 콜 · 'r' 레이즈(x칩 더). 지금 차례인 학생만, 가진 칩 한도(cap)까지
  function act(T, p, a, x, now, ext) {
    if (T.st !== 'bet' || T.turn !== p) return null;
    const chips = { ...T.chips }, put = { ...T.put }, paid = { ...T.paid }; let cur = T.cur, pot = T.pot, live = T.live;
    const pay = d => { chips[p] -= d; put[p] += d; paid[p] += d; pot += d; };
    if (a === 'f') live = live.filter(q => q !== p);
    else if (a === 'k') { if (put[p] !== cur) return null; }
    else if (a === 'c') { if (put[p] >= cur) return null; pay(cur - put[p]); }
    else if (a === 'r') { if (!Number.isInteger(x) || x < 1 || cur + x > T.cap) return null; pay(cur + x - put[p]); cur += x; }
    else return null;
    const acted = a === 'r' ? { [p]: true } : { ...T.acted, [p]: true };
    const o = T.ord, i = o.indexOf(p); let turn = null;
    for (let k = 1; k <= o.length; k++) { const q = o[(i + k) % o.length]; if (live.includes(q)) { turn = q; break; } }
    return step({ ...T, chips, put, paid, cur, pot, live, acted, turn, ak: T.ak + 1, ts: now }, now, ext);
  }
  const auto = (T, now, ext) => act(T, T.turn, T.put[T.turn] === T.cur ? 'k' : 'f', 0, now, ext); // 시간 안에 못 고르면
  function legal(T, p) {
    if (T.st !== 'bet' || T.turn !== p) return null;
    const room = T.cap - T.cur; return { check: T.put[p] === T.cur, call: Math.max(0, T.cur - T.put[p]), raise: [1, 2, 3].filter(x => x <= room) };
  }
  function foldWin(T, p, now) {
    const chips = { ...T.chips }; chips[p] += T.pot;
    return { ...T, chips, st: 'end', te: now, res: { gain: { [p]: T.pot }, why: ['다른 친구가 모두 포기해서 판돈을 가져가요'], eqs: {}, hid: {}, live: [p] } };
  }
  // 정산. subs: {학생:{s:'hi'|'lo'|'sw', a:수식, b:수식(스윙)}}, hid: {학생:비공개 카드}. 시간 안에 못 낸 학생은 진 것으로 본다
  function settle(T, subs, hid, now) {
    const got = {};
    for (const p of T.live) {
      const s = subs[p]; if (!s || !['hi', 'lo', 'sw'].includes(s.s)) continue;
      const h = handOf(T, p, hid[p]), a = build(h, s.a), b = s.s === 'sw' ? build(h, s.b) : null;
      if (s.s === 'sw' ? a && b : a) got[p] = { s: s.s, a, b, h };
    }
    const ps = Object.keys(got), sw = ps.filter(p => got[p].s === 'sw'), chips = { ...T.chips }, gain = {}, why = [];
    const ck = (p, hi) => (hi ? Math.max(...got[p].h.cards) : Math.min(...got[p].h.cards)); // 같으면 가장 큰(작은) 카드로
    const top = (c, t, hi) => (c.length ? c.reduce((x, y) => { const dx = dist(x.v, t), dy = dist(y.v, t); return Math.abs(dx - dy) > EPS ? (dx < dy ? x : y) : (hi ? ck(x.p, 1) > ck(y.p, 1) : ck(x.p, 0) < ck(y.p, 0)) ? x : y; }).p : null);
    const hiC = ps.filter(p => got[p].s !== 'lo').map(p => ({ p, v: got[p].a.v })), loC = ps.filter(p => got[p].s !== 'hi').map(p => ({ p, v: got[p].s === 'sw' ? got[p].b.v : got[p].a.v }));
    const give = (p, amt) => { chips[p] += amt; gain[p] = (gain[p] || 0) + amt; };
    let carry = 0;
    const hiW = top(hiC, HI, true), loW = top(loC, LO, false), swinner = sw.find(p => hiW === p && loW === p);
    if (swinner) { give(swinner, T.pot); why.push('스윙 성공! 하이와 로우를 모두 이겨 판돈을 모두 가져가요'); }
    else {
      if (sw.length) why.push('스윙 실패: 하이와 로우를 모두 이기지 못했어요');
      const h = top(hiC.filter(x => !sw.includes(x.p)), HI, true), l = top(loC.filter(x => !sw.includes(x.p)), LO, false);
      if (!h && !l) { carry = T.pot; why.push('이긴 사람이 없어 판돈은 다음 판으로 넘어가요'); }
      else if (!h || !l) give(h || l, T.pot);
      else { const half = Math.floor(T.pot / 2); give(h, half); give(l, half); if (T.pot % 2) why.push('남은 칩 1개는 버려져요'); }
      if (h || l) why.unshift((h ? '하이 승리' : '') + (h && l ? ' · ' : '') + (l ? '로우 승리' : ''));
    }
    const eqs = {}; for (const p of ps) eqs[p] = { s: got[p].s, a: eqText(got[p].a), b: got[p].b ? eqText(got[p].b) : null };
    const rv = {}; for (const p of T.live) rv[p] = hid[p] != null ? hid[p] : null;
    return { ...T, chips, carry, st: 'end', te: now, res: { gain, why, eqs, hid: rv, live: T.live } };
  }
  // 선생님이 중간에 끝낼 때: 진행 중인 판에 낸 칩은 돌려주고 끝낸다
  function abort(T) {
    if (T.st !== 'bet' && T.st !== 'build') return { ...T, st: 'done' };
    const chips = { ...T.chips }; for (const p of T.ord) chips[p] += (T.paid && T.paid[p]) || 0;
    return { ...T, chips, st: 'done' };
  }
  const rank = T => T.all.slice().sort((a, b) => T.chips[b] - T.chips[a]);

  const E = { SYM, NAME, SUIT, HI, LO, ANTE, ACT_SEC, isNum, val, suit, dist, show, calc, deck, deal, handOf, build, eqText, all, best, start, nextRound, act, auto, legal, settle, abort, rank, stopAt };
  root.HiloC = E;
  if (typeof module !== 'undefined') module.exports = E;
})(globalThis);
