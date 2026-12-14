// "게임 방법" 설명 카드: 장면이 자동으로 넘어가며 움직이고, 장면마다 설명 한 줄이 붙는다. 전체 글은 "글로 읽기"로 펼친다.
// 쓰는 법 (게임 쪽):
//   const def = { title: '게임 방법', scenes: [{ text: '설명 한 줄', ms: 7000, run(stage, ctl) { ...그림과 움직임... } }], read: ['글로 읽기에만 더 넣을 줄', ...] };
//   Howto.toggle(요소, def)   // 버튼에서: 열려 있으면 닫고, 닫혀 있으면 연다
//   run(stage, ctl): stage는 그림 자리(장면이 바뀌면 비워짐), ctl.at(ms, fn)은 시간 맞춰 실행, ctl.tap(요소)은 눌리는 모양을 낸다.
// 필요: shared/howto.css, 쪽의 --c --ink --mute --lichen --well --slate --serif 변수
(function (root) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function mount(host, def) {
    const scenes = def.scenes, n = scenes.length, title = def.title || '게임 방법';
    let i = 0, playing = !reduced(), timers = [], adv = 0, big = false, dead = false;
    host.innerHTML = `<section class="hw" aria-label="${esc(title)}">
      <div class="hw-head"><b>${esc(title)}</b><button type="button" data-a="close">닫기</button></div>
      <div class="hw-stage" data-stage></div>
      <p class="hw-cap"><span class="hw-no" data-no></span><span data-txt></span></p>
      <div class="hw-ctl"><button type="button" data-a="prev" aria-label="이전 장면">이전</button><button type="button" data-a="play" aria-pressed="false">멈춤</button><button type="button" data-a="next" aria-label="다음 장면">다음</button>
        <span class="hw-dots">${scenes.map((_, k) => `<button type="button" data-go="${k}" aria-label="${k + 1}번째 장면"></button>`).join('')}</span>
        <button type="button" data-a="big">크게 보기</button></div>
      <details class="hw-read"><summary>글로 읽기</summary><ol>${scenes.map(s => `<li>${esc(s.text)}</li>`).join('')}</ol>${(def.read || []).length ? `<ul>${def.read.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</details></section>`;
    const sec = host.firstElementChild, stage = sec.querySelector('[data-stage]'), btn = a => sec.querySelector(`[data-a="${a}"]`);

    const clear = () => { timers.forEach(clearTimeout); timers = []; clearTimeout(adv); };
    const alive = () => !dead && host.isConnected;
    function setPlay(p) { playing = p; btn('play').textContent = p ? '멈춤' : '재생'; btn('play').setAttribute('aria-pressed', String(!p)); }
    function go(k) {
      if (!alive()) return stop();
      clear(); i = (k + n) % n;
      const sc = scenes[i];
      sec.querySelector('[data-no]').textContent = `${i + 1}/${n}`;
      sec.querySelector('[data-txt]').textContent = sc.text;
      sec.querySelectorAll('[data-go]').forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
      stage.replaceChildren();
      const ctl = {
        at: (ms, fn) => { if (reduced()) fn(); else timers.push(setTimeout(() => { if (alive()) fn(); }, ms)); },
        tap: el => { if (!el) return; el.classList.remove('hw-tap'); void el.offsetWidth; el.classList.add('hw-tap'); }
      };
      sc.run(stage, ctl);
      if (playing) adv = setTimeout(() => go(i + 1), sc.ms || 7000);
    }
    function stop() {
      dead = true; clear(); document.removeEventListener('keydown', onKey);
      if (big) document.body.style.overflow = '';
      host.replaceChildren(); if (host._hw === api) host._hw = null;
    }
    function setBig(b) { big = b; sec.classList.toggle('hw-big', b); document.body.style.overflow = b ? 'hidden' : ''; btn('big').textContent = b ? '작게 보기' : '크게 보기'; }
    function onKey(e) { if (e.key === 'Escape' && big) setBig(false); }
    document.addEventListener('keydown', onKey);
    sec.onkeydown = e => { if (e.key === 'ArrowLeft') go(i - 1); else if (e.key === 'ArrowRight') go(i + 1); };
    sec.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.go != null) { go(+b.dataset.go); return; }
      const a = b.dataset.a;
      if (a === 'close') stop();
      else if (a === 'prev') go(i - 1);
      else if (a === 'next') go(i + 1);
      else if (a === 'big') setBig(!big);
      else if (a === 'play') { setPlay(!playing); if (playing) { clearTimeout(adv); adv = setTimeout(() => go(i + 1), 2500); } else clearTimeout(adv); }
    };
    setPlay(playing); go(0);
    const api = { stop };
    return api;
  }

  // 열려 있으면 닫고, 닫혀 있으면 연다. 열렸으면 true
  function toggle(host, def) {
    if (host._hw) { host._hw.stop(); return false; }
    host._hw = mount(host, def); return true;
  }

  // 설명 카드를 열고 닫는 "게임 방법" 버튼을 화면에 붙인다. 화면이 바뀌어도 남아 있도록 헤더처럼 안 바뀌는 곳에 단다.
  //   Howto.install(정의, { into: 버튼을 넣을 요소, before: 이 요소 앞에(없으면 맨 뒤), hostAfter 또는 hostBefore: 설명 카드를 놓을 자리 })
  function install(def, o) {
    if (!o || !o.into) return null;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'hw-open'; btn.textContent = '게임 방법';
    o.into.insertBefore(btn, o.before && o.before.parentNode === o.into ? o.before : null);
    const host = document.createElement('div'); host.className = 'hw-host';
    const ref = o.hostAfter || o.hostBefore || o.into;
    if (o.hostBefore) ref.parentNode.insertBefore(host, ref); else if (o.hostAfter) ref.after(host); else o.into.after(host);
    btn.onclick = () => { if (toggle(host, def)) host.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    return { btn, host };
  }
  const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  root.Howto = { mount, toggle, install, h };
})(globalThis);
