// 컴퓨터 상대: minimax + 알파-베타. 난이도 = 탐색 깊이.
(function (root) {
  const M = root.Morris || require('./engine.js');
  const DEPTH = { easy: 1, medium: 3, hard: 5 };

  function mobility(s, p) {
    let n = 0;
    for (let i = 0; i < 24; i++) if (s.b[i] === p) for (const j of M.ADJ[i]) if (!s.b[j]) n++;
    return n;
  }

  // me 입장의 점수. 말 수 > 밀 > 곧 완성될 밀 > 움직일 수 있는 칸 순으로 중요.
  function evaluate(s, me) {
    const opp = 3 - me;
    let sc = 10 * (M.total(s, me) - M.total(s, opp)) + (mobility(s, me) - mobility(s, opp));
    for (const m of M.MILLS) {
      let a = 0, o = 0;
      for (const i of m) { if (s.b[i] === me) a++; else if (s.b[i] === opp) o++; }
      if (a === 3) sc += 5; else if (o === 3) sc -= 5;
      else if (a === 2 && !o) sc += 3; else if (o === 2 && !a) sc -= 3;
    }
    return sc;
  }

  function search(s, d, alpha, beta, me) {
    if (s.w) return s.w === 3 ? 0 : s.w === me ? 10000 + d : -10000 - d; // 빨리 이길수록 높게
    if (d === 0) return evaluate(s, me);
    const kids = M.children(s).sort((x, y) => y.acts.length - x.acts.length); // 제거가 있는 수 먼저
    if (s.t === me) {
      let best = -Infinity;
      for (const k of kids) {
        best = Math.max(best, search(k.s, d - 1, alpha, beta, me));
        alpha = Math.max(alpha, best);
        if (alpha >= beta) break;
      }
      return best;
    }
    let best = Infinity;
    for (const k of kids) {
      best = Math.min(best, search(k.s, d - 1, alpha, beta, me));
      beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return best;
  }

  // 한 차례의 행동 목록 [{...}, {t:'remove'}] 을 돌려준다. 게임이 끝났으면 null.
  function choose(s, level) {
    const kids = M.children(s);
    if (!kids.length) return null;
    const me = s.t, depth = DEPTH[level] || DEPTH.medium;
    if (level === 'easy' && Math.random() < 0.3) return kids[Math.floor(Math.random() * kids.length)].acts;
    let best = -Infinity, pick = [];
    for (const k of kids) {
      // 점수가 정수라서 best-1을 하한으로 주면 동점 수도 정확히 나온다 → 동점 중 무작위 선택
      const v = search(k.s, depth - 1, best - 1, Infinity, me);
      if (v > best) { best = v; pick = [k]; } else if (v === best) pick.push(k);
    }
    return pick[Math.floor(Math.random() * pick.length)].acts;
  }

  root.MorrisAI = { choose };
  if (typeof module !== 'undefined') module.exports = root.MorrisAI;
})(typeof globalThis !== 'undefined' ? globalThis : this);
