// 대진 계산 (화면·네트워크와 무관한 순수 함수). 섞어서 짝짓기 / 리그전 / 토너먼트가 함께 쓴다.
// 사람은 id 문자열. 짝 [a, b]에서 a가 선공(첫 번째 돌)이다.
(function (root) {
  const shuffle = (arr, rng = Math.random) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const key = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

  // 한 라운드 짝짓기. played: 지금까지 한 판들 [[a,b,w],...]. 이미 만난 짝은 되도록 피한다.
  // byes: {id: 쉰 횟수}. 홀수면 쉰 횟수가 가장 적은 사람이 쉰다.
  function pairUp(ids, played, byes, rng = Math.random) {
    const met = new Set((played || []).map(p => key(p[0], p[1])));
    let best = null;
    for (let t = 0; t < 200; t++) {
      let order = shuffle(ids, rng), bye = null;
      if (order.length % 2) {
        const min = Math.min(...order.map(i => (byes && byes[i]) || 0));
        const c = order.filter(i => ((byes && byes[i]) || 0) === min);
        bye = c[Math.floor(rng() * c.length)];
        order = order.filter(i => i !== bye);
      }
      const pairs = []; let again = 0;
      for (let i = 0; i < order.length; i += 2) { pairs.push([order[i], order[i + 1]]); if (met.has(key(order[i], order[i + 1]))) again++; }
      if (!best || again < best.again) { best = { pairs, bye: bye === null ? [] : [bye], again }; if (!again) break; }
    }
    return { pairs: best.pairs, bye: best.bye };
  }

  // 리그전: 모두가 서로 한 번씩. 돌려 막기 방식이라 라운드마다 한 사람만 쉰다(홀수일 때). 선공은 번갈아 가게 한다.
  function roundRobin(ids, rng = Math.random) {
    const a = shuffle(ids, rng);
    if (a.length % 2) a.push(null);
    const n = a.length, rounds = [], diff = {}; // diff: 선공 횟수 - 후공 횟수. 적은 쪽이 선공을 잡아 쏠림을 막는다
    for (let r = 0; r < n - 1; r++) {
      const pairs = [], bye = [];
      for (let i = 0; i < n / 2; i++) {
        let x = a[i], y = a[n - 1 - i];
        if (x === null || y === null) { bye.push(x === null ? y : x); continue; }
        if ((diff[x] || 0) > (diff[y] || 0)) [x, y] = [y, x];
        diff[x] = (diff[x] || 0) + 1; diff[y] = (diff[y] || 0) - 1;
        pairs.push([x, y]);
      }
      rounds.push({ pairs, bye });
      a.splice(1, 0, a.pop());
    }
    return rounds;
  }

  // 순위표. w: 1 앞사람 승, 2 뒷사람 승, 3 무승부. 승 3점, 무 1점.
  function standings(ids, played) {
    const t = {};
    ids.forEach(i => { t[i] = { id: i, w: 0, d: 0, l: 0, g: 0, pts: 0 }; });
    for (const [a, b, w] of played) {
      if (!t[a] || !t[b]) continue;
      t[a].g++; t[b].g++;
      if (w === 1) { t[a].w++; t[b].l++; } else if (w === 2) { t[b].w++; t[a].l++; } else { t[a].d++; t[b].d++; }
    }
    const rows = Object.values(t);
    rows.forEach(r => { r.pts = r.w * 3 + r.d; });
    rows.sort((x, y) => y.pts - x.pts || y.w - x.w || (x.id < y.id ? -1 : 1));
    rows.forEach(r => { r.rank = 1 + rows.filter(o => o.pts > r.pts || (o.pts === r.pts && o.w > r.w)).length; });
    return rows;
  }

  // ── 대회 진행 상태 (T는 JSON으로 저장되는 보통 객체, 함수는 새 객체를 돌려준다) ──
  // fmt: 'shuffle' 섞어서 짝짓기(라운드마다 새로) | 'league' 리그전 | 'knockout' 토너먼트
  // rs: 'between' 라운드 사이 | 'ready' 대진 확인 중 | 'running' 경기 중 | 'done' 끝
  // pairs/bye: 이번 라운드 대진, res: {판 번호: 1|2|3}, played: 끝난 판 [[a,b,w]], hist: 라운드별 기록
  const clone = x => JSON.parse(JSON.stringify(x));
  function tourNew(fmt, ids, rng = Math.random) {
    if (!['shuffle', 'league', 'knockout'].includes(fmt)) throw new Error('모르는 대회 방식: ' + fmt);
    const T = { fmt, ids: ids.slice(), round: 0, rs: 'between', pairs: [], bye: [], res: {}, played: [], byes: {}, alive: ids.slice(), plan: null, champ: null, hist: [] };
    if (fmt === 'league') T.plan = roundRobin(ids, rng);
    return T;
  }
  function plan(T, rng) { // T.round는 이미 정해져 있다
    let r;
    if (T.fmt === 'league') r = T.plan[T.round - 1];
    else if (T.fmt === 'knockout') r = pairUp(T.alive, [], T.byes, rng);
    else r = pairUp(T.ids, T.played, T.byes, rng);
    if (!r) { T.rs = 'done'; return T; }
    T.pairs = r.pairs; T.bye = r.bye; T.res = {}; T.rs = 'ready';
    return T;
  }
  function tourPrepare(T0, rng = Math.random) { // 다음 라운드 대진을 짠다
    if (T0.rs !== 'between') return T0;
    const T = clone(T0);
    if (T.fmt === 'knockout' && T.alive.length < 2) { T.rs = 'done'; return T; }
    if (T.ids.length < 2) { T.rs = 'done'; return T; }
    T.round++;
    return plan(T, rng);
  }
  function tourReshuffle(T0, rng = Math.random) { // 대진 확인 중에만, 리그전은 순서가 고정이라 안 된다
    if (T0.rs !== 'ready' || T0.fmt === 'league') return T0;
    return plan(clone(T0), rng);
  }
  function tourStart(T0) { if (T0.rs !== 'ready') return T0; const T = clone(T0); T.rs = 'running'; return T; }
  // i번째 판의 결과 w(1 앞사람 승, 2 뒷사람 승, 3 무승부). 토너먼트는 무승부가 없다. 모든 판이 끝나면 라운드를 마무리한다.
  function tourResult(T0, i, w) {
    if (T0.rs !== 'running' || !T0.pairs[i] || T0.res[i] !== undefined) return T0;
    if (![1, 2, 3].includes(w) || (T0.fmt === 'knockout' && w === 3)) throw new Error('잘못된 결과: ' + w);
    const T = clone(T0); T.res[i] = w;
    if (Object.keys(T.res).length < T.pairs.length) return T;
    const results = T.pairs.map(([a, b], k) => [a, b, T.res[k]]);
    T.hist.push({ r: T.round, m: results, bye: T.bye.slice() });
    T.bye.forEach(b => { T.byes[b] = (T.byes[b] || 0) + 1; });
    if (T.fmt === 'knockout') {
      T.alive = results.map(([a, b, w]) => (w === 1 ? a : b)).concat(T.bye);
      if (T.alive.length === 1) { T.champ = T.alive[0]; T.rs = 'done'; } else T.rs = 'between';
    } else {
      T.played.push(...results);
      T.rs = T.fmt === 'league' && T.round >= T.plan.length ? 'done' : 'between';
    }
    return T;
  }
  function tourEnd(T0) { const T = clone(T0); T.rs = 'done'; return T; }
  // 토너먼트 최종 순위: 오래 살아남은 사람이 위, 우승자가 맨 위
  function knockoutRanks(T) {
    const reach = {}; T.ids.forEach(i => { reach[i] = 0; });
    T.hist.forEach(h => { h.m.forEach(([a, b]) => { reach[a] = h.r; reach[b] = h.r; }); h.bye.forEach(b => { reach[b] = h.r; }); });
    const rows = T.ids.map(id => ({ id, reached: reach[id], score: reach[id] + (id === T.champ ? 0.5 : 0) }));
    rows.sort((x, y) => y.score - x.score || (x.id < y.id ? -1 : 1));
    rows.forEach(r => { r.rank = 1 + rows.filter(o => o.score > r.score).length; });
    return rows;
  }

  // 모둠 수: size명씩 되도록. min명보다 작은 모둠이 안 생기게 줄이고, max명을 넘는 모둠이 안 생기게 늘린다.
  const groupCount = (n, size, min = 2, max = Infinity) => Math.max(1, Math.ceil(n / max), Math.min(Math.round(n / Math.max(1, size)), Math.floor(n / Math.max(1, min))));
  // 모둠 자동 나누기: groupCount개로 나누고 모둠 크기 차이는 1명 이하.
  // 돌려주는 값: {학생id: 모둠 번호(1부터)}
  function makeGroups(ids, size, min = 2, rng = Math.random, max = Infinity) {
    const a = shuffle(ids, rng), n = a.length, out = {};
    if (!n) return out;
    const k = groupCount(n, size, min, max);
    a.forEach((id, i) => { out[id] = (i % k) + 1; });
    return out;
  }

  // 모둠 순위: 모둠 평균 맞힌 수(높을수록) → 같으면 평균 걸린 시간(짧을수록). stat: {id:{right,secs}}. 기록 없는 학생은 0점으로 센다.
  function groupRank(ids, groups, stat) {
    const g = {};
    ids.forEach(id => { const n = groups[id]; if (n) (g[n] = g[n] || []).push(id); });
    const rows = Object.keys(g).map(n => {
      const m = g[n], s = m.map(id => stat[id]).filter(Boolean);
      return { g: +n, size: m.length, avg: m.reduce((a, id) => a + (stat[id] ? stat[id].right : 0), 0) / m.length, secs: s.length ? s.reduce((a, x) => a + x.secs, 0) / s.length : Infinity };
    }).sort((a, b) => b.avg - a.avg || a.secs - b.secs || a.g - b.g);
    rows.forEach((r, i) => { const q = rows[i - 1]; r.rank = q && q.avg === r.avg && q.secs === r.secs ? q.rank : i + 1; });
    return rows;
  }

  const Match = { shuffle, pairUp, roundRobin, standings, groupCount, makeGroups, groupRank, tourNew, tourPrepare, tourReshuffle, tourStart, tourResult, tourEnd, knockoutRanks };
  root.Match = Match;
  if (typeof module !== 'undefined') module.exports = Match;
})(globalThis);
