// 포인트 경매(땅 경매) 규칙 엔진. 화면·Firebase 없이 규칙만. 선생님 탭이 이 규칙으로 판정한다.
//  - 팀마다 시작 포인트로, 땅을 한 칸씩 비밀 입찰한다. 가장 높은 포인트를 낸 팀이 땅을 얻고, 낸 포인트는 모두 사라진다(못 얻어도).
//  - 최고 포인트가 동점이면 그 팀들은 땅을 못 얻고, 그다음으로 높은 포인트의 팀이 얻는다(그 팀도 동점이면 주인 없음).
//  - 마지막 땅은 남은 포인트를 전부 쓴다. 한 줄 빙고면 즉시 승리, 아니면 땅이 가장 많은 팀(같으면 남은 포인트, 또 같으면 공동 우승).
(function (root) {
  const LETTERS = 'ABCDEFGH';
  const teamNames = k => LETTERS.slice(0, k).split('');
  const shuffle = (a, rng) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // n x n 판의 가로·세로·대각선 줄 (땅 번호 1부터)
  function lines(n) {
    const L = [], at = (r, c) => r * n + c + 1;
    for (let r = 0; r < n; r++) L.push(Array.from({ length: n }, (_, c) => at(r, c)));
    for (let c = 0; c < n; c++) L.push(Array.from({ length: n }, (_, r) => at(r, c)));
    L.push(Array.from({ length: n }, (_, i) => at(i, i)), Array.from({ length: n }, (_, i) => at(i, n - 1 - i)));
    return L;
  }
  const hasLine = (owned, n) => lines(n).some(l => l.every(x => owned.includes(x)));

  // bids {팀:포인트} → {w:이긴 팀|null, b:낸 포인트|null}
  function resolve(bids) {
    const g = {};
    for (const [t, v] of Object.entries(bids)) (g[v] = g[v] || []).push(t);
    const vals = Object.keys(g).map(Number).sort((a, b) => b - a);
    for (const v of vals.slice(0, 2)) if (g[v].length === 1) return { w: g[v][0], b: v };
    return { w: null, b: null };
  }

  // 새 판. cfg: {pts, n(3|4), ord('rand'|'seq')}
  function newState(teams, cfg, rng) {
    const n = cfg.n === 3 ? 3 : 4, N = n * n, ids = Array.from({ length: N }, (_, i) => i + 1);
    const pts = {}; teams.forEach(t => { pts[t] = cfg.pts; });
    return { S: { teams: teams.slice(), n, N, ord: cfg.ord === 'seq' ? ids : shuffle(ids, rng), r: 0, owner: {}, hist: [], st: 'bid' }, pts };
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  const landOf = S => S.ord[S.r];
  const landsOf = (S, t) => Object.keys(S.owner).filter(k => S.owner[k] === t).map(Number);
  const isLast = S => S.r === S.N - 1;

  // 입찰을 정산한다. bids는 모든 팀 몫(없으면 0), 남은 포인트보다 크면 남은 포인트로 줄이고, 마지막 땅은 남은 포인트를 전부 쓴다.
  // 돌려주는 값: {S, pts, used}  (S.st는 'reveal' 또는 끝났으면 'end')
  function settle(S0, pts0, bids0) {
    if (S0.st !== 'bid') return null;
    const S = clone(S0), pts = clone(pts0), used = {};
    for (const t of S.teams) {
      let b = isLast(S) ? pts[t] : Math.floor(+bids0[t] || 0);
      used[t] = Math.max(0, Math.min(b, pts[t]));
    }
    const res = resolve(used), land = landOf(S);
    if (res.w) S.owner[land] = res.w;
    for (const t of S.teams) pts[t] -= used[t];
    S.hist.push({ land, w: res.w, b: res.b });
    S.st = 'reveal';
    if (res.w && hasLine(landsOf(S, res.w), S.n)) S.res = { win: [res.w], why: res.w + '팀이 한 줄 빙고를 완성했어요', bingo: true }, S.st = 'end';
    else if (isLast(S)) { S.res = finish(S, pts); S.st = 'end'; }
    return { S, pts, used };
  }
  // 땅이 모두 끝났을 때 승자: 땅 수 → 남은 포인트 → 공동 우승
  function finish(S, pts) {
    const cnt = t => landsOf(S, t).length;
    const best = Math.max(...S.teams.map(cnt)), a = S.teams.filter(t => cnt(t) === best);
    const bp = Math.max(...a.map(t => pts[t])), win = a.filter(t => pts[t] === bp);
    return { win, why: win.length > 1 ? (best ? `땅 ${best}칸, 남은 포인트도 같아서 공동 우승이에요` : '아무도 땅을 얻지 못해서 공동 우승이에요') : `땅이 가장 많아요 (${best}칸${a.length > 1 ? ', 남은 포인트가 더 많아요' : ''})` };
  }
  const next = S0 => { if (S0.st !== 'reveal') return null; const S = clone(S0); S.r++; S.st = 'bid'; return S; };

  const Auction = { LETTERS, teamNames, shuffle, lines, hasLine, resolve, newState, settle, next, landOf, landsOf, isLast, finish };
  root.Auction = Auction;
  if (typeof module !== 'undefined') module.exports = Auction;
})(globalThis);
