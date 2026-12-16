// 시크릿 넘버 규칙 (화면과 무관). 전역 Secret, node에서도 require 가능.
// 상태 S(공개): { st:'play'|'end', ord:[학생], tk:{학생:[더하기,곱하기,나누기,0 티켓 장수]}, sets:지급한 세트 수,
//   board:[{a,b,t,x}] 단서판, dn:{학생:처리한 신청 번호}, ts:시작 시각, tl:제한 초 }
(function (root) {
  const TYPES = ['sum', 'prod', 'div', 'zero'];
  const NAME = { sum: '더하기', prod: '곱하기', div: '나누기', zero: '0' };
  const MAXN = 100, MIN_PLAYERS = 4;

  // 두 번호 사이(두 수는 빼고)에 있는 모든 수의 숫자 0 개수
  const zerosBetween = (a, b) => { let c = 0; for (let x = Math.min(a, b) + 1; x < Math.max(a, b); x++) c += String(x).split('0').length - 1; return c; };
  // 티켓 결과 문장. 더하기는 합이 20 이하·180 이상이면 구간만 알려 준다
  function clue(t, a, b) {
    if (t === 'sum') { const s = a + b; return s <= 20 ? '합은 3~20 사이' : s >= 180 ? '합은 180~199 사이' : '합은 ' + s; }
    if (t === 'prod') return '곱의 일의 자리는 ' + ((a * b) % 10);
    if (t === 'div') return '큰 수 ÷ 작은 수의 몫은 ' + Math.floor(Math.max(a, b) / Math.min(a, b));
    if (t === 'zero') return '두 번호 사이의 0은 ' + zerosBetween(a, b) + '개';
    return '';
  }

  // 학생마다 1~100 중 서로 다른 번호
  function assign(ids, rnd) {
    const pool = Array.from({ length: MAXN }, (_, i) => i + 1);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const o = {}; ids.forEach((p, i) => { o[p] = pool[i]; }); return o;
  }
  function newState(ids, cfg, now) {
    const tk = {}; ids.forEach(p => { tk[p] = [1, 1, 1, 1]; });
    return { st: 'play', ord: ids.slice(), tk, sets: 1, board: [], dn: {}, ts: now, tl: Math.max(1, +cfg.minutes || 15) * 60 };
  }
  // 두 학생이 같은 티켓을 내면 콘택트. 안 되면 null. secrets는 {학생:번호}
  function contact(S, secrets, a, b, t) {
    const k = TYPES.indexOf(t);
    if (S.st !== 'play' || k < 0 || a === b || !S.tk[a] || !S.tk[b] || S.tk[a][k] < 1 || S.tk[b][k] < 1) return null;
    const tk = { ...S.tk, [a]: S.tk[a].slice(), [b]: S.tk[b].slice() }; tk[a][k]--; tk[b][k]--;
    return { ...S, tk, board: [...S.board, { a, b, t, x: clue(t, secrets[a], secrets[b]) }] };
  }
  // 모든 학생에게 티켓 한 세트(4종 1장씩)를 더 준다
  function more(S) {
    if (S.st !== 'play') return null;
    const tk = {}; for (const p of S.ord) tk[p] = S.tk[p].map(v => v + 1);
    return { ...S, tk, sets: S.sets + 1 };
  }
  // 채점. ans: {학생:{학생:낸 번호}} (낸 학생만). 성공 = 전원이 제출했고 모두 모든 번호를 맞힘
  function grade(secrets, ans, ids) {
    const per = {};
    for (const p of ids) {
      const g = ans[p]; if (!g) { per[p] = { done: false, ok: 0 }; continue; }
      per[p] = { done: true, ok: ids.filter(q => +g[q] === secrets[q]).length };
    }
    const perfect = ids.filter(p => per[p].done && per[p].ok === ids.length);
    return { per, perfect, submitted: ids.filter(p => per[p].done).length, success: ids.length > 0 && perfect.length === ids.length };
  }

  const E = { TYPES, NAME, MAXN, MIN_PLAYERS, zerosBetween, clue, assign, newState, contact, more, grade };
  root.Secret = E;
  if (typeof module !== 'undefined') module.exports = E;
})(globalThis);
