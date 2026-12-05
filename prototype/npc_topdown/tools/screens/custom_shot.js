// 맞춤 초상 시험(12-05): 체크인에서 여성·앞머리·뒷머리·머리색을 골라 찍고, 체크인 뒤 재판에서 주인공이 말하는 단계를 찍는다
const pp = require('puppeteer-core'), path = require('path');
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = process.argv[3]; const b = await pp.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 420, height: 860 }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === t && !b.disabled) || [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
  const row = (label, i) => p.evaluate((label, i) => { const r = [...document.querySelectorAll('.ck-row')].find(r => r.querySelector('label') && r.querySelector('label').textContent.includes(label)); if (!r) return -1; const bs = r.querySelectorAll('button'); if (bs[i]) bs[i].click(); return bs.length; }, label, i);
  await p.goto('file://' + path.resolve(process.argv[2])); await W(1500);
  console.log('성별 칸', await row('성별', 1)); await W(400);
  console.log('앞머리 개수', await row('앞머리', 0), '뒷머리 개수', await row('뒷머리', 0));
  const shots = [[0, 0, 0, 0], [3, 2, 2, 1], [5, 4, 1, 2], [7, 7, 4, 0], [8, 5, 5, 1], [9, 8, 3, 2]];
  for (const [f, bk, c, e] of shots) { await row('앞머리', f); await row('뒷머리', bk); await row('머리색', c); await row('눈', e); await row('눈동자', (f + bk) % 7); await W(900);
    const el = await p.$('.ck-frame'); if (el) await el.screenshot({ path: out + `/ck_f${f}_b${bk}_c${c}_e${e}.png` });
    for (let t = 0; t < 3; t++) { const sd = await p.$('.ck-stage'); if (sd) await sd.screenshot({ path: out + `/px_f${f}_b${bk}_c${c}_${t}.png` }); await W(330); } }
  await row('앞머리', 0); await row('뒷머리', 5); await row('머리색', 1); await W(300);
  for (let i = 0; i < 3; i++) { await click('다음'); await W(250); }
  const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
  if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
  { const el = await p.$('.tr-ck'); if (el) await el.screenshot({ path: out + '/ck_last.png' }); }
  await click('체크인'); await W(1600);
  { const el = await p.$('.tr-ck'); if (el) await el.screenshot({ path: out + '/ck_fx.png' }); }
  await W(2200);
  await p.screenshot({ path: out + '/map_after_checkin.png' });
  await click('≡'); await W(250); await click('설정'); await W(250);
  await p.evaluate(() => { const l = [...document.querySelectorAll('label')].find(l => l.textContent.includes('디버그 (숨은')); l.querySelector('input').click(); }); await W(250);
  // K1 단계 바로가기: 주인공이 말하는 첫 대사 단계를 찾는다(세계 데이터)
  const world = require(path.resolve(process.argv[4])); const K1 = world.trials.find(t => t.code === 'K1');
  const meIdx = K1.phases.findIndex(ph => ph.type === 'talk' && (ph.lines || []).some(L => L.who === 'me'));
  const npcIdx = K1.phases.findIndex(ph => ph.type === 'talk' && (ph.lines || []).length && ph.lines[0].who && !['me', 'host', ''].includes(ph.lines[0].who));
  for (const [idx, nm] of [[npcIdx, 'npc'], [meIdx, 'me']]) {
    await click('≡'); await W(200); await click('설정'); await W(250);
    await p.evaluate(n => { const g = document.querySelectorAll('.tr-grid.h'); g[g.length - 1].querySelectorAll('button')[n].click(); }, idx); await W(900);
    if (nm === 'me') { for (let k = 0; k < 12; k++) { const who = await p.evaluate(() => !!document.querySelector('.tr-actor.me')); if (who) break; await p.mouse.click(210, 700); await W(500); } }
    await W(800); const st = await p.$('.tr-stage'); if (st) await st.screenshot({ path: out + `/trial_${nm}.png` });
    console.log(nm, '단계', idx + 1, '주인공 보임', await p.evaluate(() => !!document.querySelector('.tr-actor.me')), '이름칸', await p.evaluate(() => (document.querySelector('.tr-name b') || {}).textContent));
    await click('중단'); await W(300);
  }
  console.log('오류', errs.length ? errs.slice(0, 3) : '없음'); await b.close();
})();
