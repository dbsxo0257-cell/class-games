// 저울 연산 규칙 (화면과 무관한 순수 계산). 혼자 버전과 함께하는 버전이 같이 쓴다.
// 문제 p = { kinds: [{w: 무게(1~20), side: 0(왼쪽)|1(오른쪽)}], n: 반드시 올려야 하는 추의 총 개수 }
// 상태 counts = 추 종류별로 올린 개수 배열 (kinds와 같은 순서)
// 정답 = 총 개수가 정확히 n이고 왼쪽 무게 합 == 오른쪽 무게 합. 정답이 여러 개여도 모두 인정한다.
(function (root) {
  // 단계별 추 종류 수 범위(k)와 종류마다 정답에 쓰는 최대 개수(cap)
  const LEVELS = [null, { k: [2, 2], cap: 4 }, { k: [3, 4], cap: 4 }, { k: [5, 6], cap: 3 }, { k: [7, 8], cap: 3 }];
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const total = c => c.reduce((a, b) => a + b, 0);
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const sums = (p, c) => { const s = [0, 0]; p.kinds.forEach((k, i) => { s[k.side] += k.w * c[i]; }); return s; };
  const solved = (p, c) => { const s = sums(p, c); return total(c) === p.n && s[0] === s[1]; };
  // 추 한 개를 올리거나(+1) 빼기(-1). 안 되는 동작이면 null
  const step = (p, c, i, d) => {
    if (!(Number.isInteger(i) && i >= 0 && i < p.kinds.length) || (d !== 1 && d !== -1) || c.length !== p.kinds.length) return null;
    const nc = c.slice(); nc[i] += d;
    return nc[i] < 0 || total(nc) > p.n ? null : nc;
  };

  // ws의 종류마다 1..cap개를 써서 무게 합이 S가 되는 모든 개수 조합
  function combos(ws, S, cap) {
    const out = [], cur = [];
    (function go(i, rem) {
      if (i === ws.length) { if (rem === 0) out.push(cur.slice()); return; }
      const rest = ws.slice(i + 1).reduce((a, b) => a + b, 0);
      for (let c = 1; c <= cap; c++) {
        const r = rem - ws[i] * c;
        if (r < rest) break;
        if (r > rest * cap) continue;
        cur[i] = c; go(i + 1, r);
      }
    })(0, S);
    return out;
  }

  // 정답이 있는 문제만 만든다: 왼쪽 개수를 먼저 정하고, 같은 무게가 되는 오른쪽 조합을 찾는다.
  function gen(level, rng = Math.random) {
    const L = LEVELS[level];
    if (!L) throw new Error('level 1~4');
    for (let a = 0; a < 800; a++) {
      const k = ri(rng, L.k[0], L.k[1]);
      const vals = shuffle(Array.from({ length: 20 }, (_, i) => i + 1), rng).slice(0, k);
      const nl = k === 2 ? 1 : ri(rng, 1, k - 1);
      const left = vals.slice(0, nl), right = vals.slice(nl);
      const lc = left.map(() => ri(rng, 1, L.cap));
      const S = lc.reduce((s, c, i) => s + c * left[i], 0);
      const cs = combos(right, S, L.cap);
      if (!cs.length) continue;
      const rc = cs[Math.floor(rng() * cs.length)], n = total(lc) + total(rc);
      if (n < 3) continue;
      return { p: { kinds: left.map(w => ({ w, side: 0 })).concat(right.map(w => ({ w, side: 1 }))), n }, sol: lc.concat(rc) };
    }
    return { p: { kinds: [{ w: 4, side: 0 }, { w: 8, side: 1 }], n: 3 }, sol: [2, 1] }; // 거의 일어나지 않는 대비책
  }

  // 정답 하나 찾기 (정답을 저장해 두지 않았을 때 보여 주기용). 종류마다 0~6개까지 탐색.
  function solve(p) {
    const k = p.kinds.length, cur = new Array(k).fill(0);
    let found = null;
    (function go(i, left, diff) {
      if (found) return;
      if (i === k) { if (left === 0 && diff === 0) found = cur.slice(); return; }
      const sg = p.kinds[i].side ? -1 : 1;
      for (let c = 0; c <= Math.min(6, left); c++) { cur[i] = c; go(i + 1, left - c, diff + sg * p.kinds[i].w * c); if (found) return; }
      cur[i] = 0;
    })(0, p.n, 0);
    return found;
  }

  const Scale = { LEVELS, total, sums, solved, step, gen, solve };
  root.Scale = Scale;
  if (typeof module !== 'undefined') module.exports = Scale;
})(globalThis);
