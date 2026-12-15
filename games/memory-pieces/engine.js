// 기억의 조각 규칙 엔진 (화면·Firebase는 index.html이 맡음).
// 그림 폴더(pictures/)의 문제 글(.txt)을 읽고, 문제·보기를 뽑고, 모둠마다 따로 푸는 진행(하트·맞힌 수)과 순위를 계산한다.
(function (root) {
  const LV = ['하', '중', '상', '최상', '극한'];
  const NOPT = [4, 4, 5, 6, 6];            // 난이도별 보기 수
  const SEC = [90, 60, 40, 25, 30];        // 난이도별 문제당 기본 시간(초)

  function mul(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  const shuffle = (a, rng) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  // 진행자용 문제 글: 제목 줄에 "기억력 게임 | 식당 | 진행자용", [문제] 아래 "01. [쉬움] 질문", [정답] 아래 "01. 서술형 정답",
  // 보기 고르기에 쓰려면 [보기] 아래 "01. 정답 | 오답1 | 오답2 | 오답3" (맨 앞이 정답). [보기]는 없어도 된다.
  const LV3 = { '쉬움': 0, '보통': 1, '어려움': 2, '하': 0, '중': 1, '상': 2, '최상': 3, '극한': 4 };
  function parseHost(text) {
    const out = { title: '', grade: 1, qs: [], errors: [], warns: [] }, lines = String(text || '').replace(/\r/g, '').split('\n'), Q = [], ans = {}, opt = {};
    let sec = '';
    for (const raw of lines) {
      const s = raw.trim(); if (!s) continue; let m;
      if ((m = s.match(/^\[(문제|정답|보기)/))) { sec = m[1]; continue; }
      if (!sec) {
        if ((m = s.match(/^(?:그림|제목)\s*[:：]\s*(.+)$/))) out.title = m[1].trim();
        else if ((m = s.match(/^등급\s*[:：]\s*(하|중|상|최상|극한)\s*$/))) out.grade = LV.indexOf(m[1]);
        else if (!out.title && s.includes('|') && (m = s.split('|').map(x => x.trim())).length >= 2 && m[1]) out.title = m[1];
        continue;
      }
      if (sec === '문제') {
        if ((m = s.match(/^(\d+)\.\s*\[([^\]]+)\]\s*(.+)$/))) {
          if (!(m[2] in LV3)) out.errors.push(`${m[1]}번 문제: 알 수 없는 난이도예요 ([${m[2]}]). 쉬움·보통·어려움 중에서 써요`);
          else if (Q.some(x => x.n === +m[1])) out.errors.push(`${m[1]}번 문제가 두 번 있어요`);
          else Q.push({ n: +m[1], lv: LV3[m[2]], q: m[3].trim() });
        }
      } else if ((m = s.match(/^(\d+)\.\s*(.+)$/))) {
        if (sec === '정답') ans[+m[1]] = m[2].trim();
        else opt[+m[1]] = m[2].split('|').map(x => x.trim()).filter(Boolean);
      }
    }
    let noMc = 0;
    for (const c of Q) {
      const a = ans[c.n], o = opt[c.n];
      if (!a) { out.errors.push(`${c.n}번 문제: 정답이 없어요`); continue; }
      const q = { lv: c.lv, q: c.q, ans: a, a: null, w: [] };
      if (o) {
        if (o.length < 2) out.errors.push(`${c.n}번 보기: 정답 하나와 오답이 하나 이상 있어야 해요 (정답 | 오답 | 오답 …)`);
        else if (new Set(o).size !== o.length) out.errors.push(`${c.n}번 보기: 같은 보기가 두 번 있어요`);
        else { q.a = o[0]; q.w = o.slice(1); if (q.w.length < NOPT[c.lv] - 1) out.warns.push(`${c.n}번 보기: 난이도 ${LV[c.lv]}는 보기 ${NOPT[c.lv]}개인데 오답이 ${q.w.length}개예요`); }
      } else noMc++;
      out.qs.push(q);
    }
    for (const k of Object.keys(ans)) if (!Q.some(c => c.n === +k)) out.warns.push(`${k}번 정답은 짝이 되는 문제가 없어요`);
    for (const k of Object.keys(opt)) if (!Q.some(c => c.n === +k)) out.warns.push(`${k}번 보기는 짝이 되는 문제가 없어요`);
    if (noMc) out.warns.push(`보기가 없는 문제 ${noMc}개 (선생님 판정 방식에서만 쓸 수 있어요)`);
    if (!Q.length) out.errors.push('문제가 하나도 없어요');
    return out;
  }
  // 보기 고르기 방식에 쓸 수 있는 문제(정답+오답), 선생님 판정 방식에 쓸 수 있는 문제(정답 글)
  const isMc = q => !!(q && q.a && q.w && q.w.length), ansOf = q => (q && (q.ans || q.a)) || '', isJd = q => !!ansOf(q);

  // 그림마다 쓰는 문제 글(.txt) 읽기
  //   그림: 이름          등급: 중
  //   [하] 질문 글        O 정답        X 오답 (오답은 여러 줄)
  function parseTxt(text) {
    if (/^\s*\[문제/m.test(String(text || ''))) return parseHost(text);
    const out = { title: '', grade: 1, qs: [], errors: [], warns: [] }, lines = String(text || '').replace(/\r/g, '').split('\n');
    const LVN = { '하': 0, '중': 1, '상': 2, '최상': 3, '극한': 4 };
    let cur = null, ln = 0;
    const fin = () => {
      if (!cur) return;
      const c = cur, tag = `줄 ${c.ln} 문제`; cur = null;
      if (!c.a) return out.errors.push(`${tag}: 정답(O)이 없어요`);
      if (!c.w.length) return out.errors.push(`${tag}: 오답(X)이 하나도 없어요`);
      const all = [c.a, ...c.w];
      if (new Set(all).size !== all.length) return out.errors.push(`${tag}: 같은 보기가 두 번 있어요`);
      if (c.w.length < NOPT[c.lv] - 1) out.warns.push(`${tag}: 난이도 ${LV[c.lv]}는 보기 ${NOPT[c.lv]}개인데 오답이 ${c.w.length}개라 보기가 ${c.w.length + 1}개만 나와요`);
      out.qs.push({ lv: c.lv, q: c.q, a: c.a, w: c.w });
    };
    for (const raw of lines) {
      ln++; const s = raw.trim(); if (!s || s[0] === '#') continue;
      let m;
      if ((m = s.match(/^(?:그림|제목)\s*[:：]\s*(.+)$/))) { out.title = m[1].trim(); continue; }
      if ((m = s.match(/^등급\s*[:：]\s*(하|중|상|최상|극한)\s*$/))) { out.grade = LVN[m[1]]; continue; }
      if ((m = s.match(/^\[(하|중|상|최상|극한)\]\s*(.+)$/))) { fin(); cur = { lv: LVN[m[1]], q: m[2].trim(), a: null, w: [], ln }; continue; }
      if ((m = s.match(/^[OoＯ○]\s+(.+)$/))) { if (!cur) out.errors.push(`줄 ${ln}: 문제 줄([하] 같은 표시) 없이 O가 나왔어요`); else if (cur.a) out.errors.push(`줄 ${ln}: 이 문제에 정답(O)이 둘이에요`); else cur.a = m[1].trim(); continue; }
      if ((m = s.match(/^[XxＸ×]\s+(.+)$/))) { if (!cur) out.errors.push(`줄 ${ln}: 문제 줄([하] 같은 표시) 없이 X가 나왔어요`); else cur.w.push(m[1].trim()); continue; }
      out.errors.push(`줄 ${ln}: 알 수 없는 줄이에요 ("${s.slice(0, 20)}")`);
    }
    fin();
    if (!out.title) out.warns.push('그림: 이름 줄이 없어요');
    if (!out.qs.length) out.errors.push('문제가 하나도 없어요');
    return out;
  }
  const countByLevel = qs => LV.map((_, k) => qs.filter(q => q.lv === k).length);

  // 고른 난이도의 문제 n개 (모자라면 가까운 난이도에서 채움)
  function pickQuestions(qs, lv, n, rng) {
    const r = rng || Math.random, pool = shuffle(qs, r).sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv));
    const seen = new Set(), pick = [];
    for (const q of pool) { if (pick.length >= n) break; if (seen.has(q.q)) continue; seen.add(q.q); pick.push(q); }
    return { qs: shuffle(pick, r), short: Math.max(0, n - pick.length) };
  }
  // 보기: 정답 + 오답 중 일부를 섞은 목록, key = 정답 위치
  function buildQuestion(q, lv, rng) {
    const r = rng || Math.random, ws = shuffle(q.w, r).slice(0, Math.max(1, NOPT[lv] - 1)), o = shuffle([q.a, ...ws], r);
    return { t: q.q, o, key: o.indexOf(q.a) };
  }
  // 선생님 판정 방식: 문제 글과 정답 글만 쓴다
  const buildJudge = q => ({ t: q.q, ans: ansOf(q) });
  // 판정 기록 M = [{모둠id: 1(맞음) | 0(틀림)}, …] 에서 모둠마다 맞힌 수
  const judgeOk = (M, pids) => Object.fromEntries(pids.map(p => [p, (M || []).filter(m => m && m[p] === 1).length]));
  // 모둠마다 다른 보기 순서(그 모둠·그 문제에서는 늘 같음)
  const order = (seed, n) => shuffle(Array.from({ length: n }, (_, i) => i), mul(hash(seed)));

  // 난이도·그림 등급에 따른 기본 값
  const defaults = (lv, grade) => ({ sec: SEC[lv], look: grade === 4 ? 300 : 120, meet: lv >= 3 ? 'oral' : 'paper' });

  // ── 한 모둠의 진행 (선생님 탭이 판정). T: {i:지금 문제, h:하트, ok:맞힌 수, gone:[지워진 보기], dl:마감, seq:처리한 횟수, done, fin:끝난 시각}
  const teamNew = (hearts, now, sec) => ({ i: 0, h: hearts, ok: 0, gone: [], dl: sec > 0 ? now + sec * 1000 : 0, seq: 0, done: false, fin: 0 });
  // k = 고른 보기(원래 순서의 번호), -1 = 시간이 지났음
  function teamAnswer(T, total, key, k, now, sec) {
    if (T.done) return T;
    if (k >= 0 && T.gone.includes(k)) return T;
    const N = { ...T, gone: T.gone.slice(), seq: T.seq + 1 };
    if (k >= 0 && k === key[T.i]) {
      N.ok++; N.i++; N.gone = [];
      if (N.i >= total) { N.done = true; N.fin = now; N.dl = 0; } else N.dl = sec > 0 ? now + sec * 1000 : 0;
    } else {
      N.h--; if (k >= 0) N.gone.push(k);
      if (N.h <= 0) { N.done = true; N.fin = now; N.dl = 0; } else N.dl = sec > 0 ? now + sec * 1000 : 0;
    }
    return N;
  }
  // 순위: 맞힌 수 많은 순, 같으면 먼저 끝낸 모둠(아직 안 끝났으면 뒤). 같으면 같은 등수.
  function rank(rows) {
    const key = r => [-r.ok, r.done ? r.fin : Infinity];
    const s = rows.slice().sort((a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1]; });
    let pos = 0;
    return s.map((r, i) => { const p = s[i - 1]; if (!(p && p.ok === r.ok && (p.done ? p.fin : Infinity) === (r.done ? r.fin : Infinity))) pos = i + 1; return { ...r, rank: pos }; });
  }
  // 합계(같은 모둠 이름끼리): tot = {이름: {ok, games}}
  function addTotals(tot, rows) {
    const t = JSON.parse(JSON.stringify(tot || {}));
    for (const r of rows) { const x = t[r.name] || (t[r.name] = { ok: 0, games: 0 }); x.ok += r.ok; x.games++; }
    return t;
  }
  const totalRank = tot => { const s = Object.entries(tot || {}).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.ok - a.ok); let pos = 0; return s.map((r, i) => { if (!(s[i - 1] && s[i - 1].ok === r.ok)) pos = i + 1; return { ...r, rank: pos }; }); };

  const api = { isMc, isJd, ansOf, buildJudge, judgeOk, parseHost, LV, NOPT, SEC, mul, hash, shuffle, parseTxt, countByLevel, pickQuestions, buildQuestion, order, defaults, teamNew, teamAnswer, rank, addTotals, totalRank };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Memory = api;
})(globalThis);
