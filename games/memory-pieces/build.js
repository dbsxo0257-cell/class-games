// 실행: node build.js
// pictures/ 폴더의 그림(jpg·png·webp·gif·svg)과 같은 이름의 문제 글(.txt)을 읽어 pictures/list.json을 만든다.
// 그림이나 글을 바꿀 때마다 한 번 실행해서 list.json도 함께 올린다. (게임 화면은 이 목록만 본다)
const fs = require('fs'), path = require('path'), M = require('./engine.js');
const dir = path.join(__dirname, 'pictures'), IMG = /\.(jpe?g|png|webp|gif|svg)$/i, BIG = 2.5 * 1024 * 1024;

const files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
const imgs = files.filter(f => IMG.test(f)).sort((a, b) => a.localeCompare(b, 'ko'));
const base = f => f.replace(/\.[^.]+$/, '');
const pics = [], notes = [];

for (const f of imgs) {
  const id = base(f), txt = id + '.txt', p = { id, file: f, title: id, grade: 1, counts: [0, 0, 0, 0, 0], qs: [], errors: [], warns: [] };
  if (fs.statSync(path.join(dir, f)).size > BIG) p.warns.push('그림 파일이 2.5MB보다 커요. 줄이면 TV에 더 빨리 떠요');
  if (!files.includes(txt)) p.errors.push(`문제 글(${txt})이 없어요`);
  else {
    let s = fs.readFileSync(path.join(dir, txt), 'utf8');
    if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
    if (s.includes('�')) p.errors.push('글자가 깨졌어요. 메모장에서 "다른 이름으로 저장 → 인코딩: UTF-8"로 저장하세요');
    else {
      const r = M.parseTxt(s);
      p.title = r.title || id; p.grade = r.grade; p.qs = r.qs; p.counts = M.countByLevel(r.qs); p.mc = r.qs.filter(M.isMc).length; p.jd = r.qs.filter(M.isJd).length; p.errors.push(...r.errors); p.warns.push(...r.warns);
    }
  }
  pics.push(p);
}
for (const f of files) if (/\.txt$/i.test(f) && !imgs.some(i => base(i) === base(f)) && !/^(README|읽어)/i.test(f)) notes.push(`${f}: 짝이 되는 그림 파일이 없어요`);

fs.writeFileSync(path.join(dir, 'list.json'), JSON.stringify({ built: new Date().toISOString().slice(0, 10), pics, notes }, null, 1));
const ok = pics.filter(p => !p.errors.length && p.qs.length);
console.log(`그림 ${pics.length}장 중 쓸 수 있는 그림 ${ok.length}장 (list.json을 만들었어요)`);
for (const p of pics) {
  console.log(`- ${p.file}: ${p.errors.length ? '쓸 수 없음' : '문제 ' + p.qs.length + '개 [하 ' + p.counts.join(' / ') + '] · 판정 ' + p.jd + ' · 보기 ' + p.mc}`);
  p.errors.forEach(e => console.log('    오류: ' + e)); p.warns.forEach(e => console.log('    알림: ' + e));
}
notes.forEach(n => console.log('알림: ' + n));
if (pics.some(p => p.errors.length)) process.exitCode = 1;
