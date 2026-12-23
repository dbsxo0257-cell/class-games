// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  const card = (t, st) => `<span style="display:inline-block;min-width:50px;text-align:center;padding:10px 8px;margin:3px;border:3px solid var(--c);background:var(--well);font:400 28px var(--serif);${st || ''}">${t}</span>`;
  const dim = 'border-color:var(--mute);color:var(--mute);border-style:dashed';
  const box = (small, big) => `<div class="hw-box"><small>${small}</small><b>${big}</b></div>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '3~7명이 한 테이블에서 겨뤄요. 모두 1부터 8까지 숫자 카드를 한 장씩, 8장을 가지고 시작해요.', ms: 8500, run(st) {
        fade(st, `<div class="hw-fig">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => card(n)).join('')}</div>`);
      } },
      { text: '한 라운드는 카드 2장을 골라 내면서 시작해요. 모두 낸 뒤에 모두의 2장이 한꺼번에 공개돼요.', ms: 10000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('나', card('?', dim) + card('?', dim))}</div>`);
        c.at(4000, () => { d.innerHTML = `<div class="hw-fig">${box('나', card(2) + card(5))}${box('친구 1', card(3) + card(5))}${box('친구 2', card(1) + card(7))}</div>`; });
      } },
      { text: '공개된 카드를 보고, 2장 중 1장만 몰래 골라서 써요. 쓰지 않은 카드는 다음 라운드에만 쓸 수 없어요.', ms: 10500, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('나', card(2) + card(5))}</div>`);
        c.at(4000, () => { d.innerHTML = `<div class="hw-fig">${box('쓴 카드', card(2))}${box('다음 라운드 못 써요', card(5, dim))}</div>`; });
      } },
      { text: '쓴 카드 중 같은 숫자는 빠지고, 겹치지 않은 숫자 중 가장 낮은 숫자를 쓴 한 명이 이겨요. 이긴 사람은 그 숫자만큼 승점과 승리 표식 1개를 받아요.', ms: 13000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('나', card(2))}${box('친구 1', card(3))}${box('친구 2', card(3))}${box('친구 3', card(5))}</div>`);
        c.at(4500, () => { d.innerHTML = `<div class="hw-fig">${box('나', card(2))}${box('친구 1', card(3, dim))}${box('친구 2', card(3, dim))}${box('친구 3', card(5))}</div><div class="hw-fig">${box('이긴 사람', '나 · 승점 +2 · 표식 +1')}</div>`; });
      } },
      { text: '쓴 카드는 게임에서 빠져요. 6라운드가 끝나면 8장이 모두 돌아와요. 6번째 라운드에는 낼 수 있는 카드가 딱 2장이에요.', ms: 10500, run(st) {
        fade(st, `<div class="hw-fig">${box('낼 수 있는 카드', '8 → 6 → 5 → 4 → 3 → 2장')}${box('6라운드 뒤', '다시 8장')}</div>`);
      } },
      { text: '3라운드마다 정산해요. 승점과 표식(1개당 1점)을 더해 가장 높은 한 명이 생존하고 게임에서 빠져요. 남은 사람의 승점은 0이 되고, 표식은 그대로예요.', ms: 12500, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('승점 7 + 표식 2', '9점')}${box('승점 3 + 표식 3', '6점')}${box('승점 5 + 표식 0', '5점')}</div>`);
        c.at(4800, () => { d.insertAdjacentHTML('beforeend', `<div class="hw-fig">${box('생존!', '9점 친구')}</div>`); });
      } },
      { text: '마지막 3명은 6라운드를 더 하고, 위의 2명이 생존해요. 한 명은 탈락해요. 인원이 7명이면 18라운드, 인원이 줄면 라운드도 줄어요.', ms: 11500, run(st) {
        fade(st, `<div class="hw-fig">${box('마지막 3명', '6라운드')}<span class="hw-mark">→</span>${box('생존', '위 2명')}${box('탈락', '1명')}</div>`);
      } }
    ],
    read: ['정산에서 합이 같으면 표식이 많은 사람, 그것도 같으면 가장 최근에 이긴 사람이 생존해요.', '쓴 카드가 모두 겹치면 그 라운드는 이긴 사람이 없어요.', '방에서는 카드를 고르고 준비 완료를 눌러요. 모두 누르면 3초 뒤 넘어가요. 선생님이 먼저 넘기면 못 고른 사람은 자동으로 정해져요. 결과를 본 뒤 다음 라운드는 선생님이 넘겨요.']
  };
})();
