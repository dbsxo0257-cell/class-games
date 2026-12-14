// 게임 방법 설명 장면 (shared/howto.js)
const HOW = (() => {
  const K = '#1b1f22', W = '#f4f1e8', S = 40, P = 8, SZ = P * 2 + S * 8;
  const badge = (st, t) => { const d = Howto.h(`<div class="hw-badge hw-in">${t}</div>`); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  // 8x8 오델로 판. 시작 돌 4개가 놓여 있다.
  function board() {
    let g = '';
    for (let i = 0; i <= 8; i++) g += `<line x1="${P + i * S}" y1="${P}" x2="${P + i * S}" y2="${P + 8 * S}"/><line x1="${P}" y1="${P + i * S}" x2="${P + 8 * S}" y2="${P + i * S}"/>`;
    const el = Howto.h(`<svg class="hw-svg" viewBox="0 0 ${SZ} ${SZ}" role="img" aria-label="오델로 판"><rect width="${SZ}" height="${SZ}" rx="8" fill="#16603e"/><g stroke="#0c3a25" stroke-width="1.5">${g}</g><g data-l></g></svg>`);
    const layer = el.querySelector('[data-l]'), c = x => P + x * S + S / 2;
    const add = html => { layer.insertAdjacentHTML('beforeend', html); return layer.lastElementChild; };
    const api = {
      el,
      put(x, y, fill, ring) {
        const d = add(`<circle class="hw-pop" cx="${c(x)}" cy="${c(y)}" r="16" fill="${fill}" stroke="${ring || 'rgba(0,0,0,.4)'}" stroke-width="${ring ? 4 : 1.5}" style="transform-box:fill-box;transform-origin:center"/>`);
        HowtoArt.after(() => d.classList.add('on')); return d;
      },
      dot(x, y) { return add(`<circle cx="${c(x)}" cy="${c(y)}" r="5" fill="#bff5d8" opacity=".9"/>`); },
      color(d, fill) { d.setAttribute('fill', fill); },
      del(d) { if (d) d.remove(); }
    };
    api.start = () => ({ a: api.put(3, 3, W), b: api.put(4, 3, K), c: api.put(3, 4, K), d: api.put(4, 4, W) });
    return api;
  }
  return {
    title: '게임 방법',
    scenes: [
      { text: '가운데 돌 4개로 시작해요. 흑이 먼저 두고, 흑과 백이 번갈아 한 개씩 놓아요.', ms: 7000, run(st, c) {
        const b = board(); st.appendChild(b.el); b.start();
        c.at(1500, () => b.put(2, 3, K)); c.at(3500, () => b.put(2, 2, W));
        c.at(1700, () => { const t = Howto.h('<span class="hw-mark">흑</span>'); st.appendChild(t); });
      } },
      { text: '상대 돌을 내 돌 사이에 끼울 수 있는 곳에만 둘 수 있어요. 둘 수 있는 곳은 점으로 보여요.', ms: 8000, run(st, c) {
        const b = board(); st.appendChild(b.el); b.start();
        [[3, 2], [2, 3], [5, 4], [4, 5]].forEach((p, i) => c.at(900 + i * 450, () => b.dot(p[0], p[1])));
      } },
      { text: '돌을 놓으면, 끼인 상대 돌이 모두 내 돌로 뒤집혀요. 가로, 세로, 대각선 모두 돼요.', ms: 10000, run(st, c) {
        const b = board(); st.appendChild(b.el); const o = b.start();
        const m = b.put(3, 2, K, '#b8f23a');
        c.at(2200, () => b.color(o.a, K));
        c.at(3200, () => { const t = Howto.h('<span class="hw-mark">끼인 백 돌이 흑으로 바뀌어요</span>'); st.appendChild(t); });
        c.at(6000, () => { b.color(m, K); });
      } },
      { text: '둘 곳이 없으면 차례가 자동으로 넘어가요. 둘 다 둘 곳이 없거나 판이 가득 차면 끝나고, 돌이 더 많은 쪽이 이겨요.', ms: 10000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box"><small>흑</small><b style="font:400 40px var(--serif)">38</b></div><span class="hw-mark">대</span><div class="hw-box"><small>백</small><b style="font:400 40px var(--serif)">26</b></div></div>`); st.appendChild(d);
        c.at(3000, () => badge(st, '흑 승리!'));
      } },
      { text: '모서리에 놓은 돌은 절대 뒤집히지 않아요. 그래서 모서리를 차지하면 유리해요.', ms: 8000, run(st, c) {
        const b = board(); st.appendChild(b.el);
        [[1, 0, W], [2, 0, W], [3, 0, W]].forEach((p, i) => c.at(500 + i * 400, () => b.put(p[0], p[1], p[2])));
        c.at(2200, () => b.put(0, 0, K, '#b8f23a'));
        c.at(3800, () => { const t = Howto.h('<span class="hw-mark">모서리는 뒤집히지 않아요</span>'); st.appendChild(t); });
      } }
    ],
    read: ['판은 8×8이고, 시작할 때 가운데에 흑 2개, 백 2개가 놓여 있어요.', '상대 돌을 끼울 수 없는 곳에는 둘 수 없어요. 둘 곳이 하나도 없으면 말없이 차례가 넘어가요(화면에 알려 줘요).', '한 번 놓으면 여러 방향에서 한꺼번에 뒤집힐 수 있어요.', '학생 대회에서는 수마다 시간 제한을 정할 수 있고, 시간이 지나면 지는 것으로 해요. 대진은 섞어서 짝짓기, 리그전, 토너먼트 중에서 선생님이 골라요.']
  };
})();
