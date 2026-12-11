// 실행: node test.js
const assert = require('assert');
const C = require('../../shared/colorcode.js');

// 회전: 시계 방향 90도. [a b / c d] -> [c a / d b]
assert.deepStrictEqual(C.rot([1, 2, 3, 4], 1), [3, 1, 4, 2]);
assert.deepStrictEqual(C.rot([1, 2, 3, 4], 2), [4, 3, 2, 1]);
assert.deepStrictEqual(C.rot([1, 2, 3, 4], 4), [1, 2, 3, 4]);
assert.deepStrictEqual(C.rot([1, 2, 3, 4], -1), C.rot([1, 2, 3, 4], 3));

// 직접 만든 판: 카드를 돌려도 찾는다
const g = [[0, 1, 2], [3, 4, 0], [1, 2, 3]];
assert.deepStrictEqual(C.block(g, 0, 0), [0, 1, 3, 4]);
assert.deepStrictEqual(C.findAll(g, [0, 1, 3, 4]), [[0, 0]]);
assert.deepStrictEqual(C.findAll(g, C.rot([0, 1, 3, 4], 1)), [[0, 0]], '돌린 카드도 같은 위치');
assert.deepStrictEqual(C.findAll(g, [4, 0, 2, 3]), [[1, 1]]);
assert.deepStrictEqual(C.findAll(g, [9, 9, 9, 9]), []);

// 누른 칸을 판 안으로 당김
const p = { h: 3, w: 3, grid: g, card: [0, 1, 3, 4] };
assert.deepStrictEqual(C.clamp(p, 2, 2), [1, 1]);
assert.deepStrictEqual(C.clamp(p, 0, 0), [0, 0]);
assert(C.isCorrect(p, 0, 0));
assert(!C.isCorrect(p, 1, 1));
assert(!C.isCorrect(p, 2, 2), '밖으로 나가는 칸은 (1,1)로 판정되어 오답');
assert(C.isCorrect({ ...p, card: C.rot([0, 1, 3, 4], 3) }, 0, 0));

// 문제 만들기: 모든 단계에서 정답이 정확히 한 곳
for (let level = 1; level <= 4; level++) for (const rotate of [true, false]) {
  const t0 = Date.now();
  let rotated = 0;
  for (let i = 0; i < 300; i++) {
    const q = C.gen(level, { rotate });
    const L = C.LEVELS[level];
    assert(q.h === L.h && q.w === L.w && q.n === L.k && q.grid.length === L.h && q.grid[0].length === L.w);
    assert(q.grid.every(row => row.every(x => Number.isInteger(x) && x >= 0 && x < L.k)));
    const all = C.findAll(q.grid, q.card);
    assert.strictEqual(all.length, 1, `정답은 한 곳 (level ${level})`);
    assert(new Set(q.card).size >= 2);
    const [r, c] = C.answer(q);
    assert(C.isCorrect(q, r, c));
    if (!rotate) assert.deepStrictEqual(C.block(q.grid, r, c), q.card, '회전을 끄면 카드는 판과 같은 방향');
    else if (JSON.stringify(C.block(q.grid, r, c)) !== JSON.stringify(q.card)) rotated++;
    // 정답이 아닌 모든 칸은 오답
    for (let rr = 0; rr < q.h - 1; rr++) for (let cc = 0; cc < q.w - 1; cc++) if (rr !== r || cc !== c) assert(!C.isCorrect(q, rr, cc));
  }
  if (rotate) assert(rotated > 100, '회전된 카드가 충분히 나와야 함');
  assert(Date.now() - t0 < 4000, `level ${level} 너무 느림`);
}
console.log('OK');
