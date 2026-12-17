// 게임 방법 설명 장면 (shared/howto.js, howto-art.js, board.js)
const HOW = (() => {
  const VALS = [1, 6, 2, 4, 3, 5, 7, 2, 8, 1, 3, 6, 9, 2, 4, 5, 3, 7, 1]; // 예시 판: A+B+C = 1+6+2 = 9
  const board = (st, o) => { const d = Howto.h(`<div class="hw-fig" style="display:block"><div class="hw-hex">${HexBoard.svg({ vals: VALS, ...o })}</div></div>`); st.innerHTML = ''; st.appendChild(d); return d; };
  const goal = n => `<div class="goal" style="text-align:center">목표 <b>${n}</b></div>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '육각형 19칸에 숫자가 하나씩 있어요. 한 라운드가 시작되면 먼저 숫자를 외워요.', ms: 7500, run(st, c) {
        const d = board(st, { mode: 'num' }); d.classList.add('hw-fade'); HowtoArt.after(() => d.classList.add('on'));
        c.at(2200, () => d.insertAdjacentHTML('beforeend', '<div class="goal" style="text-align:center">외우는 시간 <b>60</b>초</div>'));
      } },
      { text: '시간이 지나면 칸이 뒤집혀서 글자만 보여요. 대신 목표 숫자가 나와요.', ms: 8000, run(st, c) {
        board(st, { mode: 'num' });
        c.at(2500, () => { board(st, { mode: 'let' }); st.firstChild.insertAdjacentHTML('beforeend', goal(9)); });
      } },
      { text: '일직선으로 이웃한 세 칸의 합이 목표 숫자가 되는 곳을 찾아요. 가로, 그리고 대각선 두 방향이에요.', ms: 10500, run(st, c) {
        const show = (cells, color) => { const d = board(st, { mode: 'let', lines: [{ cells, color }], sel: cells }); d.insertAdjacentHTML('beforeend', goal(9)); };
        show([0, 1, 2], '#e0a526');
        c.at(3300, () => show([0, 3, 7], '#2f7fd0'));
        c.at(6600, () => show([0, 4, 9], '#d6322e'));
      } },
      { text: '세 칸을 눌러 고르고 제출해요. 고르는 순서는 상관없어요. 정답이 몇 개인지는 알려 주지 않아요.', ms: 9500, run(st, c) {
        const sel = [];
        const paint = () => { const d = board(st, { mode: 'let', sel: sel.slice() }); d.insertAdjacentHTML('beforeend', goal(9) + `<div class="row" style="justify-content:center"><button class="go" id="hwsub"${sel.length === 3 ? '' : ' disabled'}>제출</button></div>`); return d; };
        paint();
        [1200, 2400, 3600].forEach((t, k) => c.at(t, () => { sel.push([2, 0, 1][k]); const d = paint(); c.tap(d.querySelector(`.hc[data-i="${[2, 0, 1][k]}"]`)); }));
        c.at(5400, () => c.tap(st.querySelector('#hwsub')));
        c.at(6200, () => st.firstChild.insertAdjacentHTML('beforeend', '<div class="banner ok">정답! +1점</div>'));
      } },
      { text: '정답이면 +1점, 틀리면 −1점이에요. 일직선이 아니거나, 합이 다르거나, 이미 낸 조합을 또 내도 −1점이에요.', ms: 10500, run(st, c) {
        const d = Howto.h('<div class="hw-fig" style="flex-direction:column"></div>'); st.appendChild(d);
        const rows = [['A B C', '정답!', '+1점', 'ok'], ['A B D', '일직선으로 이웃한 칸이 아니에요', '−1점', 'bad'], ['D E F', '합이 목표와 달라요', '−1점', 'bad'], ['A B C', '이미 답한 조합이에요', '−1점', 'bad']];
        rows.forEach((r, i) => c.at(800 + i * 2000, () => { d.insertAdjacentHTML('beforeend', `<div class="hw-box" style="min-width:min(380px,100%);text-align:left"><b style="font-size:24px">${r[0]}</b> <span class="banner ${r[3]}" style="display:inline;font-size:20px">${r[1]} ${r[2]}</span></div>`); c.tap(d.lastChild); }));
      } },
      { text: '다 찾았으면 「다 찾았어요」를 눌러요. 라운드가 끝나면 숫자가 다시 보이고 정답이 표시돼요.', ms: 9000, run(st, c) {
        board(st, { mode: 'let' });
        c.at(2200, () => { const d = board(st, { mode: 'num', lines: [{ cells: [0, 1, 2], color: '#e0a526' }] }); d.insertAdjacentHTML('beforeend', goal(9) + '<div class="banner ok">정답: A B C (1 + 6 + 2)</div>'); });
      } },
      { text: '여러 라운드를 하고, 점수를 모두 더해서 가장 높은 사람이 우승해요!', ms: 8000, run(st, c) {
        const d = Howto.h('<div class="hw-fig" style="flex-direction:column"></div>'); st.appendChild(d);
        [['1', '서연', 9], ['2', '지민', 7], ['3', '도윤', 3]].forEach((r, i) => c.at(700 + i * 1500, () => { d.insertAdjacentHTML('beforeend', `<div class="hw-box" style="min-width:min(300px,100%);text-align:left"><b>${r[0]}등</b> ${r[1]} <span class="mute">${r[2]}점</span></div>`); c.tap(d.lastChild); }));
        c.at(5200, () => d.insertAdjacentHTML('beforeend', '<div class="hw-badge">우승!</div>'));
      } }
    ],
    read: ['판은 육각형 19칸이에요. 줄마다 3칸, 4칸, 5칸, 4칸, 3칸이에요. 칸마다 앞면은 숫자, 뒷면은 A부터 S까지 글자예요.',
      '라운드가 시작되면 숫자를 보고 외워요. 시간이 끝나면 칸이 뒤집혀서 글자만 보이고 목표 숫자가 나와요.',
      '일직선(가로, 대각선 두 방향)으로 이웃한 세 칸의 숫자를 더해서 목표 숫자가 되는 조합을 찾아요. 세 칸을 눌러 고르고 제출해요. 순서는 상관없어요.',
      '정답이 몇 개인지는 알려 주지 않아요. 정답은 +1점, 오답은 −1점이에요. 일직선이 아니거나, 합이 다르거나, 이미 낸 조합이어도 오답이에요.',
      '다 찾았으면 「다 찾았어요」를 눌러요. 모두 끝나거나 시간이 지나면 숫자가 다시 보이고 정답이 표시돼요.',
      '정해진 라운드가 끝났을 때 점수를 모두 더해서 가장 높은 사람이 우승이에요. 같은 점수는 같은 등수예요.']
  };
})();
