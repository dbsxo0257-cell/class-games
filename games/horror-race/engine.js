// 호러 레이스 규칙 엔진 (화면과 Firebase 없이 규칙만). 선생님 탭이 이 규칙으로 판정한다.
//  - 캐릭터 5종이 12칸 트랙을 달린다. 참가자는 응원 캐릭터 2개를 비밀로 고르고, 그 코인 2개를 가져간다. 나머지 코인은 "코인 박스"에 모인다.
//  - 번호순으로 한 명씩: 코인 박스에서 3개를 무작위로 뽑아 1·2·4구역에 마음대로 놓거나, 뽑기 전에 "포기"한다(라운드마다 1명만).
//  - 모두 끝나면 구역마다 코인이 가장 많은 캐릭터가 구역 숫자(1·2·4)만큼 이동한다. 가장 많은 캐릭터가 둘 이상이면 못 움직이고, 그다음으로 많은 캐릭터(단독일 때만)가 움직인다.
//  - 구역은 1→2→4 차례로 이동한다. 한 캐릭터가 결승선(12칸)에 들어가면 그 즉시 끝(남은 구역은 이동 안 함). 들어간 캐릭터가 1등, 나머지는 결승선에 가까운 순서(2·3등).
//    점수: 1등 3점, 2등 2점, 3등 1점. 공동 2등은 둘 다 1점(3등은 없음), 공동 3등도 1점씩. 응원한 두 캐릭터의 점수를 합쳐 가장 높은 사람이 우승.
(function (root) {
  const CH = ['강시', '미라', '드라큘라', '좀비', '유령'], ZV = [1, 2, 4], GOAL = 12, PTS = [3, 2, 1];
  const zero = () => CH.map(() => 0);
  const clone = S => JSON.parse(JSON.stringify(S));
  const shuffle = (a, rng) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const validCheer = c => Array.isArray(c) && c.length === 2 && c[0] !== c[1] && c.every(k => Number.isInteger(k) && k >= 0 && k < CH.length);
  const boxOf = (N, pk) => CH.map((_, k) => N - pk[k]);

  // ids: 참가자 id들, cheer: {id: [캐릭터번호, 캐릭터번호]}, opt: {man: 정산을 선생님이 누른다}
  function newState(ids, cheer, rng, opt) {
    rng = rng || Math.random; opt = opt || {};
    const N = ids.length, pk = zero();
    ids.forEach(p => cheer[p].forEach(k => { pk[k]++; }));
    const ch = {}; ids.forEach(p => { ch[p] = cheer[p].slice(); });
    return { ids: ids.slice(), cheer: ch, N, pk, box: boxOf(N, pk), ord: shuffle(ids, rng), i: 0, r: 0, k: 0, zones: ZV.map(zero), hand: null, giv: null,
      pos: zero(), goal: null, hist: [], st: 'play', man: !!opt.man, over: false };
  }
  const cur = S => (S.st === 'play' ? S.ord[S.i] : null);

  // 구역 하나를 정산: 코인 수 배열 → {ch, second} 또는 null (못 움직임)
  function zoneMover(c) {
    const vals = [...new Set(c)].sort((a, b) => b - a), top = vals[0];
    if (!top) return null;
    const g = k => c.map((n, i) => (n === k ? i : -1)).filter(i => i >= 0);
    const g1 = g(top);
    if (g1.length === 1) return { ch: g1[0], second: false };
    const sec = vals[1];
    if (!sec) return null;
    const g2 = g(sec);
    return g2.length === 1 ? { ch: g2[0], second: true } : null;
  }
  // 다음 라운드 순서: 포기한 사람의 다음 사람이 1번, 포기한 사람은 맨 뒤. 아무도 안 했으면 그대로.
  function nextOrder(S) {
    if (!S.giv || !S.ord.includes(S.giv)) return S.ord.slice();
    const n = S.ord.length, at = S.ord.indexOf(S.giv), out = [];
    for (let s = 1; s < n; s++) out.push(S.ord[(at + s) % n]);
    out.push(S.giv); return out;
  }
  function settle(S0) {
    if (S0.st !== 'wait' && S0.st !== 'play') return null;
    const S = clone(S0), moves = [];
    for (let z = 0; z < ZV.length && S.goal == null; z++) { // 1→2→4구역 차례로, 결승선에 들어가면 그 자리에서 멈춘다
      const m = zoneMover(S.zones[z]); if (!m) continue;
      S.pos[m.ch] += ZV[z]; moves.push({ z, ch: m.ch, by: ZV[z], second: m.second });
      if (S.pos[m.ch] >= GOAL) S.goal = m.ch;
    }
    S.hist.push({ r: S.r, zones: clone(S.zones), moves, giv: S.giv, goal: S.goal });
    S.nord = nextOrder(S); S.over = S.goal != null; S.st = 'reveal'; S.k++;
    return S;
  }
  function endRound(S) { if (S.man) { S.st = 'wait'; S.k++; return S; } return settle(S); }
  function step(S) { S.k++; S.i++; return S.i >= S.ord.length ? endRound(S) : S; }

  // 지금 차례인 사람의 행동. a: {t:'draw'} | {t:'place', z:[구역번호 3개(0~2)]} | {t:'giveup'} | {t:'skip'}. 안 되면 null.
  function act(S0, pid, a, rng) {
    if (S0.st !== 'play' || S0.ord[S0.i] !== pid || !a) return null;
    rng = rng || Math.random;
    const S = clone(S0);
    if (a.t === 'draw') {
      if (S.hand) return null;
      const bag = []; S.box.forEach((n, k) => { for (let j = 0; j < n; j++) bag.push(k); });
      if (bag.length < 3) return null;
      S.hand = shuffle(bag, rng).slice(0, 3); S.hand.forEach(k => { S.box[k]--; }); S.k++; return S;
    }
    if (a.t === 'place') {
      if (!S.hand || !Array.isArray(a.z) || a.z.length !== 3 || !a.z.every(z => z === 0 || z === 1 || z === 2)) return null;
      S.hand.forEach((k, j) => { S.zones[a.z[j]][k]++; }); S.hand = null; return step(S);
    }
    if (a.t === 'giveup') { if (S.hand || S.giv) return null; S.giv = pid; return step(S); }
    if (a.t === 'skip') { if (S.hand) return null; return step(S); } // 시간이 지나 건너뜀: 포기가 아니라서 순서는 그대로
    return null;
  }
  // 시간 초과 때 뽑은 코인을 무작위로 놓는다
  const autoZones = rng => [0, 1, 2].map(() => Math.floor((rng || Math.random)() * 3));

  function finish(S) {
    const g = Number.isInteger(S.goal) ? S.goal : -1; // 결승선에 먼저 들어간 캐릭터가 1등(게임을 중간에 끝내면 없음)
    const order = CH.map((_, k) => k).sort((a, b) => (b === g) - (a === g) || S.pos[b] - S.pos[a]), rk = zero(), pt = zero();
    order.forEach((k, j) => { rk[k] = j > 0 && order[j - 1] !== g && S.pos[order[j - 1]] === S.pos[k] ? rk[order[j - 1]] : j + 1; });
    const two = rk.filter(x => x === 2).length;
    CH.forEach((_, k) => { pt[k] = rk[k] === 1 ? PTS[0] : rk[k] === 2 ? (two > 1 ? PTS[2] : PTS[1]) : rk[k] === 3 ? PTS[2] : 0; });
    const score = {}; S.ids.forEach(p => { score[p] = S.cheer[p].reduce((s, k) => s + pt[k], 0); });
    const best = Math.max(...S.ids.map(p => score[p]));
    return { rk, pt, score, win: S.ids.filter(p => score[p] === best), order };
  }
  // 정산 결과 화면에서 다음으로: 끝났으면 최종 결과, 아니면 다음 라운드
  function next(S0) {
    if (S0.st !== 'reveal') return null;
    const S = clone(S0); S.k++;
    if (S.over) { S.st = 'end'; S.res = finish(S); return S; }
    S.r++; S.zones = ZV.map(zero); S.box = boxOf(S.N, S.pk); S.hand = null; S.giv = null;
    S.ord = S.nord; delete S.nord; S.i = 0; S.st = 'play';
    return S;
  }
  // 게임 중 참가자를 뺀다 (선생님). 뽑아 둔 코인은 박스로 돌아간다.
  function kick(S0, pid) {
    if (!S0.ids.includes(pid)) return null;
    const S = clone(S0), at = S.ord.indexOf(pid), wasCur = S.st === 'play' && at === S.i;
    if (wasCur && S.hand) { S.hand.forEach(k => { S.box[k]++; }); S.hand = null; }
    S.ids = S.ids.filter(p => p !== pid); delete S.cheer[pid];
    if (at >= 0) { S.ord.splice(at, 1); if (at < S.i) S.i--; }
    if (S.nord) S.nord = S.nord.filter(p => p !== pid);
    if (S.giv === pid) S.giv = null;
    S.k++;
    if (S.st === 'play' && S.i >= S.ord.length) return endRound(S) || S;
    return S;
  }
  // 컴퓨터 한 수 (연습용): 응원 캐릭터 코인은 4구역에 모으는 편
  function cpu(S, pid, rng) {
    rng = rng || Math.random;
    if (S.hand) return { t: 'place', z: S.hand.map(k => (S.cheer[pid].includes(k) && rng() < 0.55 ? 2 : Math.floor(rng() * 3))) };
    if (!S.giv && S.i < S.ord.length - 1 && rng() < 0.07) return { t: 'giveup' };
    return { t: 'draw' };
  }

  const Horror = { CH, ZV, GOAL, PTS, validCheer, newState, cur, zoneMover, nextOrder, settle, act, autoZones, finish, next, kick, cpu, boxOf };
  root.Horror = Horror;
  if (typeof module !== 'undefined') module.exports = Horror;
})(globalThis);
