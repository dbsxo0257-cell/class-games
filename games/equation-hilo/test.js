const assert = require('assert'), H = require('./engine.js');
const seedRnd = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const F = (n, d) => H.fr(n, d), val = (n, o) => H.calc(n, o);

// 계산: 곱하기·나누기가 먼저, 나눗셈은 정확한 분수
assert.deepStrictEqual(val([2, 3, 4], ['+', '*']), F(14, 1));
assert.deepStrictEqual(val([2, 3, 4], ['*', '+']), F(10, 1));
assert.deepStrictEqual(val([8, 4, 2], ['-', '/']), F(6, 1));
assert.deepStrictEqual(val([8, 4, 2], ['/', '-']), F(0, 1));
assert.deepStrictEqual(val([1, 3, 2], ['/', '+']), F(7, 3));
assert.strictEqual(val([5, 0, 3], ['/', '+']), null, '0으로 나눌 수 없음');
assert.strictEqual(val([5, 2, 0], ['+', '/']), null);
assert.strictEqual(H.show(F(7, 3)), '7/3 (≈2.33)');

// 카드: 48장, 루트 없음, 숫자 0~10이 4장씩과 곱하기 4장
const dk = H.deck(seedRnd(1)), cnt = {}; dk.forEach(c => { cnt[c] = (cnt[c] || 0) + 1; });
assert.strictEqual(dk.length, 48); assert.strictEqual(cnt['*'], 4);
for (let x = 0; x <= 10; x++) assert.strictEqual(cnt[x], 4);
// 손패: 숫자 3장, 연산자 + - /는 모두 있고 곱하기가 나오면 연산자가 더 늘어남
for (let s = 1; s < 80; s++) {
  const ids = ['a', 'b', 'c', 'd'], d = H.deal(ids, seedRnd(s));
  for (const p of ids) {
    assert.strictEqual(d.open[p].length, 2); assert.ok(Number.isInteger(d.hid[p]));
    assert.deepStrictEqual(d.ops[p].slice(0, 3), ['+', '-', '/']); assert.ok(d.ops[p].slice(3).every(o => o === '*'));
  }
}

// 수식 검증: 번호 순서 3개, 연산자 카드 서로 다른 2장
const hand = { nums: [3, 4, 5], ops: ['+', '-', '/'] };
assert.ok(H.build(hand, { n: [0, 1, 2], o: [0, 1] }));
assert.strictEqual(H.build(hand, { n: [0, 1, 1], o: [0, 1] }), null, '같은 카드를 두 번');
assert.strictEqual(H.build(hand, { n: [0, 1, 2], o: [1, 1] }), null, '연산자 카드 한 장을 두 번');
assert.strictEqual(H.build(hand, { n: [0, 1, 2], o: [0, 3] }), null, '없는 연산자 카드');
assert.strictEqual(H.build(hand, { n: [0, 1, 2] }), null);
// best: 가능한 수식 중 목표에 가장 가까운 것
const h2 = { nums: [10, 5, 2], ops: ['+', '-', '/', '*'] };
assert.strictEqual(H.show(H.best(h2, 20).v), '20'); // 10×5−... 또는 10 * 2 ... 20이 가능
assert.ok(H.all(h2).length > 0);
for (const t of [20, 1]) { const b = H.best(h2, t); H.all(h2).forEach(e => assert.ok(H.cmp(H.dist(b.v, t), H.dist(e.v, t)) <= 0)); }

// 한 판 흐름
const mk = (chips, rds) => H.start(['a', 'b', 'c'], { chips, rounds: rds });
let T0 = mk(10, 2), r = H.nextRound(T0, seedRnd(7), 1000, 90), T = r.T, hid = r.hid;
assert.strictEqual(T.st, 'bet'); assert.strictEqual(T.pot, 3); assert.strictEqual(T.chips.a, 9);
assert.ok(H.okBet(T, 'a', 3) && H.okBet(T, 'a', -1) && !H.okBet(T, 'a', 0) && !H.okBet(T, 'a', 4));
assert.ok(!H.okBet({ ...T, chips: { ...T.chips, a: 2 } }, 'a', 3), '가진 칩보다 많이 걸 수 없음');
assert.ok(!('_hid' in T) && !JSON.stringify(T).includes('hid'), '비공개 숫자는 공개 상태에 없다');
// 둘이 포기 → 남은 한 명이 판돈
let B = { ...T, bet: { a: 2, b: -1, c: -1 } }; assert.ok(H.betDone(B));
let E = H.closeBet(B, hid, 2000); assert.strictEqual(E.st, 'end'); assert.strictEqual(E.chips.a, 9 - 2 + 3 + 2);
// 모두 포기 → 판돈 다음 판으로
E = H.closeBet({ ...T, bet: { a: -1, b: -1, c: -1 } }, hid, 2000); assert.strictEqual(E.carry, 3); assert.strictEqual(E.st, 'end');
let N = H.nextRound({ ...E, rd: 1 }, seedRnd(9), 3000, 90).T; assert.strictEqual(N.pot, 3 + 3, '넘어온 판돈이 더해짐');
assert.strictEqual(H.nextRound({ ...E, rd: 2 }, seedRnd(9), 3000, 90).T.st, 'done', '정한 판 수가 끝나면 끝');

// 정산을 정확히 시험하려고 손패를 직접 정한다
const fixed = (hands, bets) => { // hands: {학생:[숨은, 공개1, 공개2]}
  const ids = Object.keys(hands), open = {}, ops = {}, hid = {};
  ids.forEach(p => { hid[p] = hands[p][0]; open[p] = hands[p].slice(1); ops[p] = ['+', '-', '/', '*']; });
  const chips = {}; ids.forEach(p => { chips[p] = 9; });
  const Tb = { st: 'bet', rd: 1, rds: 3, all: ids, ord: ids, chips, open, ops, bet: bets, pot: ids.length, carry: 0, bs: 90, ts: 0 };
  return { T: H.closeBet(Tb, hid, 1), hid };
};
const eq = (n, a, b) => ({ n, o: [a, b] }); // 연산자 번호: 0 + 1 - 2 / 3 *
// 연산자 번호: 0 + 1 - 2 / 3 *. a [4,5,1] b [2,2,2] c [2,3,1]
const total = x => Object.values(x.chips).reduce((s, v) => s + v, 0) + (x.carry || 0);
const hi20 = eq([0, 1, 2], 3, 2);             // 4×5÷1 = 20
const loA = eq([1, 0, 2], 1, 3);              // 5−4×1 = 1
let { T: Tb, hid: hb } = fixed({ a: [4, 5, 1], b: [2, 2, 2], c: [2, 3, 1] }, { a: 1, b: 1, c: 1 });
assert.strictEqual(Tb.st, 'build'); assert.strictEqual(Tb.pot, 6);
assert.strictEqual(H.show(H.build({ nums: [4, 5, 1], ops: ['+', '-', '/', '*'] }, hi20).v), '20');
assert.strictEqual(H.show(H.build({ nums: [4, 5, 1], ops: ['+', '-', '/', '*'] }, loA).v), '1');
// 하이 승자와 로우 승자가 판돈을 반씩
let S = H.settle(Tb, { a: { s: 'hi', a: hi20 }, b: { s: 'lo', a: eq([0, 1, 2], 2, 3) }, c: { s: 'hi', a: eq([0, 1, 2], 3, 0) } }, hb, 2);
assert.strictEqual(S.st, 'end'); assert.deepStrictEqual(S.res.gain, { a: 3, b: 3 });
assert.strictEqual(total(S), 30, '칩 총합은 그대로(처음 27 + 낸 판돈 3)');
// 스윙 성공: 하이도 로우도 혼자 가장 가깝다 → 판돈 전부
S = H.settle(Tb, { a: { s: 'sw', a: hi20, b: loA }, b: { s: 'lo', a: eq([0, 1, 2], 2, 3) }, c: { s: 'hi', a: eq([0, 1, 2], 3, 0) } }, hb, 2);
assert.deepStrictEqual(S.res.gain, { a: 6 }); assert.ok(S.res.why[0].includes('스윙 성공'));
// 스윙 실패: 로우를 더 잘한 b가 있다 → a는 못 가져가고 나머지로 나눈다
S = H.settle(Tb, { a: { s: 'sw', a: hi20, b: eq([0, 1, 2], 0, 3) }, b: { s: 'lo', a: eq([0, 1, 2], 2, 3) }, c: { s: 'hi', a: eq([0, 1, 2], 3, 0) } }, hb, 2);
assert.deepStrictEqual(S.res.gain, { c: 3, b: 3 }); assert.ok(S.res.why[0].includes('스윙 실패'));
// 스윙이 하이만 이기고 로우는 동점이면 실패
S = H.settle(Tb, { a: { s: 'sw', a: hi20, b: loA }, b: { s: 'lo', a: eq([1, 0, 2], 1, 3) } }, { ...hb, b: 5 }, 2);
assert.strictEqual(total(S), 30);
// 아무도 제출하지 못함 → 판돈은 다음 판으로
S = H.settle(Tb, {}, hb, 2); assert.strictEqual(S.carry, 6); assert.deepStrictEqual(S.res.gain, {}); assert.strictEqual(total(S), 30);
// 잘못된 수식(0으로 나누기)은 낸 것으로 치지 않는다
({ T: Tb, hid: hb } = fixed({ a: [3, 0, 2], b: [1, 1, 1], c: [2, 3, 1] }, { a: 1, b: 1, c: 1 }));
S = H.settle(Tb, { a: { s: 'hi', a: eq([0, 1, 2], 2, 0) }, b: { s: 'lo', a: eq([0, 1, 2], 3, 2) } }, hb, 2);
assert.ok(!S.res.gain.a && S.res.gain.b === 6, '계산되지 않는 수식은 참여하지 않은 것으로 봄');
// 동점은 나눠 가진다
({ T: Tb, hid: hb } = fixed({ a: [4, 5, 1], b: [4, 5, 1], c: [1, 1, 1] }, { a: 2, b: 1, c: 1 }));
S = H.settle(Tb, { a: { s: 'hi', a: hi20 }, b: { s: 'hi', a: hi20 }, c: { s: 'lo', a: eq([0, 1, 2], 3, 2) } }, hb, 2);
assert.strictEqual(total(S), 30); assert.ok(S.res.gain.a > 0 && S.res.gain.b > 0 && S.res.gain.c > 0);

// 중간에 끝내기: 낸 칩은 돌려준다
{ const r0 = H.nextRound(mk(10, 3), seedRnd(5), 0, 90), A = H.abort(r0.T);
  assert.strictEqual(A.st, 'done'); assert.deepStrictEqual(A.chips, { a: 10, b: 10, c: 10 });
  const Bd = H.closeBet({ ...r0.T, bet: { a: 3, b: 2, c: 1 } }, r0.hid, 1), A2 = H.abort(Bd);
  assert.strictEqual(Bd.st, 'build'); assert.deepStrictEqual(A2.chips, { a: 10, b: 10, c: 10 }); }

// 무작위 시뮬레이션: 어떤 선택이든 칩 총합은 그대로, 규칙은 깨지지 않는다
for (let g = 0; g < 400; g++) {
  const rnd = seedRnd(1000 + g), ids = ['a', 'b', 'c', 'd'].slice(0, 3 + (g % 2));
  let Tt = H.start(ids, { chips: 6, rounds: 6 }), tot = 6 * ids.length, guard = 0;
  for (;;) {
    const sum = x => Object.values(x.chips).reduce((s, v) => s + v, 0) + (x.carry || 0) + (x.st === 'bet' || x.st === 'build' ? x.pot - (x.carry || 0) : 0);
    const r = H.nextRound(Tt, rnd, 0, 90); if (r.T.st === 'done') break; let C = r.T;
    assert.strictEqual(sum(C), tot, 'nextRound 뒤 칩 총합');
    C = { ...C, bet: Object.fromEntries(C.ord.map(p => { const o = [-1, 1, 2, 3].filter(b => H.okBet(C, p, b)); return [p, o[Math.floor(rnd() * o.length)]]; })) };
    assert.ok(H.betDone(C)); C = H.closeBet(C, r.hid, 1); assert.strictEqual(sum(C), tot, 'closeBet 뒤');
    if (C.st === 'build') {
      const subs = {}; for (const p of C.live) { const h = H.handOf(C, p, r.hid[p]), k = ['hi', 'lo', 'sw'][Math.floor(rnd() * 3)], hiE = H.best(h, 20), loE = H.best(h, 1);
        if (rnd() < 0.15) continue; subs[p] = { s: k, a: k === 'lo' ? loE.eq : hiE.eq, b: loE.eq }; }
      C = H.settle(C, subs, r.hid, 2); assert.strictEqual(sum(C), tot, 'settle 뒤');
    }
    assert.strictEqual(C.st, 'end'); Tt = C; if (++guard > 20) throw new Error('끝나지 않음');
  }
  assert.strictEqual(Object.values(Tt.chips).reduce((s, v) => s + v, 0) + Tt.carry, tot);
  assert.strictEqual(H.rank(Tt)[0] != null, true);
}
console.log('수식 하이로우 규칙: 모두 통과');
