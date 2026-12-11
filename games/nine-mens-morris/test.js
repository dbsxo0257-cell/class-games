// 실행: node test.js  (실패하면 예외로 멈춘다)
const assert = require('assert');
const M = require('./engine.js');
const AI = require('./ai.js');

// 판 구조
assert.strictEqual(M.MILLS.length, 16);
assert.strictEqual(M.ADJ.reduce((n, a) => n + a.length, 0) / 2, 32); // 선 32개
M.ADJ.forEach((a, i) => a.forEach(j => assert(M.ADJ[j].includes(i), '인접은 양방향')));

const mk = (b, o = {}) => ({ b, pl: [0, 0, 0], t: 1, rm: false, w: 0, q: 0, ...o });
const bd = (m) => { const b = new Array(24).fill(0); for (const [p, l] of Object.entries(m)) l.forEach(i => (b[i] = +p)); return b; };

// 배치: 밀을 만들면 같은 사람이 제거해야 한다
let s = mk(bd({ 1: [0, 1], 2: [9, 10] }), { pl: [0, 5, 5] });
s = M.act(s, { t: 'place', to: 2 });
assert(s.rm && s.t === 1, '밀 → 제거 대기');
assert.strictEqual(M.act(s, { t: 'remove', at: 5 }), null, '없는 말은 제거 불가');
s = M.act(s, { t: 'remove', at: 9 });
assert(!s.rm && s.t === 2 && s.b[9] === 0);

// 밀 보호: 밀 밖의 말이 있으면 밀 속 말은 못 뗀다
s = mk(bd({ 1: [0, 1, 2, 3], 2: [16, 17, 18, 20] }), { rm: true });
assert.deepStrictEqual(M.legalActions(s).map(a => a.at), [16, 17, 18, 20].filter(i => !M.inMill(s.b, i)));
// 전부 밀이면 아무거나
s = mk(bd({ 1: [0, 1, 2], 2: [16, 17, 18] }), { rm: true });
assert.strictEqual(M.legalActions(s).length, 3);

// 이동은 인접한 빈 칸만, 말이 3개면 비행
s = mk(bd({ 1: [0, 5, 6, 7], 2: [8, 9, 10, 11] }), {});
assert(M.legalActions(s).every(a => M.ADJ[a.from].includes(a.to)));
s = mk(bd({ 1: [0, 5, 6], 2: [8, 9, 10, 11] }), {});
assert.strictEqual(M.legalActions(s).length, 3 * (24 - 7), '3개면 빈 칸 어디든');

// 승리: 상대 말이 2개로 줄면
s = mk(bd({ 1: [0, 1, 3], 2: [16, 17, 18] }), {});
s = M.act(s, { t: 'move', from: 3, to: 2 });
s = M.act(s, { t: 'remove', at: 16 });
assert.strictEqual(s.w, 1, '상대 말 2개 → 승리');
// 승리: 상대(바깥 모서리 4개)가 1·3·5·7에 막혀 못 움직이면
s = mk(bd({ 2: [0, 2, 4, 6], 1: [1, 3, 5, 7, 9] }), {});
s = M.act(s, { t: 'move', from: 9, to: 10 });
assert.strictEqual(s.w, 1, '상대가 막힘 → 승리');

// 말 제거 후 말이 없을 때 (배치 중 상대 말 0개) 멈추지 않음
s = mk(bd({ 1: [0, 1] }), { pl: [0, 2, 2] });
s = M.act(s, { t: 'place', to: 2 });
assert(!s.rm && s.t === 2, '상대 말이 없으면 제거 단계 건너뜀');

// 불법 행동 거절
assert.strictEqual(M.act(M.newGame(), { t: 'move', from: 0, to: 1 }), null);
assert.strictEqual(M.act(M.newGame(), { t: 'place', to: 99 }), null);

// AI: 바로 밀을 만들 수 있으면 만들고 제거까지 한다
s = mk(bd({ 1: [0, 1], 2: [16, 17] }), { pl: [0, 3, 3] });
for (const lv of ['easy', 'medium', 'hard']) {
  const acts = AI.choose(s, lv);
  assert(acts, lv + ' 수를 돌려줘야 함');
  if (lv !== 'easy') assert(acts.length === 2 && acts[0].to === 2, lv + ': 밀 만들기 ' + JSON.stringify(acts));
}
// AI: 상대의 밀 완성을 막는다 (hard)
s = mk(bd({ 1: [0, 8], 2: [16, 17] }), { pl: [0, 4, 4], t: 1 });
assert.strictEqual(AI.choose(s, 'hard')[0].to, 18, '막기');

// AI끼리 끝까지 두기 (크래시·무한루프 없음) + 속도
function playout(l1, l2) {
  let g = M.newGame(), n = 0;
  while (!g.w && n++ < 400) {
    for (const a of AI.choose(g, g.t === 1 ? l1 : l2)) {
      const nx = M.act(g, a);
      assert(nx, '합법수만 둬야 함');
      g = nx;
    }
  }
  assert(g.w, '게임이 끝나야 함');
  return g.w;
}
let t0 = Date.now();
const r = [playout('easy', 'easy'), playout('medium', 'medium'), playout('medium', 'easy')];
console.log('playouts', r, Date.now() - t0, 'ms');

// hard 한 수당 최대 시간
t0 = Date.now();
let g = M.newGame(), worst = 0;
for (let i = 0; i < 24 && !g.w; i++) {
  const t = Date.now();
  for (const a of AI.choose(g, 'hard')) g = M.act(g, a);
  worst = Math.max(worst, Date.now() - t);
}
console.log('hard 최악 한 수', worst, 'ms');
console.log('OK');
