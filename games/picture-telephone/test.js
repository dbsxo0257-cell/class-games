// 실행: node test.js
const assert = require('assert');
const E = require('./engine.js');
const WORDS = require('./words.js');

// 모둠 나누기: 인원 차이 1명 이하, 모둠당 최소 3명
assert.strictEqual(E.groupSizes(2, 0), null);
assert.deepStrictEqual(E.groupSizes(10, 0), [10]);
assert.deepStrictEqual(E.groupSizes(10, 4), [4, 3, 3]);
assert.deepStrictEqual(E.groupSizes(7, 4), [4, 3]);
assert.deepStrictEqual(E.groupSizes(5, 4), [5], '2명짜리 모둠이 생기면 합친다');
assert.deepStrictEqual(E.groupSizes(25, 5), [5, 5, 5, 5, 5]);
for (let n = 3; n <= 40; n++) for (const size of [0, 3, 4, 5, 6]) {
  const sz = E.groupSizes(n, size);
  assert.strictEqual(sz.reduce((a, b) => a + b, 0), n);
  assert(Math.min(...sz) >= 3 && Math.max(...sz) - Math.min(...sz) <= 1, `n=${n} size=${size} ${sz}`);
}
const pids = Array.from({ length: 11 }, (_, i) => 'p' + i);
const gs = E.splitGroups(pids, 4);
assert.deepStrictEqual(gs.flat().sort(), pids.slice().sort(), '모두 정확히 한 모둠');
assert.strictEqual(E.splitGroups(['a', 'b'], 0), null);

// 단계 수는 가장 작은 모둠 인원을 넘지 못하고, 자동은 최대 6
assert.strictEqual(E.resolveSteps([10], 0), 6);
assert.strictEqual(E.resolveSteps([4, 3], 0), 3);
assert.strictEqual(E.resolveSteps([4, 3], 8), 3);
assert.strictEqual(E.resolveSteps([8], 5), 5);
assert.deepStrictEqual(E.plan(10, 4, 0), { sizes: [4, 3, 3], steps: 3 });

// 단계 종류
assert.deepStrictEqual([0, 1, 2, 3, 4].map(E.stepType), ['word', 'draw', 'guess', 'draw', 'guess']);

// 노트 돌리기: 각 단계에서 노트와 사람은 일대일, 한 사람이 같은 노트를 두 번 받지 않는다
for (let n = 3; n <= 8; n++) for (let steps = 2; steps <= n; steps++) {
  const seen = Array.from({ length: n }, () => new Set());
  for (let r = 1; r <= steps; r++) {
    const books = new Set();
    for (let i = 0; i < n; i++) {
      const b = E.bookIdx(n, i, r);
      assert.strictEqual(E.holderIdx(n, b, r), i, '역함수');
      assert(!seen[i].has(b), `n=${n} steps=${steps}: ${i}번이 노트 ${b}를 또 받음`);
      seen[i].add(b); books.add(b);
    }
    assert.strictEqual(books.size, n, '한 단계에 노트는 모두 다른 사람 손에');
  }
}
// 1단계는 자기 노트, 2단계는 앞사람이 쓴 노트를 받는다
assert.strictEqual(E.bookIdx(5, 2, 1), 2);
assert.strictEqual(E.bookIdx(5, 2, 2), 1);

// 기록 만들기 (4명, 4단계): 노트 0은 p0 → p1 → p2 → p3 순서
const order = ['a', 'b', 'c', 'd'];
const words = { a: '고양이', b: '개', c: '새', d: '말' };
const subs = { 1: { a: { d: 'D1' }, b: { d: 'D1b' } }, 2: { b: { d: 'G2' } }, 3: { c: { d: 'D3' } }, 4: { d: { d: 'G4' } } };
const ch = E.chain(order, 0, words, subs, 4);
assert.deepStrictEqual(ch.map(x => x.t), ['word', 'draw', 'guess', 'draw', 'guess']);
assert.deepStrictEqual(ch.map(x => x.by), [undefined, 'a', 'b', 'c', 'd']);
assert.deepStrictEqual(ch.map(x => x.d), ['고양이', 'D1', 'G2', 'D3', 'G4']);
assert.strictEqual(E.chain(order, 2, words, {}, 3).every(x => x.d === '' || x.t === 'word'), true, '낸 게 없으면 빈칸');

// 제시어
assert.deepStrictEqual(E.parseWordList(' 사과 \n배, 사과\n\n포도 '), ['사과', '배', '포도']);
const pw = E.pickWords(['x', 'y', 'z'], ['가', '나', '다', '라']);
assert.strictEqual(new Set(Object.values(pw)).size, 3, '서로 다른 제시어');
assert.strictEqual(Object.keys(E.pickWords(['x', 'y', 'z'], ['가'])).length, 3, '단어가 모자라면 되풀이');
const wf = E.wordsFromWritten([['a', 'b', 'c']], { a: '사과', b: '배', c: '' }, WORDS);
assert.strictEqual(wf.b, '사과'); assert.strictEqual(wf.c, '배');
assert(wf.a && wf.a !== '', '빈 제시어는 대신 채움');
assert(WORDS.length >= 100 && new Set(WORDS).size === WORDS.length, '기본 단어 중복 없음');

// 모둠 번호표로 모둠 만들기
{
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const ok = E.groupsFromMap(ids, { a: 1, b: 1, c: 1, d: 2, e: 2, f: 2, g: 2 });
  assert.deepStrictEqual(ok.groups.map(g => g.length), [3, 4], '번호 순서대로 모둠, 크기는 번호표 그대로');
  assert.deepStrictEqual([...ok.groups[0]].sort(), ['a', 'b', 'c']);
  assert.deepStrictEqual(E.groupsFromMap(ids, { a: 1, b: 1, c: 1, d: 2, e: 2, f: 2 }), { error: 'missing', ids: ['g'] }, '모둠 없는 학생');
  assert.deepStrictEqual(E.groupsFromMap(ids, { a: 1, b: 1, c: 1, d: 2, e: 2, f: 3, g: 3 }), { error: 'small', nums: [2, 3] }, '3명 미만 모둠');
  assert.deepStrictEqual(E.groupsFromMap([], {}), { error: 'none' });
  assert.deepStrictEqual(E.groupsFromMap(['a', 'b', 'c'], { a: 5, b: 5, c: 5, z: 9 }).groups.map(g => g.length), [3], '나간 학생의 번호표는 무시');
}

// 방 코드
for (let i = 0; i < 50; i++) assert(/^[A-HJKMNP-Z2-9]{5}$/.test(E.newCode()));
console.log('OK');
