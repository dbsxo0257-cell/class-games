// 게임 첫 화면 공용: "테스트 / 방 만들기" → 방 만들기에서 모드 고르기, 모둠 짜기, 학생 연습용 QR.
// 필요: shared/start.css, (QR은 shared/room.js + qrcode.js). 화면 색은 쪽의 --ink --mute --lichen --well 등을 따른다.
(function (root) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // 첫 화면. o: {onTest, onRoom, onJoin(생략 가능)} 돌려주는 값: 이어하기 버튼을 넣는 함수
  function first(el, o) {
    el.innerHTML = `<div class="st-wrap"><h2>무엇을 할까요?</h2><div class="st-grid">
      <button class="st-choice" id="stTest"><b>테스트</b><span>선생님 혼자 해 보는 모드예요. 학생들이 연습할 수 있게 QR도 만들 수 있어요.</span></button>
      <button class="st-choice" id="stRoom"><b>방 만들기</b><span>학생들과 함께 해요. 방을 만들면 학생이 찍을 QR이 나와요.</span></button></div>
      <div class="st-row" id="stRow">${o.onJoin ? '<button id="stJoin">학생이에요 (방 코드로 참가)</button>' : ''}</div></div>`;
    el.querySelector('#stTest').onclick = o.onTest; el.querySelector('#stRoom').onclick = o.onRoom;
    if (o.onJoin) el.querySelector('#stJoin').onclick = o.onJoin;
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
      <div class="st-qr" role="img" aria-label="학생 연습용 QR 코드">${svg}</div><p class="st-mute st-url">${esc(url)}</p>
      <div class="st-row"><button id="stCopy">주소 복사</button><button id="stSave">QR 그림 저장 (SVG)</button></div></div>`;
    const copy = el.querySelector('#stCopy');
    copy.onclick = async () => { try { await navigator.clipboard.writeText(url); copy.textContent = '복사했어요'; } catch (e) { copy.textContent = '주소를 직접 복사하세요'; } };
    el.querySelector('#stSave').disabled = !svg;
    el.querySelector('#stSave').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); a.download = 'qr-practice.svg'; a.click(); URL.revokeObjectURL(a.href); };
  }

  // ── 모둠 짜기 ── o: {ids, nameOf(id), groups:{id:번호}, size, min, onChange(groups), onSize(size)}
  // 자동으로 섞기 / 이름마다 모둠 번호 고르기. 바꿀 때마다 onChange를 부른다. 다시 그리는 시점은 부르는 쪽이 정한다.
  function groupAssign(el, o) {
    const Match = root.Match, cur = Object.assign({}, o.groups || {});
    const used = Math.max(0, ...Object.values(cur)), k = Math.max(used, Math.ceil(o.ids.length / (o.size || 4)), 1);
    const counts = {}; Object.values(cur).forEach(v => { counts[v] = (counts[v] || 0) + 1; });
    el.innerHTML = `<div class="st-row"><label>모둠 크기 <select id="stSize">${[3, 4, 5, 6].map(n => `<option value="${n}"${n === (o.size || 4) ? ' selected' : ''}>${n}명</option>`).join('')}</select></label>
      <button class="go" id="stAuto">자동으로 섞기</button><button id="stClear">모두 지우기</button></div>
      <table class="st-tab">${o.ids.map(id => `<tr><td>${esc(o.nameOf(id))}</td><td><select data-g="${esc(id)}"><option value="0">모둠 없음</option>${Array.from({ length: k + 1 }, (_, i) => `<option value="${i + 1}"${cur[id] === i + 1 ? ' selected' : ''}>모둠 ${i + 1}</option>`).join('')}</select></td></tr>`).join('') || '<tr><td class="st-mute">학생이 들어오면 여기에 나와요</td></tr>'}</table>
      <p class="st-mute">${Object.keys(counts).sort((a, b) => a - b).map(g => `모둠 ${g}: ${counts[g]}명`).join(' · ') || '아직 모둠이 없어요'}${o.ids.some(id => !cur[id]) && Object.keys(cur).length ? ' · 모둠 없는 학생은 순위에 안 들어가요' : ''}</p>`;
    const commit = g => { Object.keys(g).forEach(k2 => { if (!g[k2]) delete g[k2]; }); o.onChange(g); };
    el.querySelector('#stSize').onchange = e => { if (o.onSize) o.onSize(+e.target.value); };
    el.querySelector('#stAuto').onclick = () => commit(Match.makeGroups(o.ids, +el.querySelector('#stSize').value, o.min || 2));
    el.querySelector('#stClear').onclick = () => commit({});
    el.querySelectorAll('[data-g]').forEach(s => { s.onchange = () => { const g = Object.assign({}, cur); g[s.dataset.g] = +s.value; commit(g); }; });
  }

  root.Start = { first, pick, testUrl, readTest, practiceBox, groupAssign, esc };
  if (typeof module !== 'undefined') module.exports = root.Start;
})(globalThis);
