// 1일 장면 끼어들기·전지 수색 확인(12-07). node ij_shot.js <Troemerei_ch1_Offline.html> [세계 JSON] — 그림은 /tmp/pt/ij_*.png
// - D1A 1단계 대사에 「끼어들기」 버튼 → 눌러 써서 보내기 → 보낼 메시지(TRM1 J · 지금까지 · 이어질 내용 · s=)
// - D1A 2단계(수색)로 바로가기 → 지도 화면에 「조사 중」·마감 표시
// - D1S(전지 분배) 첫 단계가 열림
const pp = require('puppeteer-core'), path = require('path'), fs = require('fs');
const W = ms => new Promise(r => setTimeout(r, ms));
const html = process.argv[2], world = JSON.parse(fs.readFileSync(process.argv[3] || path.join(path.dirname(html), '..', 'src', 'world_ch1.json'), 'utf8'));
const res = []; const ok = (n, p, note = '') => { res.push(p); console.log((p ? '✓ ' : '✗ ') + n + (note ? ' — ' + note : '')); };
(async () => {
  fs.mkdirSync('/tmp/pt', { recursive: true });
  const b = await pp.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 420, height: 860 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
  const openSet = async () => { await click('≡'); await W(250); await click('설정'); await W(250); };
  const jump = async (title, n) => { await openSet(); const o = await p.evaluate((title, n) => { const t = [...document.querySelectorAll('.tr-mut')].find(d => d.textContent.trim() === '단계 바로가기 · ' + title); const b = t && t.nextElementSibling && t.nextElementSibling.querySelectorAll('button')[n - 1]; if (b) b.click(); return !!b; }, title, n); await W(1200); return o; };
  const fresh = async () => {
  await p.goto('file://' + path.resolve(html)); await W(1500);
  for (let i = 0; i < 3; i++) { await click('다음'); await W(200); }
  const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
  if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
  await click('체크인'); await W(3300);
  await openSet(); await p.evaluate(() => { const l = [...document.querySelectorAll('label')].find(l => l.textContent.includes('디버그 (숨은')); l.querySelector('input').click(); }); await W(250);
  await click('단말 내려놓기'); await W(200);
  };
  await fresh();
  const A = world.trials.find(t => t.code === 'D1A'), S = world.trials.find(t => t.code === 'D1S');
  const si = A.phases.findIndex(ph => ph.type === 'investigate') + 1; await jump(A.title, si);
  const inv = await p.evaluate(() => document.body.innerText.includes('수색 중')); await p.screenshot({ path: '/tmp/pt/ij_4_search.png', clip: { x: 0, y: 0, width: 420, height: 860 } });
  ok('D1A ' + si + '단계 수색 → 지도·조사 중 표시', inv && !!(await p.$('.tr-map')));
  await fresh();
  await jump(S.title, 1); const s1 = !!(await p.$('.tr-tbox2')); await p.screenshot({ path: '/tmp/pt/ij_5_d1s.png', clip: { x: 0, y: 0, width: 420, height: 860 } });
  ok('D1S 전지 분배 첫 단계', s1);
  await fresh();
  await jump(A.title, 1); for (let i = 0; i < 6; i++) { await p.click('.tr-tbox2').catch(() => {}); await W(120); }
  const btn = !!(await p.$('.tr-ijbtn')); await p.screenshot({ path: '/tmp/pt/ij_1_button.png', clip: { x: 0, y: 0, width: 420, height: 860 } });
  ok('D1A 대사에 끼어들기 버튼', btn);
  await p.click('.tr-ijbtn'); await W(300); const said = '(손을 들며) 잠깐만요, 처형이라니 무슨 말이에요?';
  await p.type('.tr-speak textarea', said); await p.screenshot({ path: '/tmp/pt/ij_2_input.png', clip: { x: 0, y: 0, width: 420, height: 860 } });
  await click('보내기'); await W(800);
  const txt = await p.evaluate(() => document.body.innerText), m = /TRM1 J[^\n]*/.exec(txt), full = m ? txt.slice(m.index, m.index + 4000) : '';
  ok('끼어들기 → 보낼 메시지', !!m && full.includes(said) && full.includes('지금까지') && full.includes('이어질 내용') && /\ns=\S+/.test(full), m ? m[0].slice(0, 80) : '메시지 없음');
  await p.screenshot({ path: '/tmp/pt/ij_3_sent.png', clip: { x: 0, y: 0, width: 420, height: 860 } });
  await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(b => /닫기|취소/.test(b.textContent)); if (x) x.click(); }); await W(300);
  await click('중단'); await W(300);
  ok('페이지 오류 없음', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(res.filter(Boolean).length + '/' + res.length + ' 통과'); await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
})();
