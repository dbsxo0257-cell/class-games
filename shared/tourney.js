// 학생 대회 (모리스·오목 공용). 선생님 화면이 판정하고, 학생은 자기 차례에 수만 보낸다.
// 필요: shared/store.js, shared/room.js, shared/match.js (+ qrcode.js는 QR용)
// 방 데이터: tour(JSON 문자열) / matches/<판>/{a,b,g,s,mv,w,dl,la,why} / subs/<판>/<pid>/{d: JSON {n,g,a}}
//  - a가 앞사람(첫 번째 돌), s는 게임 상태(JSON 문자열), mv는 지금까지 둔 수, w는 0 진행 / 1·2 승자 / 3 무승부
//  - 학생은 mv와 g(재대결 번호)가 맞는 수만 받아 준다. 합법 여부는 어댑터(게임 엔진)가 다시 확인한다.
// shortcut: 판정은 선생님 탭 하나가 맡는다. 탭이 닫히면 멈추고, 다시 열어 "이어서 진행"하면 이어진다.
(function (root) {
  const FMT = { shuffle: '섞어서 짝짓기', league: '리그전', knockout: '토너먼트' };
  const FMT_INFO = { shuffle: '라운드마다 새로 섞어요. 같은 상대는 되도록 피해요. 원하는 만큼 계속해요.', league: '모두가 한 번씩 만나요. 승 3점, 무 1점, 패 0점이에요.', knockout: '이기면 올라가고 지면 탈락해요. 비기면 선공을 바꿔 한 번 더, 또 비기면 추첨해요.' };
  const MOVE_SECS = [[0, '제한 없음'], [30, '수마다 30초'], [60, '수마다 60초'], [120, '수마다 2분']];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sel = (id, label, opts, cur) => `<label><span>${label}</span><select id="${id}">${opts.map(([v, t]) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const matchIdx = key => +/m(\d+)$/.exec(key)[1];
  const mmss = sec => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); // 체스 시계처럼 분이 넘는 시간은 분:초로
  const cleanCfg = c => ({ format: FMT[c && c.format] ? c.format : 'shuffle', moveSec: MOVE_SECS.some(o => o[0] === (c && c.moveSec)) ? c.moveSec : 0 });

  // ───────────── 선생님: 방 만들기 ─────────────
  // o: {extra:{html, read(), write(cfg), defaults}, create(cfg)->방 코드, resume: 이어서 할 방 코드|null, onResume(code), choose: true면 묻고 만든다}
  // 설정은 만들어진 방의 대기실(host)에서 바꾼다. 여기서는 기본 설정으로 방부터 만든다.
  function setup(el, o) {
    const ask = !!(o.resume || o.choose);
    el.innerHTML = `<section class="tcard"><h2>${esc(o.title || '학생 대회')}</h2>
      <p class="tmute">${ask ? '선생님은 참가하지 않고 진행만 해요. 방을 만들면 학생이 찍을 QR이 나오고, 설정은 대기실에서 골라요.' : '방을 만드는 중…'}</p>
      ${ask ? '<div class="tbtns"><button class="go" id="tMk">새 방 만들기</button></div>' : ''}
      <div id="tResume"></div><p class="terr" id="tErr"></p></section>`;
    const make = async () => {
      const b = el.querySelector('#tMk'); if (b) b.disabled = true;
      try { await o.create(Object.assign({ format: 'shuffle', moveSec: 0 }, o.extra && o.extra.defaults)); }
      catch (err) { console.error(err); el.querySelector('#tErr').textContent = err.message || '방을 만들지 못했어요.'; if (b) b.disabled = false; }
    };
    if (!ask) return make();
    el.querySelector('#tMk').onclick = make;
    if (o.resume) el.querySelector('#tResume').innerHTML = `<button id="tRs">이어서 진행하기 (${esc(o.resume)})</button>`, el.querySelector('#tRs').onclick = () => o.onResume(o.resume);
  }

  // ───────────── 학생: 이름 쓰고 참가 ─────────────
  function joinForm(el, o) { // o: {code, go(name, code)->Promise}
    el.innerHTML = `<section class="tcard"><h2>${o.code ? '방 ' + esc(o.code) + ' 에 참가' : '방 참가'}</h2>
      <label><span>내 이름</span><input type="text" id="tNm" maxlength="8" autocomplete="off"></label>
      ${o.code ? '' : '<label><span>방 코드</span><input type="text" id="tCd" maxlength="5" autocomplete="off" spellcheck="false" style="text-transform:uppercase"></label>'}
      <button class="go" id="tGo">참가하기</button><p class="terr" id="tErr"></p></section>`;
    const go = async () => {
      el.querySelector('#tGo').disabled = true;
      try { await o.go(el.querySelector('#tNm').value, o.code || el.querySelector('#tCd').value); }
      catch (e) { el.querySelector('#tErr').textContent = e.message; el.querySelector('#tGo').disabled = false; }
    };
    el.querySelector('#tGo').onclick = go;
    el.querySelectorAll('input').forEach(i => { i.onkeydown = e => { if (e.key === 'Enter') go(); }; });
    el.querySelector('#tNm').focus();
  }

  // ───────────── 선생님: 진행 (판정 + 화면) ─────────────
  // adapter: {newState(now), act(state, rawAction, now) -> 새 상태 | null}. 지금(now)은 서버 시각(ms)이다.
  //   사람마다 남은 시간이 다른 시계(체스)가 필요하면 deadline(state)(차례인 사람의 시간이 끝나는 시각, 0이면 없음)과 timeout(state)(시간이 끝났을 때 이긴 쪽 1|2|무승부 3)도 준다. 그러면 "수마다 시간"은 쓰지 않으니 opts.noMoveSec: true
  // opts.watch(state, info) -> HTML: 있으면 "이번 라운드 대진"의 줄을 눌러 그 판의 현황을 볼 수 있다. info: {a, b(이름), mv, w, why, t(지금 차례 1|2), opt(data-wopt 버튼으로 켜고 끄는 옵션)}
  // adapter 자리에는 객체 대신 (설정)=>객체 함수도 넣을 수 있다 (설정에 따라 규칙이 달라지는 게임용)
  function host(store, code, adapterOrFn, el, opts) {
    const R = 'rooms/' + code, Match = root.Match;
    let adKey = '', adObj = null;
    const adapter = { newState: now => ad().newState(now), act: (st, a, now) => ad().act(st, a, now) };
    const ad = () => {
      if (typeof adapterOrFn !== 'function') return adapterOrFn;
      const k = JSON.stringify(room && room.cfg); if (k !== adKey) { adKey = k; adObj = adapterOrFn(room && room.cfg); }
      return adObj;
    };
    let room = null, T = null, stopped = false, watchKey = '', watchOpt = {}; // watchOpt: 현황 보기의 켜고 끄는 옵션 (data-wopt 버튼)
    const seen = new Set();
    const cfg = () => cleanCfg(room && room.cfg);
    const name = id => esc(room && room.players && room.players[id] ? room.players[id].name : '?');
    // 수마다 시간(moveSec). 체스처럼 어댑터에 deadline(상태, 지금)이 있으면 그 값을 쓴다 (사람마다 남은 시간이 다른 시계)
    const dl = st => (ad().deadline ? ad().deadline(st, store.now()) : cfg().moveSec ? store.now() + cfg().moveSec * 1000 : 0);
    const put = patch => store.update(R, patch);
    const saveT = extra => { room.tour = JSON.stringify(T); return put(Object.assign({ tour: room.tour }, extra || {})); };
    const fresh = (a, b, g) => { const st = adapter.newState(store.now()); return { a, b, g, s: JSON.stringify(st), mv: 0, w: 0, dl: dl(st), la: '', why: '' }; };

    // 한 판이 끝났을 때. w: 1 앞사람 승 / 2 뒷사람 승 / 3 무승부
    function settle(key, w, why, force) { // force: 라운드 종료처럼 더 기다릴 수 없을 때 (토너먼트는 바로 추첨)
      const m = room.matches[key], i = matchIdx(key);
      if (!m || m.w) return;
      if (T.fmt === 'knockout' && w === 3) {
        if (m.g < 2 && !force) { // 비기면 선공을 바꿔 한 번 더
          const re = fresh(m.b, m.a, m.g + 1); re.why = '재대결';
          room.matches[key] = re; put({ ['matches/' + key]: re }); return;
        }
        w = Math.random() < 0.5 ? 1 : 2; why = '추첨';
      }
      m.w = w; m.why = why || ''; m.dl = 0;
      put({ ['matches/' + key]: m });
      const winner = w === 1 ? m.a : w === 2 ? m.b : null;
      T = Match.tourResult(T, i, winner === null ? 3 : winner === T.pairs[i][0] ? 1 : 2);
      saveT(T.rs === 'done' ? { phase: 'done' } : {});
    }

    function processSubs() {
      for (const [key, m] of Object.entries(room.matches || {})) {
        if (m.w) continue;
        const st = JSON.parse(m.s), pid = st.t === 1 ? m.a : m.b, sub = room.subs && room.subs[key] && room.subs[key][pid];
        const tag = key + ':' + m.g + ':' + m.mv;
        if (!sub || seen.has(tag)) continue;
        let d; try { d = JSON.parse(sub.d); } catch (e) { continue; }
        if (!d || d.g !== m.g || d.n !== m.mv) continue;
        seen.add(tag);
        const next = adapter.act(st, d.a, store.now());
        if (!next) continue;
        m.s = JSON.stringify(next); m.mv++; m.dl = dl(next); m.la = JSON.stringify(d.a);
        if (next.w) { m.dl = 0; settle(key, next.w, next.why || ''); } else put({ ['matches/' + key]: m });
      }
    }

    function tick() {
      if (!room || !room.matches || !T || T.rs !== 'running') return;
      const now = store.now();
      for (const [key, m] of Object.entries(room.matches)) {
        if (!m.w && m.dl && now > m.dl) { const st = JSON.parse(m.s); settle(key, ad().timeout ? ad().timeout(st) : 3 - st.t, '시간 초과'); }
      }
      el.querySelectorAll('[data-dl]').forEach(c => { const left = Math.max(0, Math.ceil((+c.dataset.dl - now) / 1000)); c.textContent = c.dataset.ms ? mmss(left) : left + '초'; });
    }

    // ── 버튼 동작 ──
    const A = {
      async begin() { // 대회 시작: 대진 짜기
        const ids = Object.keys(room.players || {});
        if (ids.length < 2) return;
        T = Match.tourPrepare(Match.tourNew(cfg().format, ids));
        room.phase = 'play'; room.matches = null; room.subs = null;
        await saveT({ phase: 'play', matches: null, subs: null });
      },
      reshuffle() { T = Match.tourReshuffle(T); saveT(); },
      async go() { // 라운드 시작
        T = Match.tourStart(T);
        const ms = {}; T.pairs.forEach(([a, b], i) => { ms['r' + T.round + 'm' + i] = fresh(a, b, 1); });
        room.matches = ms; room.subs = null; seen.clear();
        await saveT({ matches: ms, subs: null });
      },
      next() { T = Match.tourPrepare(T); room.matches = null; room.subs = null; saveT(Object.assign({ matches: null, subs: null }, T.rs === 'done' ? { phase: 'done' } : {})); },
      endRound() { // 안 끝난 판은 무승부 (토너먼트는 추첨)
        for (const key of Object.keys(room.matches || {})) if (!room.matches[key].w) settle(key, 3, '라운드 종료', true);
      },
      finish() {
        if (T.rs === 'running') A.endRound();
        if (T.rs !== 'done') { T = Match.tourEnd(T); saveT({ phase: 'done' }); }
      },
      async close() {
        if (!confirm('방을 닫을까요? 학생 화면에서 방이 사라져요.')) return;
        await store.remove(R); localStorage.removeItem(opts.hostKey); stopped = true; off(); clearInterval(timer); opts.onClose();
      }
    };

    // ── 화면 ──
    const lobbyHtml = () => `<div class="tlobby"><div class="tleft"><section class="tcard" id="tCfg"><h2>설정 <button type="button" class="tfold" aria-expanded="true" aria-controls="tCfgBody">접기</button></h2><div id="tCfgBody">
        ${sel('tFmt', '대진 방식', Object.entries(FMT), cfg().format)}<p class="tmute" id="tFmtInfo">${FMT_INFO[cfg().format]}</p>
        ${opts.noMoveSec ? '' : sel('tSec', '수마다 시간', MOVE_SECS, cfg().moveSec)}
        ${opts.extra ? opts.extra.html : ''}
        </div></section>
        </div>
        <div class="tright"><section class="tcard qrcard"><div class="tqr" role="img" aria-label="학생 입장 QR 코드">${root.Room.qr(root.Room.linkFor(code))}</div></section></div>
        <section class="tcard" id="tDyn"></section></div>`;
    const dynHtml = () => {
      const ps = Object.values(room.players || {});
      return `<div class="whohead"><h2>참가한 학생 ${ps.length}명</h2><div class="whoact">${actHtml()}</div></div>
        <div class="tnames">${ps.map(p => `<span>${esc(p.name)}</span>`).join('') || '<em class="tmute">아직 없어요</em>'}</div>`;
    };
    const actHtml = () => { // 시작·방 닫기는 다른 게임처럼 QR 카드에 둔다
      const n = Object.keys(room.players || {}).length;
      return `<button class="go" data-a="begin"${n < 2 ? ' disabled' : ''}>대회 시작 (${n < 2 ? '2명 이상 필요' : '대진 짜기'})</button><button class="warn" data-a="close">방 닫기</button>`;
    };
    function renderLobby() { // 설정 칸은 한 번만 그려서, 학생이 들어와도 고르던 목록이 닫히지 않게 한다
      if (!el.querySelector('#tCfg')) {
        el.innerHTML = lobbyHtml();
        const fb = el.querySelector('.tfold'); // 설정을 접으면 참가한 학생이 QR 옆에 바로 보인다
        fb.onclick = () => { const f = el.querySelector('#tCfg').classList.toggle('folded'); fb.textContent = f ? '펼치기' : '접기'; fb.setAttribute('aria-expanded', String(!f)); };
        if (opts.extra && opts.extra.write) opts.extra.write(room.cfg || {});
      }
      el.querySelector('#tDyn').innerHTML = dynHtml();
    }
    el.onchange = e => {
      if (!room || room.phase !== 'lobby' || !e.target.closest('#tCfg')) return;
      const c = Object.assign({ format: el.querySelector('#tFmt').value, moveSec: opts.noMoveSec ? 0 : +el.querySelector('#tSec').value }, opts.extra ? opts.extra.read() : {});
      el.querySelector('#tFmtInfo').textContent = FMT_INFO[c.format];
      put({ cfg: c });
    };
    const standHtml = () => {
      if (T.fmt === 'knockout') {
        const rows = Match.knockoutRanks(T);
        return `<table class="ttab"><tr><th>순위</th><th>이름</th><th>도달</th></tr>${rows.map(r => `<tr><td>${r.rank}</td><td>${name(r.id)}</td><td>${r.id === T.champ ? '우승' : r.reached ? r.reached + '라운드' : '-'}</td></tr>`).join('')}</table>`;
      }
      const rows = Match.standings(T.ids, T.played);
      return `<table class="ttab"><tr><th>순위</th><th>이름</th><th>승</th><th>무</th><th>패</th><th>점수</th></tr>${rows.map(r => `<tr><td>${r.rank}</td><td>${name(r.id)}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td><b>${r.pts}</b></td></tr>`).join('')}</table>`;
    };
    const matchText = m => {
      if (!m) return '대기';
      const st = JSON.parse(m.s), pn = id => name(id);
      if (m.w === 3) return '무승부' + (m.why ? ` (${esc(m.why)})` : '');
      if (m.w) return `<b>${pn(m.w === 1 ? m.a : m.b)}</b> 승${m.why ? ` (${esc(m.why)})` : ''}`;
      return `${m.mv}수 · ${pn(st.t === 1 ? m.a : m.b)} 차례${m.dl ? ` · <span data-dl="${m.dl}"${ad().deadline ? ' data-ms="1"' : ''}></span>` : ''}${m.why === '재대결' ? ' · 재대결' : ''}`;
    };
    const roundHtml = () => {
      const ms = room.matches || {}, rows = T.pairs.map(([a, b], i) => {
        const m = ms['r' + T.round + 'm' + i], x = m ? m.a : a, y = m ? m.b : b;
        const key = 'r' + T.round + 'm' + i, w = opts.watch && m ? ` data-w="${key}" tabindex="0" role="button" aria-pressed="${key === watchKey}"` : '';
        return `<tr${w}${w && key === watchKey ? ' class="on"' : ''}><td>${name(x)} <small>vs</small> ${name(y)}</td><td>${T.rs === 'ready' ? '대기' : matchText(m)}</td></tr>`;
      }).join('');
      return `<table class="ttab">${rows}</table>${watchHtml()}${T.bye.length ? `<p class="tmute">쉬는 사람: ${T.bye.map(name).join(', ')}</p>` : ''}`;
    };
    // 대진 줄을 누른 판의 현황 (선생님 화면이 다시 그려질 때마다 최신 상태로 그린다)
    const watchHtml = () => {
      const m = opts.watch && watchKey && room.matches && room.matches[watchKey];
      if (!m) { watchKey = ''; return opts.watch && room.matches && Object.keys(room.matches).length ? '<p class="tmute">줄을 누르면 판 현황이 보여요.</p>' : ''; }
      const st = JSON.parse(m.s);
      return `<div class="twatch"><div class="twhead"><b>${name(m.a)} <small>vs</small> ${name(m.b)}</b><button data-a="unwatch" aria-label="현황 닫기">닫기</button></div>${opts.watch(st, { a: name(m.a), b: name(m.b), mv: m.mv, w: m.w, why: m.why || '', t: st.t, opt: watchOpt })}</div>`;
    };
    const bracketHtml = () => T.fmt !== 'knockout' ? '' : `<div class="tbr">${T.hist.map(h => `<div><h3>${h.r}라운드</h3>${h.m.map(([a, b, w]) => `<p>${w === 1 ? '<b>' + name(a) + '</b>' : name(a)} <small>vs</small> ${w === 2 ? '<b>' + name(b) + '</b>' : name(b)}</p>`).join('')}</div>`).join('')}</div>`;
    const btns = () => {
      if (T.rs === 'ready') return `<button class="go" data-a="go">라운드 ${T.round} 시작</button>${T.fmt === 'league' ? '' : '<button data-a="reshuffle">다시 섞기</button>'}<button data-a="finish">대회 끝내기</button>`;
      if (T.rs === 'running') return `<button class="go" data-a="endRound">라운드 종료 (안 끝난 판은 ${T.fmt === 'knockout' ? '추첨' : '무승부'})</button>`;
      if (T.rs === 'between') return `<button class="go" data-a="next">다음 라운드 짜기</button><button data-a="finish">대회 끝내기</button>`;
      return `<button data-a="close">방 닫기</button>`;
    };
    function render() {
      if (!room) return;
      if (room.phase === 'lobby' || !T) { renderLobby(); return; }
      const done = T.rs === 'done', title = done ? (T.champ ? `우승: ${name(T.champ)}` : '대회 끝') : `라운드 ${T.round} · ${{ ready: '대진 확인', running: '경기 중', between: '라운드 사이' }[T.rs]}`;
      const running = Object.values(room.matches || {}).filter(m => !m.w).length;
      el.innerHTML = `<div class="tdash"><header><h2>${esc(title)}</h2><span class="tmute">${FMT[T.fmt]}${T.rs === 'running' ? ` · 진행 중 ${running}판` : ''}</span><div class="tbtns">${btns()}</div></header>
        <div class="tcols"><section class="tcard"><h2>${T.fmt === 'knockout' ? '순위' : '순위표'}</h2>${standHtml()}${bracketHtml()}</section>
        ${done ? '' : `<section class="tcard"><h2>이번 라운드 대진</h2>${roundHtml()}</section>`}</div></div>`;
      tick();
    }
    el.onclick = e => {
      const b = e.target.closest('[data-a]');
      if (b && !b.disabled && b.dataset.a === 'unwatch') { watchKey = ''; render(); return; }
      if (b && !b.disabled && A[b.dataset.a]) { A[b.dataset.a](); return; }
      const o = e.target.closest('[data-wopt]'); if (o) { watchOpt[o.dataset.wopt] = !watchOpt[o.dataset.wopt]; render(); return; }
      const r = e.target.closest('[data-w]'); if (r) { watchKey = r.dataset.w === watchKey ? '' : r.dataset.w; render(); }
    };
    el.onkeydown = e => { const r = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('tr[data-w]'); if (r) { e.preventDefault(); watchKey = r.dataset.w === watchKey ? '' : r.dataset.w; render(); } };

    const off = store.on(R, r => {
      if (stopped) return;
      room = r;
      if (!room) { root.Room.qrToggle(null); opts.onClose(); return; }
      if (opts.onRoom) opts.onRoom(room);
      T = room.tour ? JSON.parse(room.tour) : null;
      if (room.matches === undefined) room.matches = null;
      if (T && T.rs === 'running' && room.matches) processSubs();
      render();
    });
    const timer = setInterval(tick, 500);
    root.Room.qrToggle(code); // 대회를 시작한 뒤에도 QR 보기 버튼으로 학생 입장 QR을 띄운다
    return { stop() { stopped = true; off(); clearInterval(timer); root.Room.qrToggle(null); } };
  }

  // ───────────── 학생: 내 판 따라가기 ─────────────
  // hooks.update(v): v = {phase, cfg, names, T, match:{key,m,state,side,opp}|null, bye, nextOpp, record, left} 를 받는다
  function student(store, code, pid, hooks) {
    const R = 'rooms/' + code, Match = root.Match;
    let room = null;
    const nm = id => (room.players && room.players[id] ? room.players[id].name : '?');
    function view() {
      const T = room.tour ? JSON.parse(room.tour) : null;
      const v = { phase: room.phase, cfg: cleanCfg(room.cfg), raw: room.cfg, T, match: null, bye: false, nextOpp: '', record: null, me: nm(pid), nm };
      if (T) {
        if (T.rs === 'ready') { const p = T.pairs.find(x => x[0] === pid || x[1] === pid); v.nextOpp = p ? nm(p[0] === pid ? p[1] : p[0]) : ''; v.bye = !p && T.bye.includes(pid); }
        for (const [key, m] of Object.entries(room.matches || {})) {
          if (m.a !== pid && m.b !== pid) continue;
          v.match = { key, m, state: JSON.parse(m.s), side: m.a === pid ? 1 : 2, opp: nm(m.a === pid ? m.b : m.a) };
        }
        if (!v.match && T.rs === 'running') v.bye = T.bye.includes(pid);
        if (T.fmt === 'knockout') { const k = Match.knockoutRanks(T).find(r => r.id === pid); v.record = k && { rank: k.rank, out: !T.alive.includes(pid) && T.rs !== 'done' }; }
        else { const r = Match.standings(T.ids, T.played).find(x => x.id === pid); v.record = r && { w: r.w, d: r.d, l: r.l, pts: r.pts, rank: r.rank }; }
      }
      return v;
    }
    const off = store.on(R, r => {
      room = r;
      if (!room || !room.players || !room.players[pid]) { hooks.closed(); return; }
      hooks.update(view());
    });
    return {
      stop: off,
      submit(action, v) { // 내 판에서 수를 보낸다
        const k = v.match.key, m = v.match.m;
        return store.set(R + '/subs/' + k + '/' + pid, { t: 'act', d: JSON.stringify({ n: m.mv, g: m.g, a: action }) });
      },
      now: () => store.now()
    };
  }

  // ───────────── 학생 화면 안내 문구 (두 게임 공용) ─────────────
  function recordText(v) {
    const r = v.record; if (!r) return '';
    return v.T.fmt === 'knockout' ? (r.out ? '탈락했어요' : v.T.rs === 'done' ? `최종 ${r.rank}위` : '아직 살아 있어요') : `${r.w}승 ${r.d}무 ${r.l}패 · ${r.pts}점 · ${r.rank}위`;
  }
  function waitText(v) { // 지금 내 판이 없을 때 판 위에 보여 줄 [제목, 설명]
    const T = v.T;
    if (v.phase === 'lobby' || !T) return ['대회 대기실', `선생님이 설정을 고르고 시작해요 · 나는 ${v.me}`];
    if (T.rs === 'done') return ['대회가 끝났어요', recordText(v)];
    if (T.rs === 'ready') return v.bye ? [`라운드 ${T.round}`, '이번 라운드는 쉬어요'] : v.nextOpp ? [`라운드 ${T.round} 준비`, `상대는 ${v.nextOpp} · 선생님이 시작하면 시작해요`] : ['탈락했어요', '다른 친구들의 대회를 응원해 주세요'];
    if (T.rs === 'running') return v.bye ? [`라운드 ${T.round}`, '이번 라운드는 쉬어요'] : ['탈락했어요', '다른 친구들의 대회를 응원해 주세요'];
    return ['라운드가 끝났어요', '다음 라운드를 기다려요'];
  }
  function clock(el, ctl) {
    const c = el.querySelector('[data-dl]'); if (!c || !ctl) return;
    const left = Math.max(0, Math.ceil((+c.dataset.dl - ctl.now()) / 1000));
    c.textContent = c.dataset.ms ? mmss(left) : left + '초'; c.classList.toggle('low', left <= 5);
  }
  function paintTp(el, v, sideName, ctl) {
    if (!v) return;
    const m = v.match, T = v.T;
    el.innerHTML = `<div>${T && T.round ? `라운드 ${T.round} · ` : ''}${m ? `상대 <b>${esc(m.opp)}</b> · 나는 ${sideName(m.side)}` : esc(v.me)}</div>`
      + (m && m.m.dl && !m.m.w ? `<div class="clock" data-dl="${m.m.dl}"></div>` : '')
      + (T ? `<p class="tl">${esc(FMT[T.fmt])} · ${esc(recordText(v))}</p>` : '');
    clock(el, ctl);
  }
  const WHY = { '시간 초과': '수를 두는 시간이 지났어요', '라운드 종료': '라운드가 끝나서 무승부로 해요', '추첨': '비겨서 추첨으로 정했어요' };

  root.Tourney = { FMT, WHY, setup, joinForm, host, student, cleanCfg, esc, recordText, waitText, paintTp, clock };
  if (typeof module !== 'undefined') module.exports = root.Tourney;
})(globalThis);
