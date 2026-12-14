// "게임 방법" 설명용 그림 부품 (shared/howto.js 필요). 설명 장면 안에서만 쓰는 단순한 그림이다.
(function (root) {
  const h = root.Howto.h;
  const after = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn)); // 처음 그린 뒤에 "on"을 붙여 부드럽게 나타나게 한다

  // 오목판 n×n (좌표는 0부터). put/mark/del로 돌과 표시를 놓고 지운다.
  function gomoku(n) {
    n = n || 9;
    const S = 36, P = 22, W = P * 2 + S * (n - 1), at = i => P + i * S;
    let g = '';
    for (let i = 0; i < n; i++) g += `<line x1="${at(0)}" y1="${at(i)}" x2="${at(n - 1)}" y2="${at(i)}"/><line x1="${at(i)}" y1="${at(0)}" x2="${at(i)}" y2="${at(n - 1)}"/>`;
    const el = h(`<svg class="hw-svg" viewBox="0 0 ${W} ${W}" role="img" aria-label="오목판"><rect width="${W}" height="${W}" rx="8" fill="#D9A85B"/><g stroke="#5b4220" stroke-width="1.6">${g}</g><g data-l></g></svg>`);
    const layer = el.querySelector('[data-l]');
    const add = html => { layer.insertAdjacentHTML('beforeend', html); return layer.lastElementChild; };
    return {
      el,
      // fill: 돌 색, ring: 테두리 색(강조)
      put(x, y, fill, ring) {
        const c = add(`<circle class="hw-pop" cx="${at(x)}" cy="${at(y)}" r="15" fill="${fill}" stroke="${ring || 'rgba(0,0,0,.35)'}" stroke-width="${ring ? 4 : 1.5}" style="transform-box:fill-box;transform-origin:center"/>`);
        after(() => c.classList.add('on')); return c;
      },
      mark(x, y, text, color) {
        const t = add(`<text class="hw-pop" x="${at(x)}" y="${at(y) + 9}" text-anchor="middle" font-size="26" font-weight="800" fill="${color || '#c0272d'}" style="transform-box:fill-box;transform-origin:center">${text}</text>`);
        after(() => t.classList.add('on')); return t;
      },
      color(c, fill, ring) { c.setAttribute('fill', fill); if (ring) { c.setAttribute('stroke', ring); c.setAttribute('stroke-width', 4); } else { c.setAttribute('stroke', 'rgba(0,0,0,.35)'); c.setAttribute('stroke-width', 1.5); } },
      del(c) { if (c) { c.classList.remove('on'); setTimeout(() => c.remove(), 400); } }
    };
  }

  root.HowtoArt = { gomoku, after };
})(globalThis);
