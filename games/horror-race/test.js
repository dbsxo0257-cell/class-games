// node test.js — 호러 레이스 규칙 검사 (글의 예시 + 무작위 판)
const H = require('./engine.js'), assert = require('assert');
const sum = a => a.reduce((x, y) => x + y, 0);
let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// 구역 정산: 글의 예시
const m = c => H.zoneMover(c);
assert.deepStrictEqual(m([5, 3, 0, 0, 1]), { ch: 0, second: false }, '1구역: 강시5 미라3 유령1 → 강시');
assert.deepStrictEqual(m([4, 4, 2, 0, 0]), { ch: 2, second: true }, '2구역: 강시4 미라4 드라큘라2 → 드라큘라');
assert.strictEqual(m([4, 4, 3, 3, 0]), null, '4구역: 강시4 미라4 드라큘라3 좀비3 → 아무도');
assert.strictEqual(m([0, 0, 0, 0, 0]), null, '빈 구역');
assert.strictEqual(m([3, 3, 3, 0, 0]), null, '셋이 같으면 아무도(두 번째는 0)');
assert.deepStrictEqual(m([2, 2, 1, 0, 0]), { ch: 2, second: true });
assert.deepStrictEqual(m([0, 0, 0, 1, 0]), { ch: 3, second: false });

// 다음 라운드 순서: 글의 예시 (가나다라마바사)
const mk = (ord, giv) => ({ ord, giv });
assert.deepStrictEqual(H.nextOrder(mk(['가', '나', '다', '라', '마', '바', '사'], '라')), ['마', '바', '사', '가', '나', '다', '라']);
assert.deepStrictEqual(H.nextOrder(mk(['마', '바', '사', '가', '나', '다', '라'], '바')), ['사', '가', '나', '다', '라', '마', '바']);
assert.deepStrictEqual(H.nextOrder(mk(['사', '가', '나', '다', '라', '마', '바'], null)), ['사', '가', '나', '다', '라', '마', '바']);
assert.deepStrictEqual(H.nextOrder(mk(['가', '나', '다'], '다')), ['가', '나', '다'], '마지막 사람이 포기해도 순서가 같다');
assert.deepStrictEqual(H.nextOrder(mk(['가', '나', '다'], '가')), ['나', '다', '가']);

// 응원 캐릭터 검사
assert(H.validCheer([0, 4]) && !H.validCheer([1, 1]) && !H.validCheer([0]) && !H.validCheer([0, 5]) && !H.validCheer('01'));

const cheerFor = ids => { const c = {}; ids.forEach(p => { const a = Math.floor(rng() * 5); let b; do b = Math.floor(rng() * 5); while (b === a); c[p] = [a, b]; }); return c; };

// 한 판 규칙(불변식)
function inv(S) {
  const handN = S.hand || [0, 0, 0].slice(0, 0);
  for (let k = 0; k < 5; k++) {
    const inZones = S.zones.reduce((s, z) => s + z[k], 0), inHand = (S.hand || []).filter(x => x === k).length;
    assert.strictEqual(S.box[k] + inZones + inHand, S.N - S.pk[k], `코인 합이 변함 (캐릭터 ${k})`);
    assert(S.box[k] >= 0);
  }
}
const play = (n, man, kickAt) => {
  const ids = Array.from({ length: n }, (_, i) => 'p' + i);
  let S = H.newState(ids, cheerFor(ids), rng, { man }), rounds = 0, gave = 0, acts = 0;
  assert.strictEqual(sum(S.box), 3 * n, '코인 박스는 3N개');
  while (S.st !== 'end') {
    assert(++acts < 5000, '끝나지 않아요');
    inv(S);
    if (S.st === 'play') {
      const p = H.cur(S);
      assert(S.ord.includes(p));
      if (kickAt && acts === kickAt && S.ids.length > 2) { S = H.kick(S, p); continue; }
      // 규칙 위반은 거절
      assert.strictEqual(H.act(S, 'nobody', { t: 'draw' }), null, '차례가 아닌 사람');
      if (!S.hand) { assert.strictEqual(H.act(S, p, { t: 'place', z: [0, 0, 0] }), null, '뽑기 전에 놓기'); }
      else { assert.strictEqual(H.act(S, p, { t: 'draw' }), null, '두 번 뽑기'); assert.strictEqual(H.act(S, p, { t: 'giveup' }), null, '뽑은 뒤 포기'); assert.strictEqual(H.act(S, p, { t: 'place', z: [0, 1] }), null); assert.strictEqual(H.act(S, p, { t: 'place', z: [0, 1, 3] }), null); }
      const a = H.cpu(S, p, rng);
      if (a.t === 'giveup') gave++;
      const S2 = H.act(S, p, a, rng); assert(S2, '컴퓨터 한 수가 거절됨');
      if (S.giv) assert.strictEqual(H.act(S, p, { t: 'giveup' }), null, '라운드에 두 명 포기');
      S = S2;
    } else if (S.st === 'wait') { S = H.settle(S); assert.strictEqual(S.st, 'reveal'); }
    else if (S.st === 'reveal') {
      const last = S.hist[S.hist.length - 1];
      assert(last.moves.every(x => [1, 2, 4].includes(x.by)));
      const before = S.over; S = H.next(S); if (!before) rounds++;
    }
  }
  assert(S.res && S.res.win.length >= 1);
  assert.strictEqual(S.res.order.length, 5);
  assert(S.pos.some(p => p >= H.GOAL), '아무도 결승선에 못 갔어요');
  const f = S.res, tot = sum(S.ids.map(p => f.score[p]));
  assert(f.win.every(p => f.score[p] === Math.max(...S.ids.map(q => f.score[q]))));
  assert(tot >= 0);
  assert(f.rk[f.order[0]] === 1);
  assert.strictEqual(f.order[0], S.goal, '결승선에 먼저 들어간 캐릭터가 1등');
  assert.strictEqual(S.pos.filter(x => x >= H.GOAL).length, 1, '결승선에 들어간 캐릭터는 하나(그 뒤 구역은 안 움직임)');
  return { rounds, gave };
};
let maxR = 0, gaveAny = 0;
for (let t = 0; t < 400; t++) {
  const n = 2 + (t % 8), r = play(n, t % 2 === 0, t % 5 === 0 ? 7 : 0);
  maxR = Math.max(maxR, r.rounds); gaveAny += r.gave ? 1 : 0;
}
assert(maxR < 200, '너무 오래 걸려요: ' + maxR);
assert(gaveAny > 0, '포기가 한 번도 안 나왔어요');

// 최종 순위·점수: 공동 순위
const T = { ids: ['a', 'b', 'c'], cheer: { a: [0, 1], b: [2, 3], c: [4, 0] }, pos: [13, 9, 9, 3, 0] };
const f = H.finish(T);
assert.deepStrictEqual(f.rk, [1, 2, 2, 4, 5]);
assert.deepStrictEqual(f.pt, [3, 1, 1, 0, 0], '공동 2등은 둘 다 1점(3등은 없음)');
assert.deepStrictEqual(f.score, { a: 4, b: 1, c: 3 });
assert.deepStrictEqual(f.win, ['a']);
const T2 = { ids: ['a', 'b'], cheer: { a: [0, 4], b: [1, 2] }, pos: [12, 12, 1, 0, 0] };
assert.deepStrictEqual(H.finish(T2).pt, [3, 3, 1, 0, 0], '(중간에 끝낸 경우) 공동 1등은 둘 다 3개, 다음은 3등');
const T3 = { ids: ['a'], cheer: { a: [0, 4] }, pos: [5, 5, 5, 0, 0] };
assert.deepStrictEqual(H.finish(T3).pt, [3, 3, 3, 0, 0], '셋이 같으면 모두 1등');
// 결승선에 먼저 들어간 캐릭터가 1등: 더 멀리 간 캐릭터가 있어도
const T4 = { ids: ['a'], cheer: { a: [0, 1] }, pos: [12, 15, 7, 7, 3], goal: 0 };
const f4 = H.finish(T4); assert.deepStrictEqual(f4.rk, [1, 2, 3, 3, 5]); assert.deepStrictEqual(f4.pt, [3, 2, 1, 1, 0]);
assert.deepStrictEqual(f4.order[0], 0);

// 한 라운드 흐름 (손으로)
{
  const ids = ['a', 'b', 'c'], cheer = { a: [0, 1], b: [0, 2], c: [3, 4] };
  let S = H.newState(ids, cheer, rng, {});
  assert.deepStrictEqual(S.box, [1, 2, 2, 2, 2].map((x, k) => 3 - [2, 1, 1, 1, 1][k]));
  while (S.st === 'play') { const p = H.cur(S); S = H.act(S, p, { t: 'draw' }, rng); S = H.act(S, p, { t: 'place', z: [2, 2, 2] }, rng); }
  assert.strictEqual(S.st, 'reveal');
  assert.strictEqual(sum(S.zones[2]), 9, '4구역에 코인 9개');
  assert.strictEqual(sum(S.zones[0]) + sum(S.zones[1]), 0);
  const mv = S.hist[0].moves; assert(mv.every(x => x.z === 2 && x.by === 4));
  // 포기: 맨 뒤로
  let U = H.newState(ids, cheer, rng, {}); const first = U.ord[0];
  U = H.act(U, first, { t: 'giveup' }); assert(U.giv === first);
  const p2 = H.cur(U); assert.strictEqual(H.act(U, p2, { t: 'giveup' }), null);
  U = H.act(U, p2, { t: 'skip' }); const p3 = H.cur(U);
  U = H.act(U, p3, { t: 'skip' }); assert.strictEqual(U.st, 'reveal');
  const nx = H.next(U); assert.strictEqual(nx.ord[2], first, '포기한 사람이 다음 라운드 맨 뒤'); assert.strictEqual(nx.r, 1);
}
// 골인 즉시 종료: 1구역에서 골인하면 2·4구역은 이동하지 않는다
{
  let S = H.newState(['a', 'b', 'c'], { a: [0, 1], b: [0, 2], c: [3, 4] }, rng, {});
  S.pos = [11, 5, 0, 0, 0]; S.zones = [[3, 0, 0, 0, 0], [0, 0, 4, 0, 0], [0, 4, 0, 0, 0]];
  const R = H.settle(S);
  assert.strictEqual(R.goal, 0); assert.strictEqual(R.over, true);
  assert.strictEqual(R.hist[0].moves.length, 1, '1구역 이동만 일어남');
  assert.deepStrictEqual(R.pos, [12, 5, 0, 0, 0], '미라는 4구역에서 4칸 가지 못함');
  const F = H.finish(R); assert.strictEqual(F.order[0], 0); assert.deepStrictEqual(F.pt, [3, 2, 1, 1, 1], '나머지 셋이 0칸으로 같아서 공동 3등은 1개씩');
  // 골인이 아니면 세 구역을 차례로 모두 이동한다
  const S2 = { ...S, pos: [0, 0, 0, 0, 0] }, R2 = H.settle(S2);
  assert.strictEqual(R2.goal, null); assert.strictEqual(R2.hist[0].moves.length, 3); assert.deepStrictEqual(R2.pos, [1, 4, 2, 0, 0]);
}
console.log('OK horror-race');
