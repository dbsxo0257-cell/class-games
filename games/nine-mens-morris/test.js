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

// ── 대진 계산 (shared/match.js) ──
{
  const Match = require('../../shared/match.js');
  const ids = n => Array.from({ length: n }, (_, i) => 'p' + i);
  // 섞어서 짝짓기: 모두 한 번씩, 홀수면 한 명 쉼
  for (let n = 2; n <= 31; n++) {
    const r = Match.pairUp(ids(n), [], {});
    const all = [...r.pairs.flat(), ...r.bye];
    assert.strictEqual(new Set(all).size, n, `n=${n} 모두 한 번씩`);
    assert.strictEqual(r.bye.length, n % 2, 'n이 홀수일 때만 한 명 쉼');
  }
  // 쉰 사람이 다음엔 되도록 안 쉼
  { const byes = {}; const seen = new Set();
    for (let k = 0; k < 7; k++) { const r = Match.pairUp(ids(7), [], byes); r.bye.forEach(b => { assert(!seen.has(b), '같은 사람이 또 쉬면 안 됨(7명 7라운드 안에)'); seen.add(b); byes[b] = (byes[b] || 0) + 1; }); } }
  // 이미 만난 짝 피하기: 4명이 3라운드까지는 겹침 없이 가능
  { const played = []; for (let k = 0; k < 3; k++) { const r = Match.pairUp(ids(4), played, {}); r.pairs.forEach(p => { assert(!played.some(q => (q[0] === p[0] && q[1] === p[1]) || (q[0] === p[1] && q[1] === p[0])), '재대결 없음'); played.push([p[0], p[1], 1]); }); } }
  // 리그전: 모든 짝이 정확히 한 번, 한 라운드에 한 사람은 한 판
  for (let n = 2; n <= 12; n++) {
    const rounds = Match.roundRobin(ids(n)), seen = new Map();
    assert.strictEqual(rounds.length, n % 2 ? n : n - 1, `n=${n} 라운드 수`);
    for (const rd of rounds) {
      const inRound = [...rd.pairs.flat(), ...rd.bye];
      assert.strictEqual(new Set(inRound).size, n, `n=${n} 한 라운드에 모두 한 번 등장`);
      assert.strictEqual(rd.bye.length, n % 2);
      for (const [a, b] of rd.pairs) { const k = [a, b].sort().join('|'); seen.set(k, (seen.get(k) || 0) + 1); }
    }
    assert.strictEqual(seen.size, n * (n - 1) / 2, `n=${n} 모든 짝`);
    assert([...seen.values()].every(v => v === 1), '같은 짝은 한 번만');
    // 선공 횟수가 한쪽에 치우치지 않음
    const d = {}; rounds.forEach(rd => rd.pairs.forEach(([a, b]) => { d[a] = (d[a] || 0) + 1; d[b] = (d[b] || 0) - 1; }));
    assert(Object.values(d).every(v => Math.abs(v) <= Math.ceil(n / 4) + 1), `n=${n} 선공 쏠림 ${JSON.stringify(d)}`);
  }
  // 순위표: 승 3, 무 1, 공동 순위
  const st = Match.standings(['a', 'b', 'c', 'd'], [['a', 'b', 1], ['c', 'd', 3], ['a', 'c', 1], ['b', 'd', 2]]);
  assert.deepStrictEqual(st.map(r => [r.id, r.pts, r.rank]), [['a', 6, 1], ['d', 4, 2], ['c', 1, 3], ['b', 0, 4]]);
  const tie = Match.standings(['x', 'y'], [['x', 'y', 3]]);
  assert.deepStrictEqual(tie.map(r => r.rank), [1, 1], '무승부면 공동 1위');
  // ── 대회 진행 시뮬레이션: 모든 방식·인원에서 끝까지 돌려 본다 ──
  const rnd = n => Math.floor(Math.random() * n);
  function run(fmt, n, hooks = {}) {
    const people = ids(n); let T = Match.tourNew(fmt, people), guard = 0, rounds = 0;
    while (T.rs !== 'done' && guard++ < 100) {
      T = Match.tourPrepare(T);
      if (T.rs === 'done') break;
      assert.strictEqual(T.rs, 'ready');
      const all = [...T.pairs.flat(), ...T.bye];
      const expect = fmt === 'knockout' ? T.alive : people;
      assert.deepStrictEqual([...all].sort(), [...expect].sort(), `${fmt} n=${n} 라운드${T.round} 모두 한 번씩`);
      if (fmt !== 'league') { const again = Match.tourReshuffle(T); assert.strictEqual(again.rs, 'ready'); T = again; }
      else assert.strictEqual(Match.tourReshuffle(T), T, '리그전은 다시 섞기 없음');
      T = Match.tourStart(T); rounds++;
      T.pairs.forEach((_, i) => { T = Match.tourResult(T, i, fmt === 'knockout' ? 1 + rnd(2) : 1 + rnd(3)); });
      if (hooks.every) hooks.every(T);
      if (fmt === 'shuffle' && rounds >= 4) T = Match.tourEnd(T);
    }
    return { T, rounds };
  }
  for (let n = 2; n <= 17; n++) {
    const L = run('league', n);
    assert.strictEqual(L.T.rs, 'done'); assert.strictEqual(L.T.played.length, n * (n - 1) / 2, `리그전 n=${n} 경기 수`);
    const K = run('knockout', n);
    assert.strictEqual(K.T.rs, 'done'); assert(K.T.champ, `토너먼트 n=${n} 우승자`); assert.strictEqual(K.rounds, Math.ceil(Math.log2(n)), `토너먼트 n=${n} 라운드 수`);
    const ks = Match.knockoutRanks(K.T); assert.strictEqual(ks[0].id, K.T.champ); assert.strictEqual(ks[0].rank, 1); if (n > 2) assert.strictEqual(ks[1].rank, 2, '준우승 2위');
    const S = run('shuffle', n); assert.strictEqual(S.T.rs, 'done'); assert.strictEqual(S.T.hist.length, 4);
  }
  // 섞어서 짝짓기: 4명이면 3라운드 동안 같은 상대를 만나지 않는다
  { const { T } = (() => { let T = Match.tourNew('shuffle', ids(4)); for (let r = 0; r < 3; r++) { T = Match.tourStart(Match.tourPrepare(T)); T.pairs.forEach((_, i) => { T = Match.tourResult(T, i, 3); }); } return { T }; })();
    const seen = new Set(T.played.map(p => [p[0], p[1]].sort().join())); assert.strictEqual(seen.size, 6, '4명 3라운드에 6쌍 모두 다름'); }
  // 쉬는 사람: 5명이 5라운드 하면 모두 한 번씩 쉰다
  { let T = Match.tourNew('shuffle', ids(5)); for (let r = 0; r < 5; r++) { T = Match.tourStart(Match.tourPrepare(T)); T.pairs.forEach((_, i) => { T = Match.tourResult(T, i, 1); }); }
    assert(Object.values(T.byes).every(v => v === 1) && Object.keys(T.byes).length === 5, '홀수 인원 쉬는 횟수 고르게'); }
  // 잘못된 호출은 상태를 안 바꾼다
  { let T = Match.tourNew('knockout', ids(4)); assert.strictEqual(Match.tourStart(T), T); T = Match.tourStart(Match.tourPrepare(T));
    assert.throws(() => Match.tourResult(T, 0, 3), '토너먼트 무승부 금지'); const T2 = Match.tourResult(T, 0, 1); assert.strictEqual(Match.tourResult(T2, 0, 2), T2, '같은 판 두 번 기록 무시'); }
  // 모둠 자동 나누기: 모두 배정, 크기 차이 1 이하, 최소 인원 지킴
  for (let n = 0; n <= 40; n++) for (const [size, min] of [[3, 2], [4, 2], [5, 3], [6, 3]]) {
    const g = Match.makeGroups(ids(n), size, min), sizes = {};
    assert.strictEqual(Object.keys(g).length, n, `n=${n} 모두 배정`);
    Object.values(g).forEach(v => { sizes[v] = (sizes[v] || 0) + 1; });
    const cnt = Object.values(sizes);
    if (n) { assert(Math.max(...cnt) - Math.min(...cnt) <= 1, `n=${n} size=${size} 크기 차이`); if (n >= min) assert(Math.min(...cnt) >= min, `n=${n} size=${size} min=${min} 최소 인원`); }
  }
  // 최대 인원을 주면 넘는 모둠이 없다(하나 빼기 22명·7명 → 예전엔 8·7·7로 시작할 수 없었다)
  for (let n = 3; n <= 40; n++) for (const [size, min, max] of [[7, 3, 7], [6, 3, 6], [3, 3, 7], [4, 2, 4]]) {
    const cnt = {}; Object.values(Match.makeGroups(ids(n), size, min, Math.random, max)).forEach(v => { cnt[v] = (cnt[v] || 0) + 1; });
    assert(Object.values(cnt).every(c => c >= min && c <= max), `n=${n} size=${size} ${min}~${max}명: ${Object.values(cnt)}`);
  }
  console.log('OK match');
}
