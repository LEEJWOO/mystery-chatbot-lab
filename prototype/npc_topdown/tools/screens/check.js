// 화면 자동 점검 도구(1차, 2026-11-29). 오프라인 시험본 HTML을 실제로 조작해 보며 확인한다.
// 쓰는 법(README 준비 후): node check.js <Troemerei_ch1_Offline.html> [세계 JSON 경로]
//   - 체크인 4쪽 통과 → 디버그 끈 상태에서 시험용 버튼이 안 보이는지
//   - 손목 단말의 앱 8개를 열어 보기
//   - 디버그를 켜고 재판 K1의 모든 단계를 바로가기로 열어, 단계 종류별 본체가 그려지는지
//   - 엇갈린 증언·반론은 세계 데이터의 정답으로 실제로 쏴서 다음 단계/입력창으로 가는지, 고르기·전환은 눌러서 넘어가는지
//   - 페이지 오류(스크립트 예외) 수집
// 실패가 하나라도 있으면 종료 코드 1. 결과 그림은 /tmp/pt/check_*.png.
const pp = require('puppeteer-core'), path = require('path'), fs = require('fs');
const W = ms => new Promise(r => setTimeout(r, ms));
const html = process.argv[2];
const worldPath = process.argv[3] || path.join(path.dirname(html), '..', 'src', 'world_ch1.json');
const world = JSON.parse(fs.readFileSync(worldPath, 'utf8'));
const K1 = world.trials.find(t => t.code === 'K1');
const itemName = id => (world.items.find(x => x.id === id) || {}).name || id;
const BODY = { talk: '.tr-tbox2', trans: '.tr-trans', nonstop: '.tr-ns-say', rebut: '.tr-ns-say', choice: '.tr-chs-opts', table: '.tr-tbl-grid', logs: '.tr-log-list', route: '.tr-mini', dream: '.tr-dr', crystal: '.tr-crys', vote: '.tr-votes' };
const results = []; const ok = (name, pass, note = '') => { results.push({ name, pass, note }); console.log((pass ? '✓ ' : '✗ ') + name + (note ? ' — ' + note : '')); };
(async () => {
  const b = await pp.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 420, height: 860 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && !b.disabled); if (x) { x.click(); return true; } return false; }, t);
  const has = t => p.evaluate(t => document.body.innerText.includes(t), t);
  const phase = () => p.evaluate(() => { const t = document.querySelector('.tr-thead .tr-mut'); const m = t && /(\d+)\/(\d+)/.exec(t.innerText); return m ? +m[1] : 0; });
  const openSet = async () => { await click('≡'); await W(250); await click('설정'); await W(250); };
  await p.goto('file://' + path.resolve(html)); await W(1500);
  // 체크인
  for (let i = 0; i < 3; i++) { await click('다음'); await W(200); }
  const r = await p.evaluate(() => { const e = document.querySelector('.ck-sigpad'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top]; });
  if (r) { await p.mouse.move(r[0] + 10, r[1] + 30); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(r[0] + 10 + i * 8, r[1] + 20 + i % 3 * 8); await p.mouse.up(); }
  await click('체크인'); await W(3300);
  ok('체크인 → 탐색 화면', !!(await p.$('.tr-map')));
  // 단말 앱
  for (const app of ['팔찌', '지도', '수첩', '목격', '증거', '단서', '휴식', '설정']) {
    await click('≡'); await W(200); const o = await click(app); await W(250);
    ok('단말 앱 「' + app + '」', o && !!(await p.$('.tr-phone .tr-body')));
    await click('단말 내려놓기'); await W(150);
  }
  // 디버그 숨김
  await openSet();
  ok('디버그 끔: 시험용 버튼 숨김', !(await has('재판 시제품')) && !(await has('관계 조절')));
  await p.evaluate(() => { const l = [...document.querySelectorAll('label')].find(l => l.textContent.includes('디버그 (숨은')); l.querySelector('input').click(); }); await W(250);
  ok('디버그 켬: 시험용 버튼 보임', await has('재판 시제품'));
  await click('단말 내려놓기'); await W(150);
  // K1 단계별
  const go = async n => { await openSet(); await p.evaluate(n => { const g = document.querySelectorAll('.tr-grid.h'); g[g.length - 1].querySelectorAll('button')[n - 1].click(); }, n); await W(700); };
  for (let i = 0; i < K1.phases.length; i++) {
    const ph = K1.phases[i], n = i + 1, sel = BODY[ph.type];
    await go(n);
    const at = await phase(), body = sel ? !!(await p.$(sel)) : true;
    let note = ph.type, pass = at === n && body;
    if (pass && (ph.type === 'nonstop' || ph.type === 'rebut') && (ph.answers || []).length) {
      const a = ph.answers[0], ev = itemName([].concat(a.ev)[0]);
      await p.evaluate(t => { const x = [...document.querySelectorAll('.tr-ns-mag .tr-blade')].find(b => b.textContent.includes(t)); if (x) x.click(); }, ev); await W(150);
      await p.evaluate(li => { const d = document.querySelectorAll('.tr-ns-dots i'); if (d[li]) d[li].click(); }, a.at[0]);
      let segs = 0; for (let k = 0; k < 40 && segs <= a.at[1]; k++) { await W(200); segs = await p.evaluate(() => document.querySelectorAll('.tr-nseg').length); }
      await p.evaluate(si => { const s = document.querySelectorAll('.tr-nseg'); if (s[si]) s[si].click(); }, a.at[1]); await W(2300);
      if (ph.type === 'nonstop') { const nx = await phase(); pass = nx === n + 1; note += ' · 정답 명중 → ' + nx + '단계'; }
      else { const box = !!(await p.$('.tr-rbin textarea')); pass = box; note += ' · 정답 명중 → 입력창 ' + (box ? '열림' : '안 열림'); }
    } else if (pass && ph.type === 'choice' && !ph.free) {
      const k = ph.options.findIndex(o => o.ok); await p.evaluate(k => { const x = document.querySelectorAll('.tr-chs-opts button'); if (x[k]) x[k].click(); }, k); await W(1700);
      const nx = await phase(); pass = nx === n + 1; note += ' · 정답 → ' + nx + '단계';
    } else if (pass && ph.type === 'trans') {
      await p.evaluate(() => document.querySelector('.tr-trans').click()); await W(500); const nx = await phase(); pass = nx === n + 1; note += ' · 눌러서 → ' + nx + '단계';
    }
    if (!pass) await p.screenshot({ path: '/tmp/pt/check_k1_' + n + '.png', clip: { x: 0, y: 0, width: 420, height: 640 } });
    ok('K1 ' + n + '단계', pass, note + (body ? '' : ' · 본체(' + sel + ') 없음') + (at === n ? '' : ' · 열린 단계 ' + at));
    await click('중단'); await W(250);
  }
  ok('페이지 오류 없음', !errs.length, errs.slice(0, 3).join(' | '));
  const bad = results.filter(x => !x.pass);
  console.log('\n' + (results.length - bad.length) + '/' + results.length + ' 통과');
  await b.close(); process.exit(bad.length ? 1 : 0);
})();
