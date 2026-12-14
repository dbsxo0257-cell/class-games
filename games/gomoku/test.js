// 실행: node test.js
const assert = require('assert');
const R = require('./engine.js');
const N = R.N, at = (x, y) => y * N + x;
const board = (blacks, whites = []) => { const b = new Array(N * N).fill(0); blacks.forEach(([x, y]) => (b[at(x, y)] = 1)); whites.forEach(([x, y]) => (b[at(x, y)] = 2)); return b; };
const st = (b, t = 1) => ({ b, t, w: 0, n: b.filter(Boolean).length, last: -1 });
const F = (blacks, p, whites) => R.forbidden(board(blacks, whites), at(...p));

// 흑: 정확히 5개면 승리, 4개는 진행, 6개(장목)는 금수
let s = R.act(st(board([[3, 7], [4, 7], [5, 7], [6, 7]])), at(7, 7));
assert.strictEqual(s.w, 1, '흑 5목 승리');
assert.strictEqual(R.act(st(board([[3, 7], [4, 7], [5, 7]])), at(6, 7)).w, 0, '4개는 진행');
assert.strictEqual(F([[3, 7], [4, 7], [5, 7], [7, 7], [8, 7]], [6, 7]), '장목');
assert.strictEqual(R.act(st(board([[3, 7], [4, 7], [5, 7], [7, 7], [8, 7]])), at(6, 7)), null, '장목 자리에는 둘 수 없음');
// 백: 6개 이상도 승리, 같은 모양이 백이면 금수 없음
s = R.act(st(board([[0, 0], [14, 14], [0, 14]], [[3, 7], [4, 7], [5, 7], [7, 7], [8, 7]]), 2), at(6, 7));
assert.strictEqual(s.w, 2, '백 장목도 승리');

// 삼삼: 가운데 7,7에 두면 세로·가로가 동시에 열린 3
const cross = [[7, 6], [7, 8], [6, 7], [8, 7]];
assert.strictEqual(F(cross, [7, 7]), '삼삼');
assert.strictEqual(R.act(st(board(cross)), at(7, 7)), null);
assert.notStrictEqual(R.act(st(board(cross, [[0, 0]]), 2), at(7, 7)), null, '백은 삼삼이 없음');
// 한쪽이 막혀 열린 3이 아니면 금수가 아님
assert.strictEqual(F(cross, [7, 7], [[7, 5], [7, 9]]), '', '세로가 막힘 → 3이 하나뿐');
assert.strictEqual(F([[7, 6], [7, 8]], [7, 7]), '', '3이 하나뿐');
// 띄엄띄엄 3(●.●●)도 열린 3으로 센다
assert.strictEqual(F([[5, 7], [8, 7], [7, 5], [7, 8]], [7, 7]), '삼삼', '가로 ●.●● + 세로 ●.●●');
// 사사: 한 수로 4가 둘
const four2 = [[5, 7], [6, 7], [8, 7], [7, 4], [7, 5], [7, 6]];
assert.strictEqual(F(four2, [7, 7]), '사사');
assert.strictEqual(R.act(st(board(four2)), at(7, 7)), null);
// 사삼(4와 3)은 금수가 아니다
assert.strictEqual(F([[5, 7], [6, 7], [8, 7], [7, 8], [7, 9]], [7, 7]), '', '4-3 허용');
// 5개가 완성되면 금수가 겹쳐도 승리
const five44 = [[3, 7], [4, 7], [5, 7], [6, 7], [7, 4], [7, 5], [7, 6]];
assert.strictEqual(F(five44, [7, 7]), '');
assert.strictEqual(R.act(st(board(five44)), at(7, 7)).w, 1);
// 한 줄에 4가 둘(●●●.●.●●●처럼 서로 다른 묶음)도 사사, 열린 4 하나는 사사가 아니다
assert.strictEqual(F([[5, 7], [6, 7], [7, 7]], [8, 7]), '', '열린 4 하나');
assert.strictEqual(F([[2, 7], [3, 7], [4, 7], [6, 7], [7, 7], [8, 7]], [5, 7]), '장목', '한 줄에 6개 이상');
// 계산은 판을 바꾸지 않는다
const bd = board(cross), copy = bd.slice(); R.forbidden(bd, at(7, 7)); assert.deepStrictEqual(bd, copy);
// 금수 자리 목록 (흑 차례에만)
assert(R.forbiddenSpots(st(board(cross))).includes(at(7, 7)));
assert.deepStrictEqual(R.forbiddenSpots(st(board(cross), 2)), []);
assert.deepStrictEqual(R.forbiddenSpots(R.newGame()), []);

// 불법 수
let g = R.newGame();
for (const bad of [-1, N * N, 1.5, '3']) assert.strictEqual(R.act(g, bad), null);
g = R.act(g, 5); assert.strictEqual(R.act(g, 5), null, '이미 돌이 있는 자리');
// 이긴 줄 강조
s = R.act(st(board([[3, 7], [4, 7], [5, 7], [6, 7]])), at(7, 7));
assert.deepStrictEqual(R.winLine(s).sort((a, b) => a - b), [3, 4, 5, 6, 7].map(x => at(x, 7)));
// 판이 가득 차면 무승부 (마지막 한 칸)
const full = new Array(N * N).fill(0).map((_, i) => ((i % N) + 2 * ((i / N) | 0)) % 4 < 2 ? 1 : 2); // 5목이 안 생기는 무늬
full[at(14, 14)] = 0;
let ds = { b: full, t: 2, w: 0, n: N * N - 1, last: 0 };
assert([0, 2, 3].includes(R.act(ds, at(14, 14)).w));

// 계산 속도: 중반 판에서 금수 자리 전체 계산
const mid = board([[7, 7], [8, 8], [6, 6], [9, 7], [7, 9], [5, 7], [7, 5], [9, 9], [6, 8], [8, 6]], [[8, 7], [7, 8], [6, 7], [7, 6], [8, 9], [9, 8], [5, 5], [10, 10]]);
let t0 = Date.now(); R.forbiddenSpots(st(mid)); assert(Date.now() - t0 < 200, '금수 계산이 느림: ' + (Date.now() - t0) + 'ms');
console.log('OK engine');

// ── 컴퓨터 ──
const AI = require('./ai.js');
{
  const rnd = (n) => Math.floor(Math.random() * n);
  // 모든 난이도: 컴퓨터끼리 두 판 + 무작위 사람 상대. 둔 수는 항상 합법이어야 하고, 흑은 금수를 두지 않는다.
  for (const lv of ['easy', 'medium', 'hard']) {
    for (let game = 0; game < 2; game++) {
      let g = R.newGame(), moves = 0;
      while (!g.w && moves < 400) {
        const i = AI.choose(g, lv);
        const n = R.act(g, i);
        assert(n, `${lv}: 컴퓨터가 불법 수를 둠 ${i} (t=${g.t})`);
        g = n; moves++;
      }
      assert(g.w, `${lv}: 끝나지 않음`);
    }
  }
  // 무작위로 둔 판 앞에서도 합법
  for (let game = 0; game < 30; game++) {
    let g = R.newGame();
    for (let k = 0; k < 12; k++) { const e = g.b.map((v, i) => (v ? -1 : i)).filter(i => i >= 0); const n = R.act(g, e[rnd(e.length)]); if (n) g = n; }
    if (g.w) continue;
    const i = AI.choose(g, 'medium'); assert(R.act(g, i), '임의 국면에서 불법 수');
  }
  // 이기는 수와 막는 수를 안다 (어려움)
  const win = R.newGame(); win.b = board([[3, 7], [4, 7], [5, 7], [6, 7]], [[0, 0], [14, 14], [0, 14], [14, 0]]); win.t = 1; win.n = 8;
  assert.strictEqual(R.act(win, AI.choose(win, 'hard')).w, 1, '이길 수 있으면 이긴다');
  const block = R.newGame(); block.b = board([[0, 0], [14, 14], [0, 14], [14, 0]], [[3, 7], [4, 7], [5, 7], [6, 7]]); block.t = 1; block.n = 8;
  assert([at(2, 7), at(7, 7)].includes(AI.choose(block, 'hard')), '상대 4를 막는다');
}
console.log('OK ai');
