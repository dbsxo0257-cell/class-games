// 실시간 데이터 저장소. 게임은 Store.open()이 돌려주는 객체만 쓴다.
//  - Firebase 설정(window.FIREBASE_CONFIG)이 있으면 Firebase Realtime Database (익명 로그인)
//  - 없으면 "연습 모드": localStorage로 같은 브라우저의 탭끼리만 공유 (혼자 시험해 볼 때 쓰는 용도)
// 객체: { kind, uid, now(), get(p), set(p,v), update(p,obj), remove(p), claim(p,v), on(p,cb)->해제함수 }
//  update(p, obj)의 키는 p 아래의 경로("a/b")일 수 있고, 값이 null이면 지운다.
//  claim(p, v): p가 비어 있을 때만 v를 쓰고 true, 이미 있으면 false (방 코드 중복 방지)
(function (root) {
  const FB = 'https://www.gstatic.com/firebasejs/10.14.1/'; // 버전 고정
  const loadScript = src => new Promise((ok, no) => {
    const e = document.createElement('script');
    e.src = src; e.onload = ok; e.onerror = () => no(new Error('load ' + src));
    document.head.appendChild(e);
  });

  async function openFirebase(cfg) {
    await loadScript(FB + 'firebase-app-compat.js');
    await Promise.all([loadScript(FB + 'firebase-auth-compat.js'), loadScript(FB + 'firebase-database-compat.js')]);
    firebase.initializeApp(cfg);
    const cred = await firebase.auth().signInAnonymously();
    const db = firebase.database();
    const offset = (await db.ref('.info/serverTimeOffset').once('value')).val() || 0; // 서버 시계와의 차이
    const ref = p => db.ref(p);
    return {
      kind: 'firebase', uid: cred.user.uid, now: () => Date.now() + offset,
      get: p => ref(p).once('value').then(s => s.val()),
      set: (p, v) => ref(p).set(v),
      update: (p, o) => ref(p).update(o),
      remove: p => ref(p).remove(),
      claim: (p, v) => ref(p).transaction(cur => (cur === null ? v : undefined)).then(r => r.committed),
      on(p, cb) { const r = ref(p); const h = r.on('value', s => cb(s.val())); return () => r.off('value', h); }
    };
  }

  function openLocal() {
    const KEY = 'tele-local-db';
    let uid = localStorage.getItem('tele-uid');
    if (!uid) localStorage.setItem('tele-uid', (uid = 'u' + Math.random().toString(36).slice(2, 10)));
    const read = () => JSON.parse(localStorage.getItem(KEY) || '{}');
    const parts = p => p.split('/').filter(Boolean);
    const getAt = (t, p) => { let n = t; for (const k of parts(p)) { if (n == null || typeof n !== 'object') return null; n = n[k]; } return n === undefined ? null : n; };
    function setAt(t, p, v) { // Firebase처럼 null이면 지우고, 비게 된 부모도 지운다
      const ks = parts(p), nodes = [t]; let n = t;
      for (const k of ks.slice(0, -1)) { if (n[k] == null || typeof n[k] !== 'object') n[k] = {}; n = n[k]; nodes.push(n); }
      const last = ks[ks.length - 1];
      if (v === null || v === undefined) delete n[last]; else n[last] = v;
      for (let i = ks.length - 2; i >= 0 && Object.keys(nodes[i][ks[i]]).length === 0; i--) delete nodes[i][ks[i]];
    }
    const listeners = new Set();
    const notify = () => {
      const t = read();
      for (const l of [...listeners]) { const v = getAt(t, l.p), s = JSON.stringify(v); if (s !== l.last) { l.last = s; l.cb(v); } }
    };
    addEventListener('storage', e => { if (e.key === KEY) notify(); }); // 다른 탭이 바꿨을 때
    const mutate = fn => { const t = read(); const r = fn(t); localStorage.setItem(KEY, JSON.stringify(t)); setTimeout(notify, 0); return r; };
    return {
      kind: 'local', uid, now: () => Date.now(),
      get: async p => getAt(read(), p),
      set: async (p, v) => mutate(t => setAt(t, p, v)),
      update: async (p, o) => mutate(t => { for (const [k, v] of Object.entries(o)) setAt(t, p + '/' + k, v); }),
      remove: async p => mutate(t => setAt(t, p, null)),
      claim: async (p, v) => mutate(t => { if (getAt(t, p) !== null) return false; setAt(t, p, v); return true; }),
      on(p, cb) {
        const l = { p, cb, last: undefined };
        listeners.add(l);
        setTimeout(() => { const v = getAt(read(), p); l.last = JSON.stringify(v); cb(v); }, 0);
        return () => listeners.delete(l);
      }
    };
  }

  async function open() {
    const cfg = root.FIREBASE_CONFIG;
    return cfg && cfg.apiKey ? openFirebase(cfg) : openLocal(); // Firebase가 설정됐는데 실패하면 조용히 연습 모드로 넘어가지 않고 오류를 낸다
  }

  // 자동 정리: 선생님이 만든 방 코드를 이 브라우저에 기록해 두고, 하루가 지난 방은 다음에 게임 페이지를 열 때 지운다.
  // shortcut: 서버 없이 하는 정리라서 방을 만든 브라우저에서만 동작한다(저장 기록을 지웠거나 다른 기기면 못 지움). 모든 방을 지우려면 Cloud Functions(유료)나 규칙 변경이 필요.
  const TRACK = 'class-games-rooms', MAX_AGE = 24 * 3600 * 1000;
  const tracked = () => { try { const a = JSON.parse(localStorage.getItem(TRACK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  function track(code) { localStorage.setItem(TRACK, JSON.stringify([...tracked().filter(r => r.c !== code), { c: code, t: Date.now() }])); }
  async function sweep(store) {
    const keep = [];
    for (const r of tracked()) {
      if (Date.now() - r.t < MAX_AGE) { keep.push(r); continue; }
      try { await store.remove('rooms/' + r.c); }
      catch (e) { if (!e || e.code !== 'PERMISSION_DENIED') keep.push(r); } // 내 방이 아니면 포기, 통신 오류면 다음에 다시
    }
    localStorage.setItem(TRACK, JSON.stringify(keep));
  }

  root.Store = { open, track, sweep };
})(globalThis);
