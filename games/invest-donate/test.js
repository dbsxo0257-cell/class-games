// 실행: node test.js
const assert = require('assert');
const V = require('./engine.js');
const { sum, bigHolder, cheapOf } = V;

// 시작 자금: 15만 원
assert.strictEqual(sum(V.START), 150000);

// 대주주 (글의 예시)
assert.strictEqual(bigHolder({ A: 50000, B: 40000, C: 20000 }), 'A');
assert.strictEqual(bigHolder({ A: 50000, B: 50000, C: 20000 }), 'C');
assert.strictEqual(bigHolder({ A: 50000, B: 50000, C: 20000, D: 20000, E: 5000 }), 'E');
assert.strictEqual(bigHolder({ A: 5000, B: 5000, C: 5000 }), null, '모두 같으면 없음');
assert.strictEqual(bigHolder({ A: 0, B: 0, C: 0 }), null, '모두 0원이면 없음');
assert.strictEqual(bigHolder({ A: 5000, B: 5000, C: 0 }), null, '투자 0원은 대주주가 못 됨');
// 구두쇠 (글의 예시)
assert.deepStrictEqual(cheapOf({ A: 50000, B: 20000, C: 5000 }, null), ['C']);
assert.deepStrictEqual(cheapOf({ A: 50000, B: 20000, C: 20000 }, null), ['B', 'C']);
assert.deepStrictEqual(cheapOf({ A: 50000, B: 20000, C: 5000 }, 'C'), ['B'], '대주주는 구두쇠에서 빠지고 다음 사람이 받음');
assert.deepStrictEqual(cheapOf({ A: 0, B: 0, C: 0 }, null), ['A', 'B', 'C']);
assert.deepStrictEqual(cheapOf({ A: 0 }, 'A'), [], '대주주 혼자면 구두쇠 없음');

const S0 = () => V.newState(['A', 'B', 'C'], { n: 3 });
const sub = (i, d) => ({ i, d });
// 글의 예시 3: A 투자 2만/기부 5만, B 투자 1만/기부 2만, C 투자 5만/기부 5천 → 대주주 C, 구두쇠 B
let S = S0();
S = V.settle(S, {
  A: sub([0, 0, 2, 0], [0, 0, 0, 1]), B: sub([0, 0, 1, 0], [0, 0, 2, 0]), C: sub([0, 0, 0, 1], [0, 1, 0, 0])
}, 100);
assert.strictEqual(S.st, 'reveal'); assert.strictEqual(S.hist[0].big, 'C'); assert.deepStrictEqual(S.hist[0].cheap, ['B']);
assert.strictEqual(S.hist[0].tI, 80000); assert.strictEqual(S.hist[0].tD, 75000);
assert.deepStrictEqual(S.hold.A, [10, 10, 2, 0]); assert.deepStrictEqual(S.hold.C, [10, 9, 4, 0]); assert.strictEqual(S.w.C, 1); assert.strictEqual(S.c.B, 1);
assert.deepStrictEqual(S.log[0].A, [20000, 50000]);

// 안 낸 학생, 잘못 낸 학생(가진 것보다 많이, 소수, 음수, 길이)은 0원·0원
S = V.settle(S0(), { A: sub([0, 0, 0, 2], [0, 0, 0, 0]), B: sub([0, 0, 1.5, 0], [0, 0, 0, 0]), C: sub([-1, 0, 0, 0], [0, 0, 0, 0]) }, 0);
assert.deepStrictEqual(S.log[0], { A: [0, 0], B: [0, 0], C: [0, 0] }); assert.strictEqual(S.hist[0].big, null);
assert.deepStrictEqual(S.hist[0].cheap, ['A', 'B', 'C']); assert.deepStrictEqual(S.hold.A, [10, 10, 4, 1]);
assert.strictEqual(V.valid({ i: [1, 0, 0, 0], d: [10, 0, 0, 0] }, V.START), false, '투자+기부가 보유보다 많음');
assert.strictEqual(V.valid({ i: [5, 0, 0, 0], d: [5, 0, 0, 0] }, V.START), true);
assert.strictEqual(V.valid({ i: [1, 0, 0], d: [0, 0, 0, 0] }, V.START), false);
assert.strictEqual(V.valid(null, V.START), false);

// 라운드 진행: next 는 마지막 라운드 뒤에 끝낸다. 제한 시간
S = V.settle(S0(), {}, 0); let N = V.next(S, 1000, 30); assert.strictEqual(N.r, 1); assert.strictEqual(N.st, 'play'); assert.strictEqual(N.dl, 31000);
assert.strictEqual(V.next(S, 1000, 0).dl, 0);
let G = V.newState(['A', 'B'], { n: 1 }); G = V.settle(G, {}, 0); G = V.next(G, 0, 0); assert.strictEqual(G.st, 'end'); assert(G.res);

// 승리 조건: 구두쇠 최다 = 최하위, 최하위를 뺀 사람 중 대주주 최다가 우승
const fin = (w, c) => V.finish({ ids: ['A', 'B', 'C', 'D'], w: { A: 0, B: 0, C: 0, D: 0, ...w }, c: { A: 0, B: 0, C: 0, D: 0, ...c } });
assert.deepStrictEqual(fin({ A: 5, B: 2, C: 1 }, { A: 4, B: 1, C: 1, D: 3 }), { bottom: ['A'], win: ['B'] }, '최하위는 대주주가 많아도 우승 못 함');
assert.deepStrictEqual(fin({ A: 3, B: 3, C: 1 }, { C: 2, D: 2 }), { bottom: ['C', 'D'], win: ['A', 'B'] }, '공동 최하위·공동 우승');
assert.deepStrictEqual(fin({}, {}), { bottom: [], win: [] }, '표식이 하나도 없으면 최하위·우승 없음');
assert.deepStrictEqual(fin({ A: 1 }, { A: 1, B: 1, C: 1, D: 1 }), { bottom: ['A', 'B', 'C', 'D'], win: [] }, '모두 최하위면 우승 없음');

// pay: 지폐 안에서 큰 것부터 맞춤
assert.deepStrictEqual(V.pay(63000, [10, 10, 4, 1]), [3, 0, 1, 1]);
assert.deepStrictEqual(V.pay(500, [10, 10, 4, 1]), [0, 0, 0, 0], '맞출 수 없는 금액은 모자라게');
assert.deepStrictEqual(V.pay(70000, [10, 10, 1, 0]), [10, 10, 1, 0]);

// 컴퓨터 계획: 항상 가진 지폐 안(합법)이고 끝까지 가도 돈이 음수가 되지 않는다. 임의 1500판
let seed = 12345; const rng = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
for (let g = 0; g < 1500; g++) {
  const n = 3 + (g % 20), rounds = [3, 5, 7, 9][g % 4], ids = Array.from({ length: n }, (_, k) => 'p' + k);
  let s = V.newState(ids, { n: rounds }), steps = 0;
  while (s.st !== 'end') {
    assert(++steps < 30);
    const subs = {}; ids.forEach(p => { subs[p] = V.cpuPlan(s.hold[p], s.n - s.r, rng); assert(V.valid(subs[p], s.hold[p]), '컴퓨터 계획이 규칙을 어김'); });
    const before = JSON.stringify(s.hold), t = s;
    s = V.settle(s, subs, 0);
    for (const p of ids) {
      assert(s.hold[p].every(x => x >= 0));
      assert.strictEqual(V.sum(t.hold[p]) - V.sum(s.hold[p]), s.log[s.r][p][0] + s.log[s.r][p][1], '낸 돈만큼 줄어듦');
    }
    const h = s.hist[s.r]; assert(h.cheap.length >= 1 || ids.length === 1);
    if (h.big) { assert(!h.cheap.includes(h.big)); const a = s.log[s.r][h.big][0]; assert(a > 0 && ids.filter(p => s.log[s.r][p][0] === a).length === 1); }
    const cm = Math.min(...ids.filter(p => p !== h.big).map(p => s.log[s.r][p][1])); h.cheap.forEach(p => assert.strictEqual(s.log[s.r][p][1], cm));
    assert.strictEqual(JSON.stringify(t.hold) === before, true, '원본 상태는 바뀌지 않음');
    s = V.next(s, 0, 0);
  }
  assert.strictEqual(s.hist.length, rounds); assert.strictEqual(s.r, rounds - 1);
  const tw = ids.reduce((a, p) => a + s.w[p], 0), tc = ids.reduce((a, p) => a + s.c[p], 0);
  assert(tw <= rounds && tc >= rounds - 0, '표식 합계 범위');
  assert(s.res.bottom.every(p => !s.res.win.includes(p)), '최하위는 우승 못 함');
}
// 모둠: 모둠마다 대주주·구두쇠·우승이 따로
let T = V.newState(['A', 'B', 'C', 'D', 'E', 'F'], { n: 1 }, { A: 1, B: 1, C: 1, D: 2, E: 2, F: 2 });
T = V.settle(T, { A: sub([0, 0, 0, 1], [1, 0, 0, 0]), D: sub([1, 0, 0, 0], [0, 1, 0, 0]) }, 0);
assert.strictEqual(V.view(T, T.hist[0], 'B').big, 'A'); assert.strictEqual(V.view(T, T.hist[0], 'E').big, 'D');
assert.deepStrictEqual(V.view(T, T.hist[0], 'A').cheap, ['B', 'C']); assert.deepStrictEqual(V.view(T, T.hist[0], 'F').cheap, ['E', 'F']);
assert.strictEqual(V.view(T, T.hist[0], 'D').tI, 1000, '총액은 모둠 것만');
assert.deepStrictEqual(V.finish(T), { bottom: ['B', 'C', 'E', 'F'], win: ['A', 'D'] });
console.log('OK engine');
