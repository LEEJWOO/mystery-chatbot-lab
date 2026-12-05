// R2 주소 시험본에서 그림이 실제로 뜨는지(12-05): 체크인 → 화면의 <img>·배경 그림 + 주소표 전체를 브라우저로 받아 봄
const pp = require('puppeteer-core'), path = require('path');
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await pp.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 420, height: 860 }); const errs = [], bad = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('requestfailed', r => bad.push(r.url().slice(-40) + ' ' + (r.failure() || {}).errorText));
  p.on('response', r => { if (r.url().includes('r2.dev') && r.status() >= 400) bad.push(r.url().slice(-40) + ' ' + r.status()); });
  const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
  await p.goto('file://' + path.resolve(process.argv[2])); await W(2500);
  for (let i = 0; i < 3; i++) { await click('다음'); await W(200); }
  const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
  if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
  await click('체크인'); await W(6000);
  const shown = await p.evaluate(() => {
    const imgs = [...document.images].filter(i => i.src.includes('r2.dev'));
    const bgs = [...document.querySelectorAll('*')].map(e => getComputedStyle(e).backgroundImage).filter(s => s.includes('r2.dev'));
    return { img: imgs.length, imgOk: imgs.filter(i => i.complete && i.naturalWidth > 0).length, bg: bgs.length,
      res: performance.getEntriesByType('resource').filter(e => e.name.includes('r2.dev')).length };
  });
  const all = await p.evaluate(async () => {
    const urls = new Set(); JSON.stringify(TN_ASSETS).replace(/"((?:[a-z0-9_]+\/)*[0-9a-f]{12}\.webp)"/g, (m, n) => urls.add(TN_ASSETS.url + n));
    const res = await Promise.all([...urls].map(u => new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth > 0); i.onerror = () => ok(false); i.src = u; })));
    return { n: urls.size, ok: res.filter(Boolean).length };
  });
  await p.screenshot({ path: process.argv[3] + '/r2_map.png' });
  console.log('체크인 뒤 화면: <img>', shown.img, '개 중 뜸', shown.imgOk, '· 배경 그림', shown.bg, '곳 · R2에서 받은 파일', shown.res, '개');
  console.log('주소표 전체:', all.n, '개 중 브라우저가 받음', all.ok, '개');
  console.log('실패 요청', bad.length ? bad.slice(0, 5) : '없음', '· 페이지 오류', errs.length ? errs.slice(0, 3) : '없음');
  await b.close();
})();
