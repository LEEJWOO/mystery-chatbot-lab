// 장 전환 시험 확인(12-07): 1장 단말 설정(디버그)의 「장 전환 시험」이 TRMX 메시지와 1장 상태 코드를 보내고,
// 그 코드를 그대로 받은 1장 응답(TrBridge가 돌려준 TRM1 P의 응답 흉내)이 관계 원점수·시각·위치를 이어 가는지, 수첩에 원점수가 보이는지 본다.
//   node switch_shot.js <오프라인 시험본.html>
const pp = require('puppeteer-core'), path = require('path');
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await pp.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] }); const p = await b.newPage(); await p.setViewport({ width: 420, height: 860 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); let fail = 0; const ok = (n, c, x) => { console.log((c ? '✓ ' : '✗ ') + n + (x ? ' — ' + x : '')); if (!c) fail++; };
  const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
  await p.goto('file://' + path.resolve(process.argv[2])); await W(1500);
  for (let i = 0; i < 3; i++) { await click('다음'); await W(200); }
  const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
  if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
  await click('체크인'); await W(3500);
  // 관계를 조금 바꿔 둔다(디버그 관계 조절 +10) — 원점수가 넘어가는지 보려고
  await click('≡'); await W(200); await click('설정'); await W(250);
  await p.evaluate(() => { const l = [...document.querySelectorAll('label')].find(l => l.textContent.includes('디버그 (숨은')); l.querySelector('input').click(); }); await W(250);
  await p.evaluate(() => { const box = document.querySelector('.tr-relbox.one'); const plus = box && [...box.querySelectorAll('button')].find(b => b.textContent.includes('＋')); if (plus) plus.click(); }); await W(200);
  const nums = await p.evaluate(() => [...document.querySelectorAll('.tr-relnum')].slice(0, 2).map(e => e.textContent));
  ok('수첩·관계 칸에 원점수(0~100) 숫자 표시', nums.length === 2 && nums.every(n => /^\d+$/.test(n)), nums.join(','));
  await click('장 전환 시험'); await W(400);
  const sent = await p.evaluate(() => window.__lastSent || '');
  ok('「장 전환 시험」이 TRMX 메시지와 상태 코드를 보냄', /^TRMX ch=2 \| /.test(sent) && /\ns=\S+$/.test(sent), sent.split('\n')[0]);
  const code = (sent.match(/\ns=(\S+)$/) || [])[1] || '';
  const before = await p.evaluate(() => ({ clock: window.__TRM_LATEST.clock }));
  // TrBridge가 돌려준 TRM1 P에 AI가 같은 s로 답한 것을 흉내 낸다(같은 페이지 메모리 다리는 비워 「새 화면」처럼)
  await p.evaluate(() => { window.__TRM_LATEST.code = ''; window.__TRM_LATEST.clock = -1; window.__TRM_LATEST.rev = -1; });
  await p.evaluate(c => window.__mountTag(`<Troemerei s='${c}' d='*낯선 곳에서 돌아와 로비에 선다.' />`), code); await W(1200);
  // 돌아온 카드는 대사를 보여 주는 중이라 단말 대신 상태 자체를 본다: 그 카드가 메모리 다리에 적은 최신 상태와 보낸 코드를 풀어 비교
  const cmp = await p.evaluate(c => { const CD = typeof trCodec !== "undefined" ? trCodec : TroemereiCodec, a = CD.unpack(TN_WORLD, c), z = CD.unpack(TN_WORLD, window.__TRM_LATEST.code);
    return { relA: JSON.stringify(a.player.rel), relZ: JSON.stringify(z.player.rel), pos: [a.player.x, a.player.y, z.player.x, z.player.y], day: [a.day, z.day], clock: [a.clock, z.clock] }; }, code);
  ok('돌아온 1장이 같은 상태에서 이어짐: 관계 원점수 그대로', cmp.relA === cmp.relZ, cmp.relZ.slice(0, 80));
  ok('위치 그대로·같은 날', cmp.pos[0] === cmp.pos[2] && cmp.pos[1] === cmp.pos[3] && cmp.day[0] === cmp.day[1], cmp.pos.join(','));
  ok('시각은 대화 시간만큼만 흐름(10분 이하)', cmp.clock[1] >= cmp.clock[0] && cmp.clock[1] - cmp.clock[0] <= 600, (cmp.clock[1] - cmp.clock[0]) + '초');
  ok('페이지 오류 없음', !errs.length, errs.slice(0, 2).join(' / '));
  console.log(fail ? `실패 ${fail}` : '모두 통과'); await b.close(); process.exit(fail ? 1 : 0);
})();
