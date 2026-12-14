// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const S = 50, PAD = 24, W = 6 * S + PAD * 2, WH = '#f6f6f6', BK = '#e0457b';
  // 점 24개: 바깥(0~7), 가운데(8~15), 안쪽(16~23) 네모. 각 네모는 왼위, 위가운데, 오른위, 오른가운데, 오른아래, 아래가운데, 왼아래, 왼가운데 순서.
  const pts = [];
  [0, 1, 2].forEach(r => { const a = r, b = 3, d = 6 - r; [[a, a], [b, a], [d, a], [d, b], [d, d], [b, d], [a, d], [a, b]].forEach(p => pts.push(p)); });
  const X = i => PAD + pts[i][0] * S, Y = i => PAD + pts[i][1] * S;
  function board() {
    let g = '';
    [0, 8, 16].forEach(o => { g += `<polygon points="${[0, 2, 4, 6].map(k => X(o + k) + ',' + Y(o + k)).join(' ')}"/>`; });
    [1, 3, 5, 7].forEach(k => { g += `<line x1="${X(k)}" y1="${Y(k)}" x2="${X(k + 16)}" y2="${Y(k + 16)}"/>`; });
    const dots = pts.map((_, i) => `<circle cx="${X(i)}" cy="${Y(i)}" r="5" fill="#9aa3a8"/>`).join('');
    const el = Howto.h(`<svg class="hw-svg" viewBox="0 0 ${W} ${W}" role="img" aria-label="나인 멘즈 모리스 판"><rect width="${W}" height="${W}" rx="8" fill="#1f2326"/><g fill="none" stroke="#9aa3a8" stroke-width="3">${g}</g>${dots}<g data-l></g></svg>`);
    const layer = el.querySelector('[data-l]'), st = {};
    return {
      el,
      put(i, fill, ring) {
        layer.insertAdjacentHTML('beforeend', `<circle class="hw-pop" cx="${X(i)}" cy="${Y(i)}" r="17" fill="${fill}" stroke="${ring || '#000'}" stroke-width="${ring ? 5 : 2}" style="transform-box:fill-box;transform-origin:center"/>`);
        const c = layer.lastElementChild; st[i] = c; HowtoArt.after(() => c.classList.add('on')); return c;
      },
      del(i) { const c = st[i]; if (c) { c.classList.remove('on'); setTimeout(() => c.remove(), 400); delete st[i]; } },
      move(i, j) { const c = st[i]; if (!c) return; c.style.transition = 'cx .6s, cy .6s'; c.setAttribute('cx', X(j)); c.setAttribute('cy', Y(j)); st[j] = c; delete st[i]; },
      ring(i, color) { const c = st[i]; if (c) { c.setAttribute('stroke', color); c.setAttribute('stroke-width', 5); } }
    };
  }
  const badge = (st, t) => { const d = Howto.h(`<div class="hw-badge hw-in">${t}</div>`); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  return {
    title: '게임 방법',
    scenes: [
      { text: '흰 돌과 검은 돌이 번갈아, 빈 점에 한 개씩 놓아요. 각자 9개를 놓을 수 있어요.', ms: 8000, run(st, c) {
        const b = board(); st.appendChild(b.el);
        [[0, WH], [10, BK], [3, WH], [21, BK], [14, WH], [5, BK]].forEach((p, i) => c.at(500 + i * 900, () => b.put(p[0], p[1])));
      } },
      { text: '같은 색 돌 3개를 한 줄에 만들면 "밀"이에요. 밀을 만들면 상대 돌 하나를 없앨 수 있어요.', ms: 9500, run(st, c) {
        const b = board(); st.appendChild(b.el);
        b.put(5, BK); b.put(12, BK);
        [[0, WH], [1, WH]].forEach((p, i) => c.at(500 + i * 800, () => b.put(p[0], p[1])));
        c.at(2300, () => { b.put(2, WH); });
        c.at(3000, () => { [0, 1, 2].forEach(i => b.ring(i, '#B8F23A')); });
        c.at(4500, () => b.del(5));
        c.at(5500, () => badge(st, '밀! 상대 돌 하나 제거'));
      } },
      { text: '돌을 다 놓으면 이웃한 빈 점으로 한 칸씩 옮겨요. 옮겨서 밀을 만들 수도 있어요.', ms: 8000, run(st, c) {
        const b = board(); st.appendChild(b.el);
        b.put(0, WH); b.put(1, WH); b.put(3, WH); b.put(11, BK); b.put(13, BK);
        c.at(1200, () => b.ring(3, '#B8F23A'));
        c.at(2200, () => { b.move(3, 2); b.ring(2, '#000'); });
        c.at(3600, () => { [0, 1, 2].forEach(i => b.ring(i, '#B8F23A')); badge(st, '옮겨서 밀 완성'); });
      } },
      { text: '상대 돌이 2개만 남거나 움직일 수 없으면 이겨요. 내 돌이 3개 남으면 아무 빈 점으로 날아갈 수 있어요.', ms: 9000, run(st, c) {
        const b = board(); st.appendChild(b.el);
        b.put(0, WH); b.put(1, WH); b.put(2, WH); b.put(9, WH); b.put(18, BK); b.put(20, BK);
        c.at(1500, () => badge(st, '검은 돌 2개: 흰 돌 승리!'));
      } }
    ],
    read: ['원래 규칙 그대로예요. 밀을 만든 돌은 다른 돌이 없을 때만 없앨 수 있어요.', '돌을 옮기기만 하고 아무도 돌을 없애지 못한 채 80수가 이어지면 무승부예요.', '컴퓨터와 할 때 난이도(쉬움, 보통, 어려움)를 고르고, 학생 대회에서는 대진을 섞기·리그전·토너먼트로 짤 수 있어요.']
  };
})();
