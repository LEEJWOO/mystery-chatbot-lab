// 맞춤 보행 도트 2판 확인(12-06): 앞머리 bob/swept × 뒷머리 short/long 네 조합마다 체크인 미리보기(머리색 6가지)를 찍고,
// 체크인 뒤 지도에서 네 방향으로 걸으며(걷는 중·멈춘 뒤) 주인공 도트를 확대해 찍는다. 끝에 한 장으로 모은다.
//   node walk_shot.js <오프라인 시험본.html> <출력 폴더>
// 조합 = 체크인 앞머리·뒷머리 칸 번호(customPx.fmap·bmap 임시 대응: 앞머리 0 = F01 → bob, 2 = F05 → swept / 뒷머리 0 = 짧게 → short, 4 = B05 → long)
const pp = require('puppeteer-core'), path = require('path'), fs = require('fs');
const W = ms => new Promise(r => setTimeout(r, ms));
// 네 번째 값 = 체크인 「옷」 칸(0 = O01 셔츠, 1 = O02 후드티). OUTFITS 환경 변수로 고름(예: OUTFITS=0,1)
const OFS = (process.env.OUTFITS || '0').split(',').map(Number);
const COMBOS = OFS.flatMap(o => [['bob-short', 0, 0], ['bob-long', 0, 4], ['swept-short', 2, 0], ['swept-long', 2, 4]].map(([n, f, b]) => [n + (o ? '-o' + o : ''), f, b, o]));
(async () => {
  const out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
  const b = await pp.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] }); const errs = [];
  for (const [nm, f, bk, of] of COMBOS) {
    const p = await b.newPage(); await p.setViewport({ width: 420, height: 860, deviceScaleFactor: 2 }); p.on('pageerror', e => errs.push(nm + ': ' + e.message));
    const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === t && !b.disabled) || [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
    const row = (label, i) => p.evaluate((label, i) => { const r = [...document.querySelectorAll('.ck-row')].find(r => r.querySelector('label') && r.querySelector('label').textContent.includes(label)); if (!r) return -1; const bs = r.querySelectorAll('button'); if (bs[i]) bs[i].click(); return bs.length; }, label, i);
    await p.goto('file://' + path.resolve(process.argv[2])); await W(1500);
    await row('성별', 1); await W(200); await row('앞머리', f); await row('뒷머리', bk); await row('옷', of);
    for (let c = 0; c < 6; c++) { await row('머리색', c); await W(500); const sd = await p.$('.ck-stage'); if (sd) await sd.screenshot({ path: `${out}/ck_${nm}_c${c}.png` }); }
    await row('머리색', 1); await W(200);
    for (let i = 0; i < 3; i++) { await click('다음'); await W(250); }
    const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
    if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
    await click('체크인'); await W(4000);
    const me = () => p.evaluate(() => { // 주인공 = 36×54 층이 4개 이상 겹친 칸(인물 도트는 층 1개)
      const ch = [...document.querySelectorAll('.tr-ch')].find(c => [...c.querySelectorAll('div > div')].filter(e => e.style.width === '36px' && e.style.backgroundImage).length >= 4);
      if (!ch) return null; const q = ch.getBoundingClientRect(); return { x: q.left - 14, y: q.top - 40, width: q.width + 28, height: q.height + 44 }; });
    for (const [dir, key] of [['down', 'ArrowDown'], ['left', 'ArrowLeft'], ['right', 'ArrowRight'], ['up', 'ArrowUp']]) {
      await p.keyboard.down(key); await W(380);
      for (let t = 0; t < 2; t++) { const c = await me(); if (c) await p.screenshot({ path: `${out}/map_${nm}_${dir}_walk${t}.png`, clip: c }); await W(170); }
      await p.keyboard.up(key); await W(900); const c = await me(); if (c) await p.screenshot({ path: `${out}/map_${nm}_${dir}_idle.png`, clip: c });
    }
    await p.close();
  }
  console.log('오류', errs.length ? errs.slice(0, 5) : '없음'); await b.close();
})();
