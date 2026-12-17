// 실행: node test.js
const assert = require('assert');
const B = require('./engine.js');
const rng = (() => { let s = 4242; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();

// ── 규칙 검사 ──
assert.strictEqual(B.why('123', 3), ''); assert.strictEqual(B.why('012', 3), '맨 앞자리는 0이 될 수 없어요');
assert.strictEqual(B.why('102', 3), ''); assert(B.why('112', 3).includes('같은 숫자')); assert(B.why('12', 3).includes('3개')); assert(B.why('12a', 3).includes('숫자 3개'));
assert.strictEqual(B.why('1234', 4), ''); assert(B.why('123', 4)); assert.strictEqual(B.why('', 3).includes('3개'), true); assert(B.why(null, 3));

// ── 판정 ──
const J = (s, g) => { const r = B.judge(s, g); return r.s + 'S' + r.b + 'B'; };
assert.strictEqual(J('123', '123'), '3S0B'); assert.strictEqual(J('123', '132'), '1S2B'); assert.strictEqual(J('123', '456'), '0S0B');
assert.strictEqual(J('123', '312'), '0S3B'); assert.strictEqual(J('123', '124'), '2S0B'); assert.strictEqual(J('123', '145'), '1S0B');
assert.strictEqual(J('1023', '2310'), '0S4B'); assert.strictEqual(J('1234', '1243'), '2S2B'); assert.strictEqual(J('9870', '0789'), '0S4B');

// ── 비밀 수: 시드가 같으면 같은 수, 항상 규칙에 맞음 ──
assert.strictEqual(B.secretFor('abc', 0, 3), B.secretFor('abc', 0, 3)); assert.notStrictEqual(B.secretFor('abc', 0, 3) + B.secretFor('abc', 1, 3) + B.secretFor('abc', 2, 3), B.secretFor('abc', 0, 3).repeat(3));
for (let i = 0; i < 3000; i++) { const n = i % 2 ? 3 : 4; assert(B.valid(B.randomSecret(n, rng), n)); assert(B.valid(B.secretFor('s' + i, i % 7, n), n)); }
const seen = new Set(); for (let i = 0; i < 300; i++) seen.add(B.secretFor('x' + i, 0, 3)[0]); assert(!seen.has('0') && seen.size === 9, '첫 자리는 1~9가 고르게 나옴');
assert.strictEqual(B.candidates(3).length, 648); assert.strictEqual(B.candidates(4).length, 4536);
assert(B.candidates(3).every(c => B.valid(c, 3)));

// ── 컴퓨터 추측: 난이도마다 반드시 맞힘, 어려울수록 적게 걸림 ──
function solveCount(n, level, trials) {
  let total = 0, worst = 0;
  for (let t = 0; t < trials; t++) {
    const sec = B.randomSecret(n, rng), hist = []; let k = 0;
    for (; k < 60; k++) { const g = B.cpuGuess(n, hist, level, rng); assert(B.valid(g, n)); const r = B.judge(sec, g); hist.push({ g, s: r.s, b: r.b }); if (r.s === n) break; }
    assert(k < 60, `level ${level} n=${n} 못 맞힘`); total += k + 1; worst = Math.max(worst, k + 1);
  }
  return { avg: total / trials, worst };
}
const e3 = solveCount(3, 2, 150), h3 = solveCount(3, 3, 150), l3 = solveCount(3, 1, 100);
assert(e3.worst <= 14 && h3.worst <= 8, `3자리 보통 최대 ${e3.worst}, 어려움 최대 ${h3.worst}`); assert(h3.avg <= e3.avg + .01 && e3.avg <= l3.avg + 1);
const h4 = solveCount(4, 3, 40), m4 = solveCount(4, 2, 40); assert(h4.worst <= 10 && m4.worst <= 20, `4자리 어려움 최대 ${h4.worst}, 보통 최대 ${m4.worst}`);

// ── 대결 ──
const D = (a, b, cfg) => B.duelNew({ A: a, B: b }, cfg || { n: 3, max: 0 });
let d = D('123', '456'); assert.strictEqual(d.turn, 'A');
assert(B.duelGuess(d, 'B', '123').err.includes('차례'), '차례가 아니면 막음');
assert(B.duelGuess(d, 'A', '012').err.includes('0'), '0으로 시작하면 막음');
let r = B.duelGuess(d, 'A', '456'); assert.strictEqual(r.r.s, 3); d = r.st; assert(!d.over, '선공이 먼저 맞혀도 후공에게 기회');
assert(B.duelGuess(d, 'B', '456').err === undefined);
r = B.duelGuess(d, 'B', '789'); d = r.st; assert(d.over && d.winner === 'A', '후공이 못 맞히면 선공 승');
d = D('123', '456'); d = B.duelGuess(d, 'A', '789').st; d = B.duelGuess(d, 'B', '123').st; assert(d.over && d.winner === 'B', '후공이 먼저 맞히면 바로 후공 승');
d = D('123', '456'); d = B.duelGuess(d, 'A', '456').st; d = B.duelGuess(d, 'B', '123').st; assert(d.over && d.winner === 'draw', '같은 횟수에 둘 다 맞히면 무승부');
d = D('123', '456'); d = B.duelGuess(d, 'A', '789').st; assert(B.duelGuess(d, 'B', '789').err === undefined); d = B.duelGuess(d, 'B', '789').st; assert(B.duelGuess(d, 'A', '789').err.includes('이미'), '같은 수 반복 막음');
d = D('123', '456', { n: 3, max: 2 }); for (const [w, g] of [['A', '789'], ['B', '789'], ['A', '780'], ['B', '780']]) d = B.duelGuess(d, w, g).st; assert(d.over && d.winner === 'draw', '횟수를 다 쓰면 무승부');
assert(B.duelGuess(d, 'A', '123').err.includes('끝'));
for (let g = 0; g < 400; g++) { // 임의 대결은 반드시 끝나고, 누가 이겼는지 맞음
  const n = g % 2 ? 3 : 4, a = B.randomSecret(n, rng), b = B.randomSecret(n, rng); let s = B.duelNew({ A: a, B: b }, { n, max: 0 }), hA = [], hB = [], steps = 0;
  while (!s.over) { assert(++steps < 120); const w = s.turn, h = w === 'A' ? hA : hB; let gs; do { gs = B.cpuGuess(n, h, 2, rng); } while (s.g[w].some(x => x.g === gs)); const rr = B.duelGuess(s, w, gs); assert(!rr.err, rr.err); s = rr.st; h.push({ g: gs, s: rr.r.s, b: rr.r.b }); }
  assert(['A', 'B', 'draw'].includes(s.winner)); assert(Math.abs(s.g.A.length - s.g.B.length) <= 1);
  const aw = s.g.A.some(x => x.s === n), bw = s.g.B.some(x => x.s === n); assert(aw || bw);
  assert.strictEqual(s.winner, aw && bw ? 'draw' : aw ? 'A' : 'B');
}

// ── 순위 ──
const rk = B.rank([{ id: 'a', solved: 3, guesses: 20, secs: 100 }, { id: 'b', solved: 3, guesses: 15, secs: 200 }, { id: 'c', solved: 2, guesses: 5, secs: 10 }, { id: 'd', solved: 3, guesses: 15, secs: 200 }, { id: 'e', solved: 3, guesses: 15, secs: 90 }]);
assert.deepStrictEqual(rk.map(r => r.id + r.rank), ['e1', 'b2', 'd2', 'a4', 'c5']);
assert.deepStrictEqual(B.rank([]), []);
// ── 한 판 기록(teamRun) ──
{
  const cfg = { n: 3, max: 3, rounds: 2, secretOf: r => (r === 0 ? '123' : '456') };
  let run = B.teamRun(cfg, [], [1000]); assert.strictEqual(run.r, 0); assert.strictEqual(run.t0, 1000); assert(!run.done);
  // 1판: 두 번째에 맞힘 / 판이 다른 추측·규칙 위반·중복은 무시 / 같은 시각이면 들어온 순서
  run = B.teamRun(cfg, [{ r: 0, g: '789', t: 2000 }, { r: 0, g: '012', t: 2500 }, { r: 0, g: '789', t: 2600 }, { r: 1, g: '456', t: 2700 }, { r: 0, g: '123', t: 3000, by: 'a' }], [1000]);
  assert.strictEqual(run.rounds.length, 1); assert(run.rounds[0].ok); assert.strictEqual(run.rounds[0].list.length, 2); assert.strictEqual(run.rounds[0].t1 - run.rounds[0].t0, 2000);
  assert.strictEqual(run.r, 1); assert.strictEqual(run.t0, 3000, '다음 판 시작은 앞 판이 끝난 시각'); assert.strictEqual(run.solved, 1); assert.strictEqual(run.guesses, 2); assert.strictEqual(run.secs, 2);
  // 2판: 최대 3번 안에 못 맞히면 실패로 끝, 전체 끝
  run = B.teamRun(cfg, [{ r: 0, g: '123', t: 2000 }, { r: 1, g: '789', t: 3000 }, { r: 1, g: '780', t: 4000 }, { r: 1, g: '781', t: 5000 }, { r: 1, g: '456', t: 6000 }], [1000]);
  assert(run.done); assert.strictEqual(run.rounds.length, 2); assert(!run.rounds[1].ok); assert.strictEqual(run.solved, 1); assert.strictEqual(run.guesses, 1, '못 맞힌 판은 합에 안 들어감');
  // 개인전처럼 판마다 시작 시각을 따로 줄 때 (다음 문제를 누른 시각)
  run = B.teamRun(cfg, [{ r: 0, g: '123', t: 4000 }, { r: 1, g: '456', t: 15000 }], [1000, 10000]);
  assert.strictEqual(run.secs, 3 + 5); assert(run.done);
  // 끝없이(rounds 0)
  run = B.teamRun({ n: 3, max: 0, rounds: 0, secretOf: () => '123' }, [{ r: 0, g: '123', t: 1 }, { r: 1, g: '123', t: 2 }], [0]); assert(!run.done); assert.strictEqual(run.solved, 2);
  // 판이 끝난 뒤 늦게 도착한 같은 판의 추측은 무시
  run = B.teamRun(cfg, [{ r: 0, g: '123', t: 2000 }, { r: 0, g: '456', t: 2500 }], [1000]); assert.strictEqual(run.cur.length, 0); assert.strictEqual(run.rounds.length, 1);
  // 모둠: 여러 사람이 낸 추측이 시각순으로 섞임
  run = B.teamRun(cfg, [{ r: 0, g: '789', t: 3000, by: 'b' }, { r: 0, g: '780', t: 2000, by: 'a' }], [1000]); assert.deepStrictEqual(run.cur.map(x => x.by), ['a', 'b']);
}
// ── 대결전 어댑터 (shared/tourney.js가 이 모양으로 부른다) ──
{
  const ad = B.tourAdapter(3, 0); let s = ad.newState();
  assert.strictEqual(s.t, 1); assert.strictEqual(s.w, 0); assert.strictEqual(s.stage, 'set');
  assert.strictEqual(ad.act(s, { set: '012' }), null, '0으로 시작하는 비밀 수는 안 됨'); assert.strictEqual(ad.act(s, { set: '112' }), null); assert.strictEqual(ad.act(s, { g: '123' }), null, '비밀 수를 정하기 전에는 추측 못 함');
  assert.strictEqual(ad.act(s, null), null); assert.strictEqual(ad.act(s, { set: 123 }), null);
  s = ad.act(s, { set: '123' }); assert.strictEqual(s.t, 2); assert.strictEqual(s.stage, 'set'); assert.strictEqual(s.secrets.A, '123');
  s = ad.act(s, { set: '456' }); assert.strictEqual(s.stage, 'play'); assert.strictEqual(s.t, 1); assert.strictEqual(s.secrets.B, '456');
  assert.strictEqual(ad.act(s, { set: '789' }), null, '정한 뒤에는 다시 못 정함');
  let s1 = ad.act(s, { g: '456' }); assert(s1.t === 2 && s1.w === 0, '선공이 먼저 맞혀도 후공 기회'); assert.deepStrictEqual(s1.g.A[0], { g: '456', s: 3, b: 0 });
  assert.strictEqual(ad.act(s1, { g: '123' }).w, 3, '같은 횟수에 둘 다 맞히면 무승부');
  assert.strictEqual(ad.act(s1, { g: '789' }).w, 1, '후공이 못 맞히면 선공 승');
  let s2 = ad.act(s, { g: '789' }); assert.strictEqual(ad.act(s2, { g: '123' }).w, 2, '후공이 먼저 맞히면 후공 승');
  assert.strictEqual(ad.act(s2, { g: '012' }), null, '0으로 시작하는 추측은 막음');
  const s3 = ad.act(ad.act(s2, { g: '780' }), { g: '781' }); assert(s3 && s3.w === 0, '차례가 돌아와 계속 진행');
  assert.strictEqual(ad.act(ad.act(s2, { g: '780' }), { g: '789' }), null, '이미 해 본 수는 막음');
  const fin = ad.act(s1, { g: '789' }); assert.strictEqual(ad.act(fin, { g: '000' }), null, '끝난 판에는 아무것도 못 함');
  const m = B.tourAdapter(3, 2); let q = m.newState(); q = m.act(m.act(q, { set: '123' }), { set: '456' });
  for (const [g, who] of [['789', 1], ['780', 2], ['781', 1], ['782', 2]]) { assert(!q.w); q = m.act(q, { g }); assert(q, who + '번째 추측 처리'); }
  assert.strictEqual(q.w, 3, '횟수를 다 쓰면 무승부');
  for (let i = 0; i < 300; i++) { // 임의 대결: 반드시 끝나고, 이긴 사람이 맞음
    const n = i % 2 ? 3 : 4, mx = [0, 0, 8][i % 3], a = B.tourAdapter(n, mx); let st = a.newState(); const sa = B.randomSecret(n, rng), sb = B.randomSecret(n, rng); const hist = { A: [], B: [] }; let steps = 0;
    st = a.act(a.act(st, { set: sa }), { set: sb }); assert(st && st.stage === 'play');
    while (!st.w) {
      assert(++steps < 80); const side = st.t === 1 ? 'A' : 'B'; let gs, k = 0; do { gs = B.cpuGuess(n, hist[side], 2, rng); } while (st.g[side].some(x => x.g === gs) && ++k < 80);
      const nx = a.act(st, { g: gs }); assert(nx, '합법 수가 거절됨'); const r = B.judge(side === 'A' ? sb : sa, gs); hist[side].push({ g: gs, s: r.s, b: r.b }); st = nx;
    }
    const aw = st.g.A.some(x => x.s === n), bw = st.g.B.some(x => x.s === n);
    if (aw || bw) assert.strictEqual(st.w, aw && bw ? 3 : aw ? 1 : 2); else assert.strictEqual(st.w, 3);
    assert(Math.abs(st.g.A.length - st.g.B.length) <= 1);
  }
}
// 모둠전 짧은 잠금: 다른 모둠원이 방금 냈을 때만 막는다
{
  const cur = [{ g: '123', t: 10000, by: 'a' }];
  assert.strictEqual(B.teamLock([], 'b', 10000), 0, '첫 추측은 막지 않음');
  assert.strictEqual(B.teamLock(cur, 'b', 10000), B.TEAM_LOCK_MS, '방금 친구가 냈으면 잠김');
  assert.strictEqual(B.teamLock(cur, 'b', 11000), B.TEAM_LOCK_MS - 1000, '남은 시간');
  assert.strictEqual(B.teamLock(cur, 'b', 10000 + B.TEAM_LOCK_MS), 0, '시간이 지나면 풀림');
  assert.strictEqual(B.teamLock(cur, 'a', 10000), 0, '같은 사람은 이어서 낼 수 있음');
}
console.log('OK engine');
