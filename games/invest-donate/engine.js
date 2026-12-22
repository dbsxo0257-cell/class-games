// 투자와 기부 규칙 엔진 (화면과 Firebase는 index.html이 맡음).
// 학생마다 지폐(1천·5천·1만·5만 원)를 가지고, 라운드마다 투자·기부로 비밀로 낸다.
// 상태 S: {n, r, st:'play'|'reveal'|'end', ids, hold:{id:[4]}, w:{id:대주주 수}, c:{id:구두쇠 수},
//          hist:[{tI,tD,big,cheap:[id]}], log:[{id:[투자액,기부액]}], dl, ra, res:{bottom:[id],win:[id]}}
// 낸 사람: sub = {i:[4장수], d:[4장수]} (i=투자에 쓴 지폐, d=기부에 쓴 지폐)
(function (root) {
  const DEN = [1000, 5000, 10000, 50000], START = [10, 10, 4, 1];
  const sum = c => c.reduce((a, n, k) => a + n * DEN[k], 0);
  const isInt = x => Number.isInteger(x) && x >= 0;
  // 가진 지폐 안에서, 4칸 정수 배열인지
  const valid = (x, hold) => !!x && Array.isArray(x.i) && Array.isArray(x.d) && x.i.length === 4 && x.d.length === 4 &&
    hold.every((h, k) => isInt(x.i[k]) && isInt(x.d[k]) && x.i[k] + x.d[k] <= h);

  // 대주주: 투자금이 가장 많은 사람. 1등이 여럿이면 그 사람들은 못 받고, 그다음으로 많이 낸 단독 1명이 받는다. 투자 0원은 받지 못한다.
  function bigHolder(inv) {
    const vals = [...new Set(Object.values(inv).filter(v => v > 0))].sort((a, b) => b - a);
    for (const v of vals) { const who = Object.keys(inv).filter(p => inv[p] === v); if (who.length === 1) return who[0]; }
    return null;
  }
  // 구두쇠: 대주주를 뺀 사람 중 기부금이 가장 적은 사람(동점이면 모두).
  function cheapOf(don, big) {
    const ids = Object.keys(don).filter(p => p !== big); if (!ids.length) return [];
    const m = Math.min(...ids.map(p => don[p]));
    return ids.filter(p => don[p] === m);
  }

  // 모둠: S.g = {id: 모둠 번호}. 없으면 전체가 한 모둠.
  function teams(S) {
    if (!S.g) return { 1: S.ids };
    const t = {}; S.ids.forEach(p => { (t[S.g[p]] = t[S.g[p]] || []).push(p); });
    return t;
  }
  // 라운드 기록에서 학생 p가 속한 모둠의 것
  const view = (S, h, p) => (h.by ? h.by[S.g[p]] : h);

  function newState(ids, cfg, g) {
    const z = o => Object.fromEntries(ids.map(p => [p, o(p)]));
    return { n: Math.max(1, +(cfg && cfg.n) || 9), r: 0, st: 'play', ids: [...ids], hold: z(() => START.slice()), w: z(() => 0), c: z(() => 0), hist: [], log: [], dl: 0, ra: 0, res: null, ...(g ? { g: z(p => g[p]) } : {}) };
  }
  // 한 라운드 판정. subs: {id: sub}. 잘못되었거나 안 낸 사람은 투자 0원·기부 0원.
  function settle(S, subs, now) {
    const inv = {}, don = {}, hold = {}, row = {};
    for (const p of S.ids) {
      const h = S.hold[p], x = subs && subs[p], g = valid(x, h) ? x : { i: [0, 0, 0, 0], d: [0, 0, 0, 0] };
      inv[p] = sum(g.i); don[p] = sum(g.d); row[p] = [inv[p], don[p]];
      hold[p] = h.map((n, k) => n - g.i[k] - g.d[k]);
    }
    const w = { ...S.w }, c = { ...S.c }, by = {};
    for (const [k, mem] of Object.entries(teams(S))) {
      const pick = o => Object.fromEntries(mem.map(p => [p, o[p]])), tot = o => mem.reduce((a, p) => a + o[p], 0);
      const big = bigHolder(pick(inv)), cheap = cheapOf(pick(don), big);
      if (big) w[big]++; cheap.forEach(p => { c[p]++; });
      by[k] = { tI: tot(inv), tD: tot(don), big, cheap };
    }
    return { ...S, st: 'reveal', ra: now || 0, hold, w, c, hist: [...S.hist, S.g ? { by } : by[1]], log: [...S.log, row] };
  }
  // 9라운드(또는 끝낼 때) 결과: 구두쇠 표식이 가장 많은 사람이 최하위, 그 사람들을 뺀 사람 중 대주주 표식이 가장 많은 사람이 우승(동점이면 공동 우승).
  // 모둠을 나눴으면 모둠마다 따로 정해서 합친다.
  function finish(S) {
    const res = { bottom: [], win: [] };
    for (const mem of Object.values(teams(S))) {
      const mc = Math.max(0, ...mem.map(p => S.c[p])), bottom = mc > 0 ? mem.filter(p => S.c[p] === mc) : [];
      const rest = mem.filter(p => !bottom.includes(p)), mw = Math.max(0, ...rest.map(p => S.w[p]));
      res.bottom.push(...bottom); res.win.push(...(mw > 0 ? rest.filter(p => S.w[p] === mw) : []));
    }
    return res;
  }
  // 다음 라운드(마지막이면 끝). sec>0이면 제한 시간(초)을 건다.
  function next(S, now, sec) {
    if (S.r + 1 >= S.n) return { ...S, st: 'end', res: finish(S) };
    return { ...S, r: S.r + 1, st: 'play', dl: sec > 0 ? (now || 0) + sec * 1000 : 0, ra: 0 };
  }
  // 목표 금액을 가진 지폐로 큰 것부터 맞춘다(딱 안 맞으면 모자라게).
  function pay(target, avail) {
    const out = [0, 0, 0, 0]; let t = target;
    for (let k = 3; k >= 0; k--) { const n = Math.min(avail[k], Math.floor(t / DEN[k])); out[k] = n; t -= n * DEN[k]; }
    return out;
  }
  // 컴퓨터 플레이어의 한 라운드 계획 (연습용): 남은 돈을 남은 라운드로 나눠서, 투자·기부 비율은 무작위
  function cpuPlan(hold, left, rng) {
    const r = rng || Math.random, total = sum(hold);
    const budget = left <= 1 ? total * (0.6 + r() * 0.4) : total / left * (0.2 + r() * 1.8);
    const share = r() < 0.2 ? 0 : r(), ti = Math.floor(budget * share), td = r() < 0.2 ? 0 : Math.floor(budget * (1 - share));
    const i = pay(ti, hold), d = pay(td, hold.map((h, k) => h - i[k]));
    return { i, d };
  }

  const api = { DEN, START, sum, valid, bigHolder, cheapOf, teams, view, newState, settle, finish, next, pay, cpuPlan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Invest = api;
})(globalThis);
