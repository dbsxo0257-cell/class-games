// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const K = '#161616', W = '#f6f6f6';
  const badge = (st, t) => { const d = Howto.h(`<div class="hw-badge hw-in">${t}</div>`); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  return {
    title: '게임 방법',
    scenes: [
      { text: '흑이 먼저 두고, 흑과 백이 번갈아 한 개씩 놓아요.', ms: 7000, run(st, c) {
        const b = HowtoArt.gomoku(); st.appendChild(b.el);
        [[4, 4, K], [3, 3, W], [5, 4, K], [4, 3, W], [6, 4, K], [2, 3, W]].forEach((p, i) => c.at(500 + i * 900, () => b.put(p[0], p[1], p[2])));
      } },
      { text: '가로, 세로, 대각선으로 5개를 이으면 이겨요. 흑은 정확히 5개만 인정되고, 백은 5개 이상이면 돼요.', ms: 9000, run(st, c) {
        const b = HowtoArt.gomoku(); st.appendChild(b.el);
        [[1, 6], [2, 6], [3, 6], [4, 6], [5, 6]].forEach((p, i) => c.at(500 + i * 600, () => b.put(p[0], p[1], K, i === 4 ? '#B8F23A' : undefined)));
        c.at(4000, () => badge(st, '흑 승리! (정확히 5개)'));
      } },
      { text: '흑에게는 금수가 있어요. 삼삼(열린 3이 둘), 사사(4가 둘), 장목(6개 이상)은 둘 수 없고, 그 자리는 ✕로 보여요.', ms: 10000, run(st, c) {
        const b = HowtoArt.gomoku(); st.appendChild(b.el);
        [[2, 4], [3, 4], [4, 2], [4, 3]].forEach((p, i) => c.at(400 + i * 600, () => b.put(p[0], p[1], K)));
        c.at(3200, () => b.mark(4, 4, '✕'));
        c.at(4200, () => badge(st, '삼삼은 둘 수 없어요'));
      } },
      { text: '백에게는 금수가 없어요. 5개 이상이 이어지면 이겨요.', ms: 7000, run(st, c) {
        const b = HowtoArt.gomoku(); st.appendChild(b.el);
        [[2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5]].forEach((p, i) => c.at(400 + i * 500, () => b.put(p[0], p[1], W, i >= 4 ? '#B8F23A' : undefined)));
        c.at(3800, () => badge(st, '백 승리!'));
      } }
    ],
    read: ['정식 렌주룰을 따라요. 흑이 먼저 두며, 판은 15×15예요.', '금수 자리는 흑 차례에만 ✕로 보이고, 눌러도 놓이지 않아요. (방 설정에서 표시를 끌 수 있어요.)', '오프닝 규정(흑 첫 수 제한, 스왑 등)은 넣지 않았어요.']
  };
})();
