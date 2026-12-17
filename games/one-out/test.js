const assert = require('assert'), O = require('./engine.js');
const seedRnd = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

// 라운드 수: 7명 18라운드(원본), 정산은 3·6·9·12, 마지막 3명은 끝에서 한 번
assert.deepStrictEqual(O.plan(7), { total: 18, singles: [3, 6, 9, 12] });
assert.deepStrictEqual(O.plan(5), { total: 12, singles: [3, 6] });
assert.deepStrictEqual(O.plan(3), { total: 6, singles: [] });
assert.throws(() => O.start(['a', 'b'], 0)); assert.throws(() => O.start(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], 0));

// 이길 사람: 겹친 숫자는 빼고 가장 낮은 숫자. 모두 겹치면 없음
assert.strictEqual(O.winner({ a: 3, b: 3, c: 5, d: 2 }), 'd');
assert.strictEqual(O.winner({ a: 2, b: 2, c: 5, d: 7 }), 'c');
assert.strictEqual(O.winner({ a: 4, b: 4, c: 6, d: 6 }), null);

// 낼 수 있는 카드: 6라운드 동안 8 → 6 → 5 → 4 → 3 → 2장, 6라운드가 끝날 때마다 8장으로 돌아옴 (남아 있는 사람 기준)
{
  const ids = Array.from({ length: 7 }, (_, i) => 'p' + i), rnd = seedRnd(3); let T = O.start(ids, 0); const seen = [];
  for (let r = 1; r <= 14; r++) {
    const lens = new Set(T.alive.map(p => O.avail(T, p).length)); assert.strictEqual(lens.size, 1); seen.push([...lens][0]);
    T = O.closePick(T, Object.fromEntries(T.alive.map(p => [p, O.autoPick(T, p, rnd)])), 1, rnd); T = O.settle(T, {}, 2, rnd); T = O.next(T, 3);
  }
  assert.deepStrictEqual(seen, [8, 6, 5, 4, 3, 2, 8, 6, 5, 4, 3, 2, 8, 6]);
}

// 낸 카드: 2장 모두 다르고 쓸 수 있는 카드여야 함. 못 낸 사람은 자동으로 낸다
{
  const T = O.start(['a', 'b', 'c'], 0);
  assert.ok(O.okPick(T, 'a', [1, 2])); assert.ok(!O.okPick(T, 'a', [3, 3])); assert.ok(!O.okPick(T, 'a', [0, 9])); assert.ok(!O.okPick(T, 'a', [1]));
  const U = O.closePick(T, { a: [1, 2], b: [9, 9] }, 5, seedRnd(1));
  assert.deepStrictEqual(U.sub.a, [1, 2]); assert.strictEqual(U.sub.b.length, 2); assert.strictEqual(U.st, 'use');
}

// 한 라운드 정산: 쓴 카드는 빠지고 안 쓴 카드는 임시 보관, 승점과 표식
{
  let T = O.start(['a', 'b', 'c'], 0);
  T = O.closePick(T, { a: [2, 5], b: [2, 7], c: [4, 6] }, 1);
  T = O.settle(T, { a: 0, b: 0, c: 1 }, 2); // a:2 b:2 c:6 → 2는 겹침, c가 이김
  assert.strictEqual(T.res.win, 'c'); assert.deepStrictEqual(T.res.dup, [2]);
  assert.strictEqual(T.pts.c, 6); assert.strictEqual(T.tok.c, 1); assert.strictEqual(T.last.c, 1);
  assert.deepStrictEqual(T.used.a, [2]); assert.strictEqual(T.temp.a, 5); assert.strictEqual(T.temp.c, 4);
  assert.ok(!O.avail(T, 'a').includes(2) && !O.avail(T, 'a').includes(5));
  T = O.next(T, 3); assert.strictEqual(T.rd, 2); assert.strictEqual(T.st, 'pick');
  assert.ok(!O.okPick(T, 'a', [5, 1]), '지난 라운드에 안 쓴 카드는 이번엔 못 씀');
  assert.ok(O.okPick(T, 'a', [1, 3]));
}

// 정산 순서: 승점+표식 → 표식 → 최근 승리 라운드 → 자리 순서
{
  const T = { ids: ['a', 'b', 'c', 'd'], pts: { a: 5, b: 3, c: 4, d: 5 }, tok: { a: 1, b: 3, c: 1, d: 1 }, last: { a: 2, b: 1, c: 3, d: 4 } };
  // 합: a6 b6 c5 d6 → 표식 b가 가장 많음 → b, 그다음 a·d는 표식 같음 → 최근 승리 d(4)가 a(2)보다 앞
  assert.deepStrictEqual(['a', 'b', 'c', 'd'].sort(O.better(T)), ['b', 'd', 'a', 'c']);
}

// 한 판 끝까지(3~7명, 여러 번): 끝나는 라운드, 생존자 수, 모두 한 번씩 정해짐, 카드 상태 정상
for (let n = 3; n <= 7; n++) for (let seed = 1; seed <= 60; seed++) {
  const rnd = seedRnd(seed * 31 + n), ids = Array.from({ length: n }, (_, i) => 'p' + i);
  let T = O.start(ids, 0), rounds = 0, wins = 0;
  for (;;) {
    rounds++; assert.strictEqual(T.rd, rounds);
    const got = Object.fromEntries(T.alive.map(p => [p, O.aiPick(T, p, rnd)]));
    for (const p of T.alive) assert.ok(O.okPick(T, p, got[p]), '컴퓨터는 규칙에 맞게 냄');
    T = O.closePick(T, got, 1, rnd);
    T = O.settle(T, Object.fromEntries(T.alive.map(p => [p, O.aiUse(T, p, rnd)])), 2, rnd);
    if (T.res.win) wins++;
    for (const p of T.alive) assert.ok(O.avail(T, p).length >= 0);
    T = O.next(T, 3); if (T.st === 'done') break;
    for (const p of T.alive) assert.ok(O.avail(T, p).length >= 2, '매 라운드 낼 카드가 2장 이상');
  }
  assert.strictEqual(rounds, 3 * n - 3, `${n}명 ${3 * n - 3}라운드`);
  assert.strictEqual(T.out.length, n - 1, '탈락 1명만'); assert.ok(T.fin && !T.out.some(o => o.p === T.fin));
  assert.strictEqual(new Set([...T.out.map(o => o.p), T.fin]).size, n);
  assert.deepStrictEqual(T.out.slice(0, n - 3).map(o => o.rd), Array.from({ length: n - 3 }, (_, i) => 3 * (i + 1)), '3라운드마다 한 명 생존');
  assert.strictEqual(T.out[n - 3].rd, T.total); assert.strictEqual(T.out[n - 2].rd, T.total);
  assert.strictEqual(O.rank(T).length, n);
}

// 3명: 6라운드 뒤 상위 2명 생존, 가장 높은 사람이 먼저
{
  let T = O.start(['a', 'b', 'c'], 0);
  T = { ...T, rd: 6, pts: { a: 3, b: 9, c: 1 }, tok: { a: 1, b: 2, c: 0 } };
  T = O.closePick(T, { a: [1, 2], b: [3, 4], c: [5, 6] }, 1); // 6라운드지만 위 상태 그대로 진행
  T = O.settle(T, { a: 0, b: 0, c: 0 }, 2); // a1 b3 c5 → a 승(+1,+표식)
  assert.deepStrictEqual(T.res.surv.safe, ['b', 'a']); assert.strictEqual(T.fin, 'c'); assert.strictEqual(T.res.surv.top, 'b');
  assert.strictEqual(O.next(T, 3).st, 'done');
}

// 승점 리셋: 중간 정산 뒤 남은 사람의 승점은 0, 표식은 그대로
{
  let T = O.start(['a', 'b', 'c', 'd'], 0); T = { ...T, rd: 3 };
  T = O.closePick(T, { a: [1, 2], b: [3, 4], c: [5, 6], d: [7, 8] }, 1); T = O.settle(T, { a: 0, b: 0, c: 0, d: 0 }, 2);
  assert.strictEqual(T.res.surv.kind, 'single'); assert.strictEqual(T.alive.length, 3);
  assert.ok(T.alive.every(p => T.pts[p] === 0)); assert.strictEqual(T.tok.a, 1);
}
console.log('OK one-out');
