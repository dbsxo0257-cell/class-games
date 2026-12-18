const assert = require('assert'), C = require('./chal-engine.js');
const rngOf = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
// 문제: 무게는 서로 다른 1~20, 힌트 색 0~4, 풀 수 있는 문제만
for (let n = 2; n <= 4; n++) for (let i = 0; i < 30; i++) {
  const { w, hint } = C.gen(n, rngOf(i * 7 + n));
  assert.strictEqual(new Set(w).size, 5); assert(w.every(v => v >= 1 && v <= 20)); assert(hint >= 0 && hint <= 4); assert(C.solvable(w, 2 * n));
}
assert(!C.solvable([1, 2, 3, 4, 5], 0));
// 시작: 인당 10개, 첫 차례 0번
let S = C.start(3, 1);
assert.deepStrictEqual(S.left, [[2, 2, 2, 2, 2], [2, 2, 2, 2, 2], [2, 2, 2, 2, 2]]); assert.strictEqual(S.turn, 0);
const w = [3, 6, 4, 9, 7];
// 올리기: 다른 사람 차례·없는 광물·잘못된 칸은 거절
assert.strictEqual(C.place(S, w, 1, 0, 0).err, 'turn');
assert.strictEqual(C.place(S, w, 0, 4, 0).err, 'none'); assert.strictEqual(C.place(S, w, 0, 0, 5).err, 'none');
// 빨강(3) 메인 왼쪽, 노랑(6) 메인 오른쪽 → 오른쪽이 무거움(1), 보조는 비어 있음(null)
let r = C.place(S, w, 0, 0, 0); S = r.S; assert.deepStrictEqual(S.tilt, [-1, null]);
r = C.place(S, w, 0, 1, 1); S = r.S; assert.deepStrictEqual(S.tilt, [1, null]); assert.strictEqual(S.done, 2); assert.strictEqual(S.left[0][0], 1);
// 메인 양쪽 구성이 같아지면 거절 (빨강+노랑 vs 빨강+노랑)
S = C.place(S, w, 0, 0, 1).S; // 왼쪽 빨,노 / 오른쪽 노
assert.strictEqual(C.place(S, w, 0, 1, 0).err, 'same'); // 오른쪽에 빨강을 더하면 같은 구성
assert.strictEqual(C.place(S, w, 0, 3, 0).err, undefined); // 보조 저울은 상관없음
// 2개 미만이면 차례를 못 마친다. 올린 뒤에는 다음 사람에게 넘어간다
let T = C.start(2, 0); assert.strictEqual(C.endTurn(T, 0), null);
T = C.place(T, w, 0, 2, 0).S; assert.strictEqual(C.endTurn(T, 0), null); T = C.place(T, w, 0, 3, 1).S;
assert.strictEqual(C.endTurn(T, 1), null); T = C.endTurn(T, 0); assert.strictEqual(T.turn, 1); assert.strictEqual(T.done, 0);
// 메인 균형 + 제출: 6 = 3 + 3 (빨강 2개 vs 노랑 1개)
let U = C.start(2, 0); const bal = [[0, 1], [1, 0], [0, 0], [1, 1]]; // (슬롯, 색): 빨 → 왼쪽, 노 → 오른쪽 ...
U = C.place(U, w, 0, 0, 0).S; U = C.place(U, w, 0, 0, 0).S; // 왼쪽 빨빨 = 6
assert.strictEqual(C.submit(U, w, 0, w), null); // 균형이 아니면 제출 못 함
U = C.place(U, w, 0, 1, 1).S; assert(C.mainBal(U)); // 오른쪽 노랑 = 6 → 균형
assert.strictEqual(C.submit(U, w, 1, w), null); // 남의 차례
const bad = C.submit(U, w, 0, [3, 6, 4, 9, 8]); assert.strictEqual(bad.wrong, 1); assert.strictEqual(bad.turn, 1); assert(!bad.over); assert(!('reveal' in bad));
const win = C.submit(U, w, 0, w); assert.strictEqual(win.over, 'win'); assert.deepStrictEqual(win.reveal, w);
// 3번 틀리면 실패 (정답이 공개됨)
let V = U; for (let i = 0; i < 2; i++) { V = C.submit(V, w, V.turn, [1, 2, 3, 4, 5]); if (V.turn !== 0) { V = { ...V, turn: 0, done: 2, tilt: [0, null] }; } }
V = C.submit({ ...V, turn: 0, done: 2, tilt: [0, null] }, w, 0, [1, 2, 3, 4, 5]); assert.strictEqual(V.over, 'fail'); assert.deepStrictEqual(V.reveal, w);
// 광물이 1개 이하인 사람은 차례를 건너뛰고, 모두 그러면 실패
let X = C.start(2, 0); X = { ...X, left: [[1, 0, 0, 0, 0], [1, 1, 0, 0, 0]] }; X = C.endTurn({ ...X, left: [[1, 0, 0, 0, 0], [1, 0, 0, 0, 0]], done: 2, turn: 1 }, 1); assert.strictEqual(X.over, 'fail');
let Y = C.start(2, 0); Y = C.endTurn({ ...Y, left: [[2, 0, 0, 0, 0], [1, 0, 0, 0, 0]], done: 2, turn: 0 }, 0); assert.strictEqual(Y.turn, 0); // 1번은 1개라 건너뜀
// 무작위로 끝까지: 항상 끝나고, 광물 수는 줄기만 한다
for (let g = 0; g < 200; g++) {
  const rnd = rngOf(g + 1), n = 2 + (g % 3), q = C.gen(n, rnd); let S2 = C.start(n, q.hint), steps = 0;
  while (!S2.over && steps++ < 400) {
    const p = S2.turn, before = C.left(S2, p);
    const k = [0, 1, 2, 3, 4].filter(c => S2.left[p][c])[Math.floor(rnd() * 5) % [0, 1, 2, 3, 4].filter(c => S2.left[p][c]).length], res = C.place(S2, q.w, p, Math.floor(rnd() * 4), k);
    if (res.S) { S2 = res.S; assert(C.left(S2, p) === before - 1); }
    if (S2.done >= 2) S2 = (C.mainBal(S2) && rnd() < 0.5 ? C.submit(S2, q.w, p, q.w.map(() => 1 + Math.floor(rnd() * 20))) : C.endTurn(S2, p)) || S2;
  }
  assert(S2.over, 'game ' + g + ' did not end');
}
console.log('양팔 저울 도전모드 규칙: 모두 통과');
