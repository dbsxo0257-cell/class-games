// 저울 그림과 추 조작판. 혼자 버전과 함께하는 버전이 같이 쓴다. (shared/scale.js 필요)
//   const v = ScaleView.mount(요소, { onStep(종류번호, +1|-1) });
//   v.setProblem(p);  v.update(counts, { canAct, mark: 'ok'|'bad'|'', total })
(function (root) {
  const NS = 'http://www.w3.org/2000/svg';
  const CX = 300, CY = 100, HALF = 210, PLATE = 110;          // 받침점, 팔 반길이, 받침점에서 접시까지 높이
  const FILL = ['#8EC5D6', '#E8B27A'];                            // 왼쪽 추, 오른쪽 추 색(글자는 어두운 색)
  const INK = '#1C2528';

  const CSS = `
.sc{--lichen:#C5D86D;--warn:#E5675B;--well:#222A2E;--slab:#5E6B73;color:#E9EDEF}
.sc-svg{display:block;width:100%;max-width:680px;margin:0 auto;height:auto}
.sc-beam,.sc-pan{transition:transform .55s cubic-bezier(.3,1.4,.5,1)}
@media (prefers-reduced-motion:reduce){.sc-beam,.sc-pan{transition:none}}
.sc.ok .sc-beam rect{fill:var(--lichen)}
.sc.bad .sc-beam rect{fill:var(--warn)}
.sc-sums{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:680px;margin:6px auto 12px}
.sc-sum{background:var(--well);border-radius:12px;padding:8px 14px;text-align:center;box-shadow:inset 0 3px 6px rgba(0,0,0,.45)}
.sc-sum span{display:block;color:#AEBAC1;font-size:15px}
.sc-sum b{font:800 34px "Batang","Noto Serif KR",serif}
.sc-use{text-align:center;font-size:20px;margin:0 0 10px}
.sc-use b{font:800 28px "Batang","Noto Serif KR",serif;color:var(--lichen)}
.sc-panels{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:680px;margin:0 auto}
.sc-side{background:var(--well);border-radius:12px;padding:10px 12px;box-shadow:inset 0 3px 6px rgba(0,0,0,.45)}
.sc-side>h3{margin:0 0 8px;font:700 17px "Batang","Noto Serif KR",serif;color:#AEBAC1}
.sc-kind{display:flex;align-items:center;gap:10px;padding:6px 0}
.sc-kind+.sc-kind{border-top:1px solid #343f45}
.sc-tok{flex:none;width:52px;height:56px;border-radius:9px 9px 6px 6px;display:grid;place-items:center;font:800 24px "Malgun Gothic",sans-serif;color:${INK}}
.sc-cnt{flex:1;text-align:center;font:800 30px "Batang","Noto Serif KR",serif}
.sc-cnt small{font:400 15px "Malgun Gothic",sans-serif;color:#AEBAC1}
.sc-kind button{width:56px;height:56px;border:0;border-bottom:3px solid #20272B;border-radius:10px;background:#3F4B52;color:#E9EDEF;font:800 28px "Malgun Gothic",sans-serif;cursor:pointer;touch-action:manipulation}
.sc-kind button:disabled{opacity:.35;cursor:default}
.sc-kind button:focus-visible{outline:3px solid var(--lichen);outline-offset:2px}
@media (max-width:520px){.sc-panels{grid-template-columns:1fr}}
`;

  const S = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  function mount(host, opts) {
    if (!document.getElementById('sc-css')) { const st = document.createElement('style'); st.id = 'sc-css'; st.textContent = CSS; document.head.appendChild(st); }
    host.classList.add('sc');
    host.innerHTML = `<svg class="sc-svg" viewBox="0 0 600 380" role="img" aria-label="양팔 저울"></svg>
      <div class="sc-sums"><div class="sc-sum"><span>왼쪽 무게</span><b data-s="0">0</b></div><div class="sc-sum"><span>오른쪽 무게</span><b data-s="1">0</b></div></div>
      <p class="sc-use">올린 추 <b data-use>0</b> / <span data-n>0</span>개</p>
      <div class="sc-panels"><section class="sc-side"><h3>왼쪽 접시</h3><div data-side="0"></div></section><section class="sc-side"><h3>오른쪽 접시</h3><div data-side="1"></div></section></div>`;
    const svg = host.querySelector('svg');
    // 받침대
    S('path', { d: 'M300 100 L262 340 L338 340 Z', fill: '#4a565d' }, svg);
    S('rect', { x: 200, y: 340, width: 200, height: 18, rx: 6, fill: '#3b464c' }, svg);
    const beam = S('g', { class: 'sc-beam' }, svg);
    beam.style.transformOrigin = `${CX}px ${CY}px`;
    S('rect', { x: CX - HALF, y: CY - 6, width: HALF * 2, height: 12, rx: 6, fill: '#AEBAC1' }, beam);
    S('circle', { cx: CX, cy: CY, r: 12, fill: '#262E32', stroke: '#8E9CA6', 'stroke-width': 3 }, svg);
    const pans = [0, 1].map(() => {
      const g = S('g', { class: 'sc-pan' }, svg);
      S('path', { d: `M0 0 L-80 ${PLATE} M0 0 L80 ${PLATE}`, stroke: '#8E9CA6', 'stroke-width': 3, fill: 'none' }, g);
      S('rect', { x: -90, y: PLATE, width: 180, height: 12, rx: 6, fill: '#5E6B73' }, g);
      return { g, toks: S('g', {}, g) };
    });
    let prob = null;
    const rows = [host.querySelector('[data-side="0"]'), host.querySelector('[data-side="1"]')];
    const refs = [];

    function drawTokens(pan, list) {
      pan.toks.replaceChildren();
      const per = 6;
      list.forEach((t, j) => {
        const row = Math.floor(j / per), inRow = Math.min(per, list.length - row * per), col = j % per;
        const x = (col - (inRow - 1) / 2) * 29 - 13, y = PLATE - 32 * (row + 1);
        S('rect', { x, y, width: 26, height: 30, rx: 5, fill: FILL[t.side] }, pan.toks);
        const tx = S('text', { x: x + 13, y: y + 21, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: INK, 'font-family': 'Malgun Gothic,sans-serif' }, pan.toks);
        tx.textContent = t.w;
      });
    }

    return {
      setProblem(p) {
        prob = p; refs.length = 0;
        rows.forEach(r => r.replaceChildren());
        host.querySelector('[data-n]').textContent = p.n;
        p.kinds.forEach((k, i) => {
          const d = document.createElement('div');
          d.className = 'sc-kind';
          d.innerHTML = `<div class="sc-tok" style="background:${FILL[k.side]}">${k.w}</div>
            <button type="button" aria-label="${k.w} 추 빼기">−</button>
            <div class="sc-cnt"><span>0</span><small>개</small></div>
            <button type="button" aria-label="${k.w} 추 올리기">+</button>`;
          const [minus, plus] = d.querySelectorAll('button');
          minus.onclick = () => opts.onStep(i, -1);
          plus.onclick = () => opts.onStep(i, 1);
          rows[k.side].appendChild(d);
          refs[i] = { minus, plus, cnt: d.querySelector('.sc-cnt span') };
        });
      },
      update(counts, o) {
        o = o || {};
        const [L, R] = root.Scale.sums(prob, counts), tot = root.Scale.total(counts);
        const ratio = L === R ? 0 : (L - R) / Math.max(L, R);
        const ang = L === R ? 0 : -Math.sign(ratio) * (3 + 9 * Math.abs(ratio));
        beam.style.transform = `rotate(${ang}deg)`;
        const rad = ang * Math.PI / 180, dx = HALF * Math.cos(rad), dy = HALF * Math.sin(rad);
        pans[0].g.style.transform = `translate(${CX - dx}px,${CY - dy}px)`;
        pans[1].g.style.transform = `translate(${CX + dx}px,${CY + dy}px)`;
        [0, 1].forEach(s => drawTokens(pans[s], prob.kinds.flatMap((k, i) => (k.side === s ? Array(counts[i]).fill(k) : []))));
        host.querySelector('[data-s="0"]').textContent = L;
        host.querySelector('[data-s="1"]').textContent = R;
        host.querySelector('[data-use]').textContent = tot;
        host.classList.toggle('ok', o.mark === 'ok');
        host.classList.toggle('bad', o.mark === 'bad');
        prob.kinds.forEach((k, i) => {
          refs[i].cnt.textContent = counts[i];
          refs[i].minus.disabled = !o.canAct || counts[i] === 0;
          refs[i].plus.disabled = !o.canAct || tot >= prob.n;
        });
      }
    };
  }

  root.ScaleView = { mount };
})(globalThis);
