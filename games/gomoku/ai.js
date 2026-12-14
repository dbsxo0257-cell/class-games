// 컴퓨터 상대: 칸마다 "내가 두면 얻는 점수 + 상대가 두면 얻을 점수(막기)"를 매겨 높은 칸부터 고른다. 흑이면 금수 자리는 건너뛴다.
// 난이도 = 수를 얼마나 정확히 고르는가. 쉬움: 점수에 큰 흔들림 / 보통: 작은 흔들림 / 어려움: 흔들림 없이 막기를 더 중시.
(function (root) {
  const R = root.Renju || require('./engine.js');
  const { N, DIRS, inside } = R;
  const NOISE = { easy: 400, medium: 20, hard: 0 }, DEFENSE = { easy: 0.7, medium: 0.9, hard: 1.1 };
  const TABLE = { 4: [0, 1000, 10000], 3: [0, 100, 1000], 2: [0, 10, 100], 1: [0, 1, 10] }; // 열린 끝 0/1/2개일 때 점수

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
    if (!s.b[mid]) return mid;
    const noise = NOISE[level] ?? NOISE.medium, def = DEFENSE[level] ?? DEFENSE.medium;
    const cand = [];
    for (let i = 0; i < N * N; i++) {
      if (s.b[i]) continue;
      const x = i % N, y = (i / N) | 0;
      cand.push([cellScore(s.b, i, me) + def * cellScore(s.b, i, 3 - me) + 0.1 * (14 - Math.abs(x - 7) - Math.abs(y - 7)) + Math.random() * noise, i]);
    }
    cand.sort((a, b) => b[0] - a[0]);
    for (const [, i] of cand) if (me !== 1 || !R.forbidden(s.b, i)) return i; // 흑은 금수를 피한다
    return cand[0][1];
  }

  root.RenjuAI = { choose };
  if (typeof module !== 'undefined') module.exports = root.RenjuAI;
})(globalThis);
