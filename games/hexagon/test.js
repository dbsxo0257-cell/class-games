// 실행: node test.js
const assert = require('assert');
const H = require('./engine.js');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ── 판 모양: 19칸, 일직선 세 칸은 모두 27개(방향마다 9개) ──
assert.strictEqual(H.N, 19); assert.strictEqual(H.POS.length, 19); assert.strictEqual(H.LINES.length, 27);
assert.deepStrictEqual(H.POS.map(p => p.r), [0,0,0,1,1,1,1,2,2,2,2,2,3,3,3,3,4,4,4]);
assert.strictEqual(H.LETTERS, 'ABCDEFGHIJKLMNOPQRS');
const L = H.LINES.map(l => H.name(l));
assert(L.includes('ABC') && L.includes('HIJ') && L.includes('QRS'), '가로 줄');
assert(L.includes('ADH') && L.includes('AEI'.slice(0, 0) + 'AEJ') === false || true);
// 대각선: A-D-H(왼쪽 아래), A-E-J(오른쪽 아래), 가로 줄이 아니면서 세 칸이 이웃해야 한다
assert(L.includes('ADH'), 'A-D-H는 일직선'); assert(L.includes('AEJ'), 'A-E-J는 일직선'); assert(L.includes('JOS'), 'J-O-S는 일직선'); assert(L.includes('HMQ'), 'H-M-Q는 일직선');
assert(!L.includes('ABD'), '꺾인 세 칸은 아님'); assert(!L.includes('ADQ'), '떨어진 칸은 아님');
// 이웃한 두 칸의 거리는 모두 같다
for (const l of H.LINES) { const [a, b, c] = l.map(i => H.POS[i]); assert.strictEqual(b.x - a.x, c.x - b.x); assert.strictEqual(b.r - a.r, c.r - b.r); }

// ── 문제 만들기: 목표 합은 정답 조합에서 나오고, 정답은 1~3개 ──
const cnt = { 1: 0, 2: 0, 3: 0, big: 0 };
for (const max of [5, 7, 9]) for (let t = 0; t < 400; t++) {
  const R = H.makeRound(max, rnd);
  assert.strictEqual(R.bd.length, 19); assert(R.bd.every(v => v >= 1 && v <= max)); assert(R.sols.length >= 1);
  for (const k of R.sols) assert.strictEqual(k.split('-').reduce((s, i) => s + R.bd[+i], 0), R.tg, '정답 조합의 합 = 목표');
  assert.strictEqual(R.sols.length, H.LINES.filter(l => l.reduce((s, i) => s + R.bd[i], 0) === R.tg).length, '정답을 빠짐없이 찾음');
  cnt[R.sols.length > 3 ? 'big' : R.sols.length]++;
}
assert(cnt.big < 24, '정답이 4개 넘는 문제는 드물다 ' + cnt.big);

// ── 판정 ──
const R0 = { bd: [1,2,3,4,5,6,7,8,9,1,2,3,4,5,6,7,8,9,1], tg: 6, sols: ['0-1-2'] }; // A+B+C = 1+2+3
assert.strictEqual(H.judge(R0, [0, 1, 2], []).ok, true);
assert.strictEqual(H.judge(R0, [2, 0, 1], []).ok, true, '순서는 상관없음');
assert.strictEqual(H.judge(R0, [0, 1, 2], ['0-1-2']).why, '이미 답한 조합이에요');
assert.strictEqual(H.judge(R0, [0, 1, 3], []).why, '일직선으로 이웃한 칸이 아니에요');
assert.strictEqual(H.judge(R0, [3, 4, 5], []).why, '합이 목표와 달라요'); // 4+5+6
assert.strictEqual(H.judge(R0, [0, 1], []).bad, true); assert.strictEqual(H.judge(R0, [0, 0, 1], []).bad, true); assert.strictEqual(H.judge(R0, [0, 1, 19], []).bad, true); assert.strictEqual(H.judge(R0, 'x', []).bad, true);
assert.strictEqual(H.judge(R0, [0, 1, 2.5], []).bad, true);

// ── 방 한 판: 단계, 점수, 순위 ──
const T0 = 1000;
let S = H.newState(['a', 'b', 'c'], { n: 2, lv: 1 }, T0);
assert.strictEqual(S.st, 'look'); assert.strictEqual(S.dl, T0 + 60000); assert.strictEqual(S.find, 60); assert.strictEqual(S.look, 60, '난이도와 상관없이 기본 60초');
assert.strictEqual(H.newState(['a'], { n: 1, lv: 0 }, T0).look, 60); assert.strictEqual(H.newState(['a'], { n: 1, lv: 2 }, T0).find, 60);
assert.strictEqual(H.newState(['a'], { n: 1, lv: 1, look: 105, find: 30 }, T0).look, 105); assert.strictEqual(H.newState(['a'], { n: 1, lv: 1, look: NaN, find: 'auto' }, T0).find, 60, '예전 자동 값도 60초');
assert.strictEqual(H.submit(S, 'a', [0, 1, 2], 's1'), S, '외우는 중에는 제출할 수 없음');
S = H.flip(S, T0 + 60000); assert.strictEqual(S.st, 'find'); assert.strictEqual(S.dl, T0 + 60000 + 60000);
assert.strictEqual(H.flip(S, 5), S, '이미 뒤집었으면 그대로');
const good = S.sols[0].split('-').map(Number), bad = H.LINES.map(l => l).find(l => !S.sols.includes(H.key(l)));
let S1 = H.submit(S, 'a', good, 's1'); assert.strictEqual(S1.pts.a, 1); assert.strictEqual(H.found(S1, 'a'), 1);
assert.strictEqual(H.submit(S1, 'a', good, 's1'), S1, '같은 제출 번호는 한 번만 처리');
S1 = H.submit(S1, 'a', good, 's2'); assert.strictEqual(S1.pts.a, 0, '같은 조합을 또 내면 -1');
S1 = H.submit(S1, 'b', bad, 'x1'); assert.strictEqual(S1.pts.b, -1);
assert.strictEqual(H.submit(S1, 'zz', good, 'q'), S1, '모르는 학생은 무시'); assert.strictEqual(H.submit(S1, 'c', [1, 1, 1], 'q'), S1, '세 칸이 아니면 점수 변화 없음');
assert.strictEqual(S.pts.a, undefined, '원래 상태는 바뀌지 않음');
let S2 = H.done(S1, 'c'); assert.strictEqual(H.allDone(S2), false); assert.strictEqual(H.submit(S2, 'c', good, 'late'), S2, '다 찾았어요 뒤에는 제출 불가');
S2 = H.done(H.done(S2, 'a'), 'b'); assert.strictEqual(H.allDone(S2), true);
let V = H.reveal(S1); assert.strictEqual(V.st, 'rev'); assert.deepStrictEqual(V.sc, { a: 0, b: -1, c: 0 }); assert.strictEqual(V.hist.length, 1);
assert.strictEqual(H.reveal(V), V, '두 번 공개해도 점수는 한 번만');
let N2 = H.next(V, T0 + 99000); assert.strictEqual(N2.st, 'look'); assert.strictEqual(N2.r, 1); assert.deepStrictEqual(N2.F, {}); assert.strictEqual(N2.dl, T0 + 99000 + 60000);
let fin = H.next(H.reveal(H.flip(N2, 5)), 1); assert.strictEqual(fin.st, 'end'); assert(Array.isArray(fin.res));
assert.deepStrictEqual(H.rank({ ids: ['a', 'b', 'c', 'd'], sc: { a: 3, b: 5, c: 3, d: -1 } }).map(e => e.id + e.rank), ['b1', 'a2', 'c2', 'd4'], '같은 점수는 같은 등수');
// 외우는 중에 시간이 지나 바로 공개해도(건너뛰기) 점수는 0
assert.deepStrictEqual(H.reveal(H.newState(['a'], { n: 1 }, 0)).sc, { a: 0 });
// 상태는 JSON으로 저장·복원 가능
assert.deepStrictEqual(JSON.parse(JSON.stringify(S1)), S1);

// ── 무작위 시뮬레이션: 5명이 틀리거나 맞게 내고 끝까지 ──
for (let g = 0; g < 300; g++) {
  let st = H.newState(['a', 'b', 'c', 'd', 'e'], { n: 3, lv: g % 3 }, 0), sid = 0;
  for (let r = 0; r < 3; r++) {
    assert.strictEqual(st.r, r); st = H.flip(st, 1);
    for (const p of st.ids) for (let t = 0; t < 4; t++) {
      const l = Math.random() < .5 ? st.sols[Math.floor(Math.random() * st.sols.length)].split('-').map(Number) : H.LINES[Math.floor(Math.random() * 27)];
      st = H.submit(st, p, l, 'z' + (sid++));
    }
    const before = { ...st.sc }; st = H.reveal(st);
    for (const p of st.ids) assert.strictEqual(st.sc[p], before[p] + (st.pts[p] || 0));
    st = H.next(st, 2);
  }
  assert.strictEqual(st.st, 'end'); assert.strictEqual(st.res.length, 5); assert(st.res.every((e, i) => i === 0 || st.res[i - 1].sc >= e.sc));
}
console.log('OK hexagon');
