// 실행: node test.js
const assert = require('assert');
const A = require('./engine.js');
const rng = (() => { let s = 777; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();

// ── 줄(빙고) ──
assert.strictEqual(A.lines(4).length, 10); assert.strictEqual(A.lines(3).length, 8);
assert(A.hasLine([1, 2, 3, 4], 4) && A.hasLine([2, 6, 10, 14], 4) && A.hasLine([1, 6, 11, 16], 4) && A.hasLine([4, 7, 10, 13], 4));
assert(!A.hasLine([1, 2, 3, 5, 6, 7], 4) && !A.hasLine([1, 2, 3], 4));
assert(A.hasLine([1, 5, 9], 3) && A.hasLine([3, 5, 7], 3) && !A.hasLine([1, 2, 4, 5], 3));

// ── 동점 ──
const R = A.resolve;
assert.deepStrictEqual(R({ A: 5, B: 9, C: 3 }), { w: 'B', b: 9 });
assert.deepStrictEqual(R({ A: 9, B: 9, C: 3 }), { w: 'C', b: 3 }, '최고가 동점이면 다음으로 높은 팀');
assert.deepStrictEqual(R({ A: 9, B: 9, C: 3, D: 3 }), { w: null, b: null }, '다음 팀도 동점이면 주인 없음');
assert.deepStrictEqual(R({ A: 0, B: 0, C: 0 }), { w: null, b: null }, '모두 같으면 주인 없음');
assert.deepStrictEqual(R({ A: 9, B: 9, C: 0 }), { w: 'C', b: 0 }, '0점 팀이 다음 순위라면 얻음');
assert.deepStrictEqual(R({ A: 4, B: 0 }), { w: 'A', b: 4 });
assert.deepStrictEqual(R({ A: 9, B: 9, C: 3, D: 1 }).w, 'C');

// ── 정산 ──
const teams = ['A', 'B', 'C'];
let { S, pts } = A.newState(teams, { pts: 100, n: 4, ord: 'seq' }, rng);
assert.deepStrictEqual(S.ord, Array.from({ length: 16 }, (_, i) => i + 1));
assert.strictEqual(A.landOf(S), 1);
let r1 = A.settle(S, pts, { A: 30, B: 10, C: 999 }); // C는 남은 포인트(100)로 줄어듦
assert.strictEqual(r1.used.C, 100); assert.strictEqual(r1.S.owner[1], 'C'); assert.deepStrictEqual(r1.pts, { A: 70, B: 90, C: 0 }, '못 얻어도 포인트는 사라짐');
assert.strictEqual(r1.S.st, 'reveal'); assert.strictEqual(S.st, 'bid', '원본은 그대로');
assert.strictEqual(A.settle(r1.S, r1.pts, {}), null, '공개 중에는 정산 불가');
let S2 = A.next(r1.S); assert.strictEqual(S2.r, 1); assert.strictEqual(S2.st, 'bid');
let r2 = A.settle(S2, r1.pts, { A: 5, B: 5, C: 0 }); // 최고 동점 → C(0점)가 얻음
assert.strictEqual(r2.S.owner[2], 'C'); assert.deepStrictEqual(r2.pts, { A: 65, B: 85, C: 0 });
let r3 = A.settle(A.next(r2.S), r2.pts, { A: 0, B: 0, C: 0 }); assert.strictEqual(r3.S.owner[3], undefined, '모두 0점이면 주인 없음'); assert.strictEqual(r3.S.hist[2].w, null);
assert.strictEqual(A.settle(S, pts, { A: -5, B: 'x', C: 1.9 }).used.C, 1, '음수·글자는 0, 소수는 내림');

// ── 빙고 즉시 승리 ──
let B = A.newState(['A', 'B'], { pts: 100, n: 4, ord: 'seq' }, rng); let bs = B.S, bp = B.pts;
for (let i = 0; i < 4; i++) { const r = A.settle(bs, bp, { A: 5, B: 1 }); bs = r.S; bp = r.pts; if (i < 3) { assert.strictEqual(bs.st, 'reveal'); bs = A.next(bs); } }
assert.strictEqual(bs.st, 'end'); assert.deepStrictEqual(bs.res.win, ['A']); assert(bs.res.bingo, '1~4번 땅이 한 줄');

// ── 마지막 땅은 남은 포인트를 전부 씀, 끝나면 땅 수 → 남은 포인트 ──
let E = A.newState(['A', 'B'], { pts: 100, n: 3, ord: 'seq' }, rng); let es = E.S, ep = E.pts;
const pattern = ['A', 'B', 'B', 'A', 'A', 'B', 'B', 'A']; // 빙고 없이 8칸 분배
pattern.forEach(w => { const r = A.settle(es, ep, { A: w === 'A' ? 3 : 1, B: w === 'B' ? 3 : 1 }); es = r.S; ep = r.pts; assert.strictEqual(es.st, 'reveal', '아직 안 끝남'); es = A.next(es); });
assert(A.isLast(es)); const last = A.settle(es, ep, { A: 0, B: 0 }); assert.strictEqual(last.used.A, ep.A); assert.strictEqual(last.used.B, ep.B);
assert.strictEqual(last.S.st, 'end'); assert.strictEqual(last.pts.A, 0); assert.strictEqual(last.pts.B, 0);
assert.strictEqual(last.S.hist[8].w, null, '마지막 땅: 둘 다 같은 포인트면 주인 없음(동점)');
assert(Array.isArray(last.S.res.win) && last.S.res.win.length >= 1);
// finish: 땅 같으면 남은 포인트
const fs = { teams: ['A', 'B', 'C'], owner: { 1: 'A', 2: 'B', 3: 'C' } };
assert.deepStrictEqual(A.finish(fs, { A: 5, B: 9, C: 2 }).win, ['B']); assert.deepStrictEqual(A.finish(fs, { A: 9, B: 9, C: 2 }).win, ['A', 'B']);
assert.deepStrictEqual(A.finish({ teams: ['A', 'B'], owner: { 1: 'A', 2: 'A', 3: 'B' } }, { A: 0, B: 99 }).win, ['A'], '땅이 더 많으면 포인트가 적어도 승');

// ── 무작위 전체 판: 몇 팀이든 반드시 끝나고, 포인트가 음수가 되지 않는다 ──
for (let g = 0; g < 2000; g++) {
  const K = 2 + Math.floor(rng() * 7), tn = A.teamNames(K), n = rng() < .7 ? 4 : 3, start = [50, 100, 150, 200][Math.floor(rng() * 4)];
  let { S: s, pts: p } = A.newState(tn, { pts: start, n, ord: rng() < .5 ? 'rand' : 'seq' }, rng), steps = 0;
  assert.deepStrictEqual([...s.ord].sort((a, b) => a - b), Array.from({ length: n * n }, (_, i) => i + 1));
  while (s.st !== 'end') {
    assert(++steps <= n * n + 1, '끝나지 않는 판');
    const bids = {}; tn.forEach(t => { bids[t] = Math.floor(rng() * (p[t] + 3)); });
    const r = A.settle(s, p, bids); assert(r); s = r.S; p = r.pts;
    tn.forEach(t => assert(p[t] >= 0 && Number.isInteger(p[t])));
    assert.strictEqual(s.hist.length, steps);
    if (s.st === 'reveal') s = A.next(s);
  }
  assert(s.res.win.length >= 1 && s.res.win.every(t => tn.includes(t)));
  assert(Object.keys(s.owner).length <= n * n);
}
console.log('OK engine');
