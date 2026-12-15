// 게임 방법 설명 장면 (shared/howto.js, howto-art.js)
const HOW = (() => {
  const box = (small, big) => `<div class="hw-box"><small>${small}</small><b>${big}</b></div>`;
  const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  // 단순한 고양이 그림. 선이 그려지는 것처럼 보이게 한다.
  const CAT = `<svg viewBox="0 0 120 100" width="170" height="142" fill="none" stroke="#f6f6f6" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-label="고양이 그림">
    <path pathLength="1" d="M30 40 L34 14 L52 28 M90 40 L86 14 L68 28" /><ellipse pathLength="1" cx="60" cy="56" rx="34" ry="30"/>
    <path pathLength="1" d="M48 52 v4 M72 52 v4 M56 64 l4 4 l4 -4 M18 58 l18 4 M18 70 l18 -4 M102 58 l-18 4 M102 70 l-18 -4"/></svg>`;
  const draw = el => {
    const ps = [...el.querySelectorAll('[pathLength]')];
    ps.forEach(p => { p.style.strokeDasharray = 1; p.style.strokeDashoffset = 1; p.style.transition = 'stroke-dashoffset 1.2s ease'; });
    HowtoArt.after(() => ps.forEach((p, i) => setTimeout(() => { p.style.strokeDashoffset = 0; }, i * 700)));
  };
  return {
    title: '게임 방법',
    scenes: [
      { text: '선생님이 시작하면 모두 제시어를 하나씩 받아요.', ms: 6500, run(st, c) {
        const d = fade(st, `<div class="hw-fig">${box('내 제시어', '고양이')}</div>`);
        c.at(1800, () => d.insertAdjacentHTML('beforeend', '<span class="hw-mark">이 말을 그림으로 그려요</span>'));
      } },
      { text: '제시어를 그림으로 그려요. 시간이 끝나면 저절로 제출돼요. 그림은 옆 사람에게 넘어가요.', ms: 8000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box">${CAT}</div><div class="hw-box"><small>남은 시간</small><b>0:42</b></div></div>`);
        st.appendChild(d); draw(d);
      } },
      { text: '받은 그림만 보고 무엇인지 글로 추측해요. 이 글은 다음 사람에게 보여 주지 않아요. 다음 사람은 앞의 그림만 보고 다시 그려요.', ms: 8500, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box">${CAT}</div><span class="hw-mark">→</span></div>`);
        st.appendChild(d); c.at(1200, () => fade(d, '<div class="hw-box"><small>내 추측</small><b>호랑이?</b></div>')) ;
      } },
      { text: '정한 단계까지 돌고 나면 선생님이 노트를 한 단계씩 공개해요. 처음 제시어와 얼마나 달라졌는지 비교해요!', ms: 10000, run(st, c) {
        const row = Howto.h('<div class="hw-fig"></div>'); st.appendChild(row);
        const items = [box('처음', '고양이'), '<span class="hw-mark">→</span>', `<div class="hw-box"><small>그림</small>${CAT.replace('width="170" height="142"', 'width="80" height="66"')}</div>`, '<span class="hw-mark">→</span>', box('추측', '호랑이'), '<span class="hw-mark">→</span>', box('마지막', '사자')];
        items.forEach((h, i) => c.at(400 + i * 900, () => row.appendChild(Howto.h(h))));
      } }
    ],
    read: ['모둠전은 모둠 안에서, 단체전은 반 전체에서 돌아가며 해요. 방 만들 때 모둠 나누기와 단계 수를 고를 수 있어요.', '제시어는 기본 목록, 선생님이 입력, 학생이 각자 입력 중에서 고를 수 있어요.', '그리기와 추측 시간은 방 설정에서 정해요. 시간이 끝나면 그때까지의 그림이나 글이 저절로 제출돼요.', '테스트에서는 혼자 그림 도구를 써 볼 수 있어요.']
  };
})();
