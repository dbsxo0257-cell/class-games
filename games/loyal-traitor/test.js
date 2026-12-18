// 실행: node test.js
const assert = require('assert');
const L = require('./engine.js');
const rng = (() => { let s = 12345; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
const col = (...ns) => ns.map((n, i) => [n, 'p' + i]);

// ── 등록 규칙 ──
assert(L.legal([], 1) && L.legal([], 9), '빈 열은 한 자리 수로 시작');
assert(!L.legal([], 10) && !L.legal([], 0) && !L.legal([], 123), '빈 열의 첫 수는 1~9');
assert(L.legal(col(9), 10) && !L.legal(col(9), 100), '한 자리 다음에 세 자리는 안 됨');
assert(L.legal(col(11), 67) && !L.legal(col(67), 67) && !L.legal(col(67), 12), '이전 수보다 커야 함(같아도 안 됨)');
assert(L.legal(col(99), 100) && L.legal(col(500), 1234), '세 자리 다음 네 자리는 한 단계라서 가능(999 초과)');
assert(!L.legal(col(...Array(15).fill(0).map((_, i) => i + 1)), 99), '15칸이 차면 더 못 넣음');

// ── 카드로 만들기 ──
assert(L.canForm([6, 7, 7, 9], 67) && L.canForm([6, 7, 7, 9], 7) && L.canForm([6, 7, 7, 9], 7796));
assert(!L.canForm([6, 7, 7, 9], 88) && !L.canForm([6, 7, 7, 9], 777), '없는 숫자·모자란 장수');
assert(!L.canForm([0, 1, 2, 3], -5), '음수 안 됨');
const f = L.formable([0, 0, 1, 2]);
assert(f.includes(1200) && f.includes(10) && f.includes(2) && !f.includes(7) && f.every(n => String(n)[0] !== '0' || n === 0), '앞이 0인 수는 없음');
assert(!L.hasMove([0, 0, 0, 0], [], []), '0만 4장이면 낼 수 없음');
assert(L.hasMove([0, 0, 0, 1], col(9), col(9)), '10을 만들 수 있음');
for (let i = 0; i < 300; i++) assert(L.hasMove(L.deal(rng, col(98), col(99)), col(98), col(99)) || false, '뽑은 카드는 항상 낼 수 있어야 함'); // 0000도 재뽑기

// ── 인원별 역적 수 ──
assert.deepStrictEqual([26, 22, 21, 20, 16, 15, 12, 9, 6, 5, 4].map(L.traitorCount), [8, 7, 7, 6, 5, 5, 4, 3, 2, 1, 1], '전체의 3분의 1(내림)');
assert.deepStrictEqual([7, 3, 2, 1].map(L.needCatch), [2, 2, 2, 1], '2명 지목, 역적이 1명이면 1명');
const roles = L.assign(['a', 'b', 'c', 'd', 'e', 'f', 'g'], 2, rng);
assert.strictEqual(Object.values(roles).filter(r => r === 'T').length, 2);

// ── 진행 ──
const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
let S = L.newState(ids, { prisonN: 2, turnSec: 0 }, rng, 0);
assert.strictEqual(S.cur, S.ord[0]);
assert.strictEqual(L.register(S, S.ord[1], 'A', 1, 1), null, '내 차례가 아니면 거부');
assert.strictEqual(L.register(S, S.cur, 'C', 1, 1), null, '없는 열');
const S1 = L.register(S, S.cur, 'A', 5, 1);
assert(S1 && S1.A.length === 1 && S1.cur === S.ord[1] && S1.regs === 1 && S.A.length === 0, '원본은 그대로');
// 999 초과 → 마지막 기회
let T = L.newState(ids, { prisonN: 2 }, rng, 0); T.A = col(500); T.regs = 3;
const over = L.register(T, T.cur, 'A', 1000, 1); assert.strictEqual(over.st, 'final');
const rl = { a: 'T', b: 'T', c: 'L', d: 'L', e: 'L', f: 'L' };
assert.strictEqual(L.judge(over, rl, ['a', 'b']).res.win, 'L', '둘 다 역적이면 충신 승');
assert.strictEqual(over.need, 2); assert.strictEqual(L.judge(over, rl, ['a', 'c']).res.win, 'T', '한 명이라도 충신이면 역적 승');
assert.strictEqual(L.judge({ ...over, need: 2 }, rl, ['a', 'c']).res.win, 'T');
// 30칸 → 충신 승
let F = L.newState(ids, {}, rng, 0); F.A = col(...Array.from({ length: 15 }, (_, i) => i + 1)); F.B = col(...Array.from({ length: 14 }, (_, i) => i + 1)); F.regs = 29;
assert.strictEqual(L.register(F, F.cur, 'B', 15, 1).res.win, 'L');
// 10개마다 투표, 감옥은 건너뜀
let V = L.newState(ids, { prisonN: 2 }, rng, 0); V.regs = 9; V.A = col(1, 2, 3, 4, 5); V.B = col(1, 2, 3, 4);
const V1 = L.register(V, V.cur, 'A', 6, 1); assert.strictEqual(V1.st, 'vote'); assert.strictEqual(V1.cur, V.cur, '투표 중엔 차례가 안 넘어감');
const nxt = V1.ord[(V1.i + 1) % 6], nxt2 = V1.ord[(V1.i + 2) % 6];
const V2 = L.prison(V1, [nxt, 'zzz'], 2); assert.strictEqual(V2.st, 'reg'); assert.strictEqual(V2.cur, nxt2, '감옥 사람 건너뜀'); assert.deepStrictEqual(V2.pris, [nxt, 'zzz'].slice(0, 2));
// 감옥은 다음 투표 때 바뀐다(풀려남)
const V3 = L.prison({ ...V2, st: 'vote' }, [], 3); assert.deepStrictEqual(V3.pris, []);
// 투표 집계
const tl = L.tally({ a: ['c'], b: ['c', 'd'], c: ['c'], d: ['a'] }, ['a', 'b', 'c', 'd'], 2, rng);
assert.strictEqual(tl[0], 'c', '자기 자신 표는 무시: c는 b의 1표'); assert(!tl.includes('zzz'));
assert.deepStrictEqual(L.tally({ a: ['b', 'c', 'd'] }, ['a', 'b', 'c', 'd'], 1, rng), ['b'], '한도를 넘는 지목은 잘림');

// ── 무작위 전체 판 시뮬레이션: 규칙을 어기지 않고 반드시 끝난다 ──
for (let g = 0; g < 1500; g++) {
  const n = 4 + Math.floor(rng() * 23), pl = Array.from({ length: n }, (_, i) => 'p' + i), ro = L.assign(pl, L.traitorCount(n), rng);
  let s = L.newState(pl, { prisonN: 3, turnSec: 0 }, rng, 0), steps = 0;
  while (s.st !== 'end') {
    assert(++steps < 600, '끝나지 않는 판');
    if (s.st === 'reg') {
      const cards = L.deal(rng, s.A, s.B), opts = [];
      for (const n2 of L.formable(cards)) for (const c of ['A', 'B']) if (L.legal(s[c], n2)) opts.push([c, n2]);
      assert(opts.length, '낼 수 있는 수가 있어야 함');
      const [c, n2] = opts[Math.floor(rng() * opts.length)];
      assert(!s.pris.includes(s.cur), '감옥 사람 차례 아님');
      s = L.register(s, s.cur, c, n2, steps); assert(s, '합법 수는 받아져야 함');
    } else if (s.st === 'vote') s = L.prison(s, L.tally(Object.fromEntries(pl.map(p => [p, [pl[Math.floor(rng() * n)]]])), pl, 1, rng), steps);
    else s = L.judge(s, ro, L.shuffle(pl, rng).slice(0, s.need));
    for (const cn of ['A', 'B']) { const a = s[cn]; assert(a.length <= 15); for (let i = 1; i < a.length; i++) assert(a[i][0] > a[i - 1][0] && String(a[i][0]).length <= String(a[i - 1][0]).length + 1); }
    assert.strictEqual(s.regs, s.A.length + s.B.length);
  }
  assert(['L', 'T'].includes(s.res.win));
}
console.log('OK engine');
