// 수식 하이로우 규칙 (화면과 무관). 전역 Hilo, node에서도 require 가능.
// 테이블(3~4명)마다 한 판씩: 카드 받기 → 베팅(동시) → 수식 만들기 → 하이/로우/스윙 정산.
// 카드: 숫자 0~10 ×4장(44) + 곱하기 ×4장 = 48장. 루트 카드는 없다. 연산자 카드 더하기·빼기·나누기는 모두 1장씩 받는다.
(function (root) {
  const NAME = { '+': '더하기', '-': '빼기', '/': '나누기', '*': '곱하기' };
  const HI = 20, LO = 1, ANTE = 1, MAXBET = 3;

  // ── 분수(정확한 비교용) ──
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const fr = (n, d) => { const g = gcd(n, d) || 1, s = d < 0 ? -1 : 1; return { n: s * n / g, d: s * d / g }; };
  const cmp = (a, b) => a.n * b.d - b.n * a.d;
  const dist = (v, t) => fr(Math.abs(v.n - t * v.d), v.d);
  const show = v => (v.d === 1 ? String(v.n) : `${v.n}/${v.d} (≈${(v.n / v.d).toFixed(2)})`);

  const apply = (a, o, b) => {
    if (o === '+') return fr(a.n * b.d + b.n * a.d, a.d * b.d);
    if (o === '-') return fr(a.n * b.d - b.n * a.d, a.d * b.d);
    if (o === '*') return fr(a.n * b.n, a.d * b.d);
    return b.n === 0 ? null : fr(a.n * b.d, a.d * b.n);
  };
  // 곱하기·나누기가 먼저. n:[세 수], o:[연산자 둘]
  function calc(n, o) {
    const v = n.map(x => fr(x, 1)), hard = c => c === '*' || c === '/';
    if (!hard(o[0]) && hard(o[1])) { const r = apply(v[1], o[1], v[2]); return r && apply(v[0], o[0], r); }
    const l = apply(v[0], o[0], v[1]); return l && apply(l, o[1], v[2]);
  }

  // ── 카드 ──
  function deck(rnd) {
    const d = []; for (let k = 0; k < 4; k++) { for (let x = 0; x <= 10; x++) d.push(x); d.push('*'); }
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  // 한 테이블의 손패. 숫자 3장(비공개 1 + 공개 2)을 받을 때까지 뽑고, 곱하기가 나오면 연산자 카드로 갖는다
  function deal(ids, rnd) {
    const dk = deck(rnd), hid = {}, open = {}, ops = {};
    for (const p of ids) {
      const ns = []; ops[p] = ['+', '-', '/'];
      while (ns.length < 3) { const c = dk.pop(); if (c === '*') ops[p].push('*'); else ns.push(c); }
      hid[p] = ns[0]; open[p] = [ns[1], ns[2]];
    }
    return { hid, open, ops };
  }

  // 낸 수식: {n:[0,1,2를 섞은 순서], o:[연산자 카드 번호 둘]} → {n:[값], o:[기호], v:값} 또는 null
  function build(hand, eq) {
    if (!eq || !Array.isArray(eq.n) || !Array.isArray(eq.o) || eq.n.length !== 3 || eq.o.length !== 2) return null;
    if ([...eq.n].sort().join() !== '0,1,2' || eq.o[0] === eq.o[1]) return null;
    if (!eq.o.every(i => Number.isInteger(i) && i >= 0 && i < hand.ops.length)) return null;
    const n = eq.n.map(i => hand.nums[i]), o = eq.o.map(i => hand.ops[i]), v = calc(n, o);
    return v ? { n, o, v } : null;
  }
  // 가능한 수식을 모두 (컴퓨터 상대와 힌트 확인용). 값이 가장 목표에 가까운 것부터
  function all(hand) {
    const out = [], P = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    for (const n of P) for (let a = 0; a < hand.ops.length; a++) for (let b = 0; b < hand.ops.length; b++) {
      if (a === b) continue; const e = build(hand, { n, o: [a, b] }); if (e) out.push({ eq: { n, o: [a, b] }, ...e });
    }
    return out;
  }
  const best = (hand, target) => all(hand).sort((x, y) => cmp(dist(x.v, target), dist(y.v, target)))[0] || null;

  // ── 한 판 ──
  // 상태 T(공개): {st:'bet'|'build'|'end'|'done', rd, rds, ord, chips, open, ops, bet:{학생:0~3|-1 포기}, pot, carry, dl, res}
  // 칩이 ANTE보다 적은 학생은 구경만 한다. 구경꾼은 ord에서 빠진다.
  function start(ids, o) { // o: {chips, rounds}
    const chips = {}; ids.forEach(p => { chips[p] = o.chips; });
    return { st: 'bet', rd: 0, rds: o.rounds, all: ids.slice(), chips, carry: 0 };
  }
  // 다음 판. 비공개 숫자(hid)는 공개 상태에 넣지 않고 따로 돌려준다 → {T, hid}
  function nextRound(T, rnd, now, buildSec) {
    const act = T.all.filter(p => T.chips[p] >= ANTE);
    if (T.rd >= T.rds || act.length < 2) return { T: { ...T, st: 'done' }, hid: null };
    const d = deal(act, rnd), chips = { ...T.chips }; act.forEach(p => { chips[p] -= ANTE; });
    return { T: { st: 'bet', rd: T.rd + 1, rds: T.rds, all: T.all, ord: act, chips, open: d.open, ops: d.ops, bet: {}, pot: act.length * ANTE + (T.carry || 0), carry: 0, bs: buildSec, ts: now }, hid: d.hid };
  }
  const handOf = (T, p, h) => ({ nums: [h, ...T.open[p]], ops: T.ops[p] });
  // 학생이 고른 베팅. 포기는 -1. 가진 칩을 넘게 걸 수는 없다
  const okBet = (T, p, b) => T.st === 'bet' && T.ord.includes(p) && (b === -1 || (Number.isInteger(b) && b >= 1 && b <= Math.min(MAXBET, T.chips[p])));
  const betDone = T => T.ord.every(p => T.bet[p] != null);
  // 모두 골랐으면 칩을 내고 수식 시간으로 (남은 사람이 1명이면 바로 끝)
  function closeBet(T, hid, now) {
    const chips = { ...T.chips }; let pot = T.pot;
    for (const p of T.ord) if (T.bet[p] > 0) { chips[p] -= T.bet[p]; pot += T.bet[p]; }
    const live = T.ord.filter(p => T.bet[p] > 0);
    const U = { ...T, chips, pot, live };
    if (live.length <= 1) return payOut(U, {}, hid, now, true);
    return { ...U, st: 'build', dl: now + T.bs * 1000 };
  }
  // 정산. subs: {학생:{s:'hi'|'lo'|'sw', a:수식, b:수식(스윙)}}, hands: {학생:{nums,ops}}
  function settle(T, subs, hid, now) {
    const got = {}; // 학생 → 계산된 수식들
    for (const p of T.live) {
      const s = subs[p]; if (!s || !['hi', 'lo', 'sw'].includes(s.s)) continue;
      const h = handOf(T, p, hid[p]), a = build(h, s.a), b = s.s === 'sw' ? build(h, s.b) : null;
      if (s.s === 'sw' ? a && b : a) got[p] = { s: s.s, a, b };
    }
    return payOut(T, got, hid, now, false);
  }
  const SYM = { '+': '+', '-': '−', '/': '÷', '*': '×' };
  const eqText = e => e && `${e.n[0]} ${SYM[e.o[0]]} ${e.n[1]} ${SYM[e.o[1]]} ${e.n[2]} = ${show(e.v)}`;
  function payOut(T, got, hid, now, soloFold) {
    const chips = { ...T.chips }, pot = T.pot, gain = {}, why = [];
    const give = (ps, amt) => { const each = Math.floor(amt / ps.length); ps.forEach((p, i) => { const g = each + (i === 0 ? amt - each * ps.length : 0); chips[p] += g; gain[p] = (gain[p] || 0) + g; }); };
    let carry = 0;
    if (soloFold) {
      if (T.live.length === 1) { give(T.live, pot); why.push('다른 친구가 모두 포기해서 판돈을 가져가요'); }
      else { carry = pot; why.push('모두 포기해서 판돈은 다음 판으로 넘어가요'); }
    } else {
      const ps = Object.keys(got), sw = ps.filter(p => got[p].s === 'sw');
      const hiC = ps.filter(p => got[p].s === 'hi' || got[p].s === 'sw').map(p => ({ p, v: got[p].s === 'sw' ? got[p].a.v : got[p].a.v }));
      const loC = ps.filter(p => got[p].s === 'lo' || got[p].s === 'sw').map(p => ({ p, v: got[p].s === 'sw' ? got[p].b.v : got[p].a.v }));
      const top = (c, t) => { if (!c.length) return []; const m = c.reduce((x, y) => (cmp(dist(x.v, t), dist(y.v, t)) <= 0 ? x : y)); return c.filter(x => cmp(dist(x.v, t), dist(m.v, t)) === 0).map(x => x.p); };
      const hiW = top(hiC, HI), loW = top(loC, LO);
      const swinner = sw.find(p => hiW.length === 1 && hiW[0] === p && loW.length === 1 && loW[0] === p);
      if (swinner) { give([swinner], pot); why.push('스윙 성공! 하이와 로우를 모두 이겨 판돈을 모두 가져가요'); }
      else {
        const fails = sw; if (fails.length) why.push('스윙 실패: 하이와 로우를 모두 혼자 이기지 못했어요');
        const h = top(hiC.filter(x => !fails.includes(x.p)), HI), l = top(loC.filter(x => !fails.includes(x.p)), LO);
        if (!h.length && !l.length) { carry = pot; why.push('이긴 사람이 없어 판돈은 다음 판으로 넘어가요'); }
        else if (!h.length || !l.length) give(h.length ? h : l, pot);
        else { const hp = Math.ceil(pot / 2); give(h, hp); give(l, pot - hp); }
        if (h.length || l.length) why.push((h.length ? '하이 ' + h.length + '명' : '') + (h.length && l.length ? ' · ' : '') + (l.length ? '로우 ' + l.length + '명' : '') + ' 승리');
      }
    }
    const eqs = {}; for (const p of Object.keys(got)) eqs[p] = { s: got[p].s, a: eqText(got[p].a), b: got[p].b ? eqText(got[p].b) : null };
    const rv = {}; for (const p of T.ord) rv[p] = hid[p] != null ? hid[p] : null;
    return { ...T, st: 'end', chips, carry, res: { gain, why, eqs, hid: rv, live: T.live }, te: now };
  }
  // 선생님이 중간에 끝낼 때: 진행 중인 판에 낸 칩(판돈·베팅)은 돌려주고 끝낸다
  function abort(T) {
    if (T.st !== 'bet' && T.st !== 'build') return { ...T, st: 'done' };
    const chips = { ...T.chips }; for (const p of T.ord) { chips[p] += ANTE; if (T.st === 'build' && T.bet && T.bet[p] > 0) chips[p] += T.bet[p]; }
    return { ...T, chips, st: 'done' };
  }
  const rank = T => T.all.slice().sort((a, b) => T.chips[b] - T.chips[a]);

  const E = { SYM, NAME, HI, LO, ANTE, MAXBET, fr, cmp, dist, show, calc, deck, deal, build, all, best, start, nextRound, handOf, okBet, betDone, closeBet, settle, payOut, eqText, abort, rank };
  root.Hilo = E;
  if (typeof module !== 'undefined') module.exports = E;
})(globalThis);
