// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  const BILL = { 1000: '#c9d6a8', 5000: '#e9a8a8', 10000: '#b9d3ea', 50000: '#f0d58c' };
  const bill = (v, n) => `<div style="display:inline-block;margin:4px;text-align:center"><div style="width:84px;height:44px;background:${BILL[v]};color:#000;display:grid;place-items:center;font:400 18px var(--serif);border:2px solid #000">${v.toLocaleString()}원</div><small style="color:var(--mute)">× ${n}장</small></div>`;
  const tag = (t, color) => `<span style="display:inline-block;padding:4px 12px;margin:2px;background:${color};color:#000;font:400 20px var(--serif)">${t}</span>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '시작할 때 모두 같은 지폐를 가져요. 모두 15만 원이고, 서로 바꾸거나 줄 수 없어요.', ms: 7500, run(st, c) {
        fade(st, `<div class="hw-fig">${bill(1000, 10)}${bill(5000, 10)}${bill(10000, 4)}${bill(50000, 1)}</div>`);
      } },
      { text: '매 라운드, 가진 지폐로 투자금과 기부금을 비밀로 나눠서 내요. 0원도 괜찮고, 낸 지폐는 돌아오지 않아요.', ms: 9500, run(st, c) {
        const d = Howto.h('<div class="hw-fig"><div class="hw-box"><small>투자</small><b>0원</b></div><div class="hw-box"><small>기부</small><b>0원</b></div></div>'); st.appendChild(d);
        const [a, b] = d.querySelectorAll('b');
        c.at(1200, () => { a.textContent = '30,000원'; c.tap(a); });
        c.at(2800, () => { b.textContent = '6,000원'; c.tap(b); });
        c.at(4800, () => { d.insertAdjacentHTML('beforeend', '<span class="hw-mark">제출!</span>'); });
      } },
      { text: '라운드가 끝나면 총 투자액과 총 기부액, 두 표식만 공개해요. 개인별 금액은 알려 주지 않아요.', ms: 9500, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box"><small>총 투자</small><b>180,000원</b></div><div class="hw-box"><small>총 기부</small><b>46,000원</b></div></div>`); st.appendChild(d);
        c.at(1800, () => d.insertAdjacentHTML('beforeend', `<div class="hw-box hw-pop" id="p1"><small>투자를 가장 많이 한 한 명</small>${tag('대주주', '#f0d58c')}<b style="font-size:22px">지민</b></div>`));
        c.at(3200, () => d.insertAdjacentHTML('beforeend', `<div class="hw-box hw-pop" id="p2"><small>기부를 가장 적게 한 사람</small>${tag('구두쇠', '#e9a8a8')}<b style="font-size:22px">도윤</b></div>`));
        c.at(1900, () => HowtoArt.after(() => d.querySelector('#p1').classList.add('on')));
        c.at(3300, () => HowtoArt.after(() => d.querySelector('#p2').classList.add('on')));
      } },
      { text: '9라운드가 끝나면, 구두쇠 표식이 가장 많은 사람이 최하위예요. 최하위를 뺀 사람 중 대주주 표식이 가장 많은 사람이 우승해요!', ms: 11000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box" style="min-width:min(300px,100%);text-align:left"><small>표식 수 (대주주 / 구두쇠)</small><div id="t"></div></div></div>`); st.appendChild(d);
        const t = d.querySelector('#t');
        [['지민', 4, 0, '우승'], ['서연', 2, 1, ''], ['도윤', 1, 5, '최하위']].forEach((r, i) => c.at(700 + i * 1500, () => t.insertAdjacentHTML('beforeend', `<div style="margin:6px 0">${r[0]} ${tag('대주주 ' + r[1], '#f0d58c')}${tag('구두쇠 ' + r[2], '#e9a8a8')} <b>${r[3]}</b></div>`)));
      } }
    ],
    read: ['지폐는 1천 원 10장, 5천 원 10장, 1만 원 4장, 5만 원 1장이에요. 거스름돈이 없어서 지폐로 정확히 맞춰 내요.', '대주주: 투자금을 가장 많이 낸 사람이 받아요. 1등이 여러 명이면 그 사람들은 못 받고, 그다음으로 많이 낸 한 사람이 받아요. 투자를 하지 않은 사람은 받지 못해요.', '구두쇠: 그 라운드의 대주주를 뺀 사람 중 기부를 가장 적게 한 사람이 받아요. 동점이면 모두 받아요.', '시간 안에 못 낸 사람은 투자도 기부도 0원으로 처리돼요. 최하위가 여럿이면 모두 최하위이고, 우승에서 빠져요.', '선생님이 모둠 나누기를 켜면 대주주, 구두쇠, 우승, 최하위를 모둠마다 따로 정해요. 총액도 내 모둠 것만 보여요.']
  };
})();
