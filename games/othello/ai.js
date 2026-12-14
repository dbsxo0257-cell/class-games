// 컴퓨터 상대. 쉬움: 거의 무작위 / 보통: 한 수 앞(자리 점수+뒤집은 수) / 어려움: 4수 앞까지 읽는 탐색.
(function (root) {
  const O = root.Othello || require('./engine.js');
  const { N } = O;
  // 자리 점수: 모서리는 크게 +, 모서리 옆(X·C칸)은 −
  const W = [120, -20, 20, 5, 5, 20, -20, 120, -20, -40, -5, -5, -5, -5, -40, -20, 20, -5, 15, 3, 3, 15, -5, 20, 5, -5, 3, 3, 3, 3, -5, 5,
    5, -5, 3, 3, 3, 3, -5, 5, 20, -5, 15, 3, 3, 15, -5, 20, -20, -40, -5, -5, -5, -5, -40, -20, 120, -20, 20, 5, 5, 20, -20, 120];
  const pos = (b, p) => { let s = 0; for (let i = 0; i < N * N; i++) if (b[i]) s += b[i] === p ? W[i] : -W[i]; return s; };

  // p 입장에서 판 b를 평가 (p가 둘 차례가 아니어도 됨). 끝났으면 돌 차이를 크게 센다.
  function evalBoard(s, p) {
    if (s.w) { const [k, q] = O.count(s.b), d = p === 1 ? k - q : q - k; return d * 1000 + (d > 0 ? 100000 : d < 0 ? -100000 : 0); }
    return pos(s.b, p) + 6 * (O.moves(s.b, p).length - O.moves(s.b, 3 - p).length);
  }
  function search(s, depth, a, b, me) { // 알파-베타
    if (!depth || s.w) return evalBoard(s, me);
    const mv = O.legal(s);
    if (s.t === me) { let best = -Infinity; for (const i of mv) { best = Math.max(best, search(O.act(s, i), depth - 1, a, b, me)); a = Math.max(a, best); if (a >= b) break; } return best; }
    let best = Infinity; for (const i of mv) { best = Math.min(best, search(O.act(s, i), depth - 1, a, b, me)); b = Math.min(b, best); if (a >= b) break; } return best;
  }

  // 둘 칸 번호를 돌려준다
  function choose(s, level) {
    const mv = O.legal(s); if (!mv.length) return -1;
    const me = s.t, pick = a => a[Math.floor(Math.random() * a.length)];
    if (level === 'easy') {
      if (Math.random() < 0.7) return pick(mv);
      return mv.map(i => [O.flips(s.b, i, me).length, i]).sort((x, y) => y[0] - x[0])[0][1];
    }
    if (level === 'hard') {
      let best = -Infinity, bi = [];
      for (const i of mv) { const v = search(O.act(s, i), 3, -Infinity, Infinity, me); if (v > best) { best = v; bi = [i]; } else if (v === best) bi.push(i); }
      return pick(bi);
    }
    return mv.map(i => [W[i] + 2 * O.flips(s.b, i, me).length + Math.random() * 10, i]).sort((x, y) => y[0] - x[0])[0][1];
  }

  root.OthelloAI = { choose };
  if (typeof module !== 'undefined') module.exports = root.OthelloAI;
})(globalThis);
