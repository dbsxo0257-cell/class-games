// 오델로 규칙 엔진. 8x8, 흑(1)이 먼저. 상대 돌을 양쪽에서 끼우면 모두 뒤집는다.
//  - 둘 곳이 없으면 차례가 자동으로 넘어간다(ps = 방금 넘어간 사람). 둘 다 둘 곳이 없거나 판이 차면 끝, 돌이 많은 쪽이 이긴다.
//  - w: 0 진행중 / 1 흑 승 / 2 백 승 / 3 무승부, t: 지금 둘 사람(끝나면 의미 없음), n: 둔 수, last: 마지막 수 자리
(function (root) {
  const N = 8;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

  const newGame = () => { const b = new Array(N * N).fill(0); b[27] = 2; b[28] = 1; b[35] = 1; b[36] = 2; return { b, t: 1, w: 0, n: 0, last: -1, ps: 0 }; };

  // b 판에서 p가 i에 두면 뒤집히는 칸들 (빈 칸이 아니거나 못 두면 빈 배열)
  function flips(b, i, p) {
    if (b[i]) return [];
    const x = i % N, y = (i / N) | 0, out = [];
    for (const [dx, dy] of DIRS) {
      const line = [];
      let x2 = x + dx, y2 = y + dy;
      while (x2 >= 0 && x2 < N && y2 >= 0 && y2 < N && b[y2 * N + x2] === 3 - p) { line.push(y2 * N + x2); x2 += dx; y2 += dy; }
      if (line.length && x2 >= 0 && x2 < N && y2 >= 0 && y2 < N && b[y2 * N + x2] === p) out.push(...line);
    }
    return out;
  }
  const moves = (b, p) => { const m = []; for (let i = 0; i < N * N; i++) if (!b[i] && flips(b, i, p).length) m.push(i); return m; };
  const count = b => { let k = 0, w = 0; for (const v of b) { if (v === 1) k++; else if (v === 2) w++; } return [k, w]; };

  // 밖(화면·온라인)에서 온 수는 이걸로 검사. 못 두는 곳이면 null.
  function act(s, i) {
    if (s.w || !Number.isInteger(i) || i < 0 || i >= N * N) return null;
    const f = flips(s.b, i, s.t);
    if (!f.length) return null;
    const b = s.b.slice(), p = s.t, opp = 3 - p;
    b[i] = p; for (const j of f) b[j] = p;
    const n = s.n + 1;
    let t = opp, ps = 0, w = 0;
    if (!moves(b, opp).length) {
      if (moves(b, p).length) { t = p; ps = opp; } // 상대가 둘 곳이 없으면 내가 한 번 더
      else { const [k, q] = count(b); w = k > q ? 1 : q > k ? 2 : 3; t = p; }
    }
    return { b, t, w, n, last: i, ps };
  }

  const legal = s => (s.w ? [] : moves(s.b, s.t));
  const Othello = { N, newGame, act, flips, moves, legal, count };
  root.Othello = Othello;
  if (typeof module !== 'undefined') module.exports = Othello;
})(globalThis);
