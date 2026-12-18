// 양팔 저울 도전모드 규칙 (화면과 무관한 순수 계산). 수학동아 '양팔 저울'을 교실용으로 옮김.
// 색 5종 광물의 무게(1~20 자연수, 서로 다름)를 알아낸다. 학생 한 명이 색마다 2개씩 10개를 갖고, 저울 2개(메인·보조)는 모둠이 같이 쓴다.
// 저울은 기울기만 알려 준다. 올린 광물은 뺄 수 없다. 메인 저울은 양쪽 구성이 같으면 안 되고, 마지막에 균형이어야 한다.
// 공개 상태 S에는 무게(w)가 없다. 무게는 판정하는 쪽(연습 화면·선생님 탭)만 갖는다.
(function (root) {
  const NAMES = ['빨강', '노랑', '초록', '파랑', '보라'], SHORT = ['빨', '노', '초', '파', '보'];
  const PER = 2, MIN_TURN = 2, MAX_WRONG = 3, MAXW = 20;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const cnt = a => { const c = [0, 0, 0, 0, 0]; a.forEach(k => c[k]++); return c; };
  const diff = (w, pan, s) => pan[s * 2].reduce((t, k) => t + w[k], 0) - pan[s * 2 + 1].reduce((t, k) => t + w[k], 0);
  const tilt = d => (d > 0 ? -1 : d < 0 ? 1 : 0); // -1 왼쪽이 무거움, 0 균형, 1 오른쪽이 무거움
  const sameMix = pan => { const a = cnt(pan[0]), b = cnt(pan[1]); return pan[0].length > 0 && a.every((v, i) => v === b[i]); };
  const left = (S, p) => sum(S.left[p]);
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));

  // 메인 저울이 균형이고 양쪽 구성이 다른 배치가 (색마다 최대 cap개로) 있는가. 없으면 문제로 쓰지 않는다.
  function solvable(w, cap) {
    let cur = new Set(['0,0,0']); // 차이, 구성이 다른지, 올린 개수(2 이상이면 2로 묶음)
    for (let k = 0; k < 5; k++) {
      const nx = new Set();
      for (const key of cur) {
        const [d, f, m] = key.split(',').map(Number);
        for (let l = 0; l <= cap; l++) for (let r = 0; l + r <= cap; r++)
          nx.add([d + w[k] * (l - r), f || l !== r ? 1 : 0, Math.min(2, m + l + r)].join(','));
      }
      cur = nx;
    }
    return cur.has('0,1,2');
  }
  // 무게와 처음 알려 주는 색 하나. n = 모둠 인원
  function gen(n, rng = Math.random) {
    for (;;) {
      const ws = []; while (ws.length < 5) { const v = ri(rng, 1, MAXW); if (!ws.includes(v)) ws.push(v); }
      if (solvable(ws, PER * n)) return { w: ws, hint: ri(rng, 0, 4) };
    }
  }

  // 차례가 돌아올 때 광물이 2개 이상 남은 사람만 차례를 갖는다. 아무도 없으면 실패.
  function begin(S, from) {
    for (let i = 0; i < S.n; i++) {
      const p = (from + i) % S.n;
      if (left(S, p) >= MIN_TURN) return { ...S, turn: p, done: 0 };
    }
    return { ...S, done: 0, over: 'fail' };
  }
  function start(n, hint) {
    return begin({ n, left: Array.from({ length: n }, () => Array(5).fill(PER)), pan: [[], [], [], []], tilt: [null, null], log: [], turn: 0, done: 0, wrong: 0, over: '', hint, ack: {} }, 0);
  }

  // 슬롯: 0 메인 왼쪽, 1 메인 오른쪽, 2 보조 왼쪽, 3 보조 오른쪽. 안 되면 {err}
  function place(S, w, p, slot, k) {
    if (S.over) return { err: 'over' };
    if (S.turn !== p) return { err: 'turn' };
    if (!(slot >= 0 && slot < 4) || !(k >= 0 && k < 5) || !S.left[p][k]) return { err: 'none' };
    const pan = S.pan.map(a => a.slice()); pan[slot].push(k);
    if (sameMix(pan)) return { err: 'same' };
    const lf = S.left.map(a => a.slice()); lf[p][k]--;
    const t = [0, 1].map(s => (pan[s * 2].length + pan[s * 2 + 1].length ? tilt(diff(w, pan, s)) : null));
    return { S: { ...S, pan, left: lf, tilt: t, done: S.done + 1, log: S.log.concat([{ p, k, slot, ta: t[0], tb: t[1] }]) } };
  }
  const mainBal = S => S.tilt[0] === 0;
  const canEnd = (S, p) => !S.over && S.turn === p && S.done >= MIN_TURN;
  function endTurn(S, p) { return canEnd(S, p) ? begin(S, (p + 1) % S.n) : null; }
  // 정답 제출: 자기 차례에 2개 이상 올렸고 메인이 균형일 때. 맞으면 성공, 틀리면 틀린 횟수가 늘고 차례가 넘어간다.
  function submit(S, w, p, guess) {
    if (!canEnd(S, p) || !mainBal(S) || !Array.isArray(guess) || guess.length !== 5) return null;
    if (guess.every((g, k) => g === w[k])) return { ...S, over: 'win', reveal: w };
    const T = { ...S, wrong: S.wrong + 1 };
    if (T.wrong >= MAX_WRONG) return { ...T, over: 'fail', reveal: w };
    const N = begin(T, (p + 1) % S.n);
    return N.over ? { ...N, reveal: w } : N;
  }
  const finish = (S, w) => (S.over && !S.reveal ? { ...S, reveal: w } : S);

  root.Chal = { NAMES, SHORT, PER, MIN_TURN, MAX_WRONG, MAXW, gen, solvable, start, place, endTurn, submit, canEnd, mainBal, finish, left, active: (S, p) => left(S, p) >= MIN_TURN, sameMix, tilt, diff };
  if (typeof module !== 'undefined') module.exports = root.Chal;
})(globalThis);
