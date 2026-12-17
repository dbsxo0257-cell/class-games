// 헥사곤 규칙 엔진. 육각형 19칸(3·4·5·4·3줄)에 숫자가 있고, 외운 뒤 뒤집으면 A~S 글자만 보인다.
// 목표 합이 나오면, 일직선(가로·대각선 두 방향)으로 이웃한 세 칸의 합이 목표인 조합을 찾는다. 정답 +1, 오답 -1.
// 규칙만 참고한 새 구현이다. 모든 함수는 상태를 바꾸지 않고 새 상태를 돌려준다.
(function (root) {
  const ROWS = [3, 4, 5, 4, 3], N = 19, LETTERS = 'ABCDEFGHIJKLMNOPQRS';
  const POS = []; // 칸 i의 자리: x(가로, 이웃한 칸이 2 차이), r(줄)
  ROWS.forEach((len, r) => { for (let c = 0; c < len; c++) POS.push({ x: c * 2 - (len - 1), r }); });
  const at = {}; POS.forEach((p, i) => { at[p.x + ',' + p.r] = i; });
  const LINES = []; // 일직선으로 이웃한 세 칸 (가로, 오른쪽 아래 대각선, 왼쪽 아래 대각선) 27개
  for (let i = 0; i < N; i++) for (const [dx, dr] of [[2, 0], [1, 1], [-1, 1]]) {
    const a = POS[i], b = at[(a.x + dx) + ',' + (a.r + dr)], c = at[(a.x + 2 * dx) + ',' + (a.r + 2 * dr)];
    if (b !== undefined && c !== undefined) LINES.push([i, b, c]);
  }
  const key = cells => cells.slice().sort((a, b) => a - b).join('-');
  const LEVELS = [{ max: 5 }, { max: 7 }, { max: 9 }]; // 쉬움·보통·어려움(숫자 범위만 다르고 시간은 난이도와 무관)
  const DEF_SEC = 60; // 외우는 시간·찾는 시간 기본(초)
  const name = cells => cells.slice().sort((a, b) => a - b).map(i => LETTERS[i]).join('');

  // 한 라운드: 숫자판, 목표 합, 정답 조합 목록. 정답이 1~3개가 되게 뽑는다.
  function makeRound(max, rnd) {
    rnd = rnd || Math.random;
    let best = null;
    for (let t = 0; t < 400; t++) {
      const bd = Array.from({ length: N }, () => 1 + Math.floor(rnd() * max));
      const pick = LINES[Math.floor(rnd() * LINES.length)], tg = pick.reduce((s, i) => s + bd[i], 0);
      const sols = LINES.filter(l => l.reduce((s, i) => s + bd[i], 0) === tg).map(key);
      const r = { bd, tg, sols };
      if (sols.length <= 3) return r;
      if (!best || sols.length < best.sols.length) best = r;
    }
    return best;
  }

  // 제출한 세 칸을 판정한다. prev: 이번 라운드에 이미 낸 key 목록
  function judge(R, cells, prev) {
    if (!Array.isArray(cells) || cells.length !== 3 || !cells.every(i => Number.isInteger(i) && i >= 0 && i < N) || new Set(cells).size !== 3) return { ok: false, why: '세 칸을 골라요', bad: true };
    const k = key(cells);
    if (prev && prev.includes(k)) return { ok: false, why: '이미 답한 조합이에요', k };
    if (!LINES.some(l => key(l) === k)) return { ok: false, why: '일직선으로 이웃한 칸이 아니에요', k };
    if (cells.reduce((s, i) => s + R.bd[i], 0) !== R.tg) return { ok: false, why: '합이 목표와 달라요', k };
    return { ok: true, why: '정답!', k };
  }

  // ── 방 한 판 (여러 명이 같은 문제를 동시에) ──
  // 상태 S: {ids, n 라운드 수, lv, look, find (초), r 지금 라운드(0부터), st 'look'|'find'|'rev'|'end', dl 마감 시각(ms), bd, tg, sols,
  //          sc {id: 점수}, F {id: [{i 제출번호, k, ok, why}]} 이번 라운드 제출, dn {id: 1} 다 찾았어요, pts {id: 이번 라운드 점수}, hist [{tg, pts}], res}
  function startRound(S, now) {
    const R = makeRound(LEVELS[S.lv].max);
    return { ...S, st: 'look', dl: now + S.look * 1000, bd: R.bd, tg: R.tg, sols: R.sols, F: {}, dn: {}, pts: {} };
  }
  function newState(ids, o, now) {
    const lv = [0, 1, 2].includes(+o.lv) ? +o.lv : 1, L = LEVELS[lv];
    const S = { ids: ids.slice(), n: o.n || 5, lv, look: +o.look > 0 ? +o.look : DEF_SEC, find: +o.find > 0 ? +o.find : DEF_SEC, r: 0, sc: {}, hist: [], res: null };
    ids.forEach(p => { S.sc[p] = 0; });
    return startRound(S, now);
  }
  const flip = (S, now) => (S.st === 'look' ? { ...S, st: 'find', dl: now + S.find * 1000 } : S);
  // 학생 한 명의 제출. id는 제출마다 다른 값(같은 제출을 두 번 처리하지 않게)
  function submit(S, pid, cells, id) {
    if (S.st !== 'find' || !S.ids.includes(pid) || S.dn[pid]) return S;
    const mine = S.F[pid] || [];
    if (mine.some(e => e.i === id)) return S;
    const j = judge(S, cells, mine.map(e => e.k));
    if (j.bad) return S;
    const F = { ...S.F, [pid]: [...mine, { i: id, k: j.k, ok: j.ok, why: j.why }] };
    return { ...S, F, pts: { ...S.pts, [pid]: (S.pts[pid] || 0) + (j.ok ? 1 : -1) } };
  }
  const done = (S, pid) => (S.st === 'find' && S.ids.includes(pid) && !S.dn[pid] ? { ...S, dn: { ...S.dn, [pid]: 1 } } : S);
  const allDone = S => S.ids.every(p => S.dn[p]);
  function reveal(S) {
    if (S.st !== 'find' && S.st !== 'look') return S;
    const sc = { ...S.sc }; S.ids.forEach(p => { sc[p] += S.pts[p] || 0; });
    return { ...S, st: 'rev', sc, hist: [...S.hist, { tg: S.tg, pts: { ...S.pts } }] };
  }
  function rank(S) { // [{id, sc, rank}] 점수 높은 순, 같은 점수는 같은 등수
    const a = S.ids.map(id => ({ id, sc: S.sc[id] })).sort((x, y) => y.sc - x.sc);
    a.forEach((e, i) => { e.rank = i && a[i - 1].sc === e.sc ? a[i - 1].rank : i + 1; });
    return a;
  }
  function next(S, now) {
    if (S.st !== 'rev') return S;
    if (S.r + 1 >= S.n) return end(S);
    return startRound({ ...S, r: S.r + 1 }, now);
  }
  const end = S => ({ ...S, st: 'end', res: rank(S) });
  const found = (S, pid) => (S.F[pid] || []).filter(e => e.ok).length;

  root.Hexagon = { ROWS, N, LETTERS, POS, LINES, LEVELS, key, name, makeRound, judge, newState, startRound, flip, submit, done, allDone, reveal, next, end, rank, found };
  if (typeof module !== 'undefined') module.exports = root.Hexagon;
})(globalThis);
