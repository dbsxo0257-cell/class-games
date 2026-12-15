// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const COL = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6'];
  const GRID = [[0, 1, 2, 3, 4], [3, 4, 0, 1, 2], [2, 3, 1, 0, 4], [1, 0, 4, 2, 3]];   // 4×5 판
  const CARD = [1, 0, 0, 1];                                                           // 판의 (2행, 3열) 자리를 90도 돌린 카드
  const cell = (k, extra) => `<i style="display:block;width:100%;aspect-ratio:1;background:${COL[k]};border-radius:4px;${extra || ''}"></i>`;
  const gridHtml = () => `<div data-g style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;width:min(100%,300px)">${GRID.map((r, y) => r.map((k, x) => `<span data-c="${y}${x}" style="position:relative">${cell(k)}</span>`).join('')).join('')}</div>`;
  const cardHtml = r => `<div data-card style="display:grid;grid-template-columns:1fr 1fr;gap:3px;width:78px;transition:transform .8s;transform:rotate(${r || 0}deg)">${[CARD[0], CARD[1], CARD[2], CARD[3]].map(k => cell(k)).join('')}</div>`;
  const spot = (st, y, x, on) => { [[y, x], [y, x + 1], [y + 1, x], [y + 1, x + 1]].forEach(p => { const e = st.querySelector(`[data-c="${p[0]}${p[1]}"] i`); if (e) e.style.outline = on ? '4px solid #fff' : ''; }); };
  return {
    title: '게임 방법',
    scenes: [
      { text: '판에 색이 칠해진 칸이 있어요. 칸 색은 여러 가지예요.', ms: 6000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig hw-fade">${gridHtml()}</div>`); st.appendChild(d); HowtoArt.after(() => d.classList.add('on'));
      } },
      { text: '목표 카드는 판의 어느 한 곳(2×2칸)에서 가져온 거예요. 카드가 돌려져 있을 수도 있어요.', ms: 9000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${gridHtml()}<div class="hw-box"><small>목표 카드</small>${cardHtml(0)}</div></div>`); st.appendChild(d);
        const card = d.querySelector('[data-card]');
        c.at(2200, () => { card.style.transform = 'rotate(-90deg)'; });
        c.at(3200, () => d.querySelector('.hw-box small').textContent = '카드를 돌려 보면…');
        c.at(4200, () => spot(st, 1, 2, true));
      } },
      { text: '카드와 같은 곳을 찾아 누르고, [여기예요]를 눌러요.', ms: 8000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${gridHtml()}<div><div class="hw-box"><small>목표 카드</small>${cardHtml(-90)}</div><p><button type="button" data-ok>여기예요</button></p></div></div>`); st.appendChild(d);
        c.at(1500, () => { const t = d.querySelector('[data-c="12"]'); c.tap(t); spot(st, 1, 2, true); });
        c.at(3500, () => c.tap(d.querySelector('[data-ok]')));
      } },
      { text: '맞으면 정답! 틀리면 틀린 횟수가 늘어요.', ms: 6000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${gridHtml()}</div>`); st.appendChild(d); spot(st, 1, 2, true);
        c.at(400, () => { const b = Howto.h('<div class="hw-badge hw-in">정답!</div>'); st.appendChild(b); HowtoArt.after(() => b.classList.add('on')); });
      } }
    ],
    read: ['난이도는 판 크기(4×5부터 7×11까지)로 정해요. 라운드 수와 라운드 시간도 방 설정에서 골라요.', '카드 돌리기는 기본으로 꺼져 있어요. 켜면 카드가 돌아가 있어서 ↶ ↷ 버튼으로 돌려 보며 찾아요. 좌표 표시(A1, B3…)와 무늬 표시를 켜면 찾기가 쉬워져요.', '개인전은 각자 혼자 풀거나, 모두 같은 카드를 동시에 푸는 동시 경쟁이에요. 동시 경쟁은 먼저 맞힌 사람이 점수를 받고, 한 번 틀리면 그 라운드는 쉬어요.', '모둠전은 각자 풀고 모둠의 평균으로 순위를 매겨요.']
  };
})();
