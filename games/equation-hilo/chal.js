// 수식 하이로우 도전모드 화면: 모둠 화면(tableUI), 혼자 연습(practice), 방(room), 게임 방법(how). 규칙은 chal-engine.js.
(function (root) {
  const C = root.HiloC, SYM = C.SYM, SUITN = C.SUIT;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const json = (s, d) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };
  const $ = id => document.getElementById(id);
  const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const tickAll = now => document.querySelectorAll('[data-dl]').forEach(el => { el.textContent = mmss(Math.max(0, Math.ceil((+el.dataset.dl - now()) / 1000))); });
  const REVIEW_SEC = 25, SIDE = { hi: '하이', lo: '로우', sw: '스윙' };
  const card = (c, cls) => `<span class="pc s${C.suit(c)} ${cls || ''}">${C.val(c)}<small>${SUITN[C.suit(c)]}</small></span>`;
  const back = cls => `<span class="pc hid ${cls || ''}">?</span>`;

  // ───────────── 내 모둠 화면 (방 학생·연습이 같이 씀) ─────────────
  // vm: {T, me, nameOf, hid 내 비공개 카드, sub 낸 수식, busy, onAct(a,x), onSubmit(s), repaint, next|null, again|null, now, noClock}
  const EQ = { key: '', mode: 'hi', tab: 'A', A: [], B: [], RA: [], RB: [] }; // 수식 만드는 중인 칸(다시 그려도 남는다)
  function tableUI(box, vm) {
    const T = vm.T, me = vm.me, st = T.st, ord = T.ord || [], inOrd = ord.includes(me), live = !!(T.live && T.live.includes(me));
    const key = T.rd + '/' + me; if (EQ.key !== key) { EQ.key = key; EQ.mode = 'hi'; EQ.tab = 'A'; EQ.A = Array(7).fill(null); EQ.B = Array(7).fill(null); EQ.RA = [0, 0, 0, 0]; EQ.RB = [0, 0, 0, 0]; }
    const nm = p => vm.nameOf(p) + (p === me && vm.nameOf(p) !== '나' ? ' (나)' : '');
    const hand = live && vm.hid != null && T.open && T.open[me] && T.open[me].length === 3 ? C.handOf(T, me, vm.hid) : null;
    function cur() { const b = EQ.mode === 'sw' && EQ.tab === 'B'; return { s: b ? EQ.B : EQ.A, r: b ? EQ.RB : EQ.RA }; }
    const evalS = (s, r) => (s.every(v => v != null) ? C.build(hand, { n: [s[0], s[2], s[4], s[6]], o: [s[1], s[3], s[5]], r: r.map(x => !!x) }) : null);
    const spec = p => { const x = (T.ops[p] || []).filter(o => o === '*').length, r = (T.rt && T.rt[p]) || 0; return `<span class="ops">${x ? `<i class="x">×${x > 1 ? x : ''}</i>` : ''}${r ? `<i class="x">√${r > 1 ? r : ''}</i>` : ''}</span>`; };
    const seat = p => {
      if (!ord.includes(p)) return `<div class="seat out"><div class="nm"><b>${esc(nm(p))}</b><span>칩 ${T.chips[p]}</span></div><div class="st">칩이 없어서 구경해요</div></div>`;
      const sh = st === 'end' && T.res && T.res.hid[p] != null ? T.res.hid[p] : p === me ? vm.hid : null, fold = !(T.live || []).includes(p);
      let s = ''; const turn = st === 'bet' && T.turn === p;
      if (fold) s = '포기했어요'; else if (st === 'bet') s = turn ? '◀ 지금 차례' : `이번 베팅 ${T.put[p]}칩`; else if (st === 'build') s = '수식 만드는 중';
      if (st === 'end' && T.res) s = fold ? '포기' : T.res.gain[p] ? `+${T.res.gain[p]}칩` : '';
      return `<div class="seat${p === me ? ' me' : ''}${turn ? ' turn' : ''}${fold ? ' fold' : ''}"><div class="nm"><b>${esc(nm(p))}</b><span>칩 ${T.chips[p]}</span></div>
        <div class="cs">${sh != null ? card(sh, p === me && st !== 'end' ? 'mine' : '') : back()}${(T.open[p] || []).map(c => card(c)).join('')}${spec(p)}</div><div class="st">${esc(s)}</div></div>`;
    };
    let head, body = '';
    if (st === 'done') {
      const rk = C.rank(T);
      box.innerHTML = `<div class="top"><h2>게임 끝</h2></div><h3>칩 순위</h3><table class="tb"><tr><th>순위</th><th>이름</th><th>칩</th></tr>${rk.map((p, i) => `<tr><td>${i + 1}</td><td>${esc(nm(p))}</td><td>${T.chips[p]}</td></tr>`).join('')}</table>
        ${vm.again ? '<div class="row"><button class="go big" id="again">다시 하기</button></div>' : '<p class="mute">선생님이 다음 게임을 정해요.</p>'}`;
      const a = box.querySelector('#again'); if (a) a.onclick = vm.again; return;
    }
    const dl = st === 'bet' ? (vm.noClock ? null : T.ts + C.ACT_SEC * 1000) : st === 'build' ? T.dl : null;
    head = `<div class="top"><span class="turn">${T.rd} / ${T.rds}판 · ${st === 'bet' ? T.ph + '차 베팅 · ' : ''}판돈 ${T.pot}칩</span>${dl ? `<span class="clock"><span class="mute">${st === 'bet' ? '이 차례' : '남은 시간'}</span><span class="timer" data-dl="${dl}"></span></span>` : ''}</div>`;
    const seats = `<div class="seats">${T.all.map(seat).join('')}</div>`;
    if (st === 'bet') {
      if (!inOrd) body = '<p class="mute">칩이 없어서 이번 판은 구경해요.</p>';
      else if (!live) body = '<p class="mute">포기했어요. 다른 친구들이 계속해요.</p>';
      else {
        const L = C.legal(T, me);
        body = `<h3>${T.ph === 1 ? '1차' : '최종'} 베팅</h3><p class="mute">비공개 카드는 나만 봐요(진한 칸). 최고 ${T.cur}칩 · 내가 건 칩 ${T.put[me]} · 더 걸 수 있는 한도 ${T.cap}칩${T.ph === 1 ? '<br>1차가 끝나면 오픈 카드가 1장 더 나와요.' : ''}</p>` +
          (L ? `<div class="tickets"><button data-a="f"${vm.busy ? ' disabled' : ''}>포기</button>${L.check ? `<button data-a="k"${vm.busy ? ' disabled' : ''}>체크</button>` : `<button data-a="c"${vm.busy ? ' disabled' : ''}>콜 (${L.call}칩)</button>`}${L.raise.map(x => `<button data-a="r" data-x="${x}"${vm.busy ? ' disabled' : ''}>${x}칩 올리기</button>`).join('')}</div>` : `<p class="mute">${esc(nm(T.turn))} 차례예요.</p>`);
      }
    } else if (st === 'build') {
      if (!live) body = '<p class="mute">이번 판은 포기해서 구경해요. 다른 친구들이 수식을 만들어요.</p>';
      else if (vm.sub) {
        const e = hand && C.build(hand, vm.sub.a), f = hand && vm.sub.s === 'sw' ? C.build(hand, vm.sub.b) : null;
        body = `<h3>제출했어요</h3><p>${SIDE[vm.sub.s]} · ${e ? esc(C.eqText(e)) : ''}${f ? '<br>로우용 · ' + esc(C.eqText(f)) : ''}</p><p class="mute">다른 친구들을 기다려요.</p>`;
      } else if (!hand) body = '<p class="mute">카드를 받는 중…</p>';
      else body = builder(hand);
    } else if (st === 'end' && T.res) {
      const r = T.res;
      body = `<h3>결과</h3>${r.why.map(w => `<p class="${/성공|가져|승리/.test(w) ? 'ok' : ''}">${esc(w)}</p>`).join('')}
        <table class="tb"><tr><th>이름</th><th>낸 수식</th><th>칩</th></tr>${ord.map(p => { const e = r.eqs[p];
          const tx = e ? `${SIDE[e.s]} · ${esc(e.a)}${e.b ? '<br>로우용 · ' + esc(e.b) : ''}` : r.live.includes(p) ? (Object.keys(r.eqs).length || r.live.length > 1 ? '수식을 내지 못했어요' : '') : '포기';
          return `<tr><td>${esc(nm(p))}</td><td>${tx}</td><td>${T.chips[p]}${r.gain[p] ? ` <b class="ok">+${r.gain[p]}</b>` : ''}</td></tr>`; }).join('')}</table>
        ${vm.next ? `<div class="row"><button class="go big" id="next">${T.rd >= T.rds ? '결과 보기' : '다음 판'}</button></div>` : `<p class="mute">${T.rd >= T.rds ? '곧 순위가 나와요' : '다음 판까지'} <span class="timer" data-dl="${T.te + REVIEW_SEC * 1000}"></span></p>`}`;
    }
    box.innerHTML = head + seats + body;
    box.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => vm.onAct(b.dataset.a, +b.dataset.x || 0); });
    const nx = box.querySelector('#next'); if (nx) nx.onclick = vm.next;
    wireBuilder(box, hand, vm);
    tickAll(vm.now);

    function builder(h) {
      const { s, r } = cur(), e = evalS(s, r), full = s.every(v => v != null), nr = r.filter(Boolean).length;
      const usedN = s.filter((v, i) => i % 2 === 0 && v != null), usedO = s.filter((v, i) => i % 2 === 1 && v != null);
      const ok = EQ.mode === 'sw' ? evalS(EQ.A, EQ.RA) && evalS(EQ.B, EQ.RB) : evalS(EQ.A, EQ.RA);
      return `<h3>수식 만들기</h3>
        <p class="mute">숫자 카드 4장을 모두 한 번씩, 연산자 카드 3장을 골라 수식을 만들어요(나누기는 꼭 써요). 곱하기·나누기를 먼저 계산해요.${h.ops.length > 3 ? '<br>연산자 카드가 ' + h.ops.length + '장이에요. 쓰지 않을 카드는 버리는 거예요.' : ''}${h.rt ? '<br>루트 카드 ' + h.rt + '장: 숫자 ' + h.rt + '개까지 √를 씌울 수 있어요.' : ''}<br>하이는 <b>20</b>에, 로우는 <b>1</b>에 가까울수록 이겨요. 스윙은 수식 2개로 둘 다 혼자 이겨야 해요.</p>
        <div class="tickets" id="md">${['hi', 'lo', 'sw'].map(k => `<button data-m="${k}" aria-pressed="${EQ.mode === k}">${SIDE[k]}</button>`).join('')}</div>
        ${EQ.mode === 'sw' ? `<div class="tickets" style="margin-top:8px">${[['A', '하이용 수식'], ['B', '로우용 수식']].map(([k, t]) => `<button data-t="${k}" aria-pressed="${EQ.tab === k}">${t}${(k === 'A' ? evalS(EQ.A, EQ.RA) : evalS(EQ.B, EQ.RB)) ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
        <div class="eqrow">${s.map((v, i) => `<button class="sl${v != null ? ' f' : ''}" data-s="${i}" aria-label="${i % 2 ? '연산자' : '숫자'} 칸">${v == null ? '' : i % 2 ? SYM[h.ops[v]] : (r[i / 2] ? '√' : '') + C.val(h.cards[v])}</button>`).join('')}<span class="res">${e ? '= ' + esc(C.show(e.v)) : full ? '계산할 수 없어요' : ''}</span></div>
        ${h.rt ? `<div class="rtrow"><span>루트(√) 씌우기</span>${[0, 1, 2, 3].map(k => `<button data-r="${k}" aria-pressed="${!!r[k]}"${s[2 * k] == null || (!r[k] && nr >= h.rt) ? ' disabled' : ''}>${k + 1}번째</button>`).join('')}</div>` : ''}
        <div class="pool">${h.cards.map((c, i) => `<button class="pc s${C.suit(c)}" data-n="${i}"${usedN.includes(i) ? ' disabled' : ''}>${C.val(c)}<small>${SUITN[C.suit(c)]}</small></button>`).join('')}<span class="sep"></span>${h.ops.map((o, j) => `<button class="pc op" data-o="${j}" aria-label="${C.NAME[o]}"${usedO.includes(j) ? ' disabled' : ''}>${SYM[o]}</button>`).join('')}</div>
        <div class="row"><button id="clr">이 수식 지우기</button><button class="go big" id="sm"${ok ? '' : ' disabled'}>제출</button></div>`;
    }
    function wireBuilder(bx, h, v) {
      if (!h) return;
      const again = () => v.repaint();
      bx.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { EQ.mode = b.dataset.m; EQ.tab = 'A'; again(); }; });
      bx.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { EQ.tab = b.dataset.t; again(); }; });
      bx.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { const i = +b.dataset.s, c = cur(); c.s[i] = null; if (i % 2 === 0) c.r[i / 2] = 0; again(); }; });
      bx.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => { const c = cur(), i = [0, 2, 4, 6].find(x => c.s[x] == null); if (i != null) c.s[i] = +b.dataset.n; again(); }; });
      bx.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { const c = cur(), i = [1, 3, 5].find(x => c.s[x] == null); if (i != null) c.s[i] = +b.dataset.o; again(); }; });
      bx.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => { const c = cur(), k = +b.dataset.r; c.r[k] = c.r[k] ? 0 : 1; again(); }; });
      const cl = bx.querySelector('#clr'); if (cl) cl.onclick = () => { const c = cur(); c.s.fill(null); c.r.fill(0); again(); };
      const sm = bx.querySelector('#sm'); if (sm) sm.onclick = () => {
        const eq = (s, r) => ({ n: [s[0], s[2], s[4], s[6]], o: [s[1], s[3], s[5]], r: r.map(x => !!x) });
        v.onSubmit({ s: EQ.mode, a: eq(EQ.A, EQ.RA), b: EQ.mode === 'sw' ? eq(EQ.B, EQ.RB) : null });
      };
    }
  }

  // ───────────── 혼자 연습: 컴퓨터 친구 ─────────────
  // env: {app, setHow}
  function practice(app, o, env) {
    const n = [3, 4].includes(+o.n) ? +o.n : 3, ids = ['me', 'a', 'b', 'c'].slice(0, n), NM = { me: '나', a: '컴퓨터 1', b: '컴퓨터 2', c: '컴퓨터 3' }, nm = p => NM[p];
    const rounds = [3, 5, 7].includes(+o.rounds) ? +o.rounds : 5, bs = [60, 90, 120].includes(+o.bs) ? +o.bs : 90, rootOn = !!+o.root;
    let T, hid, ext, mySub = null, iv, last = 0;
    const now = () => Date.now(), gap = (e, t) => (e ? C.dist(e.v, t) : 99);
    if (env.setHow) env.setHow(true);
    function strength(p) { // 아직 못 받은 카드는 평균(5)으로 가정하고 가장 좋은 수식으로 얼마나 가까운지
      const cards = [hid[p], ...T.open[p]]; while (cards.length < 4) cards.push(5 * 4 + 1);
      const h = { cards, ops: T.ops[p], rt: T.rt[p] }; return Math.min(gap(C.best(h, 20), 20), gap(C.best(h, 1), 1));
    }
    function aiAct(p) {
      const L = C.legal(T, p), q = strength(p), free = L.check;
      if (q <= 0.6 && L.raise.length && T.cur < 2 && Math.random() < 0.7) return ['r', L.raise[0]]; // 연달아 올리기 방지: 판돈 폭주를 막는다
      if (q <= 3 || Math.random() < 0.15) return free ? ['k', 0] : ['c', 0];
      return free ? ['k', 0] : ['f', 0];
    }
    function aiSub(p) {
      const h = C.handOf(T, p, hid[p]), hi = C.best(h, 20), lo = C.best(h, 1);
      if (gap(hi, 20) < 1e-9 && gap(lo, 1) < 1e-9) return { s: 'sw', a: hi.eq, b: lo.eq };
      return gap(hi, 20) <= gap(lo, 1) ? { s: 'hi', a: hi.eq } : { s: 'lo', a: lo.eq };
    }
    const aiSubs = () => Object.fromEntries(ids.filter(p => p !== 'me' && T.live.includes(p)).map(p => [p, aiSub(p)]));
    function deal() { const r = C.nextRound(T, Math.random, now()); T = r.T; hid = r.hid; ext = r.ext; mySub = null; last = now(); paint(); }
    function newGame() { T = C.start(ids, { chips: 10, rounds, root: rootOn, bs }); deal(); }
    function doSettle(extra) { T = C.settle(T, { ...(mySub ? { me: mySub } : {}), ...aiSubs() }, hid, now()); paint(); }
    function tick() {
      if (!T) return;
      if (T.st === 'bet' && T.turn !== 'me' && now() - last > 900) { const [a, x] = aiAct(T.turn); T = C.act(T, T.turn, a, x, now(), ext) || T; last = now(); paint(); }
      else if (T.st === 'build' && (!T.live.includes('me') || mySub || now() >= T.dl)) doSettle();
      tickAll(now);
    }
    function paint() {
      if (!$('pt')) return;
      tableUI($('pt'), { T, me: 'me', nameOf: nm, hid: hid && hid.me != null ? hid.me : null, sub: mySub, now, noClock: true,
        onAct: (a, x) => { const r = C.act(T, 'me', a, x, now(), ext); if (r) { T = r; last = now(); } paint(); },
        onSubmit: s => { mySub = s; paint(); }, repaint: paint, next: T.st === 'end' ? deal : null, again: newGame });
    }
    app.innerHTML = `<section class="card"><div class="top"><h2>도전모드 연습</h2><span class="mute">컴퓨터 친구 ${n - 1}명 · ${rounds}판${rootOn ? ' · 루트 카드 있음' : ''}${o.qr ? ' · 기록은 남지 않아요' : ''}</span></div><div id="pt"></div></section>`;
    iv = setInterval(tick, 500); newGame();
    return () => clearInterval(iv);
  }

  // ───────────── 방: 모둠(3~6명)마다 각자 기기로 ─────────────
  // env: {app, store, code, role, pid, Room, Start, toast, leave, setHow}
  function room(env) {
    const { app, store, code, role, pid, Room, Start, toast } = env, R = c => 'rooms/' + c;
    if (env.setHow) env.setHow(true);
    const KEYS = ['game', 'hostUid', 'phase', 'cfg', 'players', 'gs', 'grp'];
    let r = {}, seen = new Set(), unsubs = [], curKey = null, pend = 0, stopLocal = () => {};
    const players = () => r.players || {}, nameOf = p => (players()[p] && players()[p].name) || '?', groups = () => r.grp || {};
    const gs = () => json(r.gs, null), cfg = () => ({ rounds: 5, chips: 10, bs: 90, gsize: 4, root: 0, ...(r.cfg || {}) });
    const schedule = () => { if (!pend) pend = setTimeout(() => { pend = 0; route(); }, 0); };
    for (const k of KEYS) unsubs.push(store.on(R(code) + '/' + k, v => { r[k] = v; seen.add(k); schedule(); }));
    if (role === 'host') { Room.qrToggle(code); for (const k of ['priv', 'subs', 'sec']) unsubs.push(store.on(R(code) + '/' + k, v => { r[k] = v; schedule(); })); }
    else { unsubs.push(store.on(R(code) + '/priv/' + pid, v => { r.mypriv = v; schedule(); })); for (const k of ['act', 'eq']) unsubs.push(store.on(R(code) + '/subs/' + k + '/' + pid, v => { r['my' + k] = v; schedule(); })); }
    function route() {
      if (seen.size < KEYS.length) return;
      if (r.phase == null) return env.leave('방이 닫혔어요');
      if (role === 'player' && !players()[pid]) return env.leave('방에서 나갔어요');
      const v = role === 'host' ? (r.phase === 'lobby' ? hostLobby : hostPlay) : (r.phase === 'lobby' ? playerLobby : playerPlay);
      if (v.id !== curKey) { curKey = v.id; stopLocal(); stopLocal = () => {}; app.innerHTML = ''; v.build(); }
      v.refresh(); if (role === 'host') poll();
    }
    function push(S, extra) {
      const upd = { gs: JSON.stringify(S), ...(extra || {}) }; r.gs = upd.gs;
      store.update(R(code), upd).catch(e => { console.error(e); toast('저장하지 못했어요. 인터넷을 확인하세요'); });
      schedule();
    }
    // 선생님 탭이 판정한다. 학생이 쓴 값은 판 번호(r)와 차례 번호(k)가 맞는 것만 본다
    function poll() {
      const S = gs(); if (!S || r.phase !== 'play' || !r.priv) return;
      const now = store.now(), subs = r.subs || {}, acts = subs.act || {}, eqs = subs.eq || {}, sec = json(r.sec, {}), tables = { ...S.tables }, upd = {}; let changed = false, secChanged = false;
      for (const [k, T0] of Object.entries(tables)) {
        let T = T0; if (T.st === 'done') continue;
        const hid = {}; for (const p of T.ord || []) { const v = r.priv[p]; if (v && v.r === T.rd) hid[p] = v.h; }
        const ext = (sec[k] && sec[k].ext) || {};
        if ((T.ord || []).some(p => hid[p] == null)) continue; // 비공개 카드가 아직 안 왔으면 다음에
        if (T.st === 'bet') {
          const v = json(acts[T.turn] && acts[T.turn].d, null);
          let N = null;
          if (v && v.r === T.rd && v.k === T.ak) N = C.act(T, T.turn, v.a, v.x, now, ext);
          if (!N && now >= T.ts + C.ACT_SEC * 1000) N = C.auto(T, now, ext);
          if (N) T = N;
        } else if (T.st === 'build') {
          const got = {}; for (const p of T.live) { const v = json(eqs[p] && eqs[p].d, null); if (v && v.r === T.rd) got[p] = v; }
          if (T.live.every(p => got[p]) || now >= T.dl) T = C.settle(T, got, hid, now);
        } else if (T.st === 'end' && now >= T.te + REVIEW_SEC * 1000) {
          const nr = C.nextRound(T, Math.random, now); T = nr.T;
          if (nr.hid) { for (const p of T.ord) upd['priv/' + p] = { h: nr.hid[p], r: T.rd }; sec[k] = { ext: nr.ext }; secChanged = true; }
        }
        if (T !== T0) { tables[k] = T; changed = true; }
      }
      if (secChanged) upd.sec = JSON.stringify(sec);
      if (changed) push({ ...S, tables }, upd);
    }
    async function startGame() {
      const ids = Object.keys(players()), grp = groups(), c = cfg();
      if (ids.some(p => !grp[p])) return toast('모둠이 없는 학생이 있어요');
      const now = store.now(), tables = {}, priv = {}, sec = {};
      for (const k of [...new Set(ids.map(p => grp[p]))]) {
        const m = ids.filter(p => grp[p] === k); if (m.length < 3 || m.length > 6) return toast('한 모둠은 3~6명이어야 해요');
        const nr = C.nextRound(C.start(m, { chips: c.chips, rounds: c.rounds, root: !!c.root, bs: c.bs }), Math.random, now);
        tables[k] = nr.T; m.forEach(p => { priv[p] = { h: nr.hid[p], r: 1 }; }); sec[k] = { ext: nr.ext };
      }
      r.gs = JSON.stringify({ tables, ts: now });
      await store.update(R(code), { phase: 'play', gs: r.gs, priv, sec: JSON.stringify(sec), subs: null });
    }

    // ── 선생님: 대기실 ──
    const closeRoom = async () => { if (confirm('방을 닫을까요? 학생들의 기록이 모두 지워져요.')) { localStorage.removeItem('hilo-host-room'); await store.remove(R(code)); } };
    const setCfg = (k, v) => { r.cfg = { ...cfg(), [k]: v }; store.set(R(code) + '/cfg', r.cfg); };
    const sel = (id, label, opts, cur) => `<label><span>${label}</span><select id="${id}">${opts.map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
    const hostLobby = { id: 'hostLobby', sig: '',
      build() {
        const c = cfg();
        app.innerHTML = `<div class="grid2 lobby"><section class="card"><h2>도전모드 설정</h2>
          ${sel('cR', '판 수', [[3, '3판'], [5, '5판'], [7, '7판']], c.rounds)}${sel('cC', '처음 칩', [[8, '8칩'], [10, '10칩'], [15, '15칩']], c.chips)}${sel('cB', '수식 시간', [[60, '60초'], [90, '90초'], [120, '120초']], c.bs)}${sel('cT', '루트 카드', [[0, '넣지 않기'], [1, '넣기']], c.root ? 1 : 0)}
          <p class="mute">원본 규칙이에요. 베팅을 두 번 하고(콜·레이즈·폴드·체크), 칩을 모두 잃으면 탈락해요. 4명 이상 모둠은 3명이 남거나 정해진 판이 끝나면 칩 순서로 순위를 내요.</p></section>
          <section class="card qrcard"><div class="qr" role="img" aria-label="학생 입장 QR 코드">${Room.qr(Room.linkFor(code))}</div></section></div>
          <section class="card">${Room.whoHead('참가한 학생')}<p class="mute" id="info"></p><p class="mute" id="tsum"></p><div id="tm"></div></section>`;
        $('cR').onchange = () => setCfg('rounds', +$('cR').value); $('cC').onchange = () => setCfg('chips', +$('cC').value); $('cB').onchange = () => setCfg('bs', +$('cB').value); $('cT').onchange = () => setCfg('root', +$('cT').value);
        $('close').onclick = closeRoom; $('start').onclick = () => startGame().catch(e => { console.error(e); toast('시작하지 못했어요'); });
        this.sig = '';
      },
      refresh() {
        const ids = Object.keys(players()), grp = groups(), size = cfg().gsize;
        $('cnt').textContent = `(${ids.length}명)`;
        const sig = JSON.stringify([ids, grp, size]);
        if (sig !== this.sig) {
          this.sig = sig;
          Start.groupAssign($('tm'), { ids, joined: players(), nameOf, groups: grp, size, min: 3, max: 6, label: k => k + '모둠',
            onSize: n => setCfg('gsize', n), onRemove: id => store.remove(R(code) + '/players/' + id),
            onChange: gr => { r.grp = Object.keys(gr).length ? gr : null; store.set(R(code) + '/grp', r.grp); schedule(); } });
        }
        const cnt = {}; ids.forEach(p => { if (grp[p]) cnt[grp[p]] = (cnt[grp[p]] || 0) + 1; });
        const ks = Object.keys(cnt).sort((a, b) => a - b), bad = ks.some(k => cnt[k] < 3 || cnt[k] > 6);
        $('tsum').textContent = ks.map(k => `${k}모둠 ${cnt[k]}명`).join(' · ') || '아직 모둠이 없어요';
        $('info').textContent = !ids.length ? '학생이 들어오면 모둠을 짜세요' : ids.some(p => !grp[p]) ? '모든 학생에게 모둠을 정해 주세요' : bad ? '한 모둠은 3~6명이어야 해요' : `${ks.length}개 모둠이 겨뤄요`;
        $('start').disabled = !ids.length || ids.some(p => !grp[p]) || bad;
      } };

    // ── 선생님: 진행 화면 (프로젝터) ──
    const LABEL = { bet: '베팅 중', build: '수식 만드는 중', end: '결과', done: '끝' };
    const hostPlay = { id: 'hostPlay',
      build() { app.innerHTML = '<div id="hp"></div>'; const iv = setInterval(() => { poll(); tickAll(store.now); }, 1000); stopLocal = () => clearInterval(iv); },
      refresh() {
        const S = gs(); if (!S) { $('hp').innerHTML = '<p class="mute">불러오는 중…</p>'; return; }
        const ks = Object.keys(S.tables).sort((a, b) => a - b), eqs = (r.subs && r.subs.eq) || {}, all = ks.every(k => S.tables[k].st === 'done');
        const cards = ks.map(k => { const T = S.tables[k], dl = T.st === 'bet' ? T.ts + C.ACT_SEC * 1000 : T.st === 'build' ? T.dl : null;
          const stat = p => { if (!(T.live || []).includes(p)) return T.st === 'end' && T.res && T.res.gain[p] ? `+${T.res.gain[p]}칩` : '포기'; if (T.st === 'bet') return T.turn === p ? '◀ 차례' : `${T.put[p]}칩 걸었어요`;
            if (T.st === 'build') return (json(eqs[p] && eqs[p].d, null) || {}).r === T.rd ? '제출했어요' : '만드는 중'; return T.res && T.res.gain[p] ? `+${T.res.gain[p]}칩` : ''; };
          const open = p => (T.open && T.open[p] ? T.open[p].map(c => card(c)).join('') : '');
          const rows = (T.st === 'done' ? C.rank(T) : T.all).map((p, i) => `<tr><td>${T.st === 'done' ? i + 1 : ''}</td><td>${esc(nameOf(p))}</td><td>${T.chips[p]}</td><td>${T.st === 'done' || !(T.ord || []).includes(p) ? '' : open(p)}</td><td>${esc(T.st === 'done' ? '' : (T.ord || []).includes(p) ? stat(p) : '탈락')}</td></tr>`).join('');
          return `<section class="card"><div class="top"><h2>${esc(k)}모둠</h2><span class="mute">${T.st === 'done' ? '끝' : T.rd + ' / ' + T.rds + '판'} · ${LABEL[T.st]}${T.st === 'bet' ? ' ' + T.ph + '차' : ''}${dl ? ` <span class="timer" data-dl="${dl}"></span>` : ''}</span></div>
            <table class="tb"><tr><th>${T.st === 'done' ? '순위' : ''}</th><th>이름</th><th>칩</th><th>${T.st === 'done' ? '' : '오픈 카드'}</th><th>${T.st === 'done' ? '' : '상태'}</th></tr>${rows}</table>${T.st !== 'done' ? `<p class="mute">판돈 ${T.pot || 0}칩</p>` : ''}${T.st === 'end' && T.res ? `<p class="mute">${esc(T.res.why.join(' · '))}</p>` : ''}</section>`; }).join('');
        const ctl = all ? '<button class="go big" id="again">새 게임</button><button class="warn" id="close2">방 닫기</button>' : '<button class="go" id="skip">결과 바로 넘기기</button><button class="warn" id="stop">지금 끝내기</button>';
        $('hp').innerHTML = `<div class="grid2 big">${cards}</div><section class="card"><div class="row">${ctl}</div></section>`;
        const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
        on('skip', () => { const s = gs(), now = store.now(), t = { ...s.tables }; for (const k of Object.keys(t)) if (t[k].st === 'end') t[k] = { ...t[k], te: now - REVIEW_SEC * 1000 - 1 }; push({ ...s, tables: t }); });
        on('stop', () => { if (confirm('지금 끝내고 순위를 낼까요?')) { const s = gs(), t = {}; for (const k of Object.keys(s.tables)) t[k] = C.abort(s.tables[k]); push({ ...s, tables: t }); } });
        on('again', () => store.update(R(code), { phase: 'lobby', gs: null, priv: null, sec: null, subs: null }));
        on('close2', closeRoom);
        tickAll(store.now);
      } };

    // ── 학생 ──
    const playerLobby = { id: 'playerLobby',
      build() { app.innerHTML = '<section class="card"><h2 id="who"></h2><p>선생님이 시작할 때까지 기다려요.</p><p class="mute" id="n"></p></section>'; },
      refresh() { const g = groups()[pid]; $('who').textContent = nameOf(pid) + '님, 들어왔어요'; $('n').textContent = (g ? g + '모둠 · ' : '') + Object.keys(players()).length + '명이 들어와 있어요'; } };
    const playerPlay = { id: 'playerPlay',
      build() { app.innerHTML = '<section class="card" id="tb"></section>'; const iv = setInterval(() => tickAll(store.now), 500); stopLocal = () => clearInterval(iv); },
      refresh() {
        const S = gs(), T = S && S.tables[groups()[pid]];
        if (!T) { $('tb').innerHTML = '<p class="mute">모둠을 찾는 중…</p>'; return; }
        const mine = v => { const o = json(v && v.d, null); return o && o.r === T.rd ? o : null; };
        const act = mine(r.myact), sub = mine(r.myeq), busy = !!(act && act.k === T.ak && T.turn === pid);
        const send = (key, val, mark) => { const d = JSON.stringify({ r: T.rd, ...val }); r[mark] = { d }; store.set(R(code) + '/subs/' + key + '/' + pid, { d }).catch(e => { console.error(e); toast('보내지 못했어요. 다시 해 보세요'); }); this.refresh(); };
        tableUI($('tb'), { T, me: pid, nameOf, hid: r.mypriv && r.mypriv.r === T.rd ? r.mypriv.h : null, sub, busy, now: store.now,
          onAct: (a, x) => send('act', { k: T.ak, a, x }, 'myact'), onSubmit: s => send('eq', s, 'myeq'), repaint: () => this.refresh(), next: null, again: null });
      } };

    return () => { stopLocal(); unsubs.forEach(f => f()); Room.qrToggle(null); };
  }

  // ───────────── 게임 방법 ─────────────
  const how = (() => {
    const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); return d; };
    const cd = (t, st) => `<span style="display:inline-block;min-width:50px;text-align:center;padding:10px 8px;margin:3px;border:3px solid var(--c);background:var(--well);font:400 26px var(--serif);${st || ''}">${t}</span>`;
    const op = t => `<span style="display:inline-block;width:46px;height:46px;line-height:40px;text-align:center;margin:3px;border:3px solid var(--mute);border-radius:50%;font:400 24px var(--serif)">${t}</span>`;
    const box = (small, big) => `<div class="hw-box"><small>${small}</small><b>${big}</b></div>`;
    return { title: '게임 방법', scenes: [
      { text: '원본 규칙 도전모드예요. 숫자 카드(0~10, 무늬 4가지)와 곱하기 카드가 있고, 곱하기와 나누기를 먼저 계산해요. 모두 칩을 가지고 시작해요.', ms: 10000, run(st) { fade(st, `<div class="hw-fig">${cd('?', 'border-style:dashed;color:var(--mute)')}${cd('4')}${cd('7')}<span class="hw-mark">+</span>${op('+')}${op('−')}${op('÷')}</div>`); } },
      { text: '카드는 비공개 1장과 오픈 2장을 받아요. 오픈 카드로 곱하기가 나오면 숫자 카드를 한 장 더 받아요. 루트 카드를 넣었다면 루트가 나올 때도 숫자 카드를 더 받아요.', ms: 12000, run(st, c) { const d = fade(st, `<div class="hw-fig">${cd('9', 'background:var(--slate)')}${cd('4')}${op('×')}${cd('+1장', 'font-size:18px')}</div>`); c.at(5000, () => { d.insertAdjacentHTML('beforeend', `<div class="hw-fig">${box('연산자', '더하기·빼기·나누기는 모두 1장씩')}</div>`); }); } },
      { text: '먼저 칩 1개를 판돈으로 내고 1차 베팅을 해요. 차례대로 체크, 콜, 레이즈, 폴드 중에서 골라요. 모두가 같은 칩을 낼 때까지 이어져요. 걸 수 있는 칩은 가장 칩이 적은 친구의 칩까지예요.', ms: 14000, run(st) { fade(st, `<div class="hw-fig">${box('체크', '걸 칩이 없을 때 넘기기')}${box('콜', '걸린 칩 따라가기')}${box('레이즈', '더 걸기')}${box('폴드', '포기')}</div>`); } },
      { text: '1차 베팅이 끝나면 오픈 카드를 1장 더 받아요. 이제 숫자 카드 4장과 연산자 카드 3장으로 수식을 정하고, 최종 베팅을 한 번 더 해요.', ms: 11000, run(st) { fade(st, `<div class="hw-fig">${cd('9')}${op('−')}${cd('4')}${op('×')}${cd('7')}${op('+')}${cd('2')}<span class="hw-mark">= −17</span></div>`); } },
      { text: '숫자 4장을 모두 한 번씩 쓰고, 연산자는 3장을 써요. 나누기는 꼭 써야 해요. 루트 카드가 있으면 숫자 1개에 씌울 수 있어요.', ms: 11000, run(st) { fade(st, `<div class="hw-fig">${box('숫자 카드', '4장 모두')}${box('연산자', '3장 (나누기 필수)')}${box('루트', '숫자 1개에 √')}</div>`); } },
      { text: '마지막에 하이, 로우, 스윙 중 하나를 골라요. 하이는 20에, 로우는 1에 가까울수록 이겨요. 같은 값이면 하이는 가장 큰 카드, 로우는 가장 작은 카드를 가진 사람이 이겨요. 스윙은 수식 2개로 둘 다 혼자 이겨야 해요.', ms: 15000, run(st) { fade(st, `<div class="hw-fig">${box('하이', '20에 가깝게')}${box('로우', '1에 가깝게')}${box('스윙', '둘 다 혼자 이기기')}</div>`); } },
      { text: '하이 승자와 로우 승자가 판돈을 반씩 가져가요(남은 칩은 버려요). 한쪽만 있으면 그 사람이 모두 가져가요. 칩을 모두 잃으면 탈락하고, 4명 이상이면 3명이 남거나 정한 판이 끝나면 칩이 많은 순서로 순위를 내요.', ms: 15000, run(st) { fade(st, `<div class="hw-fig">${box('판돈', '9칩')}<span class="hw-mark">→</span>${box('하이', '4칩')}${box('로우', '4칩')}${box('버림', '1칩')}</div>`); } }
    ], read: ['베팅은 한 번에 30초 안에 골라야 해요. 시간이 지나면 걸린 칩이 없을 때는 체크, 있을 때는 폴드해요.', '수식을 시간 안에 내지 못하면 그 판은 진 것으로 해요. 이미 건 칩은 돌려받지 못해요.', '연습 모드에서는 컴퓨터 친구와 해요. 기록은 남지 않아요.'] };
  })();

  root.HiloCUI = { tableUI, practice, room, how };
})(globalThis);
