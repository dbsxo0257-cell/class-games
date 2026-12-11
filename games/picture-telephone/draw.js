// 그림판. 그림은 선(stroke)의 목록으로 저장한다: {c:색번호, w:굵기, e:1이면 지우개, p:[x,y,x,y,...]} (좌표는 1000x750 기준 정수)
(function (root) {
  const W = 1000, H = 750;
  const COLORS = ['#1b1b1b', '#d6453a', '#2a62d9', '#2f9e44', '#f0b429', '#8a5a2b'];
  const COLOR_NAMES = ['검정', '빨강', '파랑', '초록', '노랑', '갈색'];
  const WIDTHS = [4, 10, 20];
  const WIDTH_NAMES = ['가늘게', '보통', '굵게'];
  const MAX_JSON = 250000; // 저장소에 올릴 수 있는 크기 한도 안에 들도록

  function stroke(ctx, s, k) {
    ctx.strokeStyle = s.e ? '#fff' : COLORS[s.c] || COLORS[0];
    ctx.lineWidth = s.w * k;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    const p = s.p;
    ctx.moveTo(p[0] * k, p[1] * k);
    if (p.length === 2) ctx.lineTo(p[0] * k + 0.01, p[1] * k);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * k, p[i + 1] * k);
    ctx.stroke();
  }

  // canvas.width에 맞춰 strokes를 그린다 (결과 화면의 작은 그림에도 쓴다)
  function render(canvas, strokes) {
    canvas.height = Math.round(canvas.width * H / W);
    const ctx = canvas.getContext('2d'), k = canvas.width / W;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const s of strokes) if (s && Array.isArray(s.p) && s.p.length >= 2) stroke(ctx, s, k);
  }

  const parse = json => { try { const a = JSON.parse(json); return Array.isArray(a) ? a : []; } catch (e) { return []; } };

  function edit(canvas, onChange) {
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const st = { strokes: [], color: 0, width: 1, eraser: false };
    let cur = null;
    const redraw = () => render(canvas, st.strokes);
    const pos = e => { const r = canvas.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W), Math.round((e.clientY - r.top) / r.height * H)]; };

    canvas.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      const [x, y] = pos(e);
      cur = { c: st.color, w: WIDTHS[st.width] * (st.eraser ? 2.5 : 1), e: st.eraser ? 1 : 0, p: [x, y] };
      stroke(ctx, { ...cur, p: [x, y] }, 1);
    });
    canvas.addEventListener('pointermove', e => {
      if (!cur) return;
      const [x, y] = pos(e), p = cur.p, lx = p[p.length - 2], ly = p[p.length - 1];
      if (Math.abs(x - lx) + Math.abs(y - ly) < 3) return;
      p.push(x, y);
      stroke(ctx, { ...cur, p: [lx, ly, x, y] }, 1);
    });
    const end = () => { if (!cur) return; st.strokes.push(cur); cur = null; if (onChange) onChange(); };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    redraw();
    return {
      setColor(i) { st.color = i; st.eraser = false; },
      setWidth(i) { st.width = i; },
      setEraser(b) { st.eraser = b; },
      undo() { st.strokes.pop(); redraw(); if (onChange) onChange(); },
      clear() { st.strokes = []; redraw(); if (onChange) onChange(); },
      load(json) { st.strokes = parse(json); redraw(); },
      empty: () => st.strokes.length === 0,
      json() { // 너무 크면 점을 솎아서 한도 안으로
        let s = st.strokes, out = JSON.stringify(s);
        for (let stride = 2; out.length > MAX_JSON && stride <= 8; stride *= 2)
          out = JSON.stringify(s.map(o => ({ ...o, p: o.p.filter((_, i) => (i >> 1) % stride === 0 || i >= o.p.length - 2) })));
        return out;
      }
    };
  }

  root.Draw = { W, H, COLORS, COLOR_NAMES, WIDTHS, WIDTH_NAMES, render, parse, edit };
})(globalThis);
