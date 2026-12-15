// 체스 기물 그림. 직접 그린 단순한 도형이고, 100×100 칸 안에 그린다. piece(글자, 가운데 x, 가운데 y, 크기) → SVG 조각
(function (root) {
  const ART = {
    P: b => `<circle cx="50" cy="30" r="12"/><path d="M43 40H57L64 74H36Z"/>${b(40)}`,
    R: b => `<path d="M31 74L34 40H66L69 74Z"/><path d="M28 22H38V30H45V22H55V30H62V22H72V40H28Z"/>${b(46)}`,
    N: (b, d) => `<path d="M30 76C30 62 32 54 24 48C20 44 22 38 28 34L38 24L40 14L48 22C66 24 76 44 72 76Z"/><circle cx="40" cy="34" r="3" fill="${d}" stroke="none"/>${b(46)}`,
    B: (b, d) => `<path d="M50 18C64 30 68 46 58 58L64 74H36L42 58C32 46 36 30 50 18Z"/><circle cx="50" cy="14" r="5"/><path d="M45 42L55 32" stroke="${d}" stroke-width="3.5" fill="none"/>${b(46)}`,
    Q: b => `<path d="M26 74L30 34L40 52L50 28L60 52L70 34L74 74Z"/><circle cx="30" cy="30" r="5"/><circle cx="50" cy="24" r="5"/><circle cx="70" cy="30" r="5"/>${b(50)}`,
    K: b => `<path d="M34 74L30 46C30 36 40 32 50 32C60 32 70 36 70 46L66 74Z"/><path d="M46 12H54V18H60V25H54V32H46V25H40V18H46Z"/>${b(46)}`
  };
  function piece(ch, cx, cy, sz) { // ch: 대문자 흰색 / 소문자 검정
    const white = ch === ch.toUpperCase(), f = white ? '#F6F2E7' : '#2B3236', sk = white ? '#1B1F22' : '#0B0D0E', d = white ? '#1B1F22' : '#E6E1D3';
    const base = w => `<rect x="${50 - w / 2}" y="76" width="${w}" height="8" rx="3"/>`;
    return `<g transform="translate(${cx - sz / 2} ${cy - sz / 2}) scale(${sz / 100})" stroke-linejoin="round"><ellipse cx="50" cy="86" rx="28" ry="4" fill="rgba(0,0,0,.28)" stroke="none"/><g fill="${f}" stroke="${sk}" stroke-width="3.5">${ART[ch.toUpperCase()](base, d)}</g></g>`;
  }
  root.ChessArt = { piece };
})(globalThis);
