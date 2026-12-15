// 게임 방법 설명 장면 (shared/howto.js)
const HOW = (() => {
  const P = 8, S = 40, SZ = P * 2 + S * 8;
  const mark = (st, t) => { const d = Howto.h(`<span class="hw-mark">${t}</span>`); st.appendChild(d); return d; };
  const badge = (st, t) => { const d = Howto.h(`<div class="hw-badge hw-in">${t}</div>`); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  // 8x8 체스 판. 칸은 (열 0~7, 행 0~7)이고 행 0이 8번 줄이다. 기물은 pieces.js가 그린다.
  function board() {
    let g = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) g += `<rect x="${P + x * S}" y="${P + y * S}" width="${S}" height="${S}" fill="${(x + y) & 1 ? '#6B8577' : '#E3DCC6'}"/>`;
    const el = Howto.h(`<svg class="hw-svg" viewBox="0 0 ${SZ} ${SZ}" role="img" aria-label="체스 판"><rect width="${SZ}" height="${SZ}" rx="8" fill="#26332E"/>${g}<g data-l></g></svg>`);
    const layer = el.querySelector('[data-l]'), cx = x => P + x * S + S / 2;
    const add = html => { layer.insertAdjacentHTML('beforeend', html); return layer.lastElementChild; };
    return {
      el,
      put(x, y, ch) { const g2 = add(`<g class="hw-pop" style="transform-box:fill-box;transform-origin:center">${ChessArt.piece(ch, cx(x), cx(y), S * .98)}</g>`); HowtoArt.after(() => g2.classList.add('on')); return g2; },
      dot(x, y) { return add(`<circle cx="${cx(x)}" cy="${cx(y)}" r="5" fill="rgba(20,30,25,.6)"/>`); },
      ring(x, y) { return add(`<circle cx="${cx(x)}" cy="${cx(y)}" r="${S * .44}" fill="none" stroke="rgba(224,83,61,.9)" stroke-width="4"/>`); },
      tint(x, y, c) { layer.insertAdjacentHTML('afterbegin', `<rect x="${P + x * S}" y="${P + y * S}" width="${S}" height="${S}" fill="${c}"/>`); },
      del(g2) { if (g2) g2.remove(); }
    };
  }
  const put = (b, x, y, ch) => b.put(x, y, ch);
  const dots = (b, c, list) => list.forEach((p, i) => c.at(900 + i * 250, () => b.dot(p[0], p[1])));
  return {
    title: '게임 방법',
    scenes: [
      { text: '흰색이 먼저 두고, 흰색과 검정이 번갈아 기물을 한 번씩 움직여요. 킹이 잡히는 상황(체크)을 풀 수 없게 만들면 이겨요.', ms: 9000, run(st, c) {
        const b = board(); st.appendChild(b.el);
        'rnbqkbnr'.split('').forEach((ch, x) => { put(b, x, 0, ch); put(b, x, 7, ch.toUpperCase()); put(b, x, 1, 'p'); put(b, x, 6, 'P'); });
        c.at(2500, () => mark(st, '위쪽은 검정, 아래쪽은 흰색이에요'));
      } },
      { text: '폰은 앞으로 한 칸 가요(처음에는 두 칸도 돼요). 상대 기물은 대각선 앞으로만 잡아요. 맨 끝까지 가면 퀸 같은 다른 기물로 바뀌어요.', ms: 10000, run(st, c) {
        const b = board(); st.appendChild(b.el); put(b, 4, 6, 'P'); put(b, 3, 5, 'n'); put(b, 5, 5, 'p');
        dots(b, c, [[4, 5], [4, 4]]); c.at(2200, () => { b.ring(3, 5); b.ring(5, 5); }); c.at(3200, () => mark(st, '대각선으로만 잡아요'));
      } },
      { text: '룩은 가로세로로, 비숍은 대각선으로 원하는 만큼 가요. 퀸은 둘 다 되고, 킹은 모든 방향으로 한 칸씩 가요.', ms: 11000, run(st, c) {
        const b = board(); st.appendChild(b.el); put(b, 3, 3, 'R');
        [[3, 0], [3, 1], [3, 2], [3, 4], [3, 5], [3, 6], [3, 7], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [7, 3]].forEach((p, i) => c.at(700 + i * 90, () => b.dot(p[0], p[1])));
        c.at(3200, () => mark(st, '룩: 가로세로'));
      } },
      { text: '나이트는 L자로 뛰어요. 다른 기물을 뛰어넘을 수 있는 건 나이트뿐이에요.', ms: 8000, run(st, c) {
        const b = board(); st.appendChild(b.el); put(b, 3, 4, 'N'); put(b, 3, 3, 'P'); put(b, 4, 4, 'p'); put(b, 2, 4, 'P');
        dots(b, c, [[1, 3], [1, 5], [5, 3], [5, 5], [2, 2], [4, 2], [2, 6], [4, 6]]); c.at(2800, () => mark(st, '둘러싸여도 뛰어넘어요'));
      } },
      { text: '킹이 잡힐 상황을 "체크"라고 해요. 체크는 꼭 풀어야 해요. 킹이 도망가거나, 막거나, 공격하는 기물을 잡아요.', ms: 10000, run(st, c) {
        const b = board(); st.appendChild(b.el); put(b, 4, 7, 'K'); put(b, 4, 2, 'r'); put(b, 0, 0, 'k');
        c.at(900, () => b.tint(4, 7, 'rgba(224,83,61,.7)')); c.at(1800, () => mark(st, '체크!'));
        dots(b, c, [[3, 7], [5, 7], [3, 6], [5, 6]]); c.at(4500, () => mark(st, '킹이 도망갈 수 있어요'));
      } },
      { text: '체크를 풀 방법이 없으면 "체크메이트"예요. 그 순간 게임이 끝나고, 체크를 한 쪽이 이겨요.', ms: 9000, run(st, c) {
        const b = board(); st.appendChild(b.el); put(b, 6, 0, 'k'); put(b, 5, 1, 'p'); put(b, 6, 1, 'p'); put(b, 7, 1, 'p'); const r = put(b, 0, 7, 'R'); put(b, 4, 7, 'K');
        c.at(1800, () => { r.style.transition = 'transform .8s ease'; r.style.transform = `translate(0px,${-7 * S}px)`; });
        c.at(3200, () => badge(st, '체크메이트! 흰색 승리'));
      } },
      { text: '킹과 룩이 처음 자리에 있고 사이가 비어 있으면, 킹이 두 칸 가고 룩이 그 옆으로 와요. 이것이 캐슬링이에요. 체크 중이거나, 지나가는 칸이 공격받으면 안 돼요.', ms: 11000, run(st, c) {
        const b = board(); st.appendChild(b.el); const k = put(b, 4, 7, 'K'), r = put(b, 7, 7, 'R');
        c.at(1800, () => { k.style.transition = r.style.transition = 'transform .8s ease'; k.style.transform = `translate(${2 * S}px,0)`; r.style.transform = `translate(${-2 * S}px,0)`; });
        c.at(3500, () => mark(st, '킹은 두 칸, 룩은 킹 옆으로'));
      } },
      { text: '이길 수 없는 경우도 있어요. 체크가 아닌데 둘 수 있는 수가 없으면(스테일메이트), 같은 모양이 세 번 반복되면, 폰이나 잡기 없이 50수가 지나면, 남은 기물로 이길 수 없으면 무승부예요.', ms: 11000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box"><small>스테일메이트</small><b style="font:400 32px var(--serif)">무승부</b></div></div>`); st.appendChild(d);
        c.at(2500, () => badge(st, '무승부'));
      } }
    ],
    read: [
      '판은 8×8이고, 아래쪽이 흰색이에요. 기물은 킹 1, 퀸 1, 룩 2, 비숍 2, 나이트 2, 폰 8개예요.',
      '기물을 한 번 누르면 갈 수 있는 곳에 점이 나와요. 갈 곳을 누르면 움직여요. 다른 기물을 다시 누르면 바꿀 수 있어요.',
      '폰이 맨 끝에 가면 퀸, 룩, 비숍, 나이트 중에서 골라요. 상대 폰이 두 칸 나와 내 폰 옆에 서면, 바로 다음 수에서만 앙파상(지나가며 잡기)을 할 수 있어요.',
      '시계를 켜면 각자 정해진 시간이 있어요. 내 차례에만 시간이 줄고, 0이 되면 져요(상대에게 이길 기물이 없으면 무승부). 수를 둘 때마다 시간이 조금 늘어나게 할 수도 있어요.',
      '학생 대회에서는 선생님이 한 사람 시간과 대진 방식(섞어서 짝짓기, 리그전, 토너먼트)을 골라요. 항복은 내 차례에만 할 수 있어요.'
    ]
  };
})();
