// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const TC = { A: '#e74c3c', B: '#3498db', C: '#f1c40f' };
  const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  const land = (own, hl) => `<span data-l style="display:grid;place-items:center;aspect-ratio:1;border:2px solid var(--mute);background:${own ? TC[own] : 'var(--well)'};color:#000;font:400 20px var(--serif);${hl ? 'outline:4px solid #fff' : ''}">${own || ''}</span>`;
  const board = (owned, hl) => `<div data-b style="display:grid;grid-template-columns:repeat(4,52px);gap:4px">${Array.from({ length: 16 }, (_, i) => land(owned[i], hl === i)).join('')}</div>`;
  const team = (t, pts, bid) => `<div class="hw-box" data-t="${t}" style="border-color:${TC[t]}"><small>${t}팀 · 남은 포인트</small><b>${pts}</b><div class="bid" style="margin-top:4px;font-size:22px;min-height:1.4em">${bid == null ? '' : bid}</div></div>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '팀마다 같은 포인트로 시작해요. 땅은 16칸이고, 한 칸씩 경매로 사요.', ms: 7500, run(st, c) {
        fade(st, `<div class="hw-fig">${board({}, 5)}<div>${team('A', 100)}${team('B', 100)}${team('C', 100)}</div></div>`);
      } },
      { text: '팀은 이번 땅에 낼 포인트를 비밀로 정해서 내요. 0점을 내도 괜찮아요.', ms: 8000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${board({}, 5)}<div>${team('A', 100, '?')}${team('B', 100, '?')}${team('C', 100, '?')}</div></div>`); st.appendChild(d);
        c.at(1800, () => c.tap(d.querySelector('[data-t="A"]')));
        c.at(3000, () => c.tap(d.querySelector('[data-t="B"]')));
      } },
      { text: '공개! 가장 높은 포인트를 낸 팀이 땅을 얻어요. 땅을 못 얻은 팀도 낸 포인트는 사라져요.', ms: 9500, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${board({}, 5)}<div>${team('A', 100, '?')}${team('B', 100, '?')}${team('C', 100, '?')}</div></div>`); st.appendChild(d);
        const set = (t, pts, bid) => { const e = d.querySelector(`[data-t="${t}"]`); e.querySelector('b').textContent = pts; e.querySelector('.bid').textContent = bid; };
        c.at(1200, () => { set('A', 100, '낸 포인트 30'); set('B', 100, '낸 포인트 45'); set('C', 100, '낸 포인트 20'); });
        c.at(3800, () => { set('A', 70, '낸 포인트 30'); set('B', 55, '낸 포인트 45'); set('C', 80, '낸 포인트 20'); const l = d.querySelectorAll('[data-l]')[5]; l.style.background = TC.B; l.textContent = 'B'; });
      } },
      { text: '가장 높은 포인트가 동점이면 그 팀들은 땅을 못 얻어요. 그다음으로 높은 팀이 땅을 얻어요.', ms: 9500, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${board({}, 6)}<div>${team('A', 100, '낸 포인트 40')}${team('B', 100, '낸 포인트 40')}${team('C', 100, '낸 포인트 25')}</div></div>`); st.appendChild(d);
        c.at(2500, () => { d.querySelector('[data-t="A"]').style.opacity = .4; d.querySelector('[data-t="B"]').style.opacity = .4; });
        c.at(4200, () => { const l = d.querySelectorAll('[data-l]')[6]; l.style.background = TC.C; l.textContent = 'C'; c.tap(d.querySelector('[data-t="C"]')); });
      } },
      { text: '한 줄(가로, 세로, 대각선)을 모두 가지면 바로 이겨요. 빙고가 없으면 땅이 가장 많은 팀이 이겨요.', ms: 9000, run(st, c) {
        const owned = { 0: 'B', 5: 'B', 10: 'B', 3: 'A', 7: 'C', 12: 'A' };
        const d = fade(st, `<div class="hw-fig">${board(owned, 15)}</div>`);
        c.at(2200, () => { d.querySelectorAll('[data-l]')[15].style.background = TC.B; d.querySelectorAll('[data-l]')[15].textContent = 'B'; });
        c.at(3200, () => { const b = Howto.h('<div class="hw-badge hw-in">B팀 한 줄 완성! 승리</div>'); st.appendChild(b); HowtoArt.after(() => b.classList.add('on')); });
      } }
    ],
    read: ['팀 수, 시작 포인트(50~200), 땅 판(4×4 또는 3×3), 땅 순서(추첨 또는 1번부터 차례로)는 방 설정에서 골라요.', '마지막 땅은 남은 포인트를 전부 내요.', '땅이 모두 나뉜 뒤에도 빙고가 없으면 땅이 가장 많은 팀, 같으면 남은 포인트가 많은 팀이 이겨요.', '선생님 화면(프로젝터)에는 팀별 포인트가 기본으로 숨겨져 있어요. [점수표 보기]를 눌러야 보여요.']
  };
})();
