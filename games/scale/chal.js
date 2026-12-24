// 양팔 저울 도전모드 화면: 판 그리기(board), 혼자 연습(practice), 방(room). 규칙은 chal-engine.js.
(function (root) {
  const C = root.Chal;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const json = (s, d) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };
  const reduce = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gem = k => `<span class="gem" style="--gc:var(--g${k + 1})" title="${C.NAMES[k]}">${C.SHORT[k]}</span>`;
  const word = t => (t == null ? '비어 있음' : t === 0 ? '균형' : t < 0 ? '왼쪽이 무거움' : '오른쪽이 무거움');
  const side = s => (s & 1 ? '오른쪽' : '왼쪽');
  const ERR = { same: '메인 저울 양쪽 구성이 같아져서 올릴 수 없어요. 다른 색이나 다른 칸을 골라 봐요.', none: '그 광물은 더 없어요.' };

  // 판 하나를 el에 그린다.
  // vm: {S 공개 상태, me 내 번호(없으면 -1), names, ui {sel, guess}, busy, onPlace(slot,k), onEnd(), onSubmit(guess), repaint(), msg}
  function board(el, vm) {
    const S = vm.S, me = vm.me, ui = vm.ui, over = S.over, mine = me >= 0 && S.turn === me && !over && !vm.busy;
    const myTurn = me >= 0 && S.turn === me && !over;
    const keep = [...el.querySelectorAll('.ans input')].map(i => i.value);
    const canEnd = myTurn && C.canEnd(S, me), bal = C.mainBal(S);
    const tray = me >= 0 ? S.left[me] : [0, 0, 0, 0, 0];
    if (ui.sel >= 0 && !tray[ui.sel]) ui.sel = -1;
    const who = vm.names[S.turn];
    const head = over ? '' : `<span class="turn ${myTurn ? 'me' : ''}">${esc(who)}${myTurn ? ' · 내 차례' : ' 차례'}</span>`;
    const info = over ? '' : `<span class="mute">이번 차례에 올린 광물 ${S.done}개 (최소 ${C.MIN_TURN}개) · 틀린 제출 ${S.wrong}/${C.MAX_WRONG}</span>`;
    const scale = s => {
      const t = S.tilt[s], full = t != null;
      const pan = p => `<button type="button" class="pan" data-slot="${s * 2 + p}" ${mine && ui.sel >= 0 ? '' : 'disabled'} aria-label="${s ? '보조' : '메인'} 저울 ${side(p)} 접시에 올리기">
        <small>${side(p)}</small>${S.pan[s * 2 + p].map(gem).join('')}</button>`;
      return `<section class="scale ${s ? 'sub' : ''}"><h3>${s ? '보조 저울' : '메인 저울'}<span class="state ${s === 0 && bal ? 'ok' : ''}">${word(t)}</span></h3>
        <p>${s ? '계산에 쓰는 저울이에요. 균형이 아니어도 돼요' : '마지막에 균형이어야 해요. 양쪽 구성이 같으면 안 돼요'}</p>
        <div class="beam"><i style="transform:rotate(${reduce() || !full ? 0 : t * 7}deg)"></i><u></u></div><div class="pans">${pan(0)}${pan(1)}</div></section>`;
    };
    const ans = canEnd && bal && !vm.busy ? `<div class="ans"><p class="msg ok" style="margin-top:0">메인 저울이 균형이에요. 각 광물의 무게를 적어 제출할 수 있어요. 틀리면 차례가 넘어가고, ${C.MAX_WRONG}번 틀리면 모둠이 져요.</p>
      ${C.NAMES.map((n, k) => `<label>${gem(k)}<span>${n}</span><input type="number" min="1" max="${C.MAXW}" data-k="${k}" ${k === S.hint.k ? 'readonly' : ''} value="${k === S.hint.k ? S.hint.w : keep[k] || ''}">g</label>`).join('')}
      <div class="ctl"><button type="button" class="go" id="chSub">정답 제출</button></div></div>` : '';
    const end = !over ? '' : S.over === 'win'
      ? `<div class="end"><b>모둠 성공!</b> 틀린 제출 ${S.wrong}번 · 올린 광물 ${S.log.length}개<br><span class="mute">${C.NAMES.map((n, k) => `${n} ${S.reveal[k]}g`).join(' · ')}</span></div>`
      : `<div class="end bad"><b>모둠 실패</b> ${S.wrong >= C.MAX_WRONG ? `${C.MAX_WRONG}번 틀렸어요` : '더 올릴 광물이 없어요'}<br><span class="mute">정답: ${C.NAMES.map((n, k) => `${n} ${S.reveal[k]}g`).join(' · ')}</span></div>`;
    el.innerHTML = `<div class="ch"><div class="hd">${head}${info}</div>
      <div class="team" aria-label="모둠 순서">${vm.names.map((n, i) => `<span class="who ${i === S.turn && !over ? 'now' : ''} ${C.active(S, i) ? '' : 'out'} ${i === me ? 'me' : ''}">${esc(n)} · 광물 ${C.left(S, i)}개</span>`).join('')}</div>
      <p class="hint mute">처음 알려 준 무게: ${gem(S.hint.k)} ${C.NAMES[S.hint.k]} <b style="color:var(--ink);font-weight:400">${S.hint.w}g</b></p>
      ${me >= 0 ? `<div class="tray" role="group" aria-label="내 광물">${C.NAMES.map((n, k) => `<button type="button" data-k="${k}" aria-pressed="${ui.sel === k}" ${mine && tray[k] ? '' : 'disabled'}>${gem(k)}${n} ×${tray[k]}</button>`).join('')}</div>` : ''}
      <div class="scales">${scale(0)}${scale(1)}</div>
      <div class="ctl">${canEnd && !vm.busy ? '<button type="button" id="chEnd">차례 마치기</button>' : ''}${myTurn && !canEnd ? `<span class="mute">광물을 ${C.MIN_TURN - S.done}개 더 올려야 차례를 마칠 수 있어요</span>` : ''}</div>
      <p class="msg ${vm.msgCls || ''}" role="status">${esc(vm.msg || '')}</p>${ans}${end}
      <ol class="log" aria-label="올린 기록">${S.log.map((e, i) => `<li><b>${i + 1}.</b> ${esc(vm.names[e.p])} · ${C.NAMES[e.k]} → ${e.slot > 1 ? '보조' : '메인'} ${side(e.slot)} · 메인 ${word(e.ta)} · 보조 ${word(e.tb)}</li>`).join('')}</ol></div>`;
    el.querySelectorAll('.tray button').forEach(b => { b.onclick = () => { ui.sel = ui.sel === +b.dataset.k ? -1 : +b.dataset.k; vm.repaint(); }; });
    el.querySelectorAll('.pan').forEach(b => { b.onclick = () => { if (mine && ui.sel >= 0) vm.onPlace(+b.dataset.slot, ui.sel); }; });
    const e1 = el.querySelector('#chEnd'); if (e1) e1.onclick = () => vm.onEnd();
    const e2 = el.querySelector('#chSub'); if (e2) e2.onclick = () => {
      const g = [...el.querySelectorAll('.ans input')].map(i => +i.value);
      if (g.some(v => !(Number.isInteger(v) && v >= 1 && v <= C.MAXW))) { vm.msg = `무게는 1~${C.MAXW}g 자연수로 모두 적어요.`; vm.msgCls = 'err'; vm.repaint(); return; }
      vm.onSubmit(g);
    };
  }

  // ───────────── 혼자 연습 (한 사람이 모둠 n명의 차례를 돌아가며 한다) ─────────────
  function practice(app, o) {
    root.ChalUI.on = true;
    const n = [2, 3, 4].includes(+o.n) ? +o.n : 3, names = Array.from({ length: n }, (_, i) => `${i + 1}번 학생`);
    let secret, S, vm;
    const ui = { sel: -1 };
    const fresh = () => { secret = C.gen(n); S = C.start(n, secret.hint); S.hint = { k: secret.hint, w: secret.w[secret.hint] }; ui.sel = -1; vm.msg = ''; paint(); };
    const apply = r => { if (!r) return; S = C.finish({ ...r, ack: {}, hint: S.hint }, secret.w); };
    vm = { names, ui, me: 0, msg: '', msgCls: '', repaint: () => paint(),
      onPlace(slot, k) {
        const r = C.place(S, secret.w, S.turn, slot, k); vm.msgCls = 'err';
        if (r.err) { vm.msg = ERR[r.err] || ''; return paint(); }
        vm.msg = ''; apply(r.S); paint();
      },
      onEnd() { apply(C.endTurn(S, S.turn)); ui.sel = -1; vm.msg = ''; paint(); },
      onSubmit(g) {
        const before = S.wrong; apply(C.submit(S, secret.w, S.turn, g)); ui.sel = -1;
        vm.msgCls = 'err'; vm.msg = !S.over && S.wrong > before ? `무게가 달라요. 차례가 넘어가요. (틀린 제출 ${S.wrong}/${C.MAX_WRONG})` : ''; paint();
      } };
    function paint() {
      vm.S = S; vm.me = S.turn; // 연습에서는 지금 차례인 학생의 광물을 쓴다
      board($('chBoard'), vm);
    }
    const $ = id => document.getElementById(id);
    app.innerHTML = `<section class="card"><div class="hd"><h2>도전모드 연습</h2><span class="mute">모둠 ${n}명 · 한 사람이 차례를 돌아가며 해요 · 기록은 남지 않아요</span></div>
      <p class="mute">광물 5색의 무게를 알아내요. 학생마다 색깔별 2개씩 10개를 가지고, 저울 2개는 모둠이 같이 써요. 저울은 기울기만 알려 줘요.</p>
      <div class="ctl" style="display:flex;gap:10px;margin:8px 0"><button type="button" id="chNew">새 문제</button></div><div id="chBoard"></div></section>`;
    $('chNew').onclick = fresh;
    fresh();
  }

  // ───────────── 방: 모둠(2~4명)마다 각자 기기로 차례대로 ─────────────
  // env: {app, store, code, role('host'|'player'), pid, Room, Start, toast, leave(msg)}
  function room(env) {
    root.ChalUI.on = true;
    const { app, store, code, role, pid, Room, Start, toast } = env, R = c => 'rooms/' + c, $ = id => document.getElementById(id);
    const KEYS = ['game', 'hostUid', 'phase', 'cfg', 'players', 'groups', 'gs'];
    let r = {}, seen = new Set(), unsubs = [], curKey = null, pend = 0, stopLocal = () => {}, busyTimer = 0;
    const players = () => r.players || {}, nameOf = p => (players()[p] && players()[p].name) || '?', groups = () => json(r.groups, {});
    const gs = () => json(r.gs, null), cfg = () => ({ gsize: 3, ...(r.cfg || {}) });
    const ui = { sel: -1 }, vmP = { ui, names: [], msg: '', msgCls: '' };

    const schedule = () => { if (!pend) pend = setTimeout(() => { pend = 0; route(); }, 0); };
    for (const k of KEYS) unsubs.push(store.on(R(code) + '/' + k, v => { r[k] = v; seen.add(k); schedule(); }));
    if (role === 'host') { Room.qrToggle(code); for (const k of ['sec', 'subs']) unsubs.push(store.on(R(code) + '/' + k, v => { r[k] = v; schedule(); })); }
    function route() {
      if (seen.size < KEYS.length) return;
      if (r.phase == null) return env.leave('방이 닫혔어요');
      if (role === 'player' && !players()[pid]) return env.leave('방에서 나갔어요');
      const v = role === 'host' ? (r.phase === 'lobby' ? hostLobby : hostPlay) : (r.phase === 'lobby' ? playerWait : playerPlay);
      if (v.id !== curKey) { curKey = v.id; stopLocal(); stopLocal = () => {}; app.innerHTML = ''; v.build(); }
      v.refresh(); if (role === 'host') poll();
    }
    function push(G, extra) {
      r.gs = JSON.stringify(G);
      store.update(R(code), { gs: r.gs, ...(extra || {}) }).catch(e => { console.error(e); toast('저장하지 못했어요. 인터넷을 확인하세요'); });
      schedule();
    }

    // 선생님 탭이 판정한다: 학생이 보낸 다음 번호의 움직임만 받아서 적용하고, 받았다고 ack에 적는다
    function poll() {
      const G = gs(); if (!G || r.phase !== 'play') return;
      const sec = json(r.sec, {}), mv = (r.subs && r.subs.mv) || {}, tables = { ...G.tables };
      let changed = false;
      for (const [k, T0] of Object.entries(tables)) {
        const w = sec[k] && sec[k].w; if (!w) continue;
        let T = T0;
        for (const id of T.ord) {
          const m = json(mv[id] && mv[id].d, null), q = T.S.ack[id] || 0;
          if (!m || m.q !== q + 1) continue;
          const p = T.ord.indexOf(id); let S = T.S, nx = null;
          if (m.t === 'p') { const x = C.place(S, w, p, m.slot, m.k); nx = x.S || null; }
          else if (m.t === 'e') nx = C.endTurn(S, p);
          else if (m.t === 's') nx = C.submit(S, w, p, m.g);
          S = C.finish({ ...(nx || S), ack: { ...S.ack, [id]: q + 1 }, hint: S.hint }, w); // 안 되는 움직임도 받았다고 적는다
          T = { ...T, S }; changed = true;
        }
        if (T !== T0) tables[k] = T;
      }
      if (changed) push({ ...G, tables });
    }
    function startGame() {
      const ids = Object.keys(players()), grp = groups(), tables = {}, sec = {};
      if (ids.some(p => !grp[p])) return toast('모둠이 없는 학생이 있어요');
      for (const k of [...new Set(ids.map(p => grp[p]))]) {
        const m = ids.filter(p => grp[p] === k); if (m.length < 2 || m.length > 4) return toast('한 모둠은 2~4명이어야 해요');
        const q = C.gen(m.length), S = C.start(m.length, q.hint); S.hint = { k: q.hint, w: q.w[q.hint] };
        tables[k] = { ord: m, S }; sec[k] = { w: q.w };
      }
      r.phase = 'play';
      return store.update(R(code), { phase: 'play', gs: JSON.stringify({ tables }), sec: JSON.stringify(sec), subs: null });
    }

    // ── 선생님: 대기실 ──
    const qrBox = () => `<div class="qr" role="img" aria-label="학생 입장 QR 코드">${Room.qr(Room.linkFor(code))}</div>`;
    const closeRoom = async () => { if (confirm('방을 닫을까요? 학생들의 기록이 모두 지워져요.')) { localStorage.removeItem('scale-host-room'); await store.remove(R(code)); } };
    const hostLobby = { id: 'hostLobby', sig: '',
      build() {
        app.innerHTML = `<div class="grid2 lobby"><section class="card"><h2>도전모드</h2><p class="mute">모둠(2~4명)마다 광물 5색의 무게를 알아내요. 학생마다 광물 10개를 갖고, 저울 2개는 모둠이 같이 써요. 모둠 안에서 순서대로 올려요. 시작한 뒤에는 입장할 수 없어요.</p></section><section class="card qrcard">${qrBox()}</section></div>
          <section class="card">${Room.whoHead('참가한 학생')}<p class="mute" id="info"></p><div id="tm"></div></section>`;
        $('close').onclick = closeRoom; $('start').onclick = () => startGame();
        this.sig = '';
      },
      refresh() {
        const ids = Object.keys(players()), grp = groups(), size = Math.min(4, Math.max(2, cfg().gsize));
        $('cnt').textContent = `(${ids.length}명)`;
        const sig = JSON.stringify([ids, r.groups, size]);
        if (sig !== this.sig) {
          this.sig = sig;
          Start.groupAssign($('tm'), { ids, joined: players(), nameOf, groups: grp, size, sizes: [2, 3, 4], min: 2, max: 4, label: k => k + '모둠',
            onSize: n => { r.cfg = { ...cfg(), gsize: n }; store.set(R(code) + '/cfg', r.cfg); },
            onRemove: id => store.remove(R(code) + '/players/' + id),
            onChange: g => { r.groups = JSON.stringify(g); store.set(R(code) + '/groups', r.groups); schedule(); } });
        }
        const cnt = {}; ids.forEach(p => { if (grp[p]) cnt[grp[p]] = (cnt[grp[p]] || 0) + 1; });
        const ks = Object.keys(cnt), bad = ks.some(k => cnt[k] < 2 || cnt[k] > 4);
        $('info').textContent = !ids.length ? '학생이 들어오면 모둠을 짜세요' : ids.some(p => !grp[p]) ? '모든 학생에게 모둠을 정해 주세요' : bad ? '한 모둠은 2~4명이어야 해요' : `${ks.length}개 모둠이 겨뤄요`;
        $('start').disabled = !ids.length || ids.some(p => !grp[p]) || bad;
      } };

    // ── 선생님: 진행 화면 ──
    const hostPlay = { id: 'hostPlay',
      build() { app.innerHTML = '<div id="hp"></div>'; },
      refresh() {
        const G = gs(); if (!G) { $('hp').innerHTML = '<p class="mute">불러오는 중…</p>'; return; }
        const ks = Object.keys(G.tables).sort((a, b) => a - b), all = ks.every(k => G.tables[k].S.over);
        $('hp').innerHTML = `<div class="grid2 big">${ks.map(k => { const T = G.tables[k], S = T.S, nm = i => nameOf(T.ord[i]);
          const st = S.over === 'win' ? '성공' : S.over === 'fail' ? '실패' : `${nm(S.turn)} 차례`;
          return `<section class="card"><div class="hd"><h2>${esc(k)}모둠</h2><span class="mute">${esc(st)} · 틀린 제출 ${S.wrong}/${C.MAX_WRONG}</span></div>
            <table><tr><th>이름</th><th>광물</th></tr>${T.ord.map((id, i) => `<tr><td>${esc(nameOf(id))}${i === S.turn && !S.over ? ' ◀' : ''}</td><td>${C.left(S, i)}개</td></tr>`).join('')}</table>
            <p class="mute">메인 ${word(S.tilt[0])} · 보조 ${word(S.tilt[1])} · 올린 광물 ${S.log.length}개</p>
            ${S.over ? `<p class="mute">정답: ${C.NAMES.map((n, j) => `${n} ${S.reveal[j]}g`).join(' · ')}</p>` : ''}</section>`; }).join('')}</div>
          <section class="card"><div class="row" style="display:flex;gap:12px;flex-wrap:wrap">${all ? '<button class="go big" id="again">새 문제</button>' : '<button class="warn" id="stop">지금 끝내기</button>'}<button class="warn" id="close2">방 닫기</button></div></section>`;
        const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
        on('again', () => startGame()); on('close2', closeRoom);
        on('stop', () => { if (!confirm('지금 끝내고 정답을 보여 줄까요?')) return; const sec = json(r.sec, {}), t = {}; for (const k of Object.keys(G.tables)) { const T = G.tables[k]; t[k] = T.S.over ? T : { ...T, S: { ...T.S, over: 'fail', reveal: sec[k].w } }; } push({ ...G, tables: t }); });
      } };

    // ── 학생 ──
    const playerWait = { id: 'playerWait',
      build() { app.innerHTML = '<section class="card"><h2 id="who"></h2><p>선생님이 시작할 때까지 기다려요.</p><p class="mute" id="n"></p></section>'; },
      refresh() { const g = groups()[pid]; $('who').textContent = nameOf(pid) + '님, 어서 와요'; $('n').textContent = g ? `내 모둠: ${g}모둠` : '모둠은 선생님이 정해 줄 거예요'; } };
    const playerPlay = { id: 'playerPlay',
      build() { app.innerHTML = '<section class="card" id="pb"></section>'; vmP.busyQ = 0; },
      refresh() {
        const G = gs(), g = groups()[pid], T = G && G.tables[g];
        if (!T || !T.ord.includes(pid)) { $('pb').innerHTML = '<p class="mute">모둠을 찾는 중…</p>'; return; }
        const me = T.ord.indexOf(pid), ack = T.S.ack[pid] || 0, busy = vmP.busyQ > ack && Date.now() < vmP.busyUntil;
        const send = m => {
          const q = ack + 1; vmP.busyQ = q; vmP.busyUntil = Date.now() + 3000; vmP.msg = '';
          store.set(R(code) + '/subs/mv/' + pid, { d: JSON.stringify({ q, ...m }) }).catch(e => { console.error(e); vmP.busyQ = 0; toast('보내지 못했어요. 다시 해 보세요'); schedule(); });
          clearTimeout(busyTimer); busyTimer = setTimeout(schedule, 3100); schedule();
        };
        Object.assign(vmP, { S: T.S, me, busy, names: T.ord.map(nameOf), repaint: () => this.refresh(),
          onPlace: (slot, k) => send({ t: 'p', slot, k }), onEnd: () => { ui.sel = -1; send({ t: 'e' }); }, onSubmit: g2 => { ui.sel = -1; send({ t: 's', g: g2 }); } });
        if (vmP.lastWrong != null && T.S.wrong > vmP.lastWrong && !T.S.over) { vmP.msg = `무게가 달라요. 차례가 넘어갔어요. (틀린 제출 ${T.S.wrong}/${C.MAX_WRONG})`; vmP.msgCls = 'err'; }
        vmP.lastWrong = T.S.wrong;
        board($('pb'), vmP);
      } };

    return () => { clearTimeout(busyTimer); stopLocal(); unsubs.forEach(f => f()); Room.qrToggle(null); };
  }

  // 게임 방법 (도전모드 화면에서만 이 설명이 열린다)
  const how = (() => {
    const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); return d; };
    const g = k => `<span class="gem" style="--gc:var(--g${k + 1});display:inline-grid;place-items:center;width:34px;height:34px;margin:2px;border-radius:8px;color:#111;background:var(--gc);font-size:15px">${C.SHORT[k]}</span>`;
    const box = (small, big) => `<div class="hw-box"><small>${small}</small><b>${big}</b></div>`;
    return { title: '게임 방법', scenes: [
      { text: '빨강·노랑·초록·파랑·보라, 다섯 가지 광물의 무게를 모두 알아내는 게임이에요. 무게는 1g부터 20g까지의 자연수고, 색깔마다 달라요.', ms: 9000, run(st) { fade(st, `<div class="hw-fig">${[0, 1, 2, 3, 4].map(g).join('')}<span class="hw-mark">각각 1~20g</span></div>`); } },
      { text: '학생마다 광물을 색깔별로 2개씩, 모두 10개 가지고 시작해요. 처음에 한 가지 색의 무게는 알려 줘요.', ms: 9000, run(st, c) { const d = fade(st, `<div class="hw-fig">${[0, 0, 1, 1, 2, 2, 3, 3, 4, 4].map(g).join('')}</div>`); c.at(4000, () => { d.insertAdjacentHTML('beforeend', `<div class="hw-fig">${box('알려 준 무게', '노랑 6g')}</div>`); }); } },
      { text: '모둠이 저울 두 개를 같이 써요. 순서대로 자기 차례에 광물을 2개 이상 올리고, 저울은 어느 쪽이 무거운지만 알려 줘요. 올린 광물은 다시 뺄 수 없어요.', ms: 12000, run(st) { fade(st, `<div class="hw-fig">${box('메인 저울', '마지막에 균형')}${box('보조 저울', '계산용')}</div><div class="hw-fig">${box('저울 결과', '왼쪽 무거움 · 균형 · 오른쪽 무거움')}</div>`); } },
      { text: '메인 저울은 양쪽에 올린 광물의 구성이 같으면 안 돼요. 메인 저울이 균형이 되면, 내 차례에 각 광물의 무게를 적어 낼 수 있어요.', ms: 11000, run(st) { fade(st, `<div class="hw-fig">${g(0)}${g(0)}<span class="hw-mark">=</span>${g(1)}<span class="hw-mark">균형이면 정답 제출</span></div>`); } },
      { text: '다섯 무게를 모두 맞히면 모둠이 성공해요. 모둠이 세 번 틀리거나, 아무도 광물을 더 올릴 수 없으면 실패해요.', ms: 10000, run(st) { fade(st, `<div class="hw-fig">${box('성공', '다섯 무게 모두 정답')}${box('실패', '3번 틀림 · 광물 소진')}</div>`); } }
    ], read: ['광물이 1개 이하로 남은 학생은 더 올릴 수도, 정답을 낼 수도 없어요.', '틀린 제출은 모둠이 함께 세요. 틀리면 차례가 다음 학생에게 넘어가요.', '연습 모드에서는 한 사람이 모둠 학생들의 차례를 돌아가며 해요.'] };
  })();
  root.ChalUI = { board, practice, room, how, on: false };
})(globalThis);
