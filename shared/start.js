// 게임 첫 화면 공용: "테스트 / 방 만들기" → 방 만들기에서 모드 고르기, 모둠 짜기, 학생 연습용 QR.
// 필요: shared/start.css, (QR은 shared/room.js + qrcode.js). 화면 색은 쪽의 --ink --mute --lichen --well 등을 따른다.
(function (root) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // 첫 화면. o: {onTest, onRoom, onQr(선택: 있으면 "학생 연습 QR" 카드)} 돌려주는 값: 이어하기 버튼을 넣는 함수
  function first(el, o) {
    el.innerHTML = `<div class="st-wrap"><h2>무엇을 할까요?</h2><div class="st-grid st-first${o.onQr ? ' st-three' : ''}">
      <button class="st-choice st-main" id="stRoom"><b>방 만들기</b><span>학생과 함께 해요. 방을 만들면 학생이 찍을 QR이 나와요.</span></button>
      ${o.onQr ? '<button class="st-choice st-side" id="stQr"><b>학생 연습 QR</b><span>학생이 QR로 혼자 연습해요. 연습할 설정을 골라요.</span></button>' : ''}
      <button class="st-choice st-side" id="stTest"><b>테스트</b><span>선생님 혼자 해 봐요.</span></button></div>
      <div class="st-row" id="stRow"></div></div>`;
    el.querySelector('#stTest').onclick = o.onTest; el.querySelector('#stRoom').onclick = o.onRoom;
    if (o.onQr) el.querySelector('#stQr').onclick = o.onQr;
    return (label, fn) => { const row = el.querySelector('#stRow'); if (!row) return; const b = document.createElement('button'); b.textContent = label; b.onclick = fn; row.prepend(b); };
  }

  // 항목 고르기. o: {title, desc, items:[{id,title,desc,soon}], onPick}. soon이면 눌러도 "준비 중"
  function pick(el, o) {
    el.innerHTML = `<div class="st-wrap"><h2>${esc(o.title)}</h2>${o.desc ? `<p class="st-mute">${esc(o.desc)}</p>` : ''}<div class="st-grid">${o.items.map(i =>
      `<button class="st-choice${i.soon ? ' st-soon' : ''}" data-id="${esc(i.id)}"${i.soon ? ' aria-disabled="true"' : ''}><b>${esc(i.title)}${i.soon ? ' <small>준비 중</small>' : ''}</b><span>${esc(i.desc)}</span></button>`).join('')}</div></div>`;
    el.querySelectorAll('.st-choice').forEach(b => { b.onclick = () => { if (!b.classList.contains('st-soon')) o.onPick(b.dataset.id); }; });
  }

  // ── 학생 연습용 링크: 설정을 주소에 담는다 (방도 서버도 필요 없고, 학생 기록은 남지 않는다) ──
  const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
  const testUrl = (obj, href) => String(href || root.location.href).split(/[?#]/)[0] + '?test=' + b64(JSON.stringify(obj));
  function readTest(search) { // 주소의 ?test=...를 꺼낸다. 없거나 깨졌으면 null
    const m = /[?&]test=([A-Za-z0-9_-]+)/.exec(search == null ? (root.location ? root.location.search : '') : search);
    if (!m) return null;
    try { const o = JSON.parse(unb64(m[1])); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; }
  }
  // 연습용 QR 상자를 el에 그린다 (qr이 없으면 주소만)
  function practiceBox(el, obj) {
    const url = testUrl(obj), svg = typeof root.Room !== 'undefined' ? root.Room.qr(url) : '';
    el.innerHTML = `<div class="st-card"><h3>학생 연습용 QR</h3><p class="st-mute">지금 설정 그대로 학생이 혼자 연습해요. 기록은 남지 않아요.</p>
      <div class="st-qr" role="img" aria-label="학생 연습용 QR 코드">${svg}</div></div>`;
  }

  // ── 학생 연습 QR 화면 (첫 화면의 세 번째 카드) ──
  // o: {desc(선택), fields:[{k, label, opts:[[값, 글자]], v(처음 값)}], make(vals) → 연습 주소에 담을 값, onBack}
  function qrScreen(el, o) {
    const fs = o.fields || [], vals = {};
    fs.forEach(f => { vals[f.k] = f.v; });
    el.innerHTML = `<div class="st-wrap"><h2>학생 연습 QR</h2><p class="st-mute">${esc(o.desc || '학생이 아래 설정 그대로 혼자 연습해요. 기록은 남지 않아요.')}</p>
      <div class="st-two"><div class="st-left">${fs.map((f, i) => `<label class="st-field"><span>${esc(f.label)}</span><select data-i="${i}">${f.opts.map(([v, t], j) => `<option value="${j}"${String(v) === String(f.v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}</div>
      <div id="stQrBox"></div></div><div class="st-row"><button type="button" id="stQrBack">처음으로</button></div></div>`;
    const paint = () => practiceBox(el.querySelector('#stQrBox'), o.make(vals));
    el.querySelectorAll('select[data-i]').forEach(sel => { sel.onchange = () => { const f = fs[+sel.dataset.i]; vals[f.k] = f.opts[+sel.value][0]; paint(); }; });
    el.querySelector('#stQrBack').onclick = o.onBack;
    paint();
  }

  // 학생이 QR로 들어온 화면(?room= 방, ?test= 연습)에서는 게임 목록·처음 화면으로 가는 링크를 숨긴다
  if (root.document && /[?&](room|test)=/.test(root.location.search || '')) {
    const st = root.document.createElement('style');
    st.textContent = 'a[href^="../../index.html"], #home, #toStart, #tBack { display: none !important; }';
    root.document.head.appendChild(st);
  }

  // ── 모둠(팀) 짜기: 팀 칸에 학생 이름이 들어가고, 끌어서 옮긴다 ──
  // o: {ids, nameOf(id), groups:{id:팀}, joined(선택: players, t로 들어온 순서 정렬),
  //     keys(선택: 팀 이름이 정해진 경우 ['A','B',..], 없으면 모둠 번호 1,2,..), label(key), size/min/onSize(번호 모둠일 때),
  //     onRemove(id)(선택: ✕ 내보내기), onChange(groups)}
  // 아직 팀이 없는 학생은 들어온 순서대로 인원이 가장 적은 팀에 자동으로 들어간다(onChange로 알림).
  function groupAssign(el, o) {
    const Match = root.Match, letters = Array.isArray(o.keys), min = o.min || 2;
    const ids = o.joined ? o.ids.slice().sort((a, b) => ((o.joined[a] || {}).t || 0) - ((o.joined[b] || {}).t || 0)) : o.ids.slice();
    const label = k => (o.label ? o.label(k) : k + '모둠');
    let size = o.size || 4, sel = null, cur = {};
    ids.forEach(id => { if (o.groups && o.groups[id]) cur[id] = o.groups[id]; });
    const keyOf = s => (letters ? s : +s);
    const real = g => { // 실제 팀 칸들
      if (letters) return o.keys;
      const used = Math.max(0, ...Object.values(g)), k = Math.max(used, Math.max(1, Math.min(Math.round(ids.length / Math.max(1, size)), Math.floor(ids.length / Math.max(1, min)))));
      return Array.from({ length: k }, (_, i) => i + 1);
    };
    const place = g => { // 팀 없는 학생을 들어온 순서대로 가장 적은 팀에 넣는다. 바뀌었으면 true
      const keys = real(g), cnt = {}; keys.forEach(k => { cnt[k] = 0; }); Object.values(g).forEach(v => { if (v in cnt) cnt[v]++; });
      let ch = false;
      if (letters) ids.forEach(id => { if (g[id] && !(g[id] in cnt)) { delete g[id]; ch = true; } });
      ids.forEach(id => { if (g[id]) return; let best = keys[0]; keys.forEach(k => { if (cnt[k] < cnt[best]) best = k; }); g[id] = best; cnt[best]++; ch = true; });
      return ch;
    };
    const commit = (g, quiet) => { cur = g; o.onChange(Object.assign({}, g)); if (!quiet) paint(); };
    function paint() {
      const placed = place(cur), keys = real(cur), cols = letters || keys.length >= 12 ? keys : keys.concat([keys.length + 1]);
      el.innerHTML = `<div class="tb-top">${o.onSize && !letters ? `<label>모둠 크기 <select id="stSize">${[3, 4, 5, 6].map(n => `<option value="${n}"${n === size ? ' selected' : ''}>${n}명</option>`).join('')}</select></label>` : ''}
        <button class="go" id="stAuto">자동으로 섞기</button><span class="st-mute">이름을 끌어서 다른 칸에 놓으면 옮겨져요. 이름을 누른 뒤 칸을 눌러도 돼요.</span></div>
        <div class="tb-cols">${cols.map((k, i) => { const mem = ids.filter(id => cur[id] === k), extra = i >= keys.length;
          return `<div class="tb-col${extra ? ' tb-new' : ''}" data-k="${esc(k)}"><h4>${extra ? '새 모둠' : esc(label(k))}<small>${extra ? '' : mem.length + '명'}</small></h4>${mem.map(id =>
            `<div class="tb-chip${sel === id ? ' tb-sel' : ''}" data-id="${esc(id)}"><span>${esc(o.nameOf(id))}</span>${o.onRemove ? `<button class="tb-x" data-x="${esc(id)}" aria-label="${esc(o.nameOf(id))} 내보내기">✕</button>` : ''}</div>`).join('')}</div>`; }).join('')}</div>`;
      const sizeSel = el.querySelector('#stSize'); if (sizeSel) sizeSel.onchange = () => { size = +sizeSel.value; o.onSize(size); paint(); };
      el.querySelector('#stAuto').onclick = () => {
        let g = {};
        if (letters) { const ks = o.keys; Match.shuffle(ids, Math.random).forEach((id, i) => { g[id] = ks[i % ks.length]; }); } else g = Match.makeGroups(ids, size, min);
        sel = null; commit(g);
      };
      el.querySelectorAll('[data-x]').forEach(b => { b.onclick = e => { e.stopPropagation(); o.onRemove(b.dataset.x); }; });
      const move = (id, k) => { if (cur[id] === k) { sel = null; return paint(); } sel = null; commit(Object.assign({}, cur, { [id]: k })); };
      el.querySelectorAll('.tb-col').forEach(c => { c.onclick = e => { if (sel && !e.target.closest('.tb-chip')) move(sel, keyOf(c.dataset.k)); }; });
      el.querySelectorAll('.tb-chip').forEach(c => {
        c.onpointerdown = e => {
          if (e.target.closest('[data-x]') || (e.pointerType === 'mouse' && e.button > 0)) return;
          const id = c.dataset.id, sx = e.clientX, sy = e.clientY; let ghost = null, moved = false;
          try { c.setPointerCapture(e.pointerId); } catch (x) { /* 지원 안 하면 그냥 진행 */ }
          const colAt = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.closest('.tb-col'); };
          const end = () => { c.onpointermove = c.onpointerup = c.onpointercancel = null; if (ghost) ghost.remove(); el.querySelectorAll('.tb-col').forEach(x => x.classList.remove('tb-over')); };
          c.onpointermove = ev => {
            if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
            if (!moved) { moved = true; ghost = c.cloneNode(true); ghost.classList.add('tb-ghost'); document.body.appendChild(ghost); c.classList.add('tb-lift'); }
            ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
            const col = colAt(ev.clientX, ev.clientY); el.querySelectorAll('.tb-col').forEach(x => x.classList.toggle('tb-over', x === col));
          };
          c.onpointerup = ev => {
            const col = moved ? colAt(ev.clientX, ev.clientY) : null; end();
            if (!moved) { sel = sel === id ? null : id; paint(); } else if (col) move(id, keyOf(col.dataset.k)); else paint();
          };
          c.onpointercancel = () => { end(); paint(); };
        };
      });
      if (placed) { cur = Object.assign({}, cur); o.onChange(Object.assign({}, cur)); }
    }
    paint();
  }

  // 카드 하나를 접을 수 있게 만든다: 제목(h2) 오른쪽에 접기 버튼, 나머지는 .cfg-body로 묶는다. 처음엔 펼쳐져 있다.
  function fold(card) {
    const h = card && card.querySelector('h2'); if (!h || card.querySelector('.cfg-body')) return;
    const body = document.createElement('div'); body.className = 'cfg-body';
    while (h.nextSibling) body.appendChild(h.nextSibling);
    card.appendChild(body); h.classList.add('cfg-h');
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '접기'; b.setAttribute('aria-expanded', 'true'); h.appendChild(b);
    b.onclick = () => { const f = card.classList.toggle('folded'); b.textContent = f ? '펼치기' : '접기'; b.setAttribute('aria-expanded', String(!f)); };
  }

  root.Start = { first, pick, testUrl, readTest, practiceBox, qrScreen, groupAssign, esc, fold };
  if (typeof module !== 'undefined') module.exports = root.Start;
})(globalThis);
