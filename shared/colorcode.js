// 컬러 코드 규칙 (화면과 무관한 순수 계산).
// 판 grid[r][c] = 색 번호, 목표 카드 card = [왼위, 오위, 왼아래, 오아래] 4칸(2x2).
// 카드는 판의 2x2 영역을 90도씩 돌린 모양일 수 있다. 어느 방향으로든 같은 모양이 되는 곳이 정답이다.
// 문제는 정답 위치가 정확히 한 곳인 것만 만든다.
(function (root) {
  const LEVELS = [null, { h: 4, w: 5, k: 5 }, { h: 5, w: 7, k: 5 }, { h: 6, w: 9, k: 6 }, { h: 7, w: 11, k: 6 }];

  const block = (g, r, c) => [g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1]];
  const rot = (b, k) => { for (let i = ((k % 4) + 4) % 4; i > 0; i--) b = [b[2], b[0], b[3], b[1]]; return b; }; // 시계 방향 90도
  const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
  const matches = (g, r, c, card) => { const b = block(g, r, c); return [0, 1, 2, 3].some(k => same(rot(b, k), card)); };
  const findAll = (g, card) => {
    const out = [];
    for (let r = 0; r < g.length - 1; r++) for (let c = 0; c < g[0].length - 1; c++) if (matches(g, r, c, card)) out.push([r, c]);
    return out;
  };
  // 누른 칸(r,c)을 2x2 영역의 왼쪽 위로 보고, 판 밖으로 나가면 안쪽으로 당긴다
  const clamp = (p, r, c) => [Math.max(0, Math.min(p.h - 2, r)), Math.max(0, Math.min(p.w - 2, c))];
  const isCorrect = (p, r, c) => { [r, c] = clamp(p, r, c); return matches(p.grid, r, c, p.card); };
  const answer = p => findAll(p.grid, p.card)[0]; // 보여 주기용 정답 위치

  function gen(level, opts, rng = Math.random) {
    const L = LEVELS[level], rotate = !opts || opts.rotate !== false;
    if (!L) throw new Error('level 1~4');
    let last = null;
    for (let t = 0; t < 3000; t++) {
      const grid = Array.from({ length: L.h }, () => Array.from({ length: L.w }, () => Math.floor(rng() * L.k)));
      const r = Math.floor(rng() * (L.h - 1)), c = Math.floor(rng() * (L.w - 1));
      const b = block(grid, r, c);
      if (new Set(b).size < 2) continue;                    // 한 가지 색뿐인 카드는 재미없다
      const card = rot(b, rotate ? Math.floor(rng() * 4) : 0);
      last = { level, h: L.h, w: L.w, n: L.k, grid, card };
      if (findAll(grid, card).length === 1) return last;
    }
    return last;
  }

  const ColorCode = { LEVELS, block, rot, matches, findAll, clamp, isCorrect, answer, gen };
  root.ColorCode = ColorCode;
  if (typeof module !== 'undefined') module.exports = ColorCode;
})(globalThis);
