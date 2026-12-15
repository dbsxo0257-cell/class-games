// 실행: node test.js
const assert = require('assert');
const M = require('./engine.js');

// ── 문제 글 읽기 ──
const good = `# 예시
그림: 병원
등급: 상

[하] 수술실에 초록 옷을 입은 사람은 몇 명?
O 3명
X 2명
X 4명
X 5명

[극한] 복도 맨 끝 사람이 든 물건은?
O 우산
X 컵
X 가방
X 풍선
X 꽃
`;
let p = M.parseTxt(good);
assert.deepStrictEqual(p.errors, []); assert.strictEqual(p.title, '병원'); assert.strictEqual(p.grade, 2); assert.strictEqual(p.qs.length, 2);
assert.deepStrictEqual(p.qs[0], { lv: 0, q: '수술실에 초록 옷을 입은 사람은 몇 명?', a: '3명', w: ['2명', '4명', '5명'] });
assert.strictEqual(p.qs[1].lv, 4);
assert.deepStrictEqual(M.countByLevel(p.qs), [1, 0, 0, 0, 1]);
assert.strictEqual(p.warns.length, 1, '극한은 보기 6개인데 오답 4개라 경고'); assert(/5개만 나와요/.test(p.warns[0]));
assert.strictEqual(M.parseTxt('[하] 질문\nX 가\nX 나').errors.length >= 1, true, '정답 없음');
assert(M.parseTxt('[하] 질문\nO 가\nO 나\nX 다').errors.some(e => /정답\(O\)이 둘/.test(e)));
assert(M.parseTxt('[하] 질문\nO 가\n').errors.some(e => /오답\(X\)이 하나도/.test(e)));
assert(M.parseTxt('[하] 질문\nO 가\nX 가').errors.some(e => /같은 보기/.test(e)));
assert(M.parseTxt('O 가').errors.some(e => /문제 줄/.test(e)));
assert(M.parseTxt('[아주어려움] 질문').errors.some(e => /알 수 없는 줄/.test(e)));
assert(M.parseTxt('').errors.some(e => /문제가 하나도/.test(e)));
assert.strictEqual(M.parseTxt('그림: a\r\n[중] 질문\r\nO 정답\r\nX 오답\r\n').errors.length, 0, '윈도우 줄바꿈도 읽음');

// ── 문제 뽑기·보기 만들기 ──
const pool = []; for (let lv = 0; lv < 5; lv++) for (let k = 0; k < 4; k++) pool.push({ lv, q: `문제${lv}-${k}`, a: '정답', w: ['오답1', '오답2', '오답3', '오답4', '오답5'] });
let r = M.mul(1);
let pk = M.pickQuestions(pool, 2, 8, r); assert.strictEqual(pk.qs.length, 8); assert.strictEqual(pk.short, 0);
assert.strictEqual(pk.qs.filter(q => q.lv === 2).length, 4, '고른 난이도를 먼저 채움');
assert(pk.qs.every(q => Math.abs(q.lv - 2) <= 1), '모자라면 가까운 난이도에서');
pk = M.pickQuestions(pool, 4, 10, r); assert.strictEqual(pk.qs.length, 10); assert.strictEqual(pk.qs.filter(q => q.lv === 4).length, 4);
pk = M.pickQuestions(pool.slice(0, 3), 0, 10, r); assert.strictEqual(pk.qs.length, 3); assert.strictEqual(pk.short, 7, '문제가 모자라면 short로 알려 줌');
pk = M.pickQuestions([{ lv: 0, q: '같음', a: 'a', w: ['b'] }, { lv: 0, q: '같음', a: 'a', w: ['b'] }], 0, 5, r); assert.strictEqual(pk.qs.length, 1, '같은 질문은 한 번만');
for (let lv = 0; lv < 5; lv++) { const b = M.buildQuestion({ lv, q: 'q', a: '정답', w: ['a', 'b', 'c', 'd', 'e'] }, lv, r); assert.strictEqual(b.o.length, M.NOPT[lv]); assert.strictEqual(b.o[b.key], '정답'); assert.strictEqual(new Set(b.o).size, b.o.length); }
const few = M.buildQuestion({ lv: 4, q: 'q', a: '정답', w: ['a', 'b'] }, 4, r); assert.strictEqual(few.o.length, 3, '오답이 적으면 보기도 적게');
// 모둠마다 다른 순서, 같은 모둠은 늘 같은 순서
const o1 = M.order('p1|g|0', 6), o2 = M.order('p2|g|0', 6);
assert.deepStrictEqual(M.order('p1|g|0', 6), o1); assert.deepStrictEqual([...o1].sort(), [0, 1, 2, 3, 4, 5]);
let diff = 0; for (let k = 0; k < 20; k++) if (M.order('a' + k, 6).join() !== M.order('b' + k, 6).join()) diff++; assert(diff >= 15, '모둠마다 순서가 달라야 함');
assert.deepStrictEqual(M.defaults(0, 1), { sec: 90, look: 120, meet: 'paper' }); assert.deepStrictEqual(M.defaults(4, 4), { sec: 30, look: 300, meet: 'oral' }); assert.strictEqual(M.defaults(3, 0).meet, 'oral');

// ── 모둠 진행 ──
const key = [1, 0, 2];
let T = M.teamNew(2, 1000, 30);
assert.deepStrictEqual(T, { i: 0, h: 2, ok: 0, gone: [], dl: 31000, seq: 0, done: false, fin: 0 });
T = M.teamAnswer(T, 3, key, 1, 2000, 30); assert.strictEqual(T.ok, 1); assert.strictEqual(T.i, 1); assert.strictEqual(T.seq, 1); assert.strictEqual(T.dl, 32000);
T = M.teamAnswer(T, 3, key, 2, 3000, 30); assert.strictEqual(T.h, 1, '틀리면 하트 1개'); assert.deepStrictEqual(T.gone, [2], '틀린 보기는 지워짐'); assert.strictEqual(T.i, 1, '같은 문제를 다시');
assert.strictEqual(M.teamAnswer(T, 3, key, 2, 3500, 30), T, '이미 지운 보기는 무시');
T = M.teamAnswer(T, 3, key, 0, 4000, 30); assert.strictEqual(T.ok, 2); assert.deepStrictEqual(T.gone, [], '다음 문제로 가면 지운 보기 초기화'); assert.strictEqual(T.h, 1);
T = M.teamAnswer(T, 3, key, 2, 5000, 30); assert(T.done); assert.strictEqual(T.ok, 3); assert.strictEqual(T.fin, 5000); assert.strictEqual(M.teamAnswer(T, 3, key, 0, 6000, 30), T, '끝난 모둠은 변하지 않음');
// 시간 초과(-1)와 하트 소진
T = M.teamNew(2, 0, 10); T = M.teamAnswer(T, 3, key, -1, 10000, 10); assert.strictEqual(T.h, 1); assert.deepStrictEqual(T.gone, []); assert.strictEqual(T.dl, 20000);
T = M.teamAnswer(T, 3, key, -1, 20000, 10); assert(T.done); assert.strictEqual(T.h, 0); assert.strictEqual(T.ok, 0);
T = M.teamAnswer(M.teamNew(1, 0, 0), 3, key, 0, 500, 0); assert(T.done, '하트 1개는 한 번 틀리면 끝'); assert.strictEqual(T.dl, 0, '시간 제한이 없으면 마감 없음');

// ── 순위 ──
let rk = M.rank([{ id: 'a', ok: 5, done: true, fin: 900 }, { id: 'b', ok: 5, done: true, fin: 500 }, { id: 'c', ok: 7, done: false, fin: 0 }, { id: 'd', ok: 5, done: false, fin: 0 }]);
assert.deepStrictEqual(rk.map(x => x.id + x.rank), ['c1', 'b2', 'a3', 'd4'], '맞힌 수 → 먼저 끝낸 순 → 안 끝난 모둠은 뒤');
rk = M.rank([{ id: 'a', ok: 3, done: true, fin: 500 }, { id: 'b', ok: 3, done: true, fin: 500 }, { id: 'c', ok: 2, done: true, fin: 1 }]);
assert.deepStrictEqual(rk.map(x => x.rank), [1, 1, 3], '같으면 같은 등수');
let tot = M.addTotals({}, [{ name: '가', ok: 4 }, { name: '나', ok: 6 }]); tot = M.addTotals(tot, [{ name: '가', ok: 5 }, { name: '다', ok: 1 }]);
assert.deepStrictEqual(tot, { 가: { ok: 9, games: 2 }, 나: { ok: 6, games: 1 }, 다: { ok: 1, games: 1 } });
assert.deepStrictEqual(M.totalRank(tot).map(x => x.name + x.rank), ['가1', '나2', '다3']);

// ── 무작위 시뮬레이션: 어떤 순서로 풀어도 하트·맞힌 수·끝 처리가 일관됨 ──
let g = M.mul(99);
for (let n = 0; n < 2000; n++) {
  const total = 3 + Math.floor(g() * 8), hearts = 1 + Math.floor(g() * 5), sec = [0, 20, 60][n % 3], opts = 4 + Math.floor(g() * 3);
  const keys = Array.from({ length: total }, () => Math.floor(g() * opts));
  let T = M.teamNew(hearts, 0, sec), now = 0, wrong = 0, steps = 0;
  while (!T.done) {
    assert(++steps < 400); now += 1000;
    const before = T, k = g() < 0.15 ? -1 : Math.floor(g() * opts), ok = k >= 0 && k === keys[T.i];
    T = M.teamAnswer(T, total, keys, k, now, sec);
    if (T === before) continue;
    if (!ok) wrong++;
    assert(T.h >= 0 && T.h <= hearts); assert.strictEqual(T.h, hearts - wrong); assert(T.ok <= total && T.i <= total);
    assert.strictEqual(T.done, T.h === 0 || T.i === total);
    if (T.done) assert.strictEqual(T.fin, now);
  }
}
// ── 진행자용 문제 글(선생님이 쓰는 형식) ──
const host = `\uFEFF기억력 게임 08 | 국제공항 | 진행자용
기준 그림: 국제공항 (원본 이미지 ID 5218617)

[문제 | 총 3문항]

01. [보통] 공항 바닥 한가운데에 있는 것은 무엇인가요?

02. [쉬움] 수하물 벨트 위 검은 가방은 몇 개인가요?
03. [어려움] 전광판 맨 위와 맨 아래 목적지를 말해 주세요.

──────────────────
여기서부터 정답입니다. 참가자에게는 보여 주지 마세요.

[정답]

01. 분수대입니다.
02. 2개입니다.
03. 위는 파리, 아래는 로마입니다.

[보기]

01. 분수대 | 의자 | 화분 | 안내 로봇
02. 2개 | 3개 | 4개 | 1개
`;
p = M.parseTxt(host.replace(/^\uFEFF/, ''));
assert.deepStrictEqual(p.errors, [], '진행자용 형식도 읽음'); assert.strictEqual(p.title, '국제공항'); assert.strictEqual(p.qs.length, 3);
assert.deepStrictEqual(p.qs[0], { lv: 1, q: '공항 바닥 한가운데에 있는 것은 무엇인가요?', ans: '분수대입니다.', a: '분수대', w: ['의자', '화분', '안내 로봇'] });
assert.deepStrictEqual([p.qs[1].lv, p.qs[2].lv], [0, 2], '쉬움=하, 어려움=상');
assert.strictEqual(p.qs[2].a, null); assert.deepStrictEqual(p.qs[2].w, []); assert.strictEqual(p.qs[2].ans, '위는 파리, 아래는 로마입니다.');
assert.deepStrictEqual(p.qs.map(M.isMc), [true, true, false], '보기가 있는 문제만 보기 방식에 씀');
assert.deepStrictEqual(p.qs.map(M.isJd), [true, true, true], '정답 글이 있으면 판정 방식에 씀');
assert(p.warns.some(w => /보기가 없는 문제 1개/.test(w)));
assert.deepStrictEqual(M.countByLevel(p.qs), [1, 1, 1, 0, 0]);
// 정답 글이 빠지면 오류, 알 수 없는 난이도는 오류, 보기가 하나뿐이면 오류, 같은 보기 오류
assert(M.parseTxt('[문제]\n01. [보통] 질문\n[정답]\n').errors.some(e => /1번 문제: 정답이 없어요/.test(e)));
assert(M.parseTxt('[문제]\n01. [아주쉬움] 질문\n[정답]\n01. 답').errors.some(e => /알 수 없는 난이도/.test(e)));
assert(M.parseTxt('[문제]\n01. [쉬움] 질문\n[정답]\n01. 답\n[보기]\n01. 답').errors.some(e => /오답이 하나 이상/.test(e)));
assert(M.parseTxt('[문제]\n01. [쉬움] 질문\n[정답]\n01. 답\n[보기]\n01. 가 | 가').errors.some(e => /같은 보기/.test(e)));
assert(M.parseTxt('[문제]\n').errors.some(e => /문제가 하나도/.test(e)));
assert.strictEqual(M.parseTxt('[문제]\n01. [쉬움] 질문\n[정답]\n01. 답\n[보기]\n02. 가 | 나').warns.some(w => /2번 보기는 짝/.test(w)), true);
assert.strictEqual(M.parseTxt('제목: x\n[문제]\n01. [쉬움] 질문\n[정답]\n01. 답').title, 'x');
assert.strictEqual(M.parseTxt('등급: 극한\n[문제]\n01. [쉬움] 질문\n[정답]\n01. 답').grade, 4);
// 예전 형식 문제도 판정 방식에 쓸 수 있다 (정답 O 줄이 정답 글)
const oldQ = { lv: 0, q: '질문', a: '3명', w: ['2명'] }; assert(M.isMc(oldQ) && M.isJd(oldQ) && M.ansOf(oldQ) === '3명');
assert.deepStrictEqual(M.buildJudge(p.qs[0]), { t: '공항 바닥 한가운데에 있는 것은 무엇인가요?', ans: '분수대입니다.' });
assert.deepStrictEqual(M.buildJudge(oldQ), { t: '질문', ans: '3명' });
// 판정 점수
assert.deepStrictEqual(M.judgeOk([{ a: 1, b: 0 }, { a: 1 }, { a: 0, b: 1 }], ['a', 'b', 'c']), { a: 2, b: 1, c: 0 });
assert.deepStrictEqual(M.judgeOk(null, ['a']), { a: 0 });
// 판정 순위: 맞힌 수 많은 순, 같으면 같은 등수
const jr = M.rank([{ pid: 'a', ok: 2, done: true, fin: 0 }, { pid: 'b', ok: 2, done: true, fin: 0 }, { pid: 'c', ok: 1, done: true, fin: 0 }]);
assert.deepStrictEqual(jr.map(r => r.rank), [1, 1, 3]);
console.log('OK engine');
