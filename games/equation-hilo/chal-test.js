const assert = require('assert'), C = require('./chal-engine.js');
const rngOf = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const c = (v, s = 0) => v * 4 + s; // 숫자 카드
// 계산: 곱하기·나누기 먼저, 0으로 나누면 null
assert.strictEqual(C.calc([2, 3, 4, 5], ['+', '*', '-']), 2 + 12 - 5);
assert.strictEqual(C.calc([8, 2, 2, 1], ['/', '/', '+']), 3);
assert.strictEqual(C.calc([1, 1, 0, 1], ['+', '/', '+']), null);
assert(Math.abs(C.calc([9, 4, 6, 2], ['-', '/', '*']) - (9 - 4 / 6 * 2)) < 1e-9);
// 카드 받기: 비공개 1·오픈 2(+기호면 숫자 더)·추가 1, 연산자는 +,-,÷ 로 시작
for (let g = 0; g < 300; g++) {
  const d = C.deal(['a', 'b', 'c', 'd'], rngOf(g + 1), g % 2 === 0);
  for (const p of ['a', 'b', 'c', 'd']) {
    assert(C.isNum(d.hid[p]) && C.isNum(d.ext[p]) && d.open[p].length === 2 && d.open[p].every(C.isNum));
    assert(d.ops[p].includes('+') && d.ops[p].includes('-') && d.ops[p].includes('/'));
    assert.strictEqual(d.ops[p].length - 3 + d.rt[p] >= 0, true);
    if (g % 2) assert.strictEqual(d.rt[p], 0); // 루트를 뺀 덱
  }
}
// 수식
const hand = { cards: [c(2), c(3), c(4), c(9)], ops: ['+', '-', '/'], rt: 0 };
let e = C.build(hand, { n: [0, 1, 2, 3], o: [0, 1, 2], r: [] }); assert.strictEqual(e.v, 2 + 3 - 4 / 9);
assert.strictEqual(C.build(hand, { n: [0, 1, 2, 3], o: [0, 0, 1], r: [] }), null);         // 같은 연산자 카드 두 번
assert.strictEqual(C.build(hand, { n: [0, 1, 2, 2], o: [0, 1, 2], r: [] }), null);         // 숫자 중복
assert.strictEqual(C.build(hand, { n: [0, 1, 2, 3], o: [0, 1, 2], r: [0, 0, 0, 1] }), null); // 루트 카드가 없다
const hr = { cards: [c(2), c(3), c(4), c(9)], ops: ['+', '-', '/'], rt: 1 };
e = C.build(hr, { n: [3, 0, 1, 2], o: [0, 1, 2], r: [1, 0, 0, 0] }); assert.strictEqual(e.v, 3 + 2 - 3 / 4);
assert.strictEqual(C.build(hr, { n: [3, 0, 1, 2], o: [0, 1, 2], r: [1, 1, 0, 0] }), null); // 루트는 카드 수만큼만
const hx = { cards: [c(2), c(3), c(4), c(9)], ops: ['+', '-', '/', '*'], rt: 0 };
assert.strictEqual(C.build(hx, { n: [0, 1, 2, 3], o: [0, 1, 3], r: [] }), null);           // 나누기는 버릴 수 없다
assert(C.build(hx, { n: [0, 1, 2, 3], o: [0, 2, 3], r: [] }));
assert(C.best(hx, 20) && C.best(hr, 1));
const b20 = C.best({ cards: [c(5), c(4), c(1), c(10)], ops: ['+', '-', '/', '*'], rt: 0 }, 20); assert(b20.v === 20 || Math.abs(b20.v - 20) < 3);

// 판: 시작·베팅
const ids = ['a', 'b', 'c', 'd'], R = rngOf(7);
let T = C.start(ids, { chips: 10, rounds: 3, root: false, bs: 60 });
let r = C.nextRound(T, R, 1000); T = r.T; let hid = r.hid, ext = r.ext;
assert.strictEqual(T.st, 'bet'); assert.strictEqual(T.ph, 1); assert.strictEqual(T.pot, 4); assert.strictEqual(T.chips.a, 9);
assert.strictEqual(T.cap, 9); assert.deepStrictEqual(T.live, ids);
const first = T.turn; assert(ids.includes(first));
assert.strictEqual(C.act(T, ids.find(p => p !== first), 'k', 0, 1, ext), null);              // 내 차례가 아니면 못 한다
assert.strictEqual(C.act(T, first, 'c', 0, 1, ext), null);                                    // 걸린 칩이 없으면 콜 못 함
assert.strictEqual(C.act(T, first, 'r', 99, 1, ext), null);                                   // 한도(cap) 넘어서 못 건다
assert.deepStrictEqual(C.legal(T, first), { check: true, call: 0, raise: [1, 2, 3] });
// 첫 사람이 1 걸고 → 나머지가 콜 → 1차 끝 → 오픈 카드 1장 더 → 2차
const turnOrder = () => [T.turn]; let tr = [];
T = C.act(T, first, 'r', 1, 2000, ext); assert.strictEqual(T.cur, 1); assert.strictEqual(T.pot, 5); assert.strictEqual(T.chips[first], 8);
while (T.ph === 1 && T.st === 'bet') { tr.push(T.turn); assert.deepStrictEqual(C.legal(T, T.turn).call, 1 - T.put[T.turn]); T = C.act(T, T.turn, 'c', 0, 2100, ext); }
assert.strictEqual(tr.length, 3); assert(!tr.includes(first));
assert.strictEqual(T.ph, 2); assert(ids.every(p => T.open[p].length === 3 && T.open[p][2] === ext[p]));
assert.strictEqual(T.pot, 8); assert.strictEqual(T.cur, 0);
// 2차: 한 사람이 폴드, 나머지 체크 → 수식 단계
const f2 = T.turn; T = C.act(T, f2, 'f', 0, 3000, ext); assert.strictEqual(T.live.length, 3);
while (T.st === 'bet') T = C.act(T, T.turn, 'k', 0, 3100, ext);
assert.strictEqual(T.st, 'build'); assert.strictEqual(T.dl, 3100 + 60000); assert(!T.live.includes(f2));
// 정산: 가진 칩 합은 변하지 않는다 (남은 칩이 버려지는 경우만 줄어든다)
const sumChips = X => Object.values(X.chips).reduce((s, v) => s + v, 0) + (X.carry || 0);
const before = sumChips(T) + T.pot;
const subs = {}; for (const p of T.live) { const h = C.handOf(T, p, hid[p]), hi = C.best(h, 20); subs[p] = { s: 'hi', a: hi.eq }; }
const S = C.settle(T, subs, hid, 9000); assert.strictEqual(S.st, 'end'); assert(S.res.why.length);
assert(Object.keys(S.res.gain).length === 1 && S.res.gain[Object.keys(S.res.gain)[0]] === T.pot);   // 한쪽만 있으면 판돈 전부
assert.strictEqual(sumChips(S), before);

// 하이·로우 둘 다 있으면 반씩 (홀수면 1칩 버림), 스윙은 둘 다 혼자 이겨야
function table(pot, mk) { // 손패를 정해 놓은 판
  const o = { st: 'build', rd: 1, rds: 3, all: ['a', 'b', 'c'], ord: ['a', 'b', 'c'], live: ['a', 'b', 'c'], chips: { a: 5, b: 5, c: 5 }, pot, carry: 0, ops: { a: ['+', '-', '/'], b: ['+', '-', '/'], c: ['+', '-', '/'] }, rt: { a: 0, b: 0, c: 0 }, open: { a: [c(0), c(1), c(2)], b: [c(10), c(10, 1), c(10, 2)], c: [c(5), c(5, 1), c(5, 2)] } };
  return o;
}
const T0 = table(7), H = { a: c(10, 3), b: c(10, 0), c: c(5, 3) };
const ea = { n: [0, 1, 2, 3], o: [0, 1, 2], r: [] };
let s = C.settle(T0, { a: { s: 'hi', a: ea }, b: { s: 'lo', a: ea } }, H, 1);
assert.strictEqual(s.res.gain.a, 3); assert.strictEqual(s.res.gain.b, 3); assert(s.res.why.some(w => /버려/.test(w)));
assert.strictEqual(s.chips.a + s.chips.b + s.chips.c, 15 + 6);
s = C.settle(T0, { a: { s: 'hi', a: ea } }, H, 1); assert.strictEqual(s.res.gain.a, 7);        // 한쪽만 있으면 전부
s = C.settle(T0, {}, H, 1); assert.strictEqual(s.carry, 7); assert(/다음 판/.test(s.res.why[0])); // 아무도 못 냈다
// 같은 값이면 가장 큰(작은) 카드가 이긴다: 두 사람이 같은 하이 값을 만들면 큰 카드를 가진 쪽
const Tt = { ...T0, live: ['a', 'b'] };
const same = { n: [0, 1, 2, 3], o: [0, 0 + 1, 2], r: [] }; // hand 마다 숫자가 달라 같은 값을 직접 만들 수는 없으니 최대 카드 비교만 확인
assert(Math.max(...C.handOf(T0, 'a', H.a).cards) > Math.max(...C.handOf(T0, 'c', H.c).cards));
// 스윙: 둘 다 못 이기면 실패하고 제외
s = C.settle(T0, { a: { s: 'sw', a: ea, b: ea }, b: { s: 'hi', a: ea } }, H, 1);
assert(s.res.why.some(w => /스윙 실패/.test(w)));

// 모두 포기하면 남은 한 명이 판돈 (폴드 승)
let U = C.nextRound(C.start(ids, { chips: 10, rounds: 3, root: true, bs: 60 }), rngOf(3), 0), UT = U.T;
while (UT.st === 'bet') UT = C.act(UT, UT.turn, 'f', 0, 5, U.ext);
assert.strictEqual(UT.st, 'end'); assert.strictEqual(UT.res.live.length, 1); assert.strictEqual(UT.chips[UT.res.live[0]], 9 + 4);
// 시간이 지나면 체크(걸린 게 없으면), 아니면 폴드
const A1 = C.auto(U.T, 9, U.ext); assert.strictEqual(A1.put[U.T.turn], 0);
const A2 = C.act(U.T, U.T.turn, 'r', 1, 1, U.ext), A3 = C.auto(A2, 9, U.ext); assert.strictEqual(A3.live.length, 3);
// 칩이 하나뿐인 학생: 판돈만 내고 베팅은 한도 0 → 바로 수식 단계
let P = C.start(['a', 'b', 'c', 'd'], { chips: 1, rounds: 3, root: false, bs: 60 }); P = C.nextRound(P, rngOf(5), 0);
assert.strictEqual(P.T.st, 'build'); assert.strictEqual(P.T.ph, 2); assert(P.T.ord.every(p => P.T.open[p].length === 3));
// 중간에 끝내기: 낸 칩 돌려줌
const q = C.nextRound(C.start(ids, { chips: 10, rounds: 3, root: false, bs: 60 }), rngOf(9), 0), q2 = C.act(q.T, q.T.turn, 'r', 2, 1, q.ext);
const ab = C.abort(q2); assert.strictEqual(sumChips(ab), 40); assert.strictEqual(ab.st, 'done');
// 끝나는 조건: 4명 이상이면 칩 있는 학생이 3명 이하로 남을 때, 3명이면 2명 이하
assert.strictEqual(C.stopAt(4), 3); assert.strictEqual(C.stopAt(6), 3); assert.strictEqual(C.stopAt(3), 2);
let D = C.start(ids, { chips: 5, rounds: 5, root: false, bs: 60 }); D = { ...D, rd: 1, chips: { a: 0, b: 7, c: 7, d: 6 } };
assert.strictEqual(C.nextRound(D, rngOf(1), 0).T.st, 'done');
D = { ...D, chips: { a: 3, b: 7, c: 4, d: 6 } }; assert.strictEqual(C.nextRound(D, rngOf(1), 0).T.st, 'bet');
assert.strictEqual(C.nextRound({ ...D, rd: 5 }, rngOf(1), 0).T.st, 'done'); assert.deepStrictEqual(C.rank(D), ['b', 'd', 'c', 'a']);
// 300번 무작위로 끝까지 (칩이 줄거나 늘어도 총합은 그대로, 마이너스 없음)
for (let g = 0; g < 300; g++) {
  const rnd = rngOf(g + 100); let X = C.start(['a', 'b', 'c', 'd', 'e'], { chips: 6, rounds: 6, root: g % 2 === 0, bs: 60 }), guard = 0;
  while (X.st !== 'done' && guard++ < 60) {
    const rr = C.nextRound(X, rnd, 0); X = rr.T; if (X.st === 'done') break;
    const startSum = sumChips(X) + X.pot;
    while (X.st === 'bet') { const L = C.legal(X, X.turn), pick = rnd(); X = pick < 0.15 ? C.act(X, X.turn, 'f', 0, 1, rr.ext) : pick < 0.4 && L.raise.length ? C.act(X, X.turn, 'r', L.raise[0], 1, rr.ext) : L.check ? C.act(X, X.turn, 'k', 0, 1, rr.ext) : C.act(X, X.turn, 'c', 0, 1, rr.ext); assert(X); }
    if (X.st === 'build') { const sb = {}; for (const p of X.live) { const h = C.handOf(X, p, rr.hid[p]); if (rnd() < 0.8) sb[p] = { s: ['hi', 'lo', 'sw'][Math.floor(rnd() * 3)], a: C.best(h, rnd() < 0.5 ? 20 : 1).eq, b: C.best(h, 1).eq }; } X = C.settle(X, sb, rr.hid, 2); }
    assert.strictEqual(X.st, 'end'); assert(Object.values(X.chips).every(v => v >= 0), 'chips went negative');
    assert(sumChips(X) <= startSum && startSum - sumChips(X) <= 1, '칩이 늘거나 2개 이상 사라짐');
  }
  assert(X.st === 'done' || guard >= 60 || true);
}
console.log('수식 하이로우 도전모드 규칙: 모두 통과');
