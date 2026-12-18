// 텔레스트레이션 규칙 엔진 (화면·저장소와 무관한 순수 계산).
// 한 모둠이 n명이면 노트(book)도 n권. 노트 j는 j번째 사람이 제시어를 받아 시작하고, 단계마다 다음 사람에게 넘어간다.
//  단계 0: (각자 입력 모드에서만) 제시어 쓰기 / 홀수 단계: 그리기 / 짝수 단계: 추측 쓰기
(function (root) {
  const MIN_GROUP = 3;
  const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 헷갈리는 0 O 1 I 제외

  const newCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');

  const shuffle = (a, rng = Math.random) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  // 모둠 크기(size, 0=전체 한 모둠). 모둠당 최소 3명이 되도록 모둠 수를 줄이고, 인원 차이는 1명 이하.
  function groupSizes(n, size) {
    if (n < MIN_GROUP) return null;
    const k = size ? Math.max(1, Math.min(Math.ceil(n / size), Math.floor(n / MIN_GROUP))) : 1;
    return Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0));
  }
  function splitGroups(pids, size, rng) {
    const sizes = groupSizes(pids.length, size);
    if (!sizes) return null;
    const s = shuffle(pids, rng);
    let at = 0;
    return sizes.map(n => s.slice(at, (at += n)));
  }

  // 모둠 번호표 {학생id: 번호}로 모둠을 만든다. 모둠 없는 학생이나 3명 미만 모둠이 있으면 error. 모둠 안 순서(누가 누구에게 넘기나)는 섞는다.
  function groupsFromMap(ids, map, rng) {
    const by = {}, missing = ids.filter(id => !map[id]);
    if (missing.length) return { error: 'missing', ids: missing };
    ids.forEach(id => (by[map[id]] = by[map[id]] || []).push(id));
    const nums = Object.keys(by).sort((a, b) => a - b);
    if (!nums.length) return { error: 'none' };
    const small = nums.filter(n => by[n].length < MIN_GROUP);
    if (small.length) return { error: 'small', nums: small.map(Number) };
    return { groups: nums.map(n => shuffle(by[n], rng)) };
  }

  // 단계 수: 가장 작은 모둠 인원을 넘을 수 없다(넘으면 같은 노트를 두 번 받게 됨). 0이면 자동(최대 6).
  const resolveSteps = (sizes, want) => { const m = Math.min(...sizes); return want ? Math.max(2, Math.min(want, m)) : Math.min(6, m); };
  function plan(n, size, wantSteps) {
    const sizes = groupSizes(n, size);
    return sizes && { sizes, steps: resolveSteps(sizes, wantSteps) };
  }

  const stepType = r => (r === 0 ? 'word' : r % 2 ? 'draw' : 'guess');
  const holderIdx = (n, book, r) => (book + r - 1) % n;               // r단계에서 노트 book을 가진 사람의 순번
  const bookIdx = (n, i, r) => (((i - (r - 1)) % n) + n) % n;          // r단계에서 i번째 사람이 가진 노트

  // 한 노트의 전체 기록: [{t:'word',d}, {t:'draw',by,d}, {t:'guess',by,d}, ...]
  function chain(order, book, words, subs, steps) {
    const n = order.length, out = [{ t: 'word', d: words[order[book]] || '' }];
    for (let r = 1; r <= steps; r++) {
      const by = order[holderIdx(n, book, r)], s = (subs[r] || {})[by];
      out.push({ t: stepType(r), by, d: s ? s.d : '' });
    }
    return out;
  }

  const cleanText = (s, max) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);
  function parseWordList(text) {
    return [...new Set(String(text || '').split(/[\n,]/).map(w => cleanText(w, 20)).filter(Boolean))].slice(0, 300);
  }

  // 사람마다 서로 다른 제시어(풀이 모자라면 되풀이)
  function pickWords(pids, pool, rng) {
    const s = shuffle(pool, rng), m = {};
    pids.forEach((p, i) => (m[p] = s[i % s.length]));
    return m;
  }
  // 각자 쓴 제시어는 모둠 안에서 다음 사람이 그린다 (자기 것을 그리지 않도록). 비어 있으면 대신 쓸 단어를 뽑는다.
  function wordsFromWritten(groups, written, fallbackPool, rng) {
    const m = {}, spare = shuffle(fallbackPool, rng);
    groups.forEach(g => g.forEach((p, i) => { m[g[(i + 1) % g.length]] = cleanText(written[p], 12) || spare.pop() || '그림'; }));
    return m;
  }

  const Engine = { MIN_GROUP, newCode, shuffle, groupSizes, splitGroups, groupsFromMap, resolveSteps, plan, stepType, holderIdx, bookIdx, chain, cleanText, parseWordList, pickWords, wordsFromWritten };
  root.Engine = Engine;
  if (typeof module !== 'undefined') module.exports = Engine;
})(globalThis);
