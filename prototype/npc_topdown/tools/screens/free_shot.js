// 화면 밖 일반 입력(f='1') 확인(12-07): 최신 상태 다리·시간 흐름·중단 조건·중복 방지·새로고침 뒤 대체.
//   node free_shot.js <오프라인 시험본.html>
// 순서: 체크인 → 첫 상태 코드 s0 기억 → 지도에서 걸어 시간을 흘림(화면만, 채팅엔 안 남음) → AI가 옛 s0를 옮긴 일반 입력 응답(t=1800)을 띄움
//   ① 시작 시각이 s0가 아니라 걸은 뒤의 최신 시각인지 ② 18:30 공지에서 멈추는지 ③ 같은 응답을 다시 띄워도 시간이 또 흐르지 않는지
//   ④ 메모리 다리를 비우면(새로고침 흉내) s0에서 이어지고 그렇게 알리는지 ⑤ t 없으면 글자 수 규칙(5~600초)인지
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
  const L = () => p.evaluate(() => ({ code: window.__TRM_LATEST.code, clock: window.__TRM_LATEST.clock }));
  const toast = () => p.evaluate(() => document.body.innerText.split('\n').find(l => l.includes('화면 밖')) || '');
  const hm = c => { const d = ((c % 86400) + 86400) % 86400; return String(Math.floor(d / 3600)).padStart(2, '0') + ':' + String(Math.floor(d % 3600 / 60)).padStart(2, '0'); };
  const s0 = await L(); ok('체크인 뒤 메모리 다리에 상태가 있음', !!s0.code, hm(s0.clock));
  for (const k of ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']) { await p.keyboard.down(k); await W(1500); await p.keyboard.up(k); await W(200); }
  const s1 = await L(); ok('지도에서 걸은 뒤 최신 시각이 늘어남(채팅엔 안 남음)', s1.clock > s0.clock, hm(s0.clock) + ' → ' + hm(s1.clock) + ' (' + (s1.clock - s0.clock) + '초)');
  const tag = (t, d) => `<Troemerei s='${s0.code}' f='1'${t !== '' ? ` t='${t}'` : ''} d='${d}' />`;
  await p.evaluate(tg => window.__mountTag(tg), tag('1800', '*메이벨과 이야기를 나누며 연회장 쪽으로 걸음을 옮긴다.')); await W(1200);
  const a = await L(), ta = await toast();
  ok('① 옛 s0가 아니라 최신 시각에서 이어짐', ta.includes(hm(s1.clock) + ' →'), ta);
  ok('② 30분을 요청해도 18:30(공지·연회장 소집)에서 멈추고 이유를 알림', a.clock <= 18.5 * 3600 && /· [^·]+$/.test(ta.replace(/ \(\d+분\)/, '')), hm(a.clock) + ' · ' + ta);
  await p.evaluate(tg => window.__mountTag(tg), tag('1800', '*메이벨과 이야기를 나누며 연회장 쪽으로 걸음을 옮긴다.')); await W(1000);
  const a2 = await L(); ok('③ 같은 응답을 다시 띄워도 시간이 또 흐르지 않음', a2.clock === a.clock, hm(a.clock) + ' / ' + hm(a2.clock));
  const keep = await L();
  await p.evaluate(() => { window.__TRM_LATEST.code = ''; window.__TRM_LATEST.clock = -1; window.__TRM_LATEST.rev = -1; });
  await p.evaluate(tg => window.__mountTag(tg), tag('600', '*로비를 천천히 둘러본다.')); await W(1000);
  const tb = await toast(); ok('④ 메모리 다리가 비면 s0에서 이어지고 그렇게 알림', tb.includes(hm(s0.clock) + ' →') && tb.includes('마지막으로 보낸 시점'), tb);
  // ④-2 「최신 상태로 맞추기」: 앞 카드의 최신 코드를 붙이면 그 상태에서 이번 행동 시간(600초)을 다시 계산
  const boxOn = await p.evaluate(() => [...document.querySelectorAll('button')].some(b => b.textContent.includes('최신 상태로 맞추기')));
  ok('④-2 최신 상태를 못 받으면 「최신 상태로 맞추기」 상자가 뜸', boxOn);
  await p.evaluate(c => { const ta = [...document.querySelectorAll('textarea')].find(x => (x.placeholder || '').includes('바로 앞 카드')); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(ta, c); ta.dispatchEvent(new Event('input', { bubbles: true })); }, keep.code);
  await W(200); await click('최신 상태로 맞추기'); await W(600);
  const sy = await L(), st = await p.evaluate(() => document.body.innerText.split('\n').find(l => l.includes('최신 상태로 맞췄습니다')) || '');
  ok('④-3 맞추면 최신 상태(' + hm(keep.clock) + ')에서 다시 계산', st.includes(hm(keep.clock) + ' →') && sy.clock >= keep.clock, st);
  await p.evaluate(tg => window.__mountTag(tg), tag('', '*창밖을 잠시 바라본다.')); await W(1000);
  const tc = await toast(); const m = /(\d\d):(\d\d) → (\d\d):(\d\d)/.exec(tc); const dsec = m ? ((+m[3] * 60 + +m[4]) - (+m[1] * 60 + +m[2])) * 60 : -1;
  ok('⑤ t가 없으면 글자 수 규칙(10분 이하)', m && dsec >= 0 && dsec <= 600, tc);
  ok('페이지 오류 없음', !errs.length, errs.slice(0, 2).join(' / '));
  console.log(fail ? `실패 ${fail}` : '모두 통과'); await b.close(); process.exit(fail ? 1 : 0);
})();
