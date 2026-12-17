// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  const num = (t, st) => `<span style="display:inline-block;min-width:46px;text-align:center;padding:6px 10px;margin:3px;border:3px solid var(--c);background:var(--well);font:400 26px var(--serif);${st || ''}">${t}</span>`;
  const box = (small, big) => `<div class="hw-box"><small>${small}</small><b>${big}</b></div>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '반 친구마다 1~100 중 서로 다른 비밀 번호를 하나씩 받아요. 내 번호는 나도 볼 수 없어요.', ms: 8000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('내 번호', '?')}${box('친구 1', '?')}${box('친구 2', '?')}</div>`);
        c.at(3500, () => { d.querySelector('small').textContent = '나도 몰라요'; });
      } },
      { text: '친구와 같은 종류의 티켓을 서로 내면 콘택트가 돼요. 두 번호에 대한 단서가 모두가 보는 단서판에 올라가요.', ms: 10000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${num('3번')}<span class="hw-mark">+</span>${num('5번')}<span class="hw-mark" id="m">→ ?</span></div>`);
        c.at(3500, () => { d.querySelector('#m').textContent = '→ 합은 37'; });
      } },
      { text: '티켓은 더하기, 곱하기, 나누기, 0 네 가지예요. 더하기는 합, 곱하기는 곱의 일의 자리, 나누기는 큰 수를 작은 수로 나눈 몫, 0은 두 번호 사이에 있는 0의 개수를 알려 줘요.', ms: 12000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${['더하기', '곱하기', '나누기', '0'].map(t => box('티켓', t)).join('')}</div>`);
      } },
      { text: '더하기는 합이 20 이하면 “3~20 사이”, 180 이상이면 “180~199 사이”처럼 구간만 알려 줘요.', ms: 9000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('합 15', '3~20 사이')}${box('합 37', '37')}${box('합 190', '180~199 사이')}</div>`);
      } },
      { text: '티켓은 처음에 한 종류씩 한 장이에요. 선생님이 버튼을 누르면 모두에게 한 세트씩 더 나와요. 제한 시간은 없어요. 모두의 번호를 적어 제출해요.', ms: 10000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('내 티켓', '1장')}<span class="hw-mark">→</span>${box('선생님이 더 주면', '2장')}</div>`);
      } }
    ],
    read: ['반 전체가 한 팀이에요. 모든 학생이 모든 번호를 맞혀야 성공이에요.', '번호는 한 번 제출하면 바꿀 수 없어요.', '모두 제출하면 끝나요. 걸린 시간이 보여요. 선생님이 지금 끝내면 낸 번호로만 채점해요.']
  };
})();
