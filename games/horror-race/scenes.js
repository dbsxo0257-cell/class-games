// 게임 방법 설명 장면 (shared/howto.js)
const HOW = (() => {
  const A = HorrorArt, CH = A.CH, ico = (k, s) => A.icon(k, s || 40);
  const fade = (st, html) => { const d = Howto.h(html); d.classList.add('hw-fade'); st.appendChild(d); HowtoArt.after(() => d.classList.add('on')); return d; };
  const chip = (t, on) => `<span style="display:inline-block;margin:2px;padding:4px 12px;border-radius:999px;background:${on ? 'var(--c)' : 'rgba(255,255,255,.12)'};color:${on ? '#000' : 'inherit'}">${t}</span>`;
  const bar = (name, k, n) => `<div style="display:flex;align-items:center;gap:6px;margin:2px 0">${ico(k, 26)}<span style="min-width:4.2em">${name}</span><b style="font:400 22px var(--serif)">${n}</b></div>`;
  const zoneBox = (title, rows, lead) => `<div class="hw-box" style="text-align:left;min-width:150px"><small>${title}</small>${rows.map(([k, n]) => `<div style="${lead === k ? 'outline:3px solid var(--c);' : ''}display:flex;align-items:center;gap:4px">${ico(k, 24)}<span style="flex:1">${CH[k]}</span><b>${n}</b></div>`).join('')}</div>`;
  return {
    title: '게임 방법',
    scenes: [
      { text: '강시, 미라, 드라큘라, 좀비, 유령이 12칸 트랙을 달려요. 먼저 응원할 캐릭터 2개를 비밀로 골라요.', ms: 8000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${[0, 1, 2, 3, 4].map(k => `<div class="hw-box" data-k="${k}" style="min-width:64px;padding:6px 8px">${ico(k, 44)}<small>${CH[k]}</small></div>`).join('')}</div>`); st.appendChild(d);
        [1, 4].forEach((k, i) => c.at(1600 + i * 1500, () => { const b = d.querySelector(`[data-k="${k}"]`); c.tap(b); b.style.borderColor = '#fff'; b.style.background = 'var(--c)'; }));
        c.at(5200, () => d.insertAdjacentHTML('beforeend', '<span class="hw-mark">내 응원: 미라, 유령</span>'));
      } },
      { text: '내 차례에 [뽑기]를 누르면 코인 3개가 무작위로 나와요. 1구역, 2구역, 4구역에 마음대로 나눠 놓아요.', ms: 10000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box"><small>뽑은 코인</small><div id="h" style="display:flex;gap:6px"></div></div><div id="z" class="hw-fig"></div></div>`); st.appendChild(d);
        const h = d.querySelector('#h'), z = d.querySelector('#z'); const zs = [[], [], []];
        const paint = () => { z.innerHTML = [['1구역', 0], ['2구역', 1], ['4구역', 2]].map(([t, i]) => zoneBox(t, zs[i].length ? zs[i] : [[0, 0]].slice(0, 0))).join(''); };
        paint();
        [[0, 2], [3, 2], [1, 0]].forEach(([k, zi], i) => { c.at(900 + i * 500, () => h.insertAdjacentHTML('beforeend', ico(k, 38))); });
        [[0, 2], [3, 2], [1, 0]].forEach(([k, zi], i) => c.at(3800 + i * 1300, () => { const ex = zs[zi].find(r => r[0] === k); if (ex) ex[1]++; else zs[zi].push([k, 1]); paint(); }));
      } },
      { text: '코인을 뽑는 대신 [포기]를 할 수도 있어요. 라운드에 한 명만 할 수 있고, 포기한 사람은 다음 라운드에 맨 뒤 순서가 돼요.', ms: 9500, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box" style="text-align:left"><small>1라운드 순서</small><div id="a">${['가', '나', '다', '라', '마'].map(x => chip(x, x === '라')).join('')}</div></div><span class="hw-mark">→</span><div class="hw-box" style="text-align:left"><small>2라운드 순서</small><div id="b"></div></div></div>`); st.appendChild(d);
        c.at(2500, () => d.querySelector('small').textContent = '1라운드 순서 (라가 포기)');
        c.at(4000, () => { d.querySelector('#b').innerHTML = ['마', '가', '나', '다', '라'].map(x => chip(x, x === '라')).join(''); });
      } },
      { text: '모두 놓으면 1구역, 2구역, 4구역 차례로 정산해요. 구역마다 코인이 가장 많은 캐릭터가 구역 숫자(1, 2, 4)만큼 가요. 가장 많은 캐릭터가 둘 이상이면 아무도 못 가고, 그다음으로 많은 캐릭터가 (혼자일 때) 가요.', ms: 13000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig">${zoneBox('1구역 (1칸)', [[0, 5], [1, 3], [4, 1]], 0)}${zoneBox('2구역 (2칸)', [[0, 4], [1, 4], [2, 2]], 2)}${zoneBox('4구역 (4칸)', [[0, 4], [1, 4], [2, 3], [3, 3]], -1)}</div><div class="hw-mark" id="m"></div>`); st.appendChild(d);
        const m = d.querySelector('#m');
        c.at(2200, () => { m.textContent = '1구역: 강시가 1칸'; });
        c.at(5200, () => { m.textContent = '2구역: 1등이 같아서 드라큘라가 2칸'; });
        c.at(8500, () => { m.textContent = '4구역: 동점이 계속돼서 아무도 못 가요'; });
      } },
      { text: '한 캐릭터가 결승선에 들어가면 그 자리에서 바로 끝나요(남은 구역은 가지 않아요). 들어간 캐릭터가 1등이고, 나머지는 결승선에 가까운 순서예요. 점수는 1등 3점, 2등 2점, 3등 1점이고, 응원한 두 캐릭터의 점수를 더해요.', ms: 11000, run(st, c) {
        const d = Howto.h(`<div class="hw-fig"><div class="hw-box" style="text-align:left"><small>결과</small><div id="r"></div></div></div>`); st.appendChild(d);
        const r = d.querySelector('#r');
        [[1, '1등 3점'], [4, '2등 2점'], [0, '3등 1점']].forEach(([k, t], i) => c.at(700 + i * 1200, () => r.insertAdjacentHTML('beforeend', `<div style="display:flex;align-items:center;gap:6px;margin:3px 0">${ico(k, 30)}<span style="flex:1">${CH[k]}</span><b>${t}</b></div>`)));
        c.at(5200, () => { const b = Howto.h('<div class="hw-badge hw-in">미라 + 유령 응원: 5점!</div>'); st.appendChild(b); HowtoArt.after(() => b.classList.add('on')); });
      } }
    ],
    read: ['캐릭터 코인은 종류마다 참가자 수만큼 있고, 응원 캐릭터 2개를 고르면 그 코인 2개를 가져가요. 나머지는 코인 박스에 모여서 뽑기에 쓰여요.', '구역에 놓인 코인은 모두에게 보여요. 어느 캐릭터에게 코인이 몰렸는지 보고, 누가 어떤 캐릭터를 응원하는지 추리해 보세요.', '공동 2등(같은 칸)은 둘 다 1점씩이고 그때는 3등이 없어요. 공동 3등도 1점씩이에요.', '차례 시간이 지나면 코인을 뽑기 전에는 건너뛰고, 뽑은 뒤에는 코인이 무작위 구역에 놓여요.']
  };
})();
