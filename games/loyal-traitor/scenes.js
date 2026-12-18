// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  const num = (t, st) => `<span style="display:inline-block;min-width:46px;text-align:center;padding:6px 10px;margin:3px;border:3px solid var(--c);background:var(--well);font:400 26px var(--serif);${st || ''}">${t}</span>`;
  const col = (name, list) => `<div class="hw-box" style="min-width:110px"><small>${name}열</small>${list.map(v => `<div>${num(v)}</div>`).join('')}</div>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '시작하면 모두 비밀 역할을 받아요. 대부분 충신이고, 몇 명은 역적이에요. 내 역할은 나만 볼 수 있어요. 역적은 같은 역적이 누구인지 서로 알아요.', ms: 8500, run(st, c) {
        const d = fade(st, `<div class="hw-fig"><div class="hw-box"><small>내 역할</small><b>?</b></div></div>`);
        c.at(2200, () => { d.querySelector('b').textContent = '충신'; d.querySelector('small').textContent = '내 역할 보기를 눌렀어요'; });
        c.at(4800, () => { d.querySelector('b').textContent = '역적'; d.querySelector('small').textContent = '역적은 같은 역적 이름도 볼 수 있어요'; });
      } },
      { text: '내 차례에 카드 4장이 나와요. 카드 일부만 써서 수를 만들고, A열이나 B열에 등록해요. 카드는 속여서 말해도 돼요.', ms: 10000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box"><small>내 카드</small>${[3, 7, 0, 5].map(v => num(v)).join('')}</div><span class="hw-mark">→ 37</span>${col('A', [4, 12, 25])}</div>`); st.appendChild(d);
        c.at(2400, () => d.querySelector('.hw-mark').textContent = '→ 3, 7만 써서 37');
        c.at(4200, () => { d.querySelector('div:last-child div:last-of-type').insertAdjacentHTML('afterend', '<div class="hw-pop">' + num(37, 'border-color:#B8F23A') + '</div>'); const n = d.querySelector('.hw-pop'); HowtoArt.after(() => n.classList.add('on')); });
      } },
      { text: '새 수는 그 열의 마지막 수보다 커야 하고, 자릿수는 한 번에 한 단계씩만 늘 수 있어요. 한 자리 다음에 세 자리는 안 돼요.', ms: 10500, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${col('A', [4, 8])}<div class="hw-box" style="min-width:min(280px,100%);text-align:left"><small>다음에 낼 수 있는 수는?</small><div id="q"></div></div></div>`); st.appendChild(d);
        const q = d.querySelector('#q');
        [['15', true, '가능해요 (더 크고, 한 자리에서 두 자리)'], ['7', false, '안 돼요 (마지막 수 8보다 작아요)'], ['120', false, '안 돼요 (한 자리에서 세 자리로는 못 가요)']]
          .forEach((r, i) => c.at(900 + i * 2600, () => q.insertAdjacentHTML('beforeend', `<div>${num(r[0], 'border-color:' + (r[1] ? '#B8F23A' : '#e0457b'))} ${r[2]}</div>`)));
      } },
      { text: '충신은 두 열 모두 999를 넘기지 않고 30칸을 채우려 해요. 역적은 몰래 999를 넘기려 해요.', ms: 9000, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${col('A', [1, 14, 230, 520])}${col('B', [3, 9, 41, 880])}<div class="hw-box"><small>목표</small><b>999</b></div></div>`);
      } },
      { text: '수가 10개 등록될 때마다 모두 한 명씩 의심되는 사람을 골라요. 표를 많이 받은 몇 명은 감옥에 가서 다음 투표 때까지 차례를 쉬어요.', ms: 9500, run(st, c) {
        const d = fade(st, `<div class="hw-fig"><div class="hw-box"><small>표를 많이 받은 사람</small><b>3명</b></div><span class="hw-mark">→</span><div class="hw-box"><small>감옥에 간 사람</small><b>차례를 쉬어요</b></div></div>`);
      } }
    ],
    read: ['등록 순서는 시작할 때 섞은 번호순이에요.', '역적은 전체의 3분의 1이에요(내림). 9명이면 3명, 22명이면 7명이에요.', '감옥에 가는 인원은 방 설정에서 바꿀 수 있어요. 새 감옥 명단이 정해지면 이전 사람은 풀려나요.', '카드는 0~9 중에서 같은 확률로 뽑아요. 낼 수 있는 수가 없으면 카드를 다시 뽑아요.', '한 열이라도 999를 넘으면 충신만 투표해서 의심되는 2명을 지목해요. 두 명 모두 역적이면 충신이 이기고, 아니면 역적이 이겨요. 30칸을 다 채우면 충신이 이겨요.']
  };
})();
