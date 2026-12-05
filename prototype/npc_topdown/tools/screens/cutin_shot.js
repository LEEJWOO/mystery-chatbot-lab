// 반론 컷인(맞춤 초상) 찍기: 체크인 → 디버그로 성향을 자세별로 맞춤 → K1 반론 단계로 가서 상자를 눌러 컷인을 찍는다
const pp = require('puppeteer-core'), path = require('path');
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = process.argv[3]; const b = await pp.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 420, height: 860 }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === t && !b.disabled) || [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
  const row = (label, i) => p.evaluate((label, i) => { const r = [...document.querySelectorAll('.ck-row')].find(r => r.querySelector('label') && r.querySelector('label').textContent.includes(label)); if (!r) return -1; const bs = r.querySelectorAll('button'); if (bs[i]) bs[i].click(); return bs.length; }, label, i);
  await p.goto('file://' + path.resolve(process.argv[2])); await W(1500);
  await row('앞머리', 1); await row('뒷머리', 2); await row('머리색', 2); await row('눈동자', 2);
  for (let i = 0; i < 3; i++) { await click('다음'); await W(250); }
  const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
  if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
  await click('체크인'); await W(3500);
  await click('≡'); await W(250); await click('설정'); await W(250);
  await p.evaluate(() => { const l = [...document.querySelectorAll('label')].find(l => l.textContent.includes('디버그 (숨은')); l.querySelector('input').click(); }); await W(250);
  await click('닫기'); await W(200);
  const world = require(path.resolve(process.argv[4])); const K1 = world.trials.find(t => t.code === 'K1');
  const rbIdx = K1.phases.findIndex(ph => ph.type === 'rebut'); console.log('반론 단계', rbIdx + 1);
  // 성향을 직접 바꾸는 대신 저장 상태를 고쳐 넣는 디버그 경로가 없으므로, 화면 상태(React)를 건드리지 않고 자세별 값은 window.__setPers로(없으면 기본 자세만)
  const press = async (axis, dir, n) => { await click('≡'); await W(200); await click('설정'); await W(250);
    for (let i = 0; i < n; i++) { await p.evaluate((axis, dir) => { const rows = document.querySelectorAll('.tr-perslist .tr-persbtn'); const r = rows[axis]; if (r) r.querySelectorAll('button')[dir].click(); }, axis, dir); await W(120); }
    await click('닫기'); await W(200); };
  for (const [nm, ops] of [['기본', []], ['감정대담', [[0, 0, 2], [1, 0, 2]]], ['감정신중', [[1, 1, 4]]], ['이성신중', [[0, 1, 4]]], ['이성대담', [[1, 0, 4]]]]) {
    for (const [ax, dir, n] of ops) await press(ax, dir, n);
    await click('≡'); await W(200); await click('설정'); await W(250);
    await p.evaluate(n => { const g = document.querySelectorAll('.tr-grid.h'); g[g.length - 1].querySelectorAll('button')[n].click(); }, rbIdx);
    let got = false;
    for (let t = 0; t < 40 && !got; t++) { await W(100); if (await p.evaluate(() => !!document.querySelector('.tr-objc'))) { await W(550); const st = await p.$('.tr-stage'); if (st) await st.screenshot({ path: out + `/cutin_${nm}.png` }); got = true; }
      else if (t === 15) await p.evaluate(() => { const v = document.querySelector('.tr-vn'); if (v) v.click(); }); }
    console.log(nm, '컷인', got);
    await W(1500); await click('중단'); await W(300);
  }
  console.log('오류', errs.length ? errs.slice(0, 3) : '없음'); await b.close();
})();
