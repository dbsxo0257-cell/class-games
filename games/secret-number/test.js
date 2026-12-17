// 실행: node test.js
const assert = require('assert');
const S = require('./engine.js');
const rng = (() => { let s = 7; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();

// ── 티켓 결과 ──
assert.strictEqual(S.clue('sum', 10, 27), '합은 37');
assert.strictEqual(S.clue('sum', 3, 5), '합은 3~20 사이');
assert.strictEqual(S.clue('sum', 19, 1), '합은 3~20 사이', '합이 20이면 구간');
assert.strictEqual(S.clue('sum', 20, 1), '합은 21', '합이 21이면 구간이 아님');
assert.strictEqual(S.clue('sum', 95, 90), '합은 180~199 사이');
assert.strictEqual(S.clue('sum', 90, 90), '합은 180~199 사이');
assert.strictEqual(S.clue('sum', 89, 90), '합은 179');
assert.strictEqual(S.clue('prod', 7, 13), '곱의 일의 자리는 1');
assert.strictEqual(S.clue('div', 7, 50), '큰 수 ÷ 작은 수의 몫은 7');
assert.strictEqual(S.clue('div', 50, 7), '큰 수 ÷ 작은 수의 몫은 7', '순서와 상관없음');
assert.strictEqual(S.zerosBetween(5, 25), 2);
assert.strictEqual(S.zerosBetween(99, 101), 2, '100의 0 두 개');
assert.strictEqual(S.zerosBetween(10, 20), 0, '두 번호 자체는 세지 않음');
assert.strictEqual(S.zerosBetween(25, 5), 2, '순서와 상관없음');

// ── 번호 배정 ──
for (let n = 4; n <= 30; n++) {
  const ids = Array.from({ length: n }, (_, i) => 'p' + i), sec = S.assign(ids, rng);
  assert.strictEqual(new Set(Object.values(sec)).size, n, '서로 다른 번호');
  assert(Object.values(sec).every(v => v >= 1 && v <= 100));
}

// ── 콘택트·티켓 ──
const ids = ['a', 'b', 'c', 'd'], sec = { a: 10, b: 27, c: 50, d: 7 };
let st = S.newState(ids, 1000);
assert.strictEqual(st.ts, 1000); assert.strictEqual(st.tl, undefined, '제한 시간 없음'); assert.deepStrictEqual(st.tk.a, [1, 1, 1, 1]);
const s1 = S.contact(st, sec, 'a', 'b', 'sum');
assert(s1 && s1.board[0].x === '합은 37' && s1.tk.a[0] === 0 && s1.tk.b[0] === 0 && s1.tk.c[0] === 1);
assert.strictEqual(st.tk.a[0], 1, '원래 상태는 바뀌지 않음');
assert.strictEqual(S.contact(s1, sec, 'a', 'c', 'sum'), null, '더하기 티켓을 이미 씀');
assert(S.contact(s1, sec, 'a', 'c', 'prod'), '다른 종류는 가능');
assert.strictEqual(S.contact(st, sec, 'a', 'a', 'sum'), null, '같은 학생끼리는 안 됨');
assert.strictEqual(S.contact(st, sec, 'a', 'x', 'sum'), null, '없는 학생');
assert.strictEqual(S.contact(st, sec, 'a', 'b', 'plus'), null, '없는 티켓');
const s2 = S.more(s1);
assert.strictEqual(s2.sets, 2); assert.deepStrictEqual(s2.tk.a, [1, 2, 2, 2]); assert.deepStrictEqual(s2.tk.c, [2, 2, 2, 2]);
assert(S.contact(s2, sec, 'a', 'c', 'sum'), '더 받으면 다시 쓸 수 있음');
assert.strictEqual(S.contact({ ...s1, st: 'end' }, sec, 'a', 'c', 'prod'), null, '끝난 뒤에는 안 됨');
assert.strictEqual(S.more({ ...st, st: 'end' }), null);

// ── 채점 ──
const right = { a: 10, b: 27, c: 50, d: 7 };
let g = S.grade(sec, { a: right, b: right, c: right, d: right }, ids);
assert(g.success && g.perfect.length === 4 && g.submitted === 4);
g = S.grade(sec, { a: right, b: { ...right, d: 8 }, c: right }, ids);
assert(!g.success && g.per.b.ok === 3 && !g.per.d.done && g.submitted === 3 && g.perfect.length === 2);
assert.strictEqual(S.grade(sec, { a: { a: '10', b: '27', c: '50', d: '7' } }, ids).per.a.ok, 4, '문자로 낸 번호도 비교');
assert(!S.grade({}, {}, []).success, '학생이 없으면 성공이 아님');

console.log('시크릿 넘버 규칙: 모두 통과');
