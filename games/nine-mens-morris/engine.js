// 나인 멘즈 모리스 규칙 엔진. 화면·AI·(나중에) 온라인이 모두 이 파일만 쓴다.
// 일반 <script>로 불러도 되고(file:// 가능) node에서 require도 된다.
(function (root) {
  // 점 번호 = 고리*8 + 위치. 고리 0=바깥, 1=가운데, 2=안쪽.
  // 위치 0=왼위 1=위 2=오른위 3=오른 4=오른아래 5=아래 6=왼아래 7=왼
  const P = (r, p) => r * 8 + p;
  const ADJ = Array.from({ length: 24 }, () => []);
  const MILLS = [];
  for (let r = 0; r < 3; r++) {
    for (let p = 0; p < 8; p += 2) MILLS.push([P(r, p), P(r, (p + 1) % 8), P(r, (p + 2) % 8)]);
    for (let p = 0; p < 8; p++) {
      ADJ[P(r, p)].push(P(r, (p + 1) % 8), P(r, (p + 7) % 8));
      if (p % 2) { // 고리 사이 연결선은 변의 가운데(홀수 위치)에만 있다
        if (r < 2) ADJ[P(r, p)].push(P(r + 1, p));
        if (r > 0) ADJ[P(r, p)].push(P(r - 1, p));
      }
    }
  }
  for (let p = 1; p < 8; p += 2) MILLS.push([P(0, p), P(1, p), P(2, p)]);

  // 화면용 좌표(0~6 격자)
  const COORDS = Array.from({ length: 24 }, (_, i) => {
    const r = i >> 3, lo = r, hi = 6 - r;
    return [[lo, lo], [3, lo], [hi, lo], [hi, 3], [hi, hi], [3, hi], [lo, hi], [lo, 3]][i & 7];
  });

  const DRAW_PLIES = 80; // 말 이동만 80수 연속, 제거가 없으면 무승부 (규칙서의 반복 무승부 대신 쓰는 단순 규칙)

  // t: 차례(1|2), pl: 아직 안 놓은 말, rm: 밀을 만들어 제거 대기 중, w: 0 진행중/1,2 승자/3 무승부
  function newGame() {
    return { b: new Array(24).fill(0), pl: [0, 9, 9], t: 1, rm: false, w: 0, q: 0 };
  }

  const countOn = (s, p) => s.b.reduce((n, x) => n + (x === p), 0);
  const total = (s, p) => countOn(s, p) + s.pl[p];
  const inMill = (b, i) => b[i] !== 0 && MILLS.some(m => m.includes(i) && m.every(j => b[j] === b[i]));
  const phase = (s, p) => (s.pl[p] > 0 ? 'place' : countOn(s, p) === 3 ? 'fly' : 'move');

  function legalActions(s) {
    if (s.w) return [];
    const me = s.t, opp = 3 - me, out = [];
    if (s.rm) {
      const theirs = [];
      for (let i = 0; i < 24; i++) if (s.b[i] === opp) theirs.push(i);
      const free = theirs.filter(i => !inMill(s.b, i)); // 밀에 속한 말은 다른 말이 없을 때만 제거 가능
      return (free.length ? free : theirs).map(at => ({ t: 'remove', at }));
    }
    const ph = phase(s, me);
    for (let i = 0; i < 24; i++) {
      if (ph === 'place') { if (!s.b[i]) out.push({ t: 'place', to: i }); continue; }
      if (s.b[i] !== me) continue;
      for (const to of ph === 'fly' ? [...s.b.keys()] : ADJ[i]) if (!s.b[to]) out.push({ t: 'move', from: i, to });
    }
    return out;
  }

  // 합법 여부를 확인하지 않는 내부용 (AI는 합법수만 넘긴다)
  function apply(s, a) {
    const me = s.t, opp = 3 - me;
    const n = { b: s.b.slice(), pl: s.pl.slice(), t: me, rm: false, w: 0, q: s.q };
    if (a.t === 'remove') {
      n.b[a.at] = 0;
      n.q = 0;
      if (total(n, opp) < 3) { n.w = me; return n; }
    } else {
      if (a.t === 'place') n.pl[me]--; else { n.b[a.from] = 0; n.q++; }
      n.b[a.to] = me;
      if (inMill(n.b, a.to) && n.b.includes(opp)) { n.rm = true; return n; } // 같은 사람이 이어서 제거
    }
    n.t = opp;
    if (n.q >= DRAW_PLIES) n.w = 3;
    else if (phase(n, opp) === 'move' && legalActions(n).length === 0) n.w = me; // 상대가 막혀서 못 움직임
    return n;
  }

  // 밖(UI·온라인)에서 들어오는 행동은 이걸로 검사. 불법이면 null.
  function act(s, a) {
    const ok = legalActions(s).some(x => x.t === a.t && x.at === a.at && x.to === a.to && x.from === a.from);
    return ok ? apply(s, a) : null;
  }

  // 한 차례(이동/배치 + 제거까지)를 한 덩어리로 펼친 다음 상태들. AI 탐색용.
  function children(s) {
    const out = [];
    for (const a of legalActions(s)) {
      const n = apply(s, a);
      if (n.rm) for (const r of legalActions(n)) out.push({ s: apply(n, r), acts: [a, r] });
      else out.push({ s: n, acts: [a] });
    }
    return out;
  }

  const Morris = { ADJ, MILLS, COORDS, newGame, legalActions, apply, act, children, phase, total, countOn, inMill };
  root.Morris = Morris;
  if (typeof module !== 'undefined') module.exports = Morris;
})(typeof globalThis !== 'undefined' ? globalThis : this);
