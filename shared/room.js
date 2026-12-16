// 방 만들기 / 참가 / 링크 / QR 도우미 (Firebase 방 게임 공용).
// 화면은 각 게임이 그린다. 여기서는 방 코드, 링크, QR, 방 데이터 쓰기만 맡는다.
// 필요: shared/store.js (Store.track), shared/qrcode.js (QR 그리기, 없으면 QR만 빠짐)
(function (root) {
  const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const CODE_RE = /^[A-HJKMNP-Z2-9]{5}$/;
  const newCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  const clean = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);

  // 주소의 ?room=ABCDE 에서 방 코드를 꺼낸다. 없거나 형식이 틀리면 null
  function paramCode(search) {
    const m = /[?&]room=([A-Za-z0-9]{5})(?:&|$)/.exec(search == null ? (root.location ? root.location.search : '') : search);
    const c = m && m[1].toUpperCase();
    return c && CODE_RE.test(c) ? c : null;
  }
  // 학생이 QR로 들어올 주소: 지금 페이지 주소 + ?room=코드
  const linkFor = (code, href) => String(href || root.location.href).split(/[?#]/)[0] + '?room=' + code;

  // 주소를 QR 그림(SVG 문자열)으로. 라이브러리가 없으면 빈 문자열
  function qr(url) {
    if (typeof root.qrcode !== 'function') return '';
    const q = root.qrcode(0, 'M'); q.addData(url); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
  }

  // 새 방을 만들고 코드를 돌려준다. cfg는 방 설정
  async function create(store, o) {
    for (let i = 0; i < 8; i++) {
      const c = newCode();
      if (await store.claim('rooms/' + c + '/hostUid', store.uid)) {
        await store.update('rooms/' + c, { game: o.game, createdAt: store.now(), phase: 'lobby', cfg: o.cfg });
        localStorage.setItem(o.hostKey, c); Store.track(c);
        return c;
      }
    }
    throw new Error('방을 만들지 못했어요. 잠시 뒤 다시 해 보세요.');
  }

  // 방에 참가한다. 실패하면 학생에게 보여 줄 한국어 문구가 담긴 Error를 던진다.
  // 나갔다 다시 온 학생: 같은 기기·브라우저(uid가 같음)이고 처음에 쓴 이름이면 새로 만들지 않고 원래 자리로 돌아온다(게임이 시작된 뒤에도).
  // 이름을 비워 두면 이 기기로 들어온 자리가 하나일 때 그 자리로 돌아온다.
  async function join(store, o) {
    const name = clean(o.name, 8), c = String(o.code || '').trim().toUpperCase(), R = 'rooms/' + c;
    if (!CODE_RE.test(c)) throw new Error('방 코드는 5글자예요');
    let phase, game, cur;
    try { [phase, game] = await Promise.all([store.get(R + '/phase'), store.get(R + '/game')]); cur = (await store.get(R + '/players')) || {}; }
    catch (e) { console.error(e); throw new Error('참가하지 못했어요. 인터넷을 확인하세요'); }
    if (phase == null) throw new Error('방을 찾을 수 없어요. 코드를 다시 확인하세요');
    if (game !== o.game) throw new Error('다른 게임의 방이에요. 이 게임의 방 코드를 확인하세요');
    const mine = Object.entries(cur).filter(([, p]) => p && p.uid === store.uid);
    const back = name ? mine.find(([, p]) => p.name === name) : mine.length === 1 ? mine[0] : null;
    if (back) { sessionStorage.setItem(o.meKey, JSON.stringify({ code: c, pid: back[0] })); return { code: c, pid: back[0], name: back[1].name, back: true }; }
    if (!name) throw new Error('이름을 써 주세요');
    if (phase !== 'lobby') throw new Error('이미 시작된 게임이에요. 나갔다 다시 들어올 때는 처음에 쓴 이름으로, 같은 기기에서 들어와야 해요');
    let nm = name; for (let n = 2; Object.values(cur).some(p => p.name === nm); n++) nm = name + n;
    const pid = 'p' + Math.random().toString(36).slice(2, 8);
    try { await store.set(R + '/players/' + pid, { name: nm, uid: store.uid, t: store.now() }); }
    catch (e) { console.error(e); throw new Error('참가하지 못했어요. 인터넷을 확인하세요'); }
    sessionStorage.setItem(o.meKey, JSON.stringify({ code: c, pid }));
    return { code: c, pid, name: nm };
  }

  // ── 방 대기실 공통 틀 ──
  // 참가한 학생 제목줄: 오른쪽에 시작·방 닫기 버튼(모든 게임 같은 크기·같은 자리). extra는 그 앞에 더 놓을 버튼 HTML
  const whoHead = (title, o = {}) => `<div class="whohead"><h2>${title} <span id="cnt" class="mute"></span></h2><div class="whoact">${o.extra || ''}<button type="button" class="go" id="${o.startId || 'start'}"${o.startOff ? ' disabled' : ''}>${o.startText || '게임 시작'}</button><button type="button" class="warn" id="${o.closeId || 'close'}">방 닫기</button></div></div>`;

  // 시작한 뒤에도 선생님이 학생 입장 QR을 띄우고 숨기는 버튼. code가 null이면 없앤다(방을 나갈 때)
  function qrToggle(code) {
    const d = root.document; if (!d) return;
    d.querySelectorAll('.qrfab, .qrpop').forEach(n => n.remove());
    if (!code) return;
    const pop = d.createElement('div'); pop.className = 'qrpop'; pop.hidden = true;
    pop.innerHTML = `<div class="qr" role="img" aria-label="학생 입장 QR 코드">${qr(linkFor(code))}</div>`;
    const b = d.createElement('button'); b.type = 'button'; b.className = 'qrfab'; b.textContent = 'QR 보기'; b.setAttribute('aria-expanded', 'false');
    const set = on => { pop.hidden = !on; b.textContent = on ? 'QR 숨기기' : 'QR 보기'; b.setAttribute('aria-expanded', String(on)); };
    b.onclick = () => set(pop.hidden); pop.onclick = () => set(false);
    d.body.append(pop, b);
  }

  root.Room = { CODE_RE, newCode, paramCode, linkFor, qr, create, join, clean, whoHead, qrToggle };
  if (typeof module !== 'undefined') module.exports = root.Room;
})(globalThis);
