// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const digits = (s, st) => s.split('').map(d => `<span style="display:inline-block;width:44px;text-align:center;padding:6px 0;margin:2px;border:3px solid var(--c);background:var(--well);font:400 28px var(--serif);${st || ''}">${d}</span>`).join('');
  const chip = (t, color) => `<span style="display:inline-block;min-width:56px;text-align:center;padding:4px 10px;margin:2px;background:${color};color:#000;font:400 20px var(--serif)">${t}</span>`;
  const row = (g, s, b) => `<div class="hw-fade" style="margin:6px 0">${digits(g)} ${s ? chip(s + 'S', '#B8F23A') : ''}${b ? chip(b + 'B', '#f1c40f') : ''}${!s && !b ? chip('아웃', '#9aa3a8') : ''}</div>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '컴퓨터나 상대가 서로 다른 숫자 3개로 비밀 수를 정해요. 맨 앞자리는 0이 될 수 없어요.', ms: 7500, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box"><small>비밀 수</small><div>${digits('???')}</div></div></div>`); st.appendChild(d);
        c.at(2200, () => { d.querySelector('small').textContent = '예) 이런 모양이에요'; d.querySelector('div div').innerHTML = digits('2') + digits('7') + digits('5'); });
      } },
      { text: '수를 하나 말하면 판정이 나와요. 스트라이크(S)는 숫자와 자리가 모두 맞고, 볼(B)은 숫자만 맞아요. 하나도 없으면 아웃이에요.', ms: 11000, run(st, c) {
        const d = Howto.h('<div class="hw-fig"><div class="hw-box" style="min-width:min(300px,100%);text-align:left"><small>비밀 수는 2 7 5 예요</small><div id="h"></div></div></div>'); st.appendChild(d);
        const h = d.querySelector('#h');
        [['234', 1, 0], ['725', 1, 2], ['148', 0, 0]].forEach((r, i) => c.at(900 + i * 2800, () => { h.insertAdjacentHTML('beforeend', row(r[0], r[1], r[2])); const n = h.lastElementChild; HowtoArt.after(() => n.classList.add('on')); }));
      } },
      { text: '판정을 단서로 후보를 줄여 가요. 아웃이 나온 숫자는 비밀 수에 없다는 뜻이에요.', ms: 8500, run(st, c) {
        const d = Howto.h('<div class="hw-fig"><div class="hw-box" style="min-width:min(300px,100%);text-align:left"><small>1S 0B, 아웃이 나오면?</small><div id="h"></div></div></div>'); st.appendChild(d);
        const h = d.querySelector('#h');
        [['234', 1, 0], ['148', 0, 0]].forEach((r, i) => c.at(700 + i * 2200, () => { h.insertAdjacentHTML('beforeend', row(r[0], r[1], r[2])); const n = h.lastElementChild; HowtoArt.after(() => n.classList.add('on')); }));
        c.at(5200, () => d.querySelector('small').textContent = '1, 4, 8은 비밀 수에 없어요');
      } },
      { text: '3스트라이크가 되면 맞힌 거예요! 정해진 횟수 안에 맞혀요.', ms: 7000, run(st, c) {
        const d = Howto.h('<div class="hw-fig"><div class="hw-box" style="min-width:min(300px,100%);text-align:left"><div id="h"></div></div></div>'); st.appendChild(d);
        const h = d.querySelector('#h');
        [['725', 1, 2], ['275', 3, 0]].forEach((r, i) => c.at(600 + i * 1800, () => { h.insertAdjacentHTML('beforeend', row(r[0], r[1], r[2])); const n = h.lastElementChild; HowtoArt.after(() => n.classList.add('on')); }));
        c.at(3200, () => { const b = Howto.h('<div class="hw-badge hw-in">3스트라이크! 정답</div>'); st.appendChild(b); HowtoArt.after(() => b.classList.add('on')); });
      } }
    ],
    read: ['자릿수는 3자리(기본)와 4자리 중에서 골라요. 숫자는 0~9이고 맨 앞자리만 0이 될 수 없어요.', '개인전은 모두가 같은 문제를, 모둠전은 모둠이 의논해서 풀어요. 대결전은 1대1로 서로의 수를 번갈아 맞혀요. 선공이 먼저 맞혀도 후공은 같은 횟수까지 해 볼 수 있고, 같은 횟수에 둘 다 맞히면 무승부예요.', '횟수 제한(제한 없음, 10번, 15번)과 판 수(1, 3, 5판)는 방 설정에서 골라요.']
  };
})();
