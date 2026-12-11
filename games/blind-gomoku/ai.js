// 컴퓨터 상대: 칸마다 "내가 두면 얻는 점수 + 상대가 두면 얻을 점수(막기)"를 매겨 가장 높은 칸을 둔다.
// 난이도 = 돌 주인을 잘못 기억할 확률. 어려움은 완벽하게 기억한다.
(function (root) {
  const G = root.Gomoku || require('./engine.js');
  const { N, DIRS, inside } = G;
  const FORGET = { easy: 0.25, medium: 0.1, hard: 0 };
  const TABLE = { 4: [0, 1000, 10000], 3: [0, 100, 1000], 2: [0, 10, 100], 1: [0, 1, 10] }; // [막힌 쪽 수에 따른 점수] 열린 끝 0/1/2개

  // b 판에서 i 자리에 p가 두면 얻는 점수 (4방향 합)
  function cellScore(b, i, p) {
    const x = i % N, y = (i / N) | 0;
    let sc = 0;
    for (const [dx, dy] of DIRS) {
      let len = 1, open = 0;
      for (const k of [1, -1]) {
        let x2 = x + dx * k, y2 = y + dy * k;
        while (inside(x2, y2) && b[y2 * N + x2] === p) { len++; x2 += dx * k; y2 += dy * k; }
        if (inside(x2, y2) && b[y2 * N + x2] === 0) open++;
      }
      sc += len >= 5 ? 100000 : (TABLE[len] || [0, 0, 0])[open];
    }
    return sc;
  }

  // 둘 칸 번호를 돌려준다
  function choose(s, level) {
    const me = s.t, mid = (N >> 1) * N + (N >> 1);
    if (!s.b[mid] && s.n < 2) return mid;
    const p = FORGET[level] ?? FORGET.medium;
    const mem = s.b.map(v => (v && Math.random() < p ? 3 - v : v)); // 내가 기억하는 판 (틀릴 수 있음)
    let best = -Infinity, pick = [];
    for (let i = 0; i < N * N; i++) {
      if (s.b[i]) continue;
      const x = i % N, y = (i / N) | 0;
      const v = cellScore(mem, i, me) + 0.9 * cellScore(mem, i, 3 - me) + 0.1 * (14 - Math.abs(x - 7) - Math.abs(y - 7)); // 가운데 선호
      if (v > best) { best = v; pick = [i]; } else if (v === best) pick.push(i);
    }
    return pick[Math.floor(Math.random() * pick.length)];
  }

  root.GomokuAI = { choose };
  if (typeof module !== 'undefined') module.exports = root.GomokuAI;
})(globalThis);
