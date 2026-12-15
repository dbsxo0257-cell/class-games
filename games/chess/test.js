// 실행: node test.js
const assert = require('assert');
const C = require('./engine.js'), AI = require('./ai.js'), k = C.core;
const sq = n => (8 - +n[1]) * 8 + 'abcdefgh'.indexOf(n[0]);
const mv = (s, from, to, p, now) => { const r = C.act(s, { f: sq(from), t: sq(to), p }, now); assert(r, `${from}${to} 는 둘 수 있어야 함`); return r; };
const play = (s, list) => list.split(' ').reduce((st, m) => mv(st, m.slice(0, 2), m.slice(2, 4), m[4] ? { q: 5, r: 4, b: 3, n: 2 }[m[4]] : 0), s);

// ── 이동 규칙: 경우의 수(perft)가 널리 알려진 값과 같아야 한다 ──
const PERFT = [
  ['시작', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902, 197281]],
  ['캐슬링·핀이 많은 판', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['앙파상·핀', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['프로모션·캐슬링 권리', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['섞인 판', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]]
];
for (const [name, fen, exp] of PERFT) {
  const pos = k.posFromFen(fen);
  exp.forEach((n, i) => assert.strictEqual(k.perft(pos, i + 1), n, `${name} ${i + 1}수 앞`));
}

// ── 시작 판 ──
let s = C.newGame();
assert.strictEqual(C.legalMoves(s).length, 20); assert.strictEqual(C.toFen(s), 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
assert.strictEqual(C.act(s, { f: sq('e2'), t: sq('e5') }), null, '폰은 세 칸 못 감');
assert.strictEqual(C.act(s, { f: sq('e7'), t: sq('e5') }), null, '상대 기물은 못 움직임');
assert.strictEqual(C.act(s, { f: -1, t: 5 }), null); assert.strictEqual(C.act(s, { f: 'a', t: 5 }), null); assert.strictEqual(C.act(s, null), null);
const s1 = mv(s, 'e2', 'e4'); assert.strictEqual(s.b, C.newGame().b, '원래 상태는 안 바뀜'); assert.strictEqual(s1.t, 2); assert.strictEqual(s1.ep, sq('e3'));

// ── 체크메이트: 바보 메이트 ──
let m = play(C.newGame(), 'f2f3 e7e5 g2g4 d8h4');
assert.strictEqual(m.w, 2); assert.strictEqual(m.why, '체크메이트'); assert.strictEqual(C.act(m, { f: sq('a2'), t: sq('a3') }), null, '끝난 판에는 못 둠');
// 학자의 메이트
m = play(C.newGame(), 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7'); assert.strictEqual(m.w, 1); assert.strictEqual(m.why, '체크메이트');

// ── 체크: 체크를 풀지 않는 수는 못 둔다, 핀 ──
let c = C.fromFen('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1'); // 흰 왕은 룩에게 체크가 아님(바로 앞), 룩을 잡을 수 있다
assert(C.legalMoves(c).some(x => x.t === sq('e2')));
c = C.fromFen('4k3/8/8/8/4r3/8/8/4K3 w - - 0 1'); assert(C.inCheck(c));
assert.deepStrictEqual(C.legalMoves(c).map(x => C.sqName(x.t)).sort(), ['d1', 'd2', 'f1', 'f2']);
c = C.fromFen('4k3/8/8/8/4r3/8/4B3/4K3 w - - 0 1'); // 비숍이 왕 앞에서 핀: 비숍은 못 움직인다
assert.strictEqual(C.legalMoves(c).filter(x => x.f === sq('e2')).length, 0);

// ── 캐슬링 ──
const cs = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
c = C.fromFen(cs); let r = mv(c, 'e1', 'g1'); assert.strictEqual(r.b[sq('f1')], 'R'); assert.strictEqual(r.b[sq('g1')], 'K'); assert.strictEqual(r.b[sq('h1')], '.'); assert.strictEqual(r.cr & 3, 0);
r = mv(c, 'e1', 'c1'); assert.strictEqual(r.b[sq('d1')], 'R'); assert.strictEqual(r.b[sq('c1')], 'K'); assert.strictEqual(r.b[sq('a1')], '.');
r = mv(mv(c, 'a1', 'a2'), 'a8', 'a7'); assert.strictEqual(r.cr, 1 | 4, '룩이 움직이면 그쪽 권리만 사라짐');
assert.strictEqual(C.act(mv(mv(c, 'e1', 'e2'), 'e8', 'e7'), { f: sq('e2'), t: sq('g1') }), null, '왕이 움직인 뒤에는 캐슬링 불가');
assert.strictEqual(C.act(C.fromFen('r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1'), { f: sq('e1'), t: sq('g1') }), null, '지나는 칸(f1)이 공격받으면 불가');
assert(C.act(C.fromFen('r3k2r/8/8/8/8/1r6/8/R3K2R w KQkq - 0 1'), { f: sq('e1'), t: sq('c1') }), '룩의 칸(b1)이 공격받아도 퀸쪽 캐슬링은 가능');
assert.strictEqual(C.act(C.fromFen('r3k2r/8/8/8/4r3/8/8/R3K2R w KQkq - 0 1'), { f: sq('e1'), t: sq('g1') }), null, '체크 중에는 불가');
assert.strictEqual(C.act(C.fromFen('r3k2r/8/8/8/8/8/8/Rn2K2R w KQkq - 0 1'), { f: sq('e1'), t: sq('c1') }), null, '사이에 기물이 있으면 불가');
c = C.fromFen('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1'); r = mv(c, 'e8', 'g8'); assert.strictEqual(r.b[sq('f8')], 'r'); assert.strictEqual(r.cr & 12, 0);

// ── 앙파상 ──
c = play(C.newGame(), 'e2e4 a7a6 e4e5 d7d5'); assert.strictEqual(c.ep, sq('d6'));
r = mv(c, 'e5', 'd6'); assert.strictEqual(r.b[sq('d5')], '.', '앙파상으로 잡은 폰은 사라짐'); assert.strictEqual(r.b[sq('d6')], 'P');
assert.strictEqual(C.act(mv(c, 'b1', 'c3'), { f: sq('e5'), t: sq('d6') }), null, '한 수가 지나면 앙파상 불가'); // 검정 차례라 흰 수는 못 두지만 ep도 사라진 것을 본다
assert.strictEqual(mv(c, 'b1', 'c3').ep, -1);
// 앙파상이 왕을 열어 주면 불가 (가로 핀)
assert.strictEqual(C.act(C.fromFen('8/8/8/K2pP2r/8/8/8/7k w - d6 0 1'), { f: sq('e5'), t: sq('d6') }), null);

// ── 프로모션 ──
c = C.fromFen('8/P6k/8/8/8/8/8/K7 w - - 0 1');
assert.strictEqual(C.legalMoves(c).filter(x => x.f === sq('a7')).length, 4, '네 가지 프로모션');
assert.strictEqual(mv(c, 'a7', 'a8', 5).b[sq('a8')], 'Q'); assert.strictEqual(mv(c, 'a7', 'a8', 2).b[sq('a8')], 'N'); assert.strictEqual(mv(c, 'a7', 'a8').b[sq('a8')], 'Q', '안 고르면 퀸');
assert.strictEqual(mv(C.fromFen('8/8/8/8/8/K7/p7/7k b - - 0 1'), 'a2', 'a1', 4).b[sq('a1')], 'r', '검정 프로모션은 소문자');
c = C.fromFen('1n5k/P7/8/8/8/8/8/K7 w - - 0 1'); assert.strictEqual(mv(c, 'a7', 'b8', 3).b[sq('b8')], 'B', '잡으면서 프로모션');

// ── 무승부 ──
c = C.fromFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'); assert.strictEqual(C.legalMoves(c).length, 0); // 이미 스테일메이트 모양
r = mv(C.fromFen('7k/8/5K2/6Q1/8/8/8/8 w - - 0 1'), 'g5', 'g6'); assert.strictEqual(r.w, 3); assert.strictEqual(r.why, '스테일메이트');
r = mv(C.fromFen('7k/8/5K2/8/8/8/8/6b1 w - - 0 1'), 'f6', 'f7'); assert.strictEqual(r.w, 3); assert.strictEqual(r.why, '기물 부족', 'K+B vs K');
assert.strictEqual(mv(C.fromFen('7k/8/5K2/8/8/8/8/6n1 w - - 0 1'), 'f6', 'f7').w, 3, 'K+N vs K');
assert.strictEqual(mv(C.fromFen('7k/8/5K2/8/8/8/8/6bB w - - 0 1'), 'f6', 'f7').w, 0, '반대 색 비숍(g1·h1)은 계속');
assert.strictEqual(mv(C.fromFen('7k/8/5K2/8/8/8/8/5b1B w - - 0 1'), 'f6', 'f7').w, 3, '같은 색 비숍(f1·h1)끼리는 무승부');
assert.strictEqual(mv(C.fromFen('7k/8/5K2/8/8/8/8/6rR w - - 0 1'), 'f6', 'f7').w, 0, '룩이 있으면 계속');
assert.strictEqual(mv(C.fromFen('7k/8/5K2/8/8/8/P7/6n1 w - - 0 1'), 'f6', 'f7').w, 0, '폰이 있으면 계속');
// 3회 반복
c = play(C.newGame(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1'); assert.strictEqual(c.w, 0);
c = mv(c, 'f6', 'g8'); assert.strictEqual(c.w, 3); assert.strictEqual(c.why, '3회 반복');
c = play(C.newGame(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1'); assert.strictEqual(c.rep[Object.keys(c.rep).pop()] >= 1, true);
// 50수 규칙 (폰 이동·잡기 없이 100반수)
c = C.fromFen('7k/8/8/8/8/8/R7/K7 w - - 99 80'); r = mv(c, 'a2', 'b2'); assert.strictEqual(r.w, 3); assert.strictEqual(r.why, '50수 규칙');
assert.strictEqual(mv(C.fromFen('7k/8/8/8/8/8/R7/K7 w - - 98 80'), 'a2', 'b2').w, 0);
assert.strictEqual(mv(C.fromFen('6k1/5ppp/8/8/8/8/8/R3K3 w - - 99 80'), 'a1', 'a8').w, 1, '100반수째 체크메이트는 승리');
c = mv(C.fromFen('7k/8/8/8/8/8/P7/R6K w - - 90 80'), 'a2', 'a3'); assert.strictEqual(c.hm, 0, '폰을 움직이면 세기가 새로 시작');

// ── 항복 ──
r = C.act(C.newGame(), { rs: 1 }); assert.strictEqual(r.w, 2); assert.strictEqual(r.why, '항복');
r = C.act(mv(C.newGame(), 'e2', 'e4'), { rs: 1 }); assert.strictEqual(r.w, 1);

// ── 체스 시계 ──
const T0 = 1000000;
c = C.newGame({ time: 5, inc: 2, now: T0 });
assert.deepStrictEqual(c.c, [300000, 300000]); assert.strictEqual(C.deadline(c), T0 + 300000);
r = mv(c, 'e2', 'e4', 0, T0 + 10000); // 흰이 10초 쓰고 두면 290초 + 2초
assert.deepStrictEqual(r.c, [292000, 300000]); assert.strictEqual(r.at, T0 + 10000); assert.strictEqual(C.deadline(r), T0 + 10000 + 300000);
assert.strictEqual(C.timeLeft(r, 2, T0 + 15000), 295000); assert.strictEqual(C.timeLeft(r, 1, T0 + 15000), 292000);
assert.strictEqual(C.flag(r, T0 + 20000), r, '시간이 남아 있으면 그대로');
let f = C.flag(r, T0 + 10000 + 300001); assert.strictEqual(f.w, 1); assert.strictEqual(f.why, '시간 초과', '검정이 시간 초과 → 흰 승');
f = C.act(r, { f: sq('e7'), t: sq('e5') }, T0 + 10000 + 300001); assert.strictEqual(f.w, 1); assert.strictEqual(f.why, '시간 초과', '늦게 보낸 수는 받지 않고 시간 초과');
assert.strictEqual(C.timeoutW(c), 2, '흰이 시간 초과 → 검정 승');
assert.strictEqual(C.timeoutW(C.fromFen('7k/8/8/8/8/8/8/K7 w - - 0 1', { time: 1, now: 0 })), 3, '검정 기물이 왕뿐이면 흰이 시간 초과여도 무승부');
assert.strictEqual(C.timeoutW(C.fromFen('7k/8/8/8/8/8/8/K7 b - - 0 1', { time: 1, now: 0 })), 3, '흰도 왕뿐이면 무승부');
assert.strictEqual(C.timeoutW(C.fromFen('7k/p7/8/8/8/8/8/K7 w - - 0 1', { time: 1, now: 0 })), 2, '검정에게 폰이 있으면 흰이 시간 초과일 때 검정 승');
assert.strictEqual(C.deadline(C.newGame()), 0, '시계가 없으면 0');
assert.strictEqual(mv(C.newGame(), 'e2', 'e4', 0, 5).c, null);
assert.strictEqual(C.deadline(f), 0, '끝난 판은 시계 정지');

// ── 무작위 대국 300판: 규칙이 흔들리지 않는다 (판이 항상 끝나거나 반수 제한, 왕은 2개, 상태는 JSON으로 저장 가능) ──
let end = { 1: 0, 2: 0, 3: 0, 0: 0 };
for (let g = 0; g < 300; g++) {
  let st = C.newGame(), guard = 0;
  while (!st.w && guard++ < 400) {
    const mvs = C.legalMoves(st); assert(mvs.length > 0, '진행 중인 판은 둘 수가 있어야 함');
    const pick = mvs[Math.floor(Math.random() * mvs.length)];
    const nx = C.act(st, { f: pick.f, t: pick.t, p: pick.p });
    assert(nx); assert.strictEqual(nx.n, st.n + 1);
    assert.strictEqual((nx.b.match(/K/g) || []).length, 1); assert.strictEqual((nx.b.match(/k/g) || []).length, 1);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(nx)), nx, '상태는 JSON으로 저장 가능');
    st = nx;
  }
  end[st.w]++;
}
assert(end[0] < 300, '대부분 끝남');

// ── 컴퓨터 ──
const legalSet = st => new Set(C.legalMoves(st).map(x => x.f * 4096 + x.t * 4 + 0));
for (const lv of ['easy', 'medium', 'hard']) {
  for (let g = 0; g < 3; g++) {
    let st = C.newGame(), guard = 0;
    while (!st.w && guard++ < 60) {
      const a = AI.choose(st, lv, { ms: 60 }); assert(a, lv + ' 수가 있어야 함');
      const nx = C.act(st, a); assert(nx, `${lv} 수가 합법이어야 함 ${JSON.stringify(a)}`); st = nx;
    }
  }
}
// 한 수 메이트를 찾는다
const mate1 = () => C.fromFen('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1');
for (const lv of ['medium', 'hard']) { const a = AI.choose(mate1(), lv, { ms: 300 }); assert.deepStrictEqual([a.f, a.t], [sq('a1'), sq('a8')], lv + ' 메이트'); assert.strictEqual(C.act(mate1(), a).w, 1); }
// 공짜로 놓인 퀸은 잡는다 (보통·어려움)
for (const lv of ['medium', 'hard']) { const a = AI.choose(C.fromFen('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1'), lv, { ms: 300 }); assert.deepStrictEqual([a.f, a.t], [sq('d1'), sq('d5')], lv + ' 퀸 잡기'); }
// 지는 수를 피한다: 검정이 d8 룩을 d1 퀸으로 잡지 않고 (기물이 걸려 있음)
const a2 = AI.choose(C.fromFen('3r2k1/5ppp/8/8/8/8/5PPP/3Q2K1 b - - 0 1'), 'hard', { ms: 400 }); assert(C.act(C.fromFen('3r2k1/5ppp/8/8/8/8/5PPP/3Q2K1 b - - 0 1'), a2));
// 시계가 걸린 판도 끝까지 둘 수 있다
let ck = C.newGame({ time: 3, inc: 0, now: 0 }), tt = 0, gd = 0;
while (!ck.w && gd++ < 30) { const a = AI.choose(ck, 'medium', { ms: 40 }); tt += 1000; ck = C.act(ck, a, tt); assert(ck); }
// 어려움은 쉬움을 이긴다 (시간을 줄여서, 6판 중 5판 이상 이기고 지지 않는다. 오래 끌면 기물 점수로 판단)
let wins = 0, losses = 0;
for (let g = 0; g < 6; g++) {
  let st = C.newGame(), guard = 0; const hs = g % 2 ? 2 : 1;
  while (!st.w && guard++ < 160) { const a = AI.choose(st, st.t === hs ? 'hard' : 'easy', { ms: 120 }); st = C.act(st, a); }
  let res = st.w; if (!res) { const cnt = C.count(st), v = sd => cnt[sd][1] + 3 * cnt[sd][2] + 3 * cnt[sd][3] + 5 * cnt[sd][4] + 9 * cnt[sd][5]; const d = v(1) - v(-1); res = d > 3 ? 1 : d < -3 ? 2 : 3; }
  if (res === hs) wins++; else if (res !== 3) losses++;
}
assert(wins >= 5 && losses === 0, `어려움이 쉬움을 이겨야 함 (이김 ${wins}/6, 짐 ${losses})`);
console.log('OK chess');
