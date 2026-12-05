// 맞춤 보행 도트 2판 확인(12-06): 앞머리 bob/swept × 뒷머리 short/long 네 조합마다 체크인 미리보기(머리색 6가지)를 찍고,
// 체크인 뒤 지도에서 네 방향으로 걸으며(걷는 중·멈춘 뒤) 주인공 도트를 확대해 찍는다. 끝에 한 장으로 모은다.
//   node walk_shot.js <오프라인 시험본.html> <출력 폴더>
// 조합 = 체크인 앞머리·뒷머리 칸 번호(customPx.fmap·bmap 임시 대응: 앞머리 0 = F01 → bob, 2 = F05 → swept / 뒷머리 0 = 짧게 → short, 4 = B05 → long)
const pp = require('puppeteer-core'), path = require('path'), fs = require('fs');
const W = ms => new Promise(r => setTimeout(r, ms));
// BACK=<체크인 뒷머리 칸>이면 그 뒷머리 두 조합(뒤·옆 줄 단언), PONY=1이면 포니테일 두 조합(뒷머리 칸 1 = B01 → 포니테일)만. 네 번째 값 = 체크인 「옷」 칸(0 = O01 셔츠, 1 = O02 후드티). OUTFITS 환경 변수로 고름(예: OUTFITS=0,1)
const CPXJ = require(path.resolve(__dirname, '..', '..', 'src', 'assets.web.json')).customPx, ROWS = CPXJ.rows;
const OFS = (process.env.OUTFITS || '0').split(',').map(Number);
const COMBOS = OFS.flatMap(o => (process.env.BACK ? [['bob-b' + process.env.BACK, 0, +process.env.BACK], ['swept-b' + process.env.BACK, 2, +process.env.BACK]] : process.env.PONY ? [['bob-pony', 0, 1], ['swept-pony', 2, 1]] : [['bob-short', 0, 0], ['bob-long', 0, 4], ['swept-short', 2, 0], ['swept-long', 2, 4]]).map(([n, f, b]) => [n + (o ? '-o' + o : ''), f, b, o]));
(async () => {
  const out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
  let nWalk = 0, nIdle = 0; const b = await pp.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] }); const errs = [];
  for (const [nm, f, bk, of] of COMBOS) {
    const p = await b.newPage(); await p.setViewport({ width: 420, height: 860, deviceScaleFactor: 2 }); p.on('pageerror', e => errs.push(nm + ': ' + e.message));
    const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === t && !b.disabled) || [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
    const row = (label, i) => p.evaluate((label, i) => { const r = [...document.querySelectorAll('.ck-row')].find(r => r.querySelector('label') && r.querySelector('label').textContent.includes(label)); if (!r) return -1; const bs = r.querySelectorAll('button'); if (bs[i]) bs[i].click(); return bs.length; }, label, i);
    await p.goto('file://' + path.resolve(process.argv[2])); await W(1500);
    await row('성별', 1); await W(200); await row('앞머리', f); await row('뒷머리', bk);
    if (of) { await click('다음'); await W(300); console.log(nm, '옷 칸', await row('옷', of)); await W(200); await click('이전'); await W(300); }   // 「옷」은 체크인 2쪽(복장)
    for (let c = 0; c < 6; c++) { await row('머리색', c); await W(500); const sd = await p.$('.ck-stage'); if (sd) await sd.screenshot({ path: `${out}/ck_${nm}_c${c}.png` }); }
    await row('머리색', 1); await W(200);
    for (let i = 0; i < 3; i++) { await click('다음'); await W(250); }
    const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
    if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
    await click('체크인'); await W(4000);
    { // 단언(12-06 — 옷 선택이 조용히 실패한 일 뒤): 지도 주인공 층들이 쓰는 모음판 줄에 고른 의상 줄(o1·o2…, 0이면 outfit)이 있어야 한다
      const want = of ? 'o' + of : 'outfit', ys = await p.evaluate(() => { const ch = [...document.querySelectorAll('.tr-ch')].find(c => [...c.querySelectorAll('div > div')].filter(e => e.style.width === '36px' && e.style.backgroundImage).length >= 4);
        return ch ? [...ch.querySelectorAll('div > div')].filter(e => e.style.width === '36px' && e.style.backgroundImage).map(e => Math.round(-parseFloat(e.style.backgroundPosition.split(' ')[1]) / 54)) : []; });
      const okRow = ys.includes(ROWS[want]) && (!nm.includes('pony') || (ys.includes(ROWS.rp_1) && ys.includes(ROWS.sp_1))) && (!process.env.BACK || (ys.includes(ROWS['r' + CPXJ.bmap[+process.env.BACK] + '_1']) && ys.includes(ROWS['s' + CPXJ.bmap[+process.env.BACK] + '_1']))); console.log(nm, '의상 줄', want, okRow ? '✓' : '✗ (쓰는 줄 ' + ys.join(',') + ')'); if (!okRow) errs.push(nm + ': 의상 줄 ' + want + ' 없음'); }
    const me = () => p.evaluate(() => { // 주인공 = 36×54 층이 4개 이상 겹친 칸(인물 도트는 층 1개)
      const ch = [...document.querySelectorAll('.tr-ch')].find(c => [...c.querySelectorAll('div > div')].filter(e => e.style.width === '36px' && e.style.backgroundImage).length >= 4);
      if (!ch) return null; const q = ch.getBoundingClientRect(); return { x: q.left - 14, y: q.top - 40, width: q.width + 28, height: q.height + 44 }; });
    // 지도 주인공이 지금 그리는 칸 번호(모음판 가로 칸 = 방향×3 + 걸음 0·1·2) — 파일 이름만 믿지 않고 칸을 단언(12-06 Codex 지적)
    const frame = () => p.evaluate(() => { const ch = [...document.querySelectorAll('.tr-ch')].find(c => [...c.querySelectorAll('div > div')].filter(e => e.style.width === '36px' && e.style.backgroundImage).length >= 4);
      const e = ch && [...ch.querySelectorAll('div > div')].find(e => e.style.width === '36px' && e.style.backgroundImage); return e ? Math.round(-parseFloat(e.style.backgroundPosition.split(' ')[0]) / 36) : -1; });
    const DIRS = { down: 0, left: 3, right: 6, up: 9 };
    const OPP = { ArrowUp: 'ArrowDown', ArrowDown: 'ArrowUp', ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' };
    for (const [dir, key] of [['down', 'ArrowDown'], ['left', 'ArrowLeft'], ['right', 'ArrowRight'], ['up', 'ArrowUp']]) {
      const base = DIRS[dir];
      for (let tryN = 0; tryN < 2; tryN++) {   // 벽·인물에 막혀 걸음이 끊기면 반대쪽으로 1.2초 걸어 자리를 낸 뒤 한 번 더(체크인 뒤 자리 위·아래가 막힌 적 있음)
        if (tryN) { await p.keyboard.down(OPP[key]); await W(1200); await p.keyboard.up(OPP[key]); await W(500); }
        await p.keyboard.down(key); let all = true;
        for (const ph of [0, 2]) {   // 걷는 칸 0·2가 실제로 그려지는 순간을 기다렸다 찍는다(최대 3초)
          let got = -1; for (let k = 0; k < 60; k++) { const fr = await frame(); if (fr === base + ph) { got = fr; break; } await W(50); }
          const c = await me(); if (c) await p.screenshot({ path: `${out}/map_${nm}_${dir}_walk${ph ? 1 : 0}.png`, clip: c });
          if (got < 0) all = false;
        }
        if (all || tryN) { if (all) nWalk += 2; else errs.push(`${nm}: ${dir} 걸음 칸 ${base}·${base + 2} 중 안 나온 칸 있음`); break; }
        await p.keyboard.up(key); await W(300);
      }
      await p.keyboard.up(key); await W(900); const fi = await frame(); const c = await me(); if (c) await p.screenshot({ path: `${out}/map_${nm}_${dir}_idle.png`, clip: c });
      if (fi !== base + 1) errs.push(`${nm}: ${dir} 멈춘 뒤 칸 ${fi} (정지 칸 ${base + 1}이어야)`); else nIdle++;
    }
    await p.close();
  }
  console.log('걸음 칸 단언', nWalk, '· 정지 칸 단언', nIdle); console.log('오류', errs.length ? errs.slice(0, 5) : '없음'); await b.close();
})();
