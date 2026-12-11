// 블라인드 오목 규칙 엔진. 돌은 전부 같은 색으로 보이지만, 엔진은 누구 돌인지 알고 있다.
// 15x15, 번갈아 한 개씩. 가로·세로·대각선으로 "내 돌만" 5개 이상 이어지면 승리. 판이 차면 무승부.
(function (root) {
  const N = 15;
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const inside = (x, y) => x >= 0 && x < N && y >= 0 && y < N;

  // w: 0 진행중 / 1,2 승자 / 3 무승부, n: 둔 돌 수, last: 마지막 돌 위치
  const newGame = () => ({ b: new Array(N * N).fill(0), t: 1, w: 0, n: 0, last: -1 });

  // i 자리의 p 돌이 dx,dy 방향으로 이어진 길이(양쪽 합)
  function run(b, i, p, dx, dy) {
    const x = i % N, y = (i / N) | 0;
    let c = 1;
    for (const k of [1, -1]) for (let x2 = x + dx * k, y2 = y + dy * k; inside(x2, y2) && b[y2 * N + x2] === p; x2 += dx * k, y2 += dy * k) c++;
    return c;
  }

  // 밖(화면·온라인)에서 온 수는 이걸로 검사. 불법이면 null.
  function act(s, i) {
    if (s.w || !Number.isInteger(i) || i < 0 || i >= N * N || s.b[i]) return null;
    const b = s.b.slice();
    b[i] = s.t;
    const n = s.n + 1;
    const win = DIRS.some(([dx, dy]) => run(b, i, s.t, dx, dy) >= 5);
    return { b, t: 3 - s.t, w: win ? s.t : n === N * N ? 3 : 0, n, last: i };
  }

  // 이긴 줄의 칸들 (결과 화면에서 강조용)
  function winLine(s) {
    if (s.w !== 1 && s.w !== 2) return [];
    const x = s.last % N, y = (s.last / N) | 0;
    for (const [dx, dy] of DIRS) {
      if (run(s.b, s.last, s.w, dx, dy) < 5) continue;
      const cells = [s.last];
      for (const k of [1, -1]) for (let x2 = x + dx * k, y2 = y + dy * k; inside(x2, y2) && s.b[y2 * N + x2] === s.w; x2 += dx * k, y2 += dy * k) cells.push(y2 * N + x2);
      return cells;
    }
    return [];
  }

  const Gomoku = { N, DIRS, inside, newGame, act, winLine };
  root.Gomoku = Gomoku;
  if (typeof module !== 'undefined') module.exports = Gomoku;
})(globalThis);
