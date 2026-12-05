// 1장 재판 반론(새 방식)에서 실제로 연설의 틈을 찔러 「반론!」 컷인이 나오는지 찍는다
const pp = require('puppeteer-core'), path = require('path');
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = process.argv[3]; const b = await pp.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 420, height: 860 }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === t && !b.disabled) || [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
  await p.goto('file://' + path.resolve(process.argv[2])); await W(1500);
  for (let i = 0; i < 3; i++) { await click('다음'); await W(250); }
  const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
  if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
  await click('체크인'); await W(3500);
  await click('≡'); await W(250); await click('설정'); await W(250);
  await p.evaluate(() => { const l = [...document.querySelectorAll('label')].find(l => l.textContent.includes('디버그 (숨은')); l.querySelector('input').click(); }); await W(250);
  const world = require(path.resolve(process.argv[4])); const K1 = world.trials.find(t => t.code === 'K1');
  const items = Object.fromEntries((world.items || []).map(x => [x.id, x.name]));
  for (const n of K1.phases.map((ph, i) => (ph.type === 'rebut' || ph.type === 'nonstop') && (ph.answers || []).length ? i : -1).filter(i => i >= 0)) {
    const ph = K1.phases[n], a = ph.answers[0], ev = items[[].concat(a.ev)[0]] || [].concat(a.ev)[0];
    await click('≡'); await W(200); await click('설정'); await W(250);
    await p.evaluate(n => { const g = document.querySelectorAll('.tr-grid.h'); g[g.length - 1].querySelectorAll('button')[n].click(); }, n); await W(1200);
    await p.evaluate(t => { const x = [...document.querySelectorAll('.tr-ns-mag .tr-blade')].find(b => b.textContent.includes(t)); if (x) x.click(); }, ev); await W(150);
    await p.evaluate(li => { const d = document.querySelectorAll('.tr-ns-dots i'); if (d[li]) d[li].click(); }, a.at[0]);
    let segs = 0; for (let k = 0; k < 40 && segs <= a.at[1]; k++) { await W(200); segs = await p.evaluate(() => document.querySelectorAll('.tr-nseg').length); }
    await p.evaluate(si => { const s = document.querySelectorAll('.tr-nseg'); if (s[si]) s[si].click(); }, a.at[1]);
    let got = false; for (let t = 0; t < 40 && !got; t++) { await W(100); if (await p.evaluate(() => !!document.querySelector('.tr-objc'))) { await W(500); const st = await p.$('.tr-stage'); if (st) await st.screenshot({ path: out + `/real_cutin_${n + 1}.png` }); got = true; } }
    await W(2000); const box = !!(await p.$('.tr-rbin textarea'));
    console.log((n + 1) + '단계 ' + ph.type + ': 컷인', got, ph.type === 'rebut' ? '· 이어서 입력창 ' + box : '');
    await click('중단'); await W(300);
  }
  console.log('오류', errs.length ? errs.slice(0, 3) : '없음'); await b.close();
})();
