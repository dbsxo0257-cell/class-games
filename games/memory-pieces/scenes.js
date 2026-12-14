// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  const PIC = `<svg viewBox="0 0 240 150" style="width:100%;max-width:260px;height:auto;display:block" role="img" aria-label="예시 그림"><rect width="240" height="150" fill="#bfe3f5"/><circle cx="200" cy="30" r="16" fill="#f7d54a"/><rect y="110" width="240" height="40" fill="#79b86a"/><rect x="40" y="60" width="10" height="55" fill="#7a4b24"/><circle cx="45" cy="52" r="26" fill="#2f8f4e"/><rect x="120" y="76" width="64" height="40" fill="#e8c27a"/><polygon points="114,76 152,48 190,76" fill="#b3442f"/><rect x="144" y="94" width="16" height="22" fill="#6a4423"/><circle cx="82" cy="102" r="6" fill="#e0457b"/><circle cx="96" cy="106" r="6" fill="#e0457b"/></svg>`;
  const tv = (inner, bar) => `<div class="hw-box" style="padding:10px"><div style="width:min(100%,280px);margin:0 auto;border:6px solid #444;background:#111;padding:6px;min-height:170px;display:grid;place-items:center">${inner}</div>${bar ? `<small>${bar}</small>` : ''}</div>`;
  const opt = (t, st) => `<div style="margin:6px 0;padding:8px 12px;border:3px solid var(--c);background:var(--well);font:400 20px var(--serif);${st || ''}">${t}</div>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '선생님 화면(TV)에 그림이 정해진 시간 동안만 나와요. 태블릿에는 그림이 나오지 않아요.', ms: 8000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${tv(PIC, '그림 보는 시간 0:30')}</div>`); st.appendChild(d);
        let t = 30; const small = d.querySelector('small');
        [1000, 2500, 4000].forEach((ms, i) => c.at(ms, () => { small.textContent = '그림 보는 시간 0:' + (29 - (i + 1) * 4); }));
      } },
      { text: '그림이 사라지면 작전 회의를 해요. 종이에 적거나 말로만 의논할 수 있어요.', ms: 7500, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${tv('<b style="font:400 30px var(--serif);color:#B8F23A">작전 회의</b>', '회의 시간 2:00')}</div>`);
      } },
      { text: '모둠 태블릿에서 문제를 풀어요. 보기 순서는 모둠마다 달라서 옆 모둠 화면을 봐도 소용없어요.', ms: 9000, run(st, c) {
        const d = fade(st, `<div class="hw-fig"><div class="hw-box" style="min-width:min(300px,100%);text-align:left"><small>문제 1 / 6 · 하트 ♥♥</small><div style="font:400 22px var(--serif);margin:6px 0">나무 옆에 있던 것은?</div>${opt('집')}${opt('자동차')}${opt('분수대')}${opt('벤치')}</div></div>`);
      } },
      { text: '틀리거나 시간이 지나면 하트가 줄어요. 틀린 보기는 지워진 채로 같은 문제를 다시 풀어요. 하트가 0이 되면 그 모둠은 끝나요.', ms: 11000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box" style="min-width:min(300px,100%);text-align:left"><small id="hp">하트 ♥♥</small><div style="font:400 22px var(--serif);margin:6px 0">나무 옆에 있던 것은?</div>${opt('집')}${opt('자동차')}${opt('분수대')}${opt('벤치')}</div></div>`); st.appendChild(d);
        const os = [...d.querySelectorAll('.hw-box > div')].slice(1);
        c.at(2200, () => { c.tap(os[1]); });
        c.at(3200, () => { os[1].style.textDecoration = 'line-through'; os[1].style.opacity = .35; d.querySelector('#hp').textContent = '하트 ♥♡'; });
        c.at(5800, () => { c.tap(os[0]); });
        c.at(6600, () => { os[0].style.borderColor = '#B8F23A'; });
      } },
      { text: '맞힌 문제가 많은 모둠이 1등! 같으면 먼저 끝낸 모둠이 앞서요. 정답은 선생님이 [정답 띄우기]를 눌러야 TV에 나와요.', ms: 10000, run(st, c) {
        const d = Howto.h('<div class="hw-fig"><div class="hw-box" style="min-width:min(300px,100%);text-align:left"><small>순위</small><div id="r"></div></div></div>'); st.appendChild(d);
        const r = d.querySelector('#r');
        [['1', '호랑이 모둠', 6, '#B8F23A'], ['2', '사자 모둠', 4, '#f1c40f'], ['3', '토끼 모둠', 2, '#e0457b']].forEach((x, i) => c.at(500 + i * 1100, () => r.insertAdjacentHTML('beforeend', `<div style="margin:6px 0">${x[0]}등 ${x[1]}<div style="height:14px;width:${x[2] * 14}%;background:${x[3]};margin-top:2px"></div></div>`)));
      } }
    ],
    read: ['선생님 창은 둘이에요. 진행 보드(정답은 접혀 있어요)와 TV 창(프로젝터용)이에요. 대기실의 [TV 창 열기]로 열어요.', '모둠마다 태블릿 한 대로 QR을 찍고 모둠 이름과 인원만 써요. 모둠마다 자기 속도로 풀어요.', '그림, 문제 난이도, 문제 수, 하트, 문제당 시간, 그림 보는 시간, 회의 방식은 방 설정에서 골라요.', '같은 모둠 이름으로 여러 판을 하면 합계 순위가 나와요.']
  };
})();
