// 숫자야구 규칙 엔진. 화면·Firebase 없이 규칙만.
//  - 서로 다른 숫자 n개(3 또는 4), 0~9, 맨 앞자리는 0이 될 수 없다(비밀 수도 추측도 마찬가지).
//  - 판정: 숫자와 자리가 모두 맞으면 스트라이크(s), 숫자만 맞으면 볼(b), 하나도 없으면 아웃.
(function (root) {
  const isDigits = (s, n) => typeof s === 'string' && s.length === n && /^[0-9]+$/.test(s);
  // 규칙에 맞는 수인가? 틀리면 학생에게 보여 줄 이유(문자열)를, 맞으면 ''를 돌려준다.
  function why(s, n) {
    s = String(s == null ? '' : s);
    if (s.length < n) return `숫자를 ${n}개 눌러 주세요`;
    if (!isDigits(s, n)) return `숫자 ${n}개로 써 주세요`;
    if (s[0] === '0') return '맨 앞자리는 0이 될 수 없어요';
    if (new Set(s).size !== n) return '같은 숫자를 두 번 쓸 수 없어요';
    return '';
  }
  const valid = (s, n) => why(s, n) === '';

  function judge(secret, guess) {
    let s = 0, b = 0;
    for (let i = 0; i < guess.length; i++) { if (guess[i] === secret[i]) s++; else if (secret.includes(guess[i])) b++; }
    return { s, b };
  }
  const solved = (r, n) => r.s === n;

  // 시드(글자)로 똑같은 난수열: 학생 모두에게 같은 수를 주는 데 쓴다 (mulberry32)
  function seeded(seed) {
    let h = 1779033703 ^ String(seed).length;
    for (let i = 0; i < String(seed).length; i++) { h = Math.imul(h ^ String(seed).charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    let a = h >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function randomSecret(n, rng = Math.random) {
    const pool = '0123456789'.split(''), out = [];
    const first = pool.filter(d => d !== '0'); out.push(first[Math.floor(rng() * first.length)]);
    pool.splice(pool.indexOf(out[0]), 1);
    while (out.length < n) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    return out.join('');
  }
  // 라운드마다 같은 수: seed와 round가 같으면 누가 만들어도 같은 수
  const secretFor = (seed, round, n) => randomSecret(n, seeded(seed + '|' + round + '|' + n));

  const cache = {};
  function candidates(n) { // 규칙에 맞는 모든 수 (3자리 648개, 4자리 4536개)
    if (cache[n]) return cache[n];
    const out = [];
    const rec = (cur, used) => { if (cur.length === n) { out.push(cur); return; } for (let d = 0; d <= 9; d++) { if (used & (1 << d)) continue; if (!cur.length && d === 0) continue; rec(cur + d, used | (1 << d)); } };
    rec('', 0);
    return (cache[n] = out);
  }
  const consistent = (n, hist) => candidates(n).filter(c => hist.every(h => { const r = judge(c, h.g); return r.s === h.s && r.b === h.b; }));

  // 컴퓨터가 맞히는 법. level 1 쉬움(가끔 엉뚱한 수), 2 보통(앞의 힌트와 어긋나지 않는 수), 3 어려움(남은 후보를 가장 잘 가르는 수)
  function cpuGuess(n, hist, level, rng = Math.random) {
    const all = candidates(n), cons = consistent(n, hist);
    if (level <= 1 && rng() < .5) return all[Math.floor(rng() * all.length)];
    if (level < 3 || cons.length <= 2) return cons[Math.floor(rng() * cons.length)] || all[0];
    if (!hist.length) return n === 3 ? '123' : '1234';
    const pick = (a, k) => a.length <= k ? a : Array.from({ length: k }, () => a[Math.floor(rng() * a.length)]);
    const pool = pick(cons, 400), probe = pick(cons, 120);
    let best = null, bestScore = Infinity;
    for (const g of probe) {
      const cnt = {}; let mx = 0;
      for (const c of pool) { const r = judge(c, g), k = r.s * 10 + r.b; cnt[k] = (cnt[k] || 0) + 1; if (cnt[k] > mx) mx = cnt[k]; }
      if (mx < bestScore) { bestScore = mx; best = g; }
    }
    return best;
  }

  // ── 1대1 대결: 각자 비밀 수를 정하고 번갈아 상대의 수를 맞힌다 ──
  // 선공(A)이 먼저 맞혀도 후공(B)이 같은 횟수까지 해 본다. 같은 횟수에 둘 다 맞히면 무승부.
  // cfg {n, max(한 사람당 최대 횟수, 0이면 제한 없음)}
  function duelNew(secrets, cfg) {
    return { n: cfg.n, max: cfg.max || 0, secrets: { A: secrets.A, B: secrets.B }, turn: 'A', g: { A: [], B: [] }, over: false, winner: null };
  }
  const other = p => (p === 'A' ? 'B' : 'A');
  function duelGuess(st, who, guess) {
    if (st.over) return { err: '게임이 끝났어요' };
    if (who !== st.turn) return { err: '내 차례가 아니에요' };
    const e = why(guess, st.n); if (e) return { err: e };
    if (st.g[who].some(x => x.g === guess)) return { err: '이미 해 본 수예요' };
    const S = JSON.parse(JSON.stringify(st)), r = judge(S.secrets[other(who)], guess);
    S.g[who].push({ g: guess, s: r.s, b: r.b });
    const a = S.g.A, b = S.g.B, aw = a.some(x => x.s === S.n), bw = b.some(x => x.s === S.n);
    if (a.length === b.length) { // 같은 횟수가 됐을 때 가린다
      if (aw && bw) { S.over = true; S.winner = 'draw'; }
      else if (aw) { S.over = true; S.winner = 'A'; }
      else if (bw) { S.over = true; S.winner = 'B'; }
      else if (S.max && a.length >= S.max) { S.over = true; S.winner = 'draw'; }
    }
    S.turn = other(who);
    return { st: S, r };
  }

  // ── 학생 대결전(shared/tourney.js)용 어댑터 ──
  // 한 판의 상태 s: {stage:'set'(비밀 수 정하기)|'play', t:1|2(지금 차례, 1=앞사람=선공), w:0|1|2|3(진행·앞 승·뒤 승·무승부), secrets, g, turn, over, winner, n, max}
  // 처음 두 수는 각자 비밀 수 정하기({set:'123'}), 그다음은 번갈아 추측({g:'123'}). 잘못된 수·차례는 null.
  function tourAdapter(n, max) {
    const newState = () => ({ n, max: max || 0, stage: 'set', t: 1, w: 0, secrets: { A: '', B: '' }, g: { A: [], B: [] }, turn: 'A', over: false, winner: null });
    function act(s, a) {
      if (!s || s.w || !a || typeof a !== 'object') return null;
      const side = s.t === 1 ? 'A' : 'B';
      if (s.stage === 'set') {
        if (typeof a.set !== 'string' || why(a.set, s.n)) return null;
        const S = JSON.parse(JSON.stringify(s)); S.secrets[side] = a.set;
        if (s.t === 1) S.t = 2; else { S.stage = 'play'; S.t = 1; S.turn = 'A'; }
        return S;
      }
      if (typeof a.g !== 'string') return null;
      const r = duelGuess(s, side, a.g); if (r.err) return null;
      const S = r.st; S.t = S.turn === 'A' ? 1 : 2;
      if (S.over) S.w = { A: 1, B: 2, draw: 3 }[S.winner];
      return S;
    }
    return { newState, act };
  }

  // ── 개인전·모둠전 순위: 맞힌 판 수 많은 순 → 맞힌 판의 추측 횟수 합 적은 순 → 시간 합 짧은 순 ──
  // rows: [{id, solved, guesses, secs}] → 같은 기록은 같은 순위
  function rank(rows) {
    const key = r => [-r.solved, r.guesses, r.secs];
    const cmp = (x, y) => { const a = key(x), b = key(y); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
    const sorted = rows.slice().sort(cmp);
    return sorted.map(r => ({ ...r, rank: 1 + sorted.filter(o => cmp(o, r) < 0).length }));
  }


  // ── 개인전·모둠전 한 판 기록 계산 ──
  // 학생(또는 모둠)이 낸 추측 목록에서 판별로 기록을 뽑는다. 화면과 선생님 표가 같은 값을 쓰게 한 곳에서 계산한다.
  // cfg {n, max(한 판 최대 횟수, 0이면 제한 없음), rounds(0이면 끝없이), secretOf(판 번호)}
  // guesses [{r(판 번호), g(추측), t(낸 시각 ms), by(낸 사람, 선택)}], starts [판별 시작 시각] (없는 판은 앞 판이 끝난 시각)
  // 돌려주는 값: {rounds:[{ok, list:[{g,s,b,t,by}], t0, t1}] 끝난 판들, r:지금 판 번호, cur:지금 판 기록, t0:지금 판 시작, done, solved, guesses(맞힌 판의 추측 횟수 합), secs(맞힌 판의 시간 합, 초)}
  function teamRun(cfg, guesses, starts) {
    const total = cfg.rounds || Infinity, st = starts || [];
    const sorted = guesses.map((x, i) => ({ x, i })).sort((p, q) => p.x.t - q.x.t || p.i - q.i).map(p => p.x);
    const out = []; let r = 0, cur = [], t0 = st[0] != null ? st[0] : (sorted.length ? sorted[0].t : 0);
    for (const x of sorted) {
      if (r >= total) break;
      if (x.r !== r || !valid(x.g, cfg.n) || cur.some(y => y.g === x.g)) continue;
      const rr = judge(cfg.secretOf(r), x.g), rec = { g: x.g, s: rr.s, b: rr.b, t: x.t, by: x.by };
      cur.push(rec);
      const ok = rr.s === cfg.n;
      if (ok || (cfg.max && cur.length >= cfg.max)) { out.push({ ok, list: cur, t0, t1: x.t }); r++; cur = []; t0 = st[r] != null ? st[r] : x.t; }
    }
    if (!cur.length && st[r] != null) t0 = st[r];
    const won = out.filter(o => o.ok);
    return { rounds: out, r, cur, t0, done: r >= total, solved: won.length, guesses: won.reduce((n, o) => n + o.list.length, 0), secs: won.reduce((n, o) => n + (o.t1 - o.t0) / 1000, 0) };
  }

  // 모둠전 짧은 잠금: 다른 모둠원이 방금 낸 추측이 있으면 남은 ms를 돌려준다(없으면 0). 같은 사람이 이어서 내는 건 막지 않는다.
  // shortcut: 동시에 낸 두 수는 기기 지연 때문에 완전히 못 막는다, 문제가 되면 차례 돌아가기로 바꾼다.
  const TEAM_LOCK_MS = 3000;
  function teamLock(cur, pid, now) {
    const last = cur[cur.length - 1];
    return last && last.by !== pid ? Math.max(0, TEAM_LOCK_MS - (now - last.t)) : 0;
  }

  root.Baseball = { why, valid, judge, solved, seeded, randomSecret, secretFor, candidates, consistent, cpuGuess, duelNew, duelGuess, rank, teamRun, teamLock, TEAM_LOCK_MS, tourAdapter };
  if (typeof module !== 'undefined') module.exports = root.Baseball;
})(globalThis);
