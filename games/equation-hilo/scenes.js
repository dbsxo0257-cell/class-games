// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  const card = (t, st) => `<span style="display:inline-block;min-width:50px;text-align:center;padding:10px 8px;margin:3px;border:3px solid var(--c);background:var(--well);font:400 28px var(--serif);${st || ''}">${t}</span>`;
  const op = t => `<span style="display:inline-block;width:46px;height:46px;line-height:40px;text-align:center;margin:3px;border:3px solid var(--mute);border-radius:50%;font:400 24px var(--serif)">${t}</span>`;
  const box = (small, big) => `<div class="hw-box"><small>${small}</small><b>${big}</b></div>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '3~6명이 한 모둠에서 겨뤄요. 모두 칩을 가지고 시작하고, 한 판마다 숫자 카드 3장과 연산자 카드를 받아요.', ms: 9000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${card('?', 'border-style:dashed;color:var(--mute)')}${card('4')}${card('7')}<span class="hw-mark">+</span>${op('+')}${op('−')}${op('÷')}</div>`);
      } },
      { text: '숫자 카드 3장 중 2장은 모두가 보고, 1장은 나만 볼 수 있어요. 연산자 카드는 더하기, 빼기, 나누기를 한 장씩 받고, 곱하기가 나오면 연산자를 하나 더 가져요.', ms: 12000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${card('9', 'background:var(--slate)')}${card('4')}${card('7')}</div>`);
        c.at(4500, () => { d.insertAdjacentHTML('beforeend', `<div class="hw-fig">${op('×')}<span class="hw-mark">곱하기가 나오면 연산자 하나 더!</span></div>`); });
      } },
      { text: '판마다 칩 1개를 판돈으로 내고, 더 걸 칩(1~3개)을 정하거나 포기해요. 포기하면 처음 낸 칩만 잃어요. 모두 정할 때까지는 다른 친구가 얼마를 걸었는지 몰라요.', ms: 12000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('포기', '낸 1칩만 잃어요')}${box('걸기', '1 · 2 · 3칩')}</div>`);
      } },
      { text: '카드 3장을 모두 한 번씩 써서 수식을 만들어요. 연산자 카드는 2장만 골라 써요. 곱하기와 나누기를 먼저 계산해요.', ms: 11000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${card('9')}${op('−')}${card('4')}${op('×')}${card('7')}<span class="hw-mark" id="m">= ?</span></div>`);
        c.at(4000, () => { d.querySelector('#m').textContent = '= −19'; });
      } },
      { text: '하이는 수식 값이 20에 가까울수록, 로우는 1에 가까울수록 이겨요. 하이와 로우 중 하나를 고르거나, 수식 2개로 둘 다 노리는 스윙을 골라요.', ms: 12000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('하이', '20에 가깝게')}${box('로우', '1에 가깝게')}${box('스윙', '둘 다 혼자 이기기')}</div>`);
      } },
      { text: '하이 승자와 로우 승자가 판돈을 반씩 나눠 가져요. 한쪽을 고른 사람이 없으면 다른 쪽이 모두 가져가요. 스윙은 하이와 로우를 혼자 모두 이기면 판돈을 전부 가져가고, 하나라도 못 이기면 아무것도 못 가져가요.', ms: 15000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('판돈', '8칩')}<span class="hw-mark">→</span>${box('하이 승자', '4칩')}${box('로우 승자', '4칩')}</div>`);
      } }
    ],
    read: ['정해진 판 수가 끝났을 때 칩이 가장 많은 사람이 이겨요.', '수식 시간 안에 내지 못하면 그 판은 참여하지 않은 것으로 해요. 이미 건 칩은 판돈에 남아요.', '계산 결과가 같으면 판돈을 똑같이 나눠요. 나눗셈 결과가 분수여도 정확히 계산해요.', '칩이 없어지면 그 모둠에서는 구경만 해요.']
  };
})();
