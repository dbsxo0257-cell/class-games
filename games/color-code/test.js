// 실행: node test.js
const assert = require('assert');
const C = require('../../shared/colorcode.js');

// 회전: 시계 방향 90도. [a b / c d] -> [c a / d b]
assert.deepStrictEqual(C.rot([1, 2, 3, 4], 1), [3, 1, 4, 2]);
assert.deepStrictEqual(C.rot([1, 2, 3, 4], 2), [4, 3, 2, 1]);
assert.deepStrictEqual(C.rot([1, 2, 3, 4], 4), [1, 2, 3, 4]);
assert.deepStrictEqual(C.rot([1, 2, 3, 4], -1), C.rot([1, 2, 3, 4], 3));

// 직접 만든 판: 카드를 돌려도 찾는다
const g = [[0, 1, 2], [3, 4, 0], [1, 2, 3]];
assert.deepStrictEqual(C.block(g, 0, 0), [0, 1, 3, 4]);
assert.deepStrictEqual(C.findAll(g, [0, 1, 3, 4]), [[0, 0]]);
assert.deepStrictEqual(C.findAll(g, C.rot([0, 1, 3, 4], 1)), [[0, 0]], '돌린 카드도 같은 위치');
assert.deepStrictEqual(C.findAll(g, [4, 0, 2, 3]), [[1, 1]]);
assert.deepStrictEqual(C.findAll(g, [9, 9, 9, 9]), []);

// 누른 칸을 판 안으로 당김
const p = { h: 3, w: 3, grid: g, card: [0, 1, 3, 4] };
assert.deepStrictEqual(C.clamp(p, 2, 2), [1, 1]);
assert.deepStrictEqual(C.clamp(p, 0, 0), [0, 0]);
assert(C.isCorrect(p, 0, 0));
assert(!C.isCorrect(p, 1, 1));
assert(!C.isCorrect(p, 2, 2), '밖으로 나가는 칸은 (1,1)로 판정되어 오답');
assert(C.isCorrect({ ...p, card: C.rot([0, 1, 3, 4], 3) }, 0, 0));

// 문제 만들기: 모든 단계에서 정답이 정확히 한 곳
for (let level = 1; level <= 4; level++) for (const rotate of [true, false]) {
  const t0 = Date.now();
  let rotated = 0;
  for (let i = 0; i < 300; i++) {
    const q = C.gen(level, { rotate });
    const L = C.LEVELS[level];
    assert(q.h === L.h && q.w === L.w && q.n === L.k && q.grid.length === L.h && q.grid[0].length === L.w);
    assert(q.grid.every(row => row.every(x => Number.isInteger(x) && x >= 0 && x < L.k)));
    const all = C.findAll(q.grid, q.card);
    assert.strictEqual(all.length, 1, `정답은 한 곳 (level ${level})`);
    assert(new Set(q.card).size >= 2);
    const [r, c] = C.answer(q);
    assert(C.isCorrect(q, r, c));
    if (!rotate) assert.deepStrictEqual(C.block(q.grid, r, c), q.card, '회전을 끄면 카드는 판과 같은 방향');
    else if (JSON.stringify(C.block(q.grid, r, c)) !== JSON.stringify(q.card)) rotated++;
    // 정답이 아닌 모든 칸은 오답
    for (let rr = 0; rr < q.h - 1; rr++) for (let cc = 0; cc < q.w - 1; cc++) if (rr !== r || cc !== c) assert(!C.isCorrect(q, rr, cc));
  }
  if (rotate) assert(rotated > 100, '회전된 카드가 충분히 나와야 함');
  assert(Date.now() - t0 < 4000, `level ${level} 너무 느림`);
}
console.log('OK');

// ── 방 도우미 (shared/room.js) ──
const Room = require('../../shared/room.js');
assert.strictEqual(Room.paramCode('?room=abcde'), 'ABCDE', '소문자도 허용');
assert.strictEqual(Room.paramCode('?x=1&room=TU6YW'), 'TU6YW');
assert.strictEqual(Room.paramCode('?room=ABCDEF'), null, '6글자는 거절');
assert.strictEqual(Room.paramCode('?room=ABCI0'), null, 'I,0 같은 헷갈리는 글자는 거절');
assert.strictEqual(Room.paramCode(''), null);
assert.strictEqual(Room.linkFor('ABCDE', 'https://x.io/class-games/games/color-code/index.html?room=OLD#h'), 'https://x.io/class-games/games/color-code/index.html?room=ABCDE');
for (let i = 0; i < 200; i++) assert(Room.CODE_RE.test(Room.newCode()));
assert.strictEqual(Room.qr('https://x'), '', 'QR 라이브러리가 없으면 빈 문자열');
globalThis.qrcode = require('../../shared/qrcode.js');
const svg = Room.qr('https://dbsxo0257-cell.github.io/class-games/games/color-code/index.html?room=ABCDE');
assert(svg.startsWith('<svg') && svg.includes('viewBox') && !/width="\d+px"/.test(svg), 'QR은 크기가 자유로운 SVG');
console.log('OK room');

// ── 모둠 순위·첫 화면 도우미 (shared/match.js, shared/start.js) ──
{
  const Match = require('../../shared/match.js'), Start = require('../../shared/start.js');
  const gr = Match.groupRank(['a', 'b', 'c', 'd', 'e'], { a: 1, b: 1, c: 2, d: 2 }, { a: { right: 4, secs: 50 }, b: { right: 2, secs: 70 }, c: { right: 3, secs: 40 }, d: { right: 3, secs: 60 } });
  assert.deepStrictEqual(gr.map(r => [r.g, r.avg, r.rank]), [[2, 3, 1], [1, 3, 1]].map((x, i) => i ? [1, 3, 2] : x), '평균이 같으면 시간이 짧은 모둠이 앞 (2모둠 50초 < 1모둠 60초)');
  const gr2 = Match.groupRank(['a', 'b'], { a: 1, b: 2 }, { a: { right: 2, secs: 30 }, b: { right: 2, secs: 30 } });
  assert.deepStrictEqual(gr2.map(r => r.rank), [1, 1], '완전히 같으면 공동 1위');
  const gr3 = Match.groupRank(['a', 'b', 'c'], { a: 1, b: 1 }, { a: { right: 4, secs: 10 } });
  assert.strictEqual(gr3.length, 1, '모둠 없는 학생(c)은 순위에서 빠짐'); assert.strictEqual(gr3[0].avg, 2, '기록 없는 학생(b)은 0점으로 평균');
  const cfg0 = { level: 3, rounds: 10, rotate: 1, coords: 0, shapes: 1, qSec: 60 };
  const url = Start.testUrl(cfg0, 'https://x.github.io/class-games/games/color-code/index.html?old=1#h');
  assert(url.startsWith('https://x.github.io/class-games/games/color-code/index.html?test='), '기존 ?/# 는 제거');
  assert.deepStrictEqual(Start.readTest(url.slice(url.indexOf('?'))), cfg0, '주소에 담은 설정을 그대로 꺼냄');
  assert.strictEqual(Start.readTest('?test=!!!'), null); assert.strictEqual(Start.readTest('?room=ABCDE'), null); assert.strictEqual(Start.readTest('?test=bm90anNvbg'), null, 'JSON이 아니면 null');
  assert(Room.qr(url).startsWith('<svg'), '연습용 긴 주소도 QR로 만들어짐');
  console.log('OK start');
}
