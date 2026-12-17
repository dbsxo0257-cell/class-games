// 하나 빼기 규칙 (화면과 무관). 전역 OneOut, node에서도 require 가능.
// 3~7명이 한 테이블. 모두 1~8 숫자 카드 1장씩 8장. 한 라운드: 2장 내기 → 모두 공개 → 1장만 몰래 골라 쓰기 →
// 겹치지 않는 숫자 중 가장 낮은 숫자를 쓴 한 명이 승점(그 숫자)과 승리 표식 1개를 얻는다.
// 쓴 카드는 빠지고, 안 쓴 카드는 다음 라운드에만 못 쓴다. 6라운드마다 카드가 모두 돌아온다.
// 정산: 3라운드마다 한 명씩 생존(승점+표식이 가장 높은 사람), 마지막 3명은 6라운드 뒤 상위 2명이 생존.
// 라운드 수는 인원에 따라 3×인원−3 (7명 18라운드 = 원본). 원본 규칙 이미지는 7명 기준이다.
(function (root) {
  const NUMS = [1, 2, 3, 4, 5, 6, 7, 8], CYCLE = 6;
  const plan = n => ({ total: 3 * n - 3, singles: Array.from({ length: n - 3 }, (_, i) => 3 * (i + 1)) });

  const shuffle = (a, rnd) => { const d = a.slice(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  const per = (ids, f) => Object.fromEntries(ids.map(p => [p, f()]));

  function start(ids, now) {
    if (ids.length < 3 || ids.length > 7) throw new Error('3~7명이어야 해요');
    return { ids: ids.slice(), alive: ids.slice(), n: ids.length, total: plan(ids.length).total, rd: 1, st: 'pick', ts: now || 0, te: 0,
      pts: per(ids, () => 0), tok: per(ids, () => 0), last: per(ids, () => 0), used: per(ids, () => []), temp: per(ids, () => null),
      sub: null, res: null, rdy: [], out: [], fin: null };
  }
  // 지금 낼 수 있는 카드: 쓴 카드와 지난 라운드에 안 쓴 카드(임시 보관)는 뺀다
  const avail = (T, p) => NUMS.filter(c => !T.used[p].includes(c) && T.temp[p] !== c);
  const okPick = (T, p, c) => T.st === 'pick' && T.alive.includes(p) && Array.isArray(c) && c.length === 2 && c[0] !== c[1] && c.every(x => avail(T, p).includes(x));
  const autoPick = (T, p, rnd) => shuffle(avail(T, p), rnd).slice(0, 2);

  // 모두 냈거나 시간이 끝났을 때: got = {id:[카드, 카드]}. 못 냈거나 틀린 것은 자동으로 낸다
  function closePick(T, got, now, rnd = Math.random) {
    const sub = {}; for (const p of T.alive) sub[p] = okPick(T, p, got[p]) ? got[p].slice() : autoPick(T, p, rnd);
    return { ...T, st: 'use', ts: now, sub, rdy: [] };
  }

  // 이길 사람: 겹치지 않은 숫자 중 가장 낮은 숫자. 모두 겹치면 없다
  function winner(vals) {
    const cnt = {}; Object.values(vals).forEach(v => { cnt[v] = (cnt[v] || 0) + 1; });
    let win = null; for (const p of Object.keys(vals)) if (cnt[vals[p]] === 1 && (win === null || vals[p] < vals[win])) win = p;
    return win;
  }
  // 정산 순서: 승점+표식 → 표식 → 가장 최근에 이긴 라운드 → 자리 순서
  const sum = (T, p) => T.pts[p] + T.tok[p];
  const better = T => (a, b) => sum(T, b) - sum(T, a) || T.tok[b] - T.tok[a] || T.last[b] - T.last[a] || T.ids.indexOf(a) - T.ids.indexOf(b);

  // 쓸 카드를 모두 골랐거나 시간이 끝났을 때: uses = {id: 0|1}(내 2장 중 몇 번째). 안 고른 사람은 무작위
  function settle(T, uses, now, rnd = Math.random) {
    const usedV = {}, other = {};
    for (const p of T.alive) { const u = uses[p] === 0 || uses[p] === 1 ? uses[p] : (rnd() < 0.5 ? 0 : 1); usedV[p] = T.sub[p][u]; other[p] = T.sub[p][1 - u]; }
    const win = winner(usedV), cnt = {}; Object.values(usedV).forEach(v => { cnt[v] = (cnt[v] || 0) + 1; });
    const dup = [...new Set(Object.values(usedV).filter(v => cnt[v] > 1))].sort((a, b) => a - b);
    const used = { ...T.used }, temp = { ...T.temp }, pts = { ...T.pts }, tok = { ...T.tok }, last = { ...T.last };
    for (const p of T.alive) { used[p] = [...T.used[p], usedV[p]]; temp[p] = other[p]; }
    if (win) { pts[win] += usedV[win]; tok[win] += 1; last[win] = T.rd; }
    let N = { ...T, used, temp, pts, tok, last, st: 'end', te: now, res: { used: usedV, other, win, dup, surv: null } };

    const single = plan(T.n).singles.includes(T.rd), fin = T.rd === T.total;
    if (single || fin) {
      const order = T.alive.slice().sort(better(N)), scores = Object.fromEntries(T.alive.map(p => [p, { pts: pts[p], tok: tok[p], sum: sum(N, p) }]));
      const safe = single ? [order[0]] : [order[0], order[1]], lose = single ? null : order[2];
      const alive = T.alive.filter(p => !safe.includes(p) && p !== lose);
      const np = { ...pts }; if (single) alive.forEach(p => { np[p] = 0; }); // 남은 사람의 승점은 0으로, 표식은 그대로
      N = { ...N, pts: np, alive, out: [...T.out, ...safe.map(p => ({ p, rd: T.rd, top: !single && p === order[0] }))], fin: lose, res: { ...N.res, surv: { kind: single ? 'single' : 'final', safe, top: order[0], lose, scores } } };
    }
    return N;
  }

  // 결과를 본 뒤 다음 라운드(또는 끝). 6라운드마다 카드가 모두 돌아온다
  function next(T, now) {
    if (T.rd >= T.total) return { ...T, st: 'done', ts: now };
    const reset = T.rd % CYCLE === 0;
    return { ...T, rd: T.rd + 1, st: 'pick', ts: now, sub: null, res: null, rdy: [], used: reset ? per(T.ids, () => []) : T.used, temp: reset ? per(T.ids, () => null) : T.temp };
  }
  const abort = T => ({ ...T, st: 'done', aborted: true });
  // 순위: 생존한 순서(최종 1등이 먼저) 다음에 탈락. 도중에 끝냈으면 남은 사람은 점수 순
  const rank = T => [...T.out.map(o => o.p), ...(T.fin ? [T.fin] : T.alive.slice().sort(better(T)))];

  // 컴퓨터 친구: 낮은 카드 하나와 그 위의 카드 하나를 낸다. 쓸 때는 낮은 쪽을 더 자주 쓴다
  function aiPick(T, p, rnd = Math.random) {
    const a = avail(T, p); if (a.length <= 2) return a.slice(0, 2);
    const low = a.slice(0, Math.ceil(a.length / 2)), c1 = low[Math.floor(rnd() * low.length)], rest = a.filter(x => x !== c1);
    return [c1, rest[Math.floor(rnd() * rest.length)]];
  }
  const aiUse = (T, p, rnd = Math.random) => { const s = T.sub[p], lo = s[0] < s[1] ? 0 : 1; return rnd() < 0.65 ? lo : 1 - lo; };

  root.OneOut = { NUMS, CYCLE, plan, start, avail, okPick, autoPick, closePick, winner, settle, next, abort, rank, aiPick, aiUse, better };
  if (typeof module !== 'undefined') module.exports = root.OneOut;
})(globalThis);
