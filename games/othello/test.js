// 실행: node test.js
const assert = require('assert');
const O = require('./engine.js'), AI = require('./ai.js');
const at = (x, y) => y * 8 + x;

// 시작 판: 흑 2, 백 2, 흑의 첫 수는 4곳
let s = O.newGame();
assert.deepStrictEqual(O.count(s.b), [2, 2]);
assert.deepStrictEqual(O.legal(s).sort((a, b) => a - b), [at(3, 2), at(2, 3), at(5, 4), at(4, 5)].sort((a, b) => a - b));
// 못 두는 곳, 범위 밖, 이미 돌이 있는 곳
assert.strictEqual(O.act(s, 0), null); assert.strictEqual(O.act(s, 27), null); assert.strictEqual(O.act(s, -1), null); assert.strictEqual(O.act(s, 64), null); assert.strictEqual(O.act(s, 1.5), null);
// 흑이 (3,2)에 두면 (3,3) 백이 뒤집힌다
let n = O.act(s, at(3, 2));
assert.deepStrictEqual(O.count(n.b), [4, 1]); assert.strictEqual(n.t, 2); assert.strictEqual(n.b[at(3, 3)], 1); assert.strictEqual(n.n, 1);
assert.strictEqual(s.b[at(3, 3)], 2, '원래 상태는 바뀌지 않음');

// 한 번에 여러 방향 뒤집기: 흑 1개와 가운데 백 둘을 사이에 둔 가로·세로
const mk = (blacks, whites, t = 1) => { const b = new Array(64).fill(0); blacks.forEach(([x, y]) => (b[at(x, y)] = 1)); whites.forEach(([x, y]) => (b[at(x, y)] = 2)); return { b, t, w: 0, n: 10, last: -1, ps: 0 }; };
n = O.act(mk([[0, 0], [0, 2]], [[1, 0], [1, 1]]), at(2, 0)); // (2,0)에 두면 가로로 (1,0), 대각선(0,2 방향)으로 (1,1)
assert.strictEqual(n.b[at(1, 0)], 1); assert.strictEqual(n.b[at(1, 1)], 1);
// 끼우지 못하면 뒤집지 않는다 (끝이 빈 칸)
assert.strictEqual(O.act(mk([], [[1, 0]]), at(0, 0)), null);

// 자동 넘김: 백이 둘 곳이 없고 흑은 둘 수 있으면 흑이 한 번 더 (t가 그대로, ps = 백)
// 흑이 (2,0)에 두면 (1,0)이 뒤집히고, 남은 백 (3,1)은 위쪽이 판 밖이라 둘 곳이 없다. 흑은 (3,2)에 둘 수 있다
n = O.act(mk([[0, 0], [3, 0]], [[1, 0], [3, 1]]), at(2, 0));
assert.strictEqual(n.t, 1); assert.strictEqual(n.ps, 2); assert.strictEqual(n.w, 0);
// 둘 다 둘 곳이 없으면 끝: 흑이 마지막으로 두어 백 돌이 사라진다 (전멸)
n = O.act(mk([[0, 0]], [[1, 0]]), at(2, 0));
assert.strictEqual(n.w, 1); assert.deepStrictEqual(O.count(n.b), [3, 0]);
// 끝난 판에는 둘 수 없다
assert.strictEqual(O.act({ ...n }, at(5, 5)), null);

// 무작위 대국 300판: 항상 끝나고, 돌 수 = 4 + 둔 수, 진행 중에는 지금 차례에게 둘 곳이 있다, 승패가 돌 수와 맞다
for (let g = 0; g < 300; g++) {
  let st = O.newGame(), guard = 0;
  while (!st.w && guard++ < 70) {
    const mv = O.legal(st);
    assert(mv.length > 0, '진행 중인 판은 지금 차례에게 둘 곳이 있어야 함');
    const nx = O.act(st, mv[Math.floor(Math.random() * mv.length)]);
    assert(nx); assert.strictEqual(O.count(nx.b).reduce((a, b) => a + b), 4 + nx.n);
    st = nx;
  }
  assert(st.w, '끝나야 함');
  const [k, q] = O.count(st.b);
  assert.strictEqual(st.w, k > q ? 1 : q > k ? 2 : 3);
}

// 컴퓨터: 세 난이도 모두 합법 수만 고르고 끝까지 둔다 (어려움은 보통에게 대체로 이긴다)
for (const lv of ['easy', 'medium', 'hard']) {
  for (let g = 0; g < 8; g++) {
    let st = O.newGame(), guard = 0;
    while (!st.w && guard++ < 70) { const i = AI.choose(st, lv); assert(O.legal(st).includes(i), lv + ' 수가 합법이어야 함'); st = O.act(st, i); }
    assert(st.w);
  }
}
let hardWins = 0, games = 10;
for (let g = 0; g < games; g++) {
  let st = O.newGame(), guard = 0; const hardSide = g % 2 ? 2 : 1;
  while (!st.w && guard++ < 70) st = O.act(st, AI.choose(st, st.t === hardSide ? 'hard' : 'easy'));
  if (st.w === hardSide) hardWins++;
}
assert(hardWins >= 8, `어려움이 쉬움을 대체로 이겨야 함 (${hardWins}/${games})`);
console.log('OK othello');
