// 방 코드 온라인 연결 (PeerJS / WebRTC P2P). 게임 규칙은 모르고, 메시지만 주고받는다.
// 사용: Online.create(handlers, '게임이름')  ← 게임이름이 방 코드 이름표라서, 다른 게임의 방에는 들어가지 못한다.
// 방 만든 쪽 = host, 코드로 들어온 쪽 = guest. 서버는 연결 주선에만 쓰이고 게임 내용은 두 브라우저끼리 직접 오간다.
(function (root) {
  const PEERJS_URL = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'; // 버전 고정
  const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 헷갈리는 0 O 1 I 제외
  const JOIN_TIMEOUT_MS = 12000;

  const newCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');

  function load() {
    if (typeof Peer !== 'undefined') return Promise.resolve();
    return new Promise((ok, no) => {
      const el = document.createElement('script');
      el.src = PEERJS_URL; el.onload = ok; el.onerror = () => no(new Error('peerjs load'));
      document.head.appendChild(el);
    });
  }

  function errText(e) {
    if (e.type === 'peer-unavailable') return '방을 찾을 수 없어요. 코드를 다시 확인하세요';
    if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) return '연결 서버에 닿지 못했어요. 인터넷이나 학교 네트워크를 확인하세요';
    return '연결에 실패했어요 (' + e.type + ')';
  }

  // h: { onCode(code), onConnect(), onMsg(msg), onClose(), onError(text) }
  function create(h, game) {
    const PREFIX = game + '-'; // 공용 중계 서버에서 남의 id와 겹치지 않게
    let peer, conn, closed = false, timer;

    function wire(c) {
      c.on('open', () => { clearTimeout(timer); h.onConnect(); });
      c.on('data', m => h.onMsg(m));
      c.on('close', () => { if (!closed) h.onClose(); });
      c.on('error', e => { if (!closed) h.onError(errText(e)); });
      if (c.open) { clearTimeout(timer); h.onConnect(); }
    }

    function openHost(tries) {
      const code = newCode();
      peer = new Peer(PREFIX + code);
      peer.on('open', () => h.onCode(code));
      peer.on('connection', c => { if (conn) return c.close(); conn = c; wire(c); }); // 두 번째 사람은 거절
      peer.on('error', e => {
        if (e.type === 'unavailable-id' && tries < 5) { peer.destroy(); openHost(tries + 1); } // 코드가 겹치면 다시 뽑기
        else if (!closed) h.onError(errText(e));
      });
    }

    return {
      host() { openHost(0); },
      join(code) {
        peer = new Peer();
        peer.on('open', () => {
          conn = peer.connect(PREFIX + code, { reliable: true });
          wire(conn);
          timer = setTimeout(() => { if (!closed) h.onError('연결 시간이 지났어요. 학교 네트워크가 막았을 수 있어요'); }, JOIN_TIMEOUT_MS);
        });
        peer.on('error', e => { if (!closed) h.onError(errText(e)); });
      },
      send(m) { if (conn && conn.open) conn.send(m); },
      close() { closed = true; clearTimeout(timer); if (peer) peer.destroy(); }
    };
  }

  root.Online = { load, create };
})(globalThis);
