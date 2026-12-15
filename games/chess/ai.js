// 컴퓨터 상대. 쉬움: 반은 무작위·반은 한 수 앞 / 보통: 두 수 앞 + 잡기 이어 보기 / 어려움: 시간 안에서 점점 깊게 읽는 탐색(보통 4~5수 앞).
// 판 평가는 기물 값 + 자리 점수(널리 알려진 간단한 표). choose(상태, 난이도, {ms: 생각 시간 상한}) → {f, t, p}
(function (root) {
  const C = root.Chess || require('./engine.js');
  const { fromState, gen, make, unmake, attacked, mf, mt, mp } = C.core;
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const PST = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    null];
  const KMID = [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20];
  const KEND = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];
  const MATE = 100000;

  function evaluate(pos) { // 지금 둘 사람 입장의 점수
    const b = pos.b; let sc = 0, npm = 0;
    for (let i = 0; i < 64; i++) {
      const v = b[i]; if (!v) continue;
      const p = v > 0 ? v : -v;
      if (p !== 1 && p !== 6) npm += VAL[p];
      if (p === 6) continue;
      const x = VAL[p] + PST[p][v > 0 ? i : i ^ 56];
      sc += v > 0 ? x : -x;
    }
    const end = npm <= 2600, kt = end ? KEND : KMID;
    sc += kt[pos.ks[0]] - kt[pos.ks[1] ^ 56];
    return pos.s === 1 ? sc : -sc;
  }

  let nodes, stopAt, aborted;
  const tick = () => { if ((++nodes & 1023) === 0 && Date.now() > stopAt) aborted = true; return aborted; };

  function order(pos, ms) { // 잡기(값이 큰 기물을 작은 기물로)와 프로모션을 먼저
    const b = pos.b, sc = new Map();
    for (const m of ms) {
      const cap = b[mt(m)] || (((m >> 15) & 3) === 1 ? -pos.s : 0), pc = Math.abs(b[mf(m)]);
      sc.set(m, (cap ? 10000 + 10 * VAL[Math.abs(cap)] - pc : 0) + (mp(m) ? 9000 + mp(m) : 0));
    }
    return ms.sort((x, y) => sc.get(y) - sc.get(x));
  }

  function qsearch(pos, alpha, beta, ply) {
    if (tick()) return 0;
    const stand = evaluate(pos);
    if (stand >= beta) return beta;
    if (ply > 24) return stand;
    if (stand > alpha) alpha = stand;
    const s = pos.s, ki = s === 1 ? 0 : 1;
    for (const m of order(pos, gen(pos, true))) {
      const u = make(pos, m);
      if (attacked(pos.b, pos.ks[ki], -s)) { unmake(pos, u); continue; }
      const v = -qsearch(pos, -beta, -alpha, ply + 1);
      unmake(pos, u);
      if (aborted) return 0;
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  function search(pos, depth, alpha, beta, ply) {
    if (tick()) return 0;
    const s = pos.s, ki = s === 1 ? 0 : 1, chk = attacked(pos.b, pos.ks[ki], -s);
    if (chk && ply < 30) depth++; // 체크는 한 수 더 본다
    if (depth <= 0) return qsearch(pos, alpha, beta, ply);
    if (pos.hm >= 100) return 0;
    let any = false;
    for (const m of order(pos, gen(pos, false))) {
      const u = make(pos, m);
      if (attacked(pos.b, pos.ks[ki], -s)) { unmake(pos, u); continue; }
      any = true;
      const v = -search(pos, depth - 1, -beta, -alpha, ply + 1);
      unmake(pos, u);
      if (aborted) return 0;
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    if (!any) return chk ? -MATE + ply : 0; // 체크메이트는 빨리 이길수록 높은 점수, 스테일메이트는 0
    return alpha;
  }

  function rootMoves(pos) { // 둘 수 있는 수 (자기 왕이 체크되지 않는 것만)
    const s = pos.s, ki = s === 1 ? 0 : 1, out = [];
    for (const m of gen(pos, false)) { const u = make(pos, m); if (!attacked(pos.b, pos.ks[ki], -s)) out.push(m); unmake(pos, u); }
    return out;
  }
  // 수마다 -(상대 입장 평가) 로 점수를 매긴다. 창을 열어 두고(-무한~무한) 정확한 점수를 얻는다.
  function scoreAll(pos, ms, depth) {
    const res = [];
    for (const m of ms) {
      const u = make(pos, m);
      const v = -search(pos, depth - 1, -Infinity, Infinity, 1);
      unmake(pos, u);
      if (aborted) return null;
      res.push([m, v]);
    }
    return res;
  }

  function choose(state, level, o) {
    const pos = fromState(state), ms = rootMoves(pos);
    if (!ms.length) return null;
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const out = m => ({ f: mf(m), t: mt(m), p: mp(m) || 0 });
    if (ms.length === 1) return out(ms[0]);
    nodes = 0; aborted = false;
    const cap = (o && o.ms) || 0;
    if (level === 'easy') {
      stopAt = Date.now() + 1000;
      if (Math.random() < 0.5) return out(pick(ms));
      const r = scoreAll(pos, ms, 1) || ms.map(m => [m, 0]); // 한 수 앞만 본다 (잡기 정도는 알아본다)
      const best = Math.max(...r.map(x => x[1]));
      return out(pick(r.filter(x => x[1] >= best - 30).map(x => x[0])));
    }
    // 시계가 얼마 안 남았으면 덜 생각한다
    const mover = state.t, left = state.c ? state.c[mover - 1] - Math.max(0, Date.now() - state.at) : Infinity;
    const budget = Math.max(150, Math.min(cap || (level === 'hard' ? 1800 : 500), left / 25));
    stopAt = Date.now() + budget;
    if (level === 'medium') {
      let r = scoreAll(pos, ms, 2);
      if (!r) { aborted = false; stopAt = Date.now() + 1e6; r = scoreAll(pos, ms, 1); }
      const best = Math.max(...r.map(x => x[1]));
      return out(pick(r.filter(x => x[1] >= best - 12).map(x => x[0])));
    }
    // 어려움: 점점 깊게 (앞 단계의 가장 좋은 수부터)
    let ordered = order(pos, ms.slice()), bestMove = ordered[0], bestScore = -Infinity;
    if (state.n < 6) { // 초반은 비슷한 점수의 수 중 하나를 골라 판이 매번 같지 않게
      const r = scoreAll(pos, ordered, 2);
      if (r) { const b0 = Math.max(...r.map(x => x[1])); return out(pick(r.filter(x => x[1] >= b0 - 10).map(x => x[0]))); }
      aborted = false;
    }
    for (let d = 1; d <= 7; d++) {
      let alpha = -Infinity, curBest = null, curScore = -Infinity;
      for (const m of ordered) {
        const u = make(pos, m);
        const v = -search(pos, d - 1, -Infinity, -alpha, 1);
        unmake(pos, u);
        if (aborted) break;
        if (v > curScore) { curScore = v; curBest = m; if (v > alpha) alpha = v; }
      }
      if (aborted) { if (d === 1 && !curBest) { /* 첫 단계도 못 끝냈으면 정렬 첫 수 */ } break; }
      bestMove = curBest; bestScore = curScore;
      ordered = [curBest, ...ordered.filter(m => m !== curBest)];
      if (bestScore > MATE - 100) break; // 이기는 길을 찾았다
      if (Date.now() > stopAt) break;
    }
    return out(bestMove);
  }

  root.ChessAI = { choose, evaluate: s => evaluate(fromState(s)) };
  if (typeof module !== 'undefined') module.exports = root.ChessAI;
})(globalThis);
