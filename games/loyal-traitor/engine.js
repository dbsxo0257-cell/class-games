// 충신과 역적 규칙 엔진 (화면과 Firebase 없이 규칙만). 선생님 탭이 이 규칙으로 판정한다.
//  - A·B 두 열에 15칸씩(총 30칸, 원본). 번호순으로 한 명씩 카드 4장 중 일부로 수를 만들어 한 열에 등록한다.
//  - 등록할 수는 그 열의 마지막 수보다 커야 하고, 자릿수가 한 번에 두 단계 이상 늘 수 없다 (빈 열의 첫 수는 1~9).
//  - 한 열이라도 999를 넘으면 충신의 마지막 기회: 충신 투표 상위 2명을 지목해 둘 다 역적이면 충신 승(역적이 1명뿐이면 1명). 30칸이 다 차면 충신 승리.
//    shortcut: 원본은 나머지 전원이 마지막 왕을 뽑고 왕이 2명을 지목하는데, 여기서는 충신 투표 상위 2명으로 줄였다. 필요하면 왕 투표 단계를 넣을 것.
//  - 등록 10개마다 감옥 투표.
(function (root) {
  const LIMIT = 999, SLOTS = 15, EVERY = 10, COLS = ['A', 'B'];
  const digits = n => String(n).length;
  const lastOf = col => (col.length ? col[col.length - 1][0] : 0); // 열의 항목은 [수, 학생id]

  // 이 열에 n을 등록할 수 있나
  function legal(col, n) {
    if (!Number.isInteger(n) || n < 1 || col.length >= SLOTS) return false;
    const l = lastOf(col);
    return n > l && digits(n) <= (l ? digits(l) : 0) + 1;
  }
  // 카드(숫자 4개)의 일부로 n을 만들 수 있나 (0으로 시작하는 수는 안 됨)
  function canForm(cards, n) {
    if (!Number.isInteger(n) || n < 0) return false;
    const left = cards.slice();
    for (const ch of String(n)) { const i = left.indexOf(+ch); if (i < 0) return false; left.splice(i, 1); }
    return true;
  }
  // 카드로 만들 수 있는 모든 수 (1장~전부, 앞이 0인 수 제외)
  function formable(cards) {
    const out = new Set();
    (function go(rest, s) {
      if (s && (s[0] !== '0' || s.length === 1)) out.add(+s);
      rest.forEach((d, i) => go(rest.slice(0, i).concat(rest.slice(i + 1)), s + d));
    })(cards, '');
    return [...out];
  }
  const hasMove = (cards, A, B) => formable(cards).some(n => legal(A, n) || legal(B, n));
  const draw = rng => Array.from({ length: 4 }, () => Math.floor(rng() * 10));
  // 낼 수 있는 수가 하나는 있는 카드가 나올 때까지 다시 뽑는다 (0만 4장 같은 경우)
  function deal(rng, A, B) { let c; for (let i = 0; i < 100; i++) { c = draw(rng); if (hasMove(c, A, B)) return c; } return c; }

  const shuffle = (a, rng) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 역적 수: 전체의 3분의 1(내림, 원본은 9명 중 3명), 최소 1명. 22명이면 7명.
  const traitorCount = n => Math.max(1, Math.floor(n / 3));
  // 마지막 지목: 2명을 골라 모두 역적이면 충신 승(역적이 1명뿐이면 1명). 지목하는 수 = 맞혀야 하는 수
  const needCatch = t => Math.min(2, t);
  function assign(ids, t, rng) { const r = {}; shuffle(ids, rng).forEach((id, i) => { r[id] = i < t ? 'T' : 'L'; }); return r; }

  // 새 판. cfg: {prisonN, turnSec}
  function newState(ids, cfg, rng, now) {
    const T = traitorCount(ids.length), ord = shuffle(ids, rng);
    return { ord, i: 0, cur: ord[0], k: 0, A: [], B: [], regs: 0, pris: [], st: 'reg', vk: 0, T, need: needCatch(T),
      pn: Math.max(0, Math.min(cfg.prisonN == null ? 3 : cfg.prisonN, ids.length - 2)), tl: cfg.turnSec || 0, ts: now };
  }
  const clone = S => JSON.parse(JSON.stringify(S));
  // 다음 차례로 (감옥에 있는 사람은 건너뛴다)
  function advance(S, now) {
    const n = S.ord.length;
    for (let s = 0; s < n; s++) { S.i = (S.i + 1) % n; if (!S.pris.includes(S.ord[S.i])) break; }
    S.cur = S.ord[S.i]; S.k++; S.ts = now;
    return S;
  }
  // 학생 pid가 col('A'|'B')에 n을 등록한다. 안 되면 null, 되면 새 상태
  function register(S0, pid, col, n, now) {
    if (S0.st !== 'reg' || pid !== S0.cur || !COLS.includes(col) || !legal(S0[col], n)) return null;
    const S = clone(S0); S[col].push([n, pid]); S.regs++;
    if (n > LIMIT) { S.st = 'final'; S.why = col + '열이 999를 넘었어요'; S.vk++; }
    else if (S.A.length >= SLOTS && S.B.length >= SLOTS) { S.st = 'end'; S.res = { win: 'L', why: '30칸을 모두 채웠어요' }; }
    else if (S.regs % EVERY === 0) { S.st = 'vote'; S.vk++; }
    else advance(S, now);
    return S;
  }
  const skip = (S0, now) => (S0.st === 'reg' ? advance(clone(S0), now) : null);
  // 감옥 투표가 끝났다: picks가 감옥에 가고 이전 감옥 사람은 풀려난다
  function prison(S0, picks, now) {
    if (S0.st !== 'vote') return null;
    const S = clone(S0); S.pris = picks.slice(0, S.pn); S.st = 'reg'; return advance(S, now);
  }
  // 마지막 지목 결과로 승패를 낸다(지목한 사람이 모두 역적이어야 충신 승)
  function judge(S0, roles, picks) {
    const S = clone(S0), caught = picks.filter(p => roles[p] === 'T');
    S.st = 'end'; S.res = { win: caught.length >= S.need ? 'L' : 'T', picks, caught, why: S.why };
    return S;
  }
  // 투표 집계: votes {학생id:[지목한 id...]} → 득표 많은 순서의 id 목록 (같으면 무작위). 자기 자신과 모르는 id는 뺀다
  function tally(votes, ids, limit, rng) {
    const cnt = {};
    for (const [v, list] of Object.entries(votes)) for (const p of new Set((list || []).slice(0, limit))) if (p !== v && ids.includes(p)) cnt[p] = (cnt[p] || 0) + 1;
    return shuffle(Object.keys(cnt), rng).sort((a, b) => cnt[b] - cnt[a]);
  }

  const Loyal = { LIMIT, SLOTS, EVERY, legal, canForm, formable, hasMove, deal, traitorCount, needCatch, assign, newState, register, skip, prison, judge, tally, lastOf, shuffle };
  root.Loyal = Loyal;
  if (typeof module !== 'undefined') module.exports = Loyal;
})(globalThis);
