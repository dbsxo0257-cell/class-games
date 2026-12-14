// 일반 오목(정식 렌주룰) 규칙 엔진. 15x15, 흑(1)이 먼저.
//  - 백: 가로·세로·대각선으로 5개 이상 이어지면 승리 (장목도 승리)
//  - 흑: "정확히 5개"여야 승리. 흑의 금수(두면 안 되는 곳): 삼삼(열린 3 둘), 사사(4 둘), 장목(6개 이상)
//  - 5개가 완성되는 수는 금수가 겹쳐도 승리가 우선. 금수 자리에는 둘 수 없다(act가 null).
// shortcut: 오프닝 규정(흑 첫 수 중앙, 흑 3수 제한 등)은 넣지 않았다. 열린 3의 재귀 판정은 깊이 3까지만 본다.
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

  // i를 지나는 한 줄을 -7..7칸으로 펼친다. 0 빈칸 / 1 흑 / 2 백 / -1 판 밖. 가운데(7)가 i.
  function lineOf(b, i, dx, dy) {
    const x = i % N, y = (i / N) | 0, a = [];
    for (let t = -7; t <= 7; t++) { const x2 = x + dx * t, y2 = y + dy * t; a.push(inside(x2, y2) ? b[y2 * N + x2] : -1); }
    return a;
  }
  const C = 7; // 줄에서 i의 자리

  // 이 줄에서 i를 지나는 "사"(4개 + 빈칸 1개로 정확히 5가 되는 묶음)의 개수. 같은 돌 4개는 한 번만 센다(열린 4도 1개).
  function fours(a) {
    const sets = new Set();
    for (let s = C - 4; s <= C; s++) {
      let blk = 0, emp = 0, ok = true, key = '';
      for (let t = s; t < s + 5; t++) { if (a[t] === 1) { blk++; key += t + ','; } else if (a[t] === 0) emp++; else ok = false; }
      if (!ok || blk !== 4 || emp !== 1) continue;
      if (a[s - 1] === 1 || a[s + 5] === 1) continue; // 채우면 6개 이상이 되어 5가 아님
      sets.add(key);
    }
    return sets.size;
  }

  // 흑이 i에 두면 이 줄에서 "열린 3"이 되는가: 빈칸 하나(q)에 더 두면 i를 포함한 "열린 4"가 되고, q 자체는 금수가 아니어야 한다.
  function openThree(b, i, dx, dy, depth) {
    const a = lineOf(b, i, dx, dy);
    for (let q = C - 4; q <= C + 4; q++) {
      if (a[q] !== 0) continue;
      a[q] = 1;
      let open = false;
      for (let s = C - 3; s <= C && !open; s++) { // 연속 4개 [s, s+3]이 i와 q를 포함
        if (s + 3 < C || q < s || q > s + 3 || a[s] !== 1 || a[s + 1] !== 1 || a[s + 2] !== 1 || a[s + 3] !== 1) continue;
        open = a[s - 1] === 0 && a[s + 4] === 0 && a[s - 2] !== 1 && a[s + 5] !== 1;
      }
      a[q] = 0;
      if (!open) continue;
      const x = (i % N) + dx * (q - C), y = ((i / N) | 0) + dy * (q - C), qi = y * N + x;
      if (depth >= 3 || !forbidden(b, qi, depth + 1)) return true; // q가 금수면 진짜 열린 3이 아님
    }
    return false;
  }

  // 흑이 빈 칸 i에 둘 때 금수 이름: '' (괜찮음) | '삼삼' | '사사' | '장목'. b는 바뀌지 않는다.
  function forbidden(b, i, depth) {
    depth = depth || 0;
    if (b[i]) return '';
    const b2 = b.slice(); b2[i] = 1;
    let over = false, four = 0, three = 0;
    for (const [dx, dy] of DIRS) {
      const r = run(b2, i, 1, dx, dy);
      if (r === 5) return ''; // 5개가 되면 승리가 우선
      if (r >= 6) over = true;
    }
    if (over) return '장목';
    for (const [dx, dy] of DIRS) four += fours(lineOf(b2, i, dx, dy));
    if (four >= 2) return '사사';
    for (const [dx, dy] of DIRS) if (openThree(b2, i, dx, dy, depth)) three++;
    return three >= 2 ? '삼삼' : '';
  }

  // 밖(화면·온라인)에서 온 수는 이걸로 검사. 불법이거나 흑의 금수면 null.
  function act(s, i) {
    if (s.w || !Number.isInteger(i) || i < 0 || i >= N * N || s.b[i]) return null;
    if (s.t === 1 && forbidden(s.b, i)) return null;
    const b = s.b.slice();
    b[i] = s.t;
    const n = s.n + 1;
    const win = DIRS.some(([dx, dy]) => { const r = run(b, i, s.t, dx, dy); return s.t === 1 ? r === 5 : r >= 5; });
    return { b, t: 3 - s.t, w: win ? s.t : n === N * N ? 3 : 0, n, last: i };
  }

  // 지금 흑이 둘 수 없는 자리들 (흑 차례일 때만). 돌 근처만 살핀다.
  function forbiddenSpots(s) {
    if (s.w || s.t !== 1) return [];
    const out = [];
    for (let i = 0; i < N * N; i++) {
      if (s.b[i]) continue;
      const x = i % N, y = (i / N) | 0;
      let near = 0;
      for (let dy = -4; dy <= 4 && near < 2; dy++) for (let dx = -4; dx <= 4; dx++) if (inside(x + dx, y + dy) && s.b[(y + dy) * N + x + dx] === 1 && ++near >= 2) break;
      if (near >= 2 && forbidden(s.b, i)) out.push(i);
    }
    return out;
  }

  // 이긴 줄의 칸들 (결과 화면에서 강조용)
  function winLine(s) {
    if (s.w !== 1 && s.w !== 2) return [];
    const x = s.last % N, y = (s.last / N) | 0;
    for (const [dx, dy] of DIRS) {
      const r = run(s.b, s.last, s.w, dx, dy);
      if (s.w === 1 ? r !== 5 : r < 5) continue;
      const cells = [s.last];
      for (const k of [1, -1]) for (let x2 = x + dx * k, y2 = y + dy * k; inside(x2, y2) && s.b[y2 * N + x2] === s.w; x2 += dx * k, y2 += dy * k) cells.push(y2 * N + x2);
      return cells;
    }
    return [];
  }

  const Renju = { N, DIRS, inside, newGame, act, forbidden, forbiddenSpots, winLine };
  root.Renju = Renju;
  if (typeof module !== 'undefined') module.exports = Renju;
})(globalThis);
