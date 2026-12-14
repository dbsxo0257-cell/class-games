// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const INK = '#222', MINE = '#B8F23A';
  const cap = (st, t) => { const d = Howto.h(`<div class="hw-mark hw-fade">${t}</div>`); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  return {
    title: '게임 방법',
    scenes: [
      { text: '두 사람이 번갈아 돌을 놓아요. 돌은 모두 같은 색이라서, 겉으로는 누구 돌인지 알 수 없어요.', ms: 8000, run(st, c) {
        const b = HowtoArt.gomoku(); st.appendChild(b.el);
        [[4, 4], [3, 4], [5, 3], [4, 3], [3, 5], [5, 5]].forEach((p, i) => c.at(500 + i * 900, () => b.put(p[0], p[1], INK)));
      } },
      { text: '내 돌만 가로, 세로, 대각선으로 5개를 이으면 이겨요. 어느 것이 내 돌인지 기억해야 해요.', ms: 9000, run(st, c) {
        const b = HowtoArt.gomoku(); st.appendChild(b.el);
        const mine = [[2, 2], [3, 3], [4, 4], [5, 5]], other = [[3, 2], [5, 4], [2, 4], [6, 3]], all = [];
        mine.forEach((p, i) => { c.at(400 + i * 1500, () => all.push(b.put(p[0], p[1], INK))); c.at(1100 + i * 1500, () => b.put(other[i][0], other[i][1], INK)); });
        c.at(6800, () => cap(st, '내 돌은 어느 것일까요?'));
      } },
      { text: '[내 돌 보기]를 누르면 내 돌이 잠깐 색으로 보여요. 쓸 수 있는 횟수가 정해져 있어요.', ms: 9000, run(st, c) {
        const b = HowtoArt.gomoku(); st.appendChild(b.el);
        const mine = [[2, 2], [3, 3], [4, 4]].map(p => b.put(p[0], p[1], INK));
        [[3, 2], [5, 4], [2, 4], [6, 3]].forEach(p => b.put(p[0], p[1], INK));
        const box = Howto.h('<div class="hw-fig"><div class="hw-box"><small>내 돌 보기 남은 횟수</small><b>3</b></div></div>'); st.appendChild(box);
        c.at(2200, () => { mine.forEach(m => b.color(m, MINE, '#fff')); box.querySelector('b').textContent = '2'; });
        c.at(5200, () => { mine.forEach(m => b.color(m, INK)); });
      } },
      { text: '내 돌 5개가 이어지면 바로 승리! 판이 가득 차면 무승부예요.', ms: 6500, run(st, c) {
        const b = HowtoArt.gomoku(); st.appendChild(b.el);
        const line = [[2, 6], [3, 5], [4, 4], [5, 3], [6, 2]];
        [[3, 3], [4, 3], [5, 5]].forEach(p => b.put(p[0], p[1], INK));
        line.forEach((p, i) => c.at(500 + i * 500, () => b.put(p[0], p[1], INK, i === 4 ? '#fff' : undefined)));
        c.at(3200, () => { const d = Howto.h('<div class="hw-badge hw-in">승리!</div>'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); });
      } }
    ],
    read: ['방을 만들 때 "마지막에 둔 돌 표시"와 "내 돌 보기 횟수(없음, 3번, 5번, 무제한)"를 고를 수 있어요.', '같은 화면에서 두 사람이 할 때는 내 돌 보기를 쓸 수 없어요.', '컴퓨터와 할 때 컴퓨터가 내 돌을 잘못 기억할 확률로 난이도가 정해져요.']
  };
})();
