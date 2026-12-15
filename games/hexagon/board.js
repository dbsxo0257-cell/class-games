// 헥사곤 판 그림(SVG). 게임 화면과 게임 방법 장면이 같이 쓴다. 필요: engine.js (전역 Hexagon)
(function (root) {
  const H = root.Hexagon, S = 50, U = S * Math.sqrt(3) / 2;
  const cx = i => +(H.POS[i].x * U).toFixed(1), cy = i => H.POS[i].r * 1.5 * S;
  const pts = i => [[0, -S], [U, -S / 2], [U, S / 2], [0, S], [-U, S / 2], [-U, -S / 2]].map(([a, b]) => (cx(i) + a * .94).toFixed(1) + ',' + (cy(i) + b * .94).toFixed(1)).join(' ');
  // o: {mode 'num'|'let', vals(숫자 19개), sel(고른 칸), lines[{cells,color}], tap(누를 수 있게), cls}
  function svg(o) {
    const idx = H.POS.map((_, i) => i), sel = o.sel || [];
    const cell = i => `<g class="hc${sel.includes(i) ? ' on' : ''}" data-i="${i}"${o.tap ? ` role="button" tabindex="0" aria-label="${H.LETTERS[i]}칸${sel.includes(i) ? ', 골랐어요' : ''}"` : ''}><polygon points="${pts(i)}"/>`;
    const text = i => `<text x="${cx(i)}" y="${cy(i)}">${o.mode === 'num' ? o.vals[i] : H.LETTERS[i]}</text>`;
    const lines = (o.lines || []).map(l => `<polyline points="${l.cells.map(i => cx(i) + ',' + cy(i)).join(' ')}" fill="none" stroke="${l.color}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`).join('');
    // 칸 → 줄 → 글자 순서로 그려서 줄이 칸 위, 글자가 줄 위에 오게 한다
    return `<svg class="hexbd ${o.mode}${o.cls ? ' ' + o.cls : ''}" viewBox="-225 -58 450 416" role="img" aria-label="육각형 19칸 판">${idx.map(i => cell(i) + '</g>').join('')}<g class="hl" pointer-events="none">${lines}</g>${idx.map(i => `<g class="ht" pointer-events="none">${text(i)}</g>`).join('')}</svg>`;
  }
  root.HexBoard = { svg };
})(globalThis);
