// 걷는 도트 눈동자 색 확인(12-06): 체크인 앞머리(FRONTS, 기본 0·2 = A·D)마다 눈동자 7색으로 체크인 → 지도에서 아래를 보고 선 주인공을 찍고,
// 그 칸이 쓰는 얼굴 줄이 head_e<눈동자 번호>인지 단언한다.   node eye_shot.js <오프라인 시험본.html> <출력 폴더>
const pp = require('puppeteer-core'), path = require('path'), fs = require('fs');
const W = ms => new Promise(r => setTimeout(r, ms));
const ROWS = require(path.resolve(__dirname, '..', '..', 'src', 'assets.web.json')).customPx.rows;
const FRS = (process.env.FRONTS || '0,2').split(',').map(Number);
(async () => {
  const out = process.argv[3]; fs.mkdirSync(out, { recursive: true }); const errs = []; let ok = 0;
  const b = await pp.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
  for (const f of FRS) for (let ec = 0; ec < 7; ec++) {
    const p = await b.newPage(); await p.setViewport({ width: 420, height: 860, deviceScaleFactor: 3 }); p.on('pageerror', e => errs.push(e.message));
    const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === t && !b.disabled) || [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
    const row = (label, i) => p.evaluate((label, i) => { const r = [...document.querySelectorAll('.ck-row')].find(r => r.querySelector('label') && r.querySelector('label').textContent.trim().endsWith(label)); if (!r) return -1; const bs = r.querySelectorAll('button'); if (bs[i]) bs[i].click(); return bs.length; }, label, i);
    await p.goto('file://' + path.resolve(process.argv[2])); await W(1500);
    await row('성별', 1); await row('앞머리', f); await row('눈동자', ec); await W(300);
    for (let i = 0; i < 3; i++) { await click('다음'); await W(250); }
    const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
    if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
    await click('체크인'); await W(4000);
    await p.keyboard.down('ArrowDown'); await W(300); await p.keyboard.up('ArrowDown'); await W(900);
    const info = await p.evaluate(() => { const ch = [...document.querySelectorAll('.tr-ch')].find(c => [...c.querySelectorAll('div > div')].filter(e => e.style.width === '36px' && e.style.backgroundImage).length >= 4);
      if (!ch) return null; const q = ch.getBoundingClientRect(); const ys = [...ch.querySelectorAll('div > div')].filter(e => e.style.width === '36px' && e.style.backgroundImage).map(e => Math.round(-parseFloat(e.style.backgroundPosition.split(' ')[1]) / 54));
      return { clip: { x: q.left - 4, y: q.top - 30, width: q.width + 8, height: q.height + 32 }, ys }; });
    if (!info) { errs.push(`앞머리 ${f} 눈동자 ${ec}: 주인공 못 찾음`); await p.close(); continue; }
    await p.screenshot({ path: `${out}/eye_f${f}_e${ec}.png`, clip: info.clip });
    if (info.ys.includes(ROWS['head_e' + ec])) ok++; else errs.push(`앞머리 ${f} 눈동자 ${ec}: 얼굴 줄 head_e${ec} 아님(${info.ys.join(',')})`);
    await p.close();
  }
  console.log('눈동자 줄 단언', ok, '/', FRS.length * 7); console.log('오류', errs.length ? errs.slice(0, 5) : '없음'); await b.close();
})();
