// 실행: node test.js
const assert = require('assert');
const G = require('./engine.js');
const AI = require('./ai.js');
const N = G.N, at = (x, y) => y * N + x;

// 두 사람이 번갈아 두는 수열로 게임을 만든다
function play(moves) {
  let s = G.newGame();
  for (const [x, y] of moves) { s = G.act(s, at(x, y)); assert(s, `불법: ${x},${y}`); }
  return s;
}
// 선공 줄(a)과 후공 돌(far)을 번갈아 둔다. 후공은 멀리 흩어 놓아 방해하지 않는다.
const far = [[14, 14], [14, 12], [14, 10], [14, 8], [14, 6], [14, 4]];
const withFar = a => a.flatMap((m, i) => (i < a.length - 1 ? [m, far[i]] : [m]));

// 4방향 5목 = 선공 승리
for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
  const line = Array.from({ length: 5 }, (_, k) => [3 + dx * k + (dy < 0 ? 0 : 0), 3 + (dy < 0 ? 4 - k : dy * k)]);
  const s = play(withFar(line));
  assert.strictEqual(s.w, 1, `방향 ${dx},${dy}`);
}
// 4개까지는 아직 진행
assert.strictEqual(play(withFar([[3, 3], [4, 3], [5, 3], [6, 3]])).w, 0);
// 6개 이상도 승리 (4개 + 4개 사이를 채워 6개)
assert.strictEqual(play(withFar([[3, 3], [4, 3], [5, 3], [7, 3], [8, 3], [9, 3], [6, 3]])).w, 1);
// 중간에 상대 돌이 끼면 5개로 이어져 보여도 승리가 아니다
let s = play([[3, 3], [5, 3], [4, 3], [14, 14], [6, 3], [14, 12], [7, 3]]); // 선공 3,4,6,7 + 후공 5 가 한 줄
assert.strictEqual(s.w, 0, '섞인 줄은 승리 아님');
// 후공도 이긴다
s = play([[0, 0], [3, 3], [14, 0], [4, 3], [0, 14], [5, 3], [14, 14], [6, 3], [7, 0], [7, 3]]);
assert.strictEqual(s.w, 2);
// 불법 수
let g = G.newGame();
assert.strictEqual(G.act(g, -1), null);
assert.strictEqual(G.act(g, N * N), null);
assert.strictEqual(G.act(g, 1.5), null);
assert.strictEqual(G.act(g, '3'), null);
g = G.act(g, 5);
assert.strictEqual(G.act(g, 5), null, '이미 돌이 있는 자리');
assert.strictEqual(G.act(s, at(0, 5)), null, '끝난 게임에는 둘 수 없음');
// 무승부: 마지막 한 칸을 두는 순간 판이 찬다
g = { ...G.newGame(), n: N * N - 1 };
assert.strictEqual(G.act(g, 0).w, 3);
// 이긴 줄 찾기
s = play(withFar([[3, 3], [4, 3], [5, 3], [6, 3], [7, 3]]));
assert.deepStrictEqual(G.winLine(s).sort((a, b) => a - b), [3, 4, 5, 6, 7].map(x => at(x, 3)));

// AI: 이길 수 있으면 이긴다
let t = G.newGame();
for (const m of [[3, 7], [0, 0], [4, 7], [0, 14], [5, 7], [14, 0], [6, 7], [14, 14]]) t = G.act(t, at(...m));
assert.strictEqual(t.t, 1);
assert.strictEqual(G.act(t, AI.choose(t, 'hard')).w, 1, 'AI가 4개를 5개로 완성해야 함');
// AI: 상대의 열린 4개를 막는다 (양끝 중 하나)
t = G.newGame();
for (const m of [[0, 0], [5, 7], [0, 14], [6, 7], [14, 0], [7, 7], [14, 14], [8, 7], [0, 7]]) t = G.act(t, at(...m));
// 이제 후공 차례? 선공이 5번째 수를 둔 뒤라 후공(2) 차례가 아니라 선공 차례다 → 선공(AI)이 상대 4개를 막아야 함
assert.strictEqual(t.t, 2);
t = G.act(t, at(14, 7)); // 후공이 엉뚱한 곳 → 선공 차례, 후공 줄은 5..8
const blk = AI.choose(t, 'hard');
assert([at(4, 7), at(9, 7)].includes(blk), '막아야 함: ' + (blk % N) + ',' + ((blk / N) | 0));

// AI끼리 끝까지 (크래시와 불법 수가 없어야 함)
for (const [a, b] of [['easy', 'easy'], ['medium', 'hard'], ['hard', 'hard']]) {
  let x = G.newGame(), k = 0;
  while (!x.w && k++ < 300) x = G.act(x, AI.choose(x, x.t === 1 ? a : b));
  assert(x.w, `${a} vs ${b} 끝나야 함`);
}
console.log('OK');
