// 실행: node test.js  (혼자 버전과 함께하는 버전이 같은 shared/scale.js를 쓴다)
const assert = require('assert');
const S = require('../../shared/scale.js');

// 기본 규칙: 4가 왼쪽, 8이 오른쪽, 총 3개 → 4x2 = 8x1
const p = { kinds: [{ w: 4, side: 0 }, { w: 8, side: 1 }], n: 3 };
assert.deepStrictEqual(S.sums(p, [2, 1]), [8, 8]);
assert(S.solved(p, [2, 1]));
assert(!S.solved(p, [0, 0]), '아무것도 안 올리면 정답 아님');
assert(!S.solved(p, [1, 1]), '무게가 다르면 아님');
assert(!S.solved(p, [4, 2]), '총 개수가 n이 아니면 아님 (균형이어도)');

// 한 개씩 올리고 빼기
assert.deepStrictEqual(S.step(p, [0, 0], 0, 1), [1, 0]);
assert.strictEqual(S.step(p, [0, 0], 0, -1), null, '0개에서 더 못 뺌');
assert.strictEqual(S.step(p, [2, 1], 1, 1), null, '총 n개를 넘길 수 없음');
assert.strictEqual(S.step(p, [0, 0], 5, 1), null, '없는 종류');
assert.strictEqual(S.step(p, [0, 0], 0, 2), null, '한 번에 한 개만');
assert.strictEqual(S.step(p, [0, 0, 0], 0, 1), null, '상태 길이가 다르면 거부');
assert.deepStrictEqual(S.step(p, [0, 0], 0, 1), [1, 0]);
const c0 = [1, 1]; S.step(p, c0, 0, 1); assert.deepStrictEqual(c0, [1, 1], '원본은 바뀌지 않음');

// 문제 만들기: 모든 단계에서 정답이 있고 조건을 지킨다
const bounds = [null, [2, 2], [3, 4], [5, 6], [7, 8]];
for (let level = 1; level <= 4; level++) {
  const t0 = Date.now();
  for (let i = 0; i < 300; i++) {
    const { p, sol } = S.gen(level);
    const k = p.kinds.length;
    assert(k >= bounds[level][0] && k <= bounds[level][1], `level ${level} 종류 수 ${k}`);
    assert(new Set(p.kinds.map(x => x.w)).size === k, '무게는 서로 달라야 함');
    assert(p.kinds.every(x => Number.isInteger(x.w) && x.w >= 1 && x.w <= 20), '무게 1~20');
    assert(p.kinds.some(x => x.side === 0) && p.kinds.some(x => x.side === 1), '양쪽에 추가 있어야 함');
    assert(p.n >= 3 && S.total(sol) === p.n);
    assert(S.solved(p, sol), '만든 정답이 정답이어야 함');
    const f = S.solve(p);
    assert(f && S.solved(p, f), 'solve가 정답을 찾아야 함');
  }
  assert(Date.now() - t0 < 3000, `level ${level} 너무 느림`);
}
// 문제가 매번 같지 않다
assert(new Set(Array.from({ length: 40 }, () => JSON.stringify(S.gen(2).p))).size > 10);
// 정답이 있는 문제만 만들어졌으니, 잘못된 문제는 solve가 null
assert.strictEqual(S.solve({ kinds: [{ w: 3, side: 0 }, { w: 9, side: 1 }], n: 2 }), null);
console.log('OK');
