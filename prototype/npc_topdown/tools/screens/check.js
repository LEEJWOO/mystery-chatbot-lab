// 화면 자동 점검 도구(1차, 2026-11-29). 오프라인 시험본 HTML을 실제로 조작해 보며 확인한다.
// 쓰는 법(README 준비 후): node check.js <Troemerei_ch1_Offline.html> [세계 JSON 경로]
//   - 체크인 4쪽 통과 → 디버그 끈 상태에서 시험용 버튼이 안 보이는지
//   - 손목 단말의 앱 8개를 열어 보기
//   - 디버그를 켜고 재판 K1의 모든 단계를 바로가기로 열어, 단계 종류별 본체가 그려지는지
//   - 엇갈린 증언·반론은 세계 데이터의 정답으로 실제로 쏴서 다음 단계/입력창으로 가는지, 고르기·전환은 눌러서 넘어가는지
//   - (2차) 면담표·팔찌 기록 대조·동선 재현·꿈 조각(결합형)·진상 결정·투표를 정답대로 실제로 풀어 다음 단계로 가는지
//   - (12-03) 1일 저녁 장면: 규칙 안내(D1A) 첫 단계가 열리는지, 첫 저녁(D1B) 자유 발언에 써서 「말하기」 → 보낼 메시지(TRM1 S·장면 코드·쓴 말·판정 l 요청·상태 코드)가 만들어지는지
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
  const b = await pp.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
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
  for (const app of ['기능', '지도', '수첩', '목격', '증거', '단서', '휴식', '설정']) {
    await click('≡'); await W(200); const o = await click(app); await W(250);
    ok('단말 앱 「' + app + '」', o && !!(await p.$('.tr-phone .tr-body')));
    await click('단말 내려놓기'); await W(150);
  }
  // 디버그 숨김
  await openSet();
  ok('디버그 끔: 시험용 버튼 숨김', !(await has('단계 바로가기')) && !(await has('관계 조절')));
  await p.evaluate(() => { const l = [...document.querySelectorAll('label')].find(l => l.textContent.includes('디버그 (숨은')); l.querySelector('input').click(); }); await W(250);
  ok('디버그 켬: 시험용 버튼 보임', await has('단계 바로가기'));
  await click('단말 내려놓기'); await W(150);
  // ---- 2차(2026-11-29): 면담표·기록 대조·동선·꿈 조각·진상·투표를 세계 데이터의 정답대로 실제로 풀어 다음 단계로 가는지 ----
  // 버튼은 화면에 보이는 글자로 찾는다(이름표는 페이지의 trNpc·trItem으로 만든다 — 화면과 같은 이름).
  const clickIn = (sel, text) => p.evaluate((sel, text) => { const x = [...document.querySelectorAll(sel)].find(b => b.textContent.trim() === text && !b.disabled); if (x) { x.click(); return true; } return false; }, sel, text);
  const next = async (n, wait) => { let nx = 0; for (let k = 0; k < wait / 250 && nx !== n + 1; k++) { await W(250); nx = await phase(); } return nx; };
  const SOLVE = {
    async table(ph, n) { const asks = []; ph.rows.forEach((r, ri) => r.forEach((c, ci) => { if (c.ask) asks.push(c.a); }));
      let miss = 0; for (let j = 0; j < asks.length; j++) {
        await p.evaluate(j => { const b = document.querySelectorAll('.tr-tbl-c.ask')[j]; if (b && !b.classList.contains('sel')) b.click(); }, j); await W(120);
        if (!(await clickIn('.tr-dsn-opts button', asks[j]))) miss++; await W(120); }
      const sub = await click('이 표로 정리한다'), nx = await next(n, 4000);
      return { pass: !miss && sub && nx === n + 1, note: '빈칸 ' + asks.length + '개 정답' + (miss ? '(보기 못 찾음 ' + miss + ')' : '') + ' → ' + nx + '단계' }; },
    async logs(ph, n) { const a = [].concat(ph.answer)[0], L = ph.logs[a];
      const hit = await p.evaluate((t, x) => { const b = [...document.querySelectorAll('.tr-log')].find(b => b.querySelector('.tr-log-t').textContent === t && b.querySelector('.tr-log-x').textContent === x); if (b) { b.click(); return true; } return false; }, L.t, L.text); await W(150);
      const sub = await click('이 기록과 어긋난다'), nx = await next(n, 4000);
      return { pass: hit && sub && nx === n + 1, note: L.t + ' 줄 → ' + nx + '단계' }; },
    async route(ph, n) {
      // 화면과 같은 판정(trNPC.walkable, 물때 무시)으로 시작 → 경유 → 도착(또는 그 옆) 최단 경로를 찾아 칸을 차례로 누른다
      const path = await p.evaluate(ph => { const N = typeof trNPC !== 'undefined' ? trNPC : TroemereiNPC, W2 = TN_WORLD, ok = (x, y) => N.walkable(W2, x, y);
        const bfs = (s, goal) => { const k = q => q[0] + ',' + q[1], prev = { [k(s)]: null }, Q = [s]; while (Q.length) { const c = Q.shift(); if (goal(c)) { const out = []; for (let q = c; q; q = prev[k(q)]) out.unshift(q); return out; }
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = [c[0] + dx, c[1] + dy]; if (prev[k(q)] === undefined && ok(...q)) { prev[k(q)] = c; Q.push(q); } } } return null; };
        let cur = ph.start, all = [ph.start];
        for (const v of ph.via || []) { const seg = bfs(cur, c => c[0] === v[0] && c[1] === v[1]); if (!seg) return null; all = all.concat(seg.slice(1)); cur = v; }
        const seg = bfs(cur, c => Math.abs(c[0] - ph.end[0]) + Math.abs(c[1] - ph.end[1]) <= (ok(...ph.end) ? 0 : 1)); return seg ? all.concat(seg.slice(1)) : null; }, ph);
      if (!path) return { pass: false, note: '경로를 찾지 못함' };
      for (const q of path.slice(1)) { await p.evaluate((ph, q) => { const M = TN_WORLD.map, pad = ph.pad === undefined ? 3 : ph.pad, ps = [ph.start, ph.end, ...(ph.via || [])];
          const bx0 = Math.max(0, Math.min(...ps.map(v => v[0])) - pad), by0 = Math.max(0, Math.min(...ps.map(v => v[1])) - pad), bx1 = Math.min(M.width - 1, Math.max(...ps.map(v => v[0])) + pad), by1 = Math.min(M.height - 1, Math.max(...ps.map(v => v[1])) + pad);
          const el = document.querySelector('.tr-mini'), r = el.getBoundingClientRect(), bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
          el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + (q[0] - bx0 + .5) / bw * r.width, clientY: r.top + (q[1] - by0 + .5) / bh * r.height })); }, ph, q); await W(60); }
      const cnt = await p.evaluate(() => { const m = [...document.querySelectorAll('.tr-mut')].map(e => /^(\d+)칸/.exec(e.textContent)).find(Boolean); return m ? +m[1] : -1; });
      const sub = await click('이 길이었다'), nx = await next(n, 4000);
      return { pass: cnt === path.length - 1 && sub && nx === n + 1, note: (path.length - 1) + '칸 그림(화면 ' + cnt + '칸) → ' + nx + '단계' }; },
    async dream(ph, n) { let miss = 0; const thumbs = { who: 0, face: 0, broken: 0 };
      for (let ri = 0; ri < ph.rounds.length; ri++) { const R = ph.rounds[ri];
        for (let j = 0; j < R.ask.length; j++) { const [sd, f] = R.ask[j], v = R[sd][f];
          const lab = await p.evaluate((f, v) => f === 'who' || f === 'to' ? (v ? trNpc(v).name : '아무도 없음') : f === 'obj' ? (v ? (trItem(v) || {}).name || v : '없음') : v, f, v);
          if (ph.form === 'mix') { await p.evaluate(j => { const r = document.querySelectorAll('.tr-dr-ctl .tr-dr-row')[j]; if (r && !r.classList.contains('open')) r.querySelector('b').click(); }, j); await W(120);
            if (!(await clickIn('.tr-dsn-opts button', lab))) miss++; await W(120); }
          else miss++; } // 'sentence'·기본형은 1장에서 안 씀 — 쓰게 되면 여기에 조작을 더한다
        // 작은 인물 그림(trThumb): 몸 위 얼굴은 표정 모음판에서 잘라 그린다(낱장 webp 없음, 11-30) — 얼굴 없음·깨진 그림 확인
        const fc = await p.evaluate(() => { const w = [...document.querySelectorAll('.tr-dr-who')].filter(e => e.querySelector('img'));
          return { who: w.length, face: w.filter(e => [...e.querySelectorAll('div')].some(d => /url\(/.test(d.style.backgroundImage) && d.offsetWidth > 4 && d.offsetHeight > 4)).length,
            broken: [...document.querySelectorAll('.tr-dr img')].filter(i => i.complete && !i.naturalWidth).length }; });
        thumbs.who += fc.who; thumbs.face += fc.face; thumbs.broken += fc.broken;
        if (ri === 0) await p.screenshot({ path: '/tmp/pt/check_dream_thumb.png', clip: { x: 0, y: 0, width: 420, height: 640 } });
        if (!(await click('이 흐름으로 이어 붙인다'))) miss++; await W(900); }
      const nx = await next(n, 4000), faceOk = thumbs.who > 0 && thumbs.face === thumbs.who && !thumbs.broken;
      return { pass: !miss && nx === n + 1 && faceOk, note: '조각 ' + ph.rounds.length + '개 정답' + (miss ? '(못 채움 ' + miss + ')' : '') + ' · 인물 얼굴 ' + thumbs.face + '/' + thumbs.who + (thumbs.broken ? ' 깨진 그림 ' + thumbs.broken : '') + ' → ' + nx + '단계' }; },
    async crystal(ph, n) { let miss = 0;
      for (let i = 0; i < ph.slots.length; i++) { await p.evaluate(i => document.querySelectorAll('.tr-crys .tr-face')[i].click(), i); await W(200);
        if (!(await clickIn('.tr-fancard', ph.slots[i].answer))) miss++; await W(150); }
      const sub = await click('진상을 굳힌다'), nx = await next(n, 5000);
      return { pass: !miss && sub && nx === n + 1, note: '다섯 면 정답 → ' + nx + '단계' }; },
    async vote(ph, n) { const name = await p.evaluate(id => trNpc(id).name, ph.answer);
      const hit = await p.evaluate(nm => { const b = [...document.querySelectorAll('.tr-vote')].find(b => b.querySelector('b').textContent.startsWith(nm)); if (b) { b.click(); return true; } return false; }, name); await W(150);
      const sub = await click('투표한다'), nx = await next(n, 16000);
      return { pass: hit && sub && nx === n + 1, note: name + '에게 투표 → ' + nx + '단계' }; },
  };
  // K1 단계별
  const go =async n => { await openSet(); await p.evaluate(n => { const g = document.querySelectorAll('.tr-grid.h'); g[g.length - 1].querySelectorAll('button')[n - 1].click(); }, n); await W(700); };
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
      await p.evaluate(si => { const s = document.querySelectorAll('.tr-nseg'); if (s[si]) s[si].click(); }, a.at[1]); await W(3600);   // 모순 1.4~1.5초 + 「반론!」 컷인 1.15초 뒤 다음 단계·입력창(12-06)
      if (ph.type === 'nonstop') { const nx = await phase(); pass = nx === n + 1; note += ' · 정답 명중 → ' + nx + '단계'; }
      else { const box = !!(await p.$('.tr-rbin textarea')); pass = box; note += ' · 정답 명중 → 입력창 ' + (box ? '열림' : '안 열림'); }
    } else if (pass && ph.type === 'choice' && !ph.free) {
      const k = ph.options.findIndex(o => o.ok); await p.evaluate(k => { const x = document.querySelectorAll('.tr-chs-opts button'); if (x[k]) x[k].click(); }, k); await W(1700);
      const nx = await phase(); pass = nx === n + 1; note += ' · 정답 → ' + nx + '단계';
    } else if (pass && ph.type === 'trans') {
      await p.evaluate(() => document.querySelector('.tr-trans').click()); await W(500); const nx = await phase(); pass = nx === n + 1; note += ' · 눌러서 → ' + nx + '단계';
    } else if (pass && SOLVE[ph.type]) {
      const r2 = await SOLVE[ph.type](ph, n); pass = r2.pass; note += ' · ' + r2.note;
    }
    if (!pass) await p.screenshot({ path: '/tmp/pt/check_k1_' + n + '.png', clip: { x: 0, y: 0, width: 420, height: 640 } });
    ok('K1 ' + n + '단계', pass, note + (body ? '' : ' · 본체(' + sel + ') 없음') + (at === n ? '' : ' · 열린 단계 ' + at));
    await click('중단'); await W(250);
  }
  // ---- 1일 저녁 장면(12-03, 옛 screen-tools/d1_shot.js): 디버그 단계 바로가기로 연다(단계 번호는 세계 데이터에서 찾음) ----
  const jump = async (title, n) => { await openSet(); const o = await p.evaluate((title, n) => { const t = [...document.querySelectorAll('.tr-mut')].find(d => d.textContent.trim() === '단계 바로가기 · ' + title); const b = t && t.nextElementSibling && t.nextElementSibling.querySelectorAll('button')[n - 1]; if (b) b.click(); return !!b; }, title, n); await W(1200); return o; };
  for (const code of ['D1A', 'D1B']) {
    const T = world.trials.find(t => t.code === code);
    if (!T) { ok('1일 장면 ' + code, false, '세계 데이터에 없음'); continue; }
    const si = T.phases.findIndex(ph => ph.type === 'speak'), n = si >= 0 ? si + 1 : 1, ph = T.phases[n - 1];
    const opened = await jump(T.title, n), at = await phase(), sel = ph.type === 'speak' ? '.tr-speak textarea' : BODY[ph.type];
    let pass = opened && at === n && !!(await p.$(sel)), note = T.title + ' ' + n + '단계 ' + ph.type;
    if (pass && ph.type === 'speak') {   // 자유 발언: 써서 「말하기」 → 보낼 메시지(TRM1 S · 장면 코드 · 쓴 말 · 거짓말 판정 l 요청)
      const said = '저는 능력이 없어요. 평범한 대학생이에요.';
      await p.type(sel, said); await W(200); await click('말하기'); await W(800);
      const txt = await p.evaluate(() => document.body.innerText);
      const m = /TRM1 S [^\n]*/.exec(txt), full = m && txt.slice(m.index, m.index + 3000);
      const good = !!m && full.includes('#재판' + code) && full.includes(said) && full.includes("l='") && /\ns=\S+/.test(full);
      pass = good; note += ' · 말하기 → ' + (m ? m[0].slice(0, 60) : '메시지 없음') + (good ? '' : ' · 메시지 내용 모자람');
    }
    if (!pass) await p.screenshot({ path: '/tmp/pt/check_' + code + '.png', clip: { x: 0, y: 0, width: 420, height: 640 } });
    ok('1일 장면 ' + code, pass, note + (at === n ? '' : ' · 열린 단계 ' + at));
    await click('중단'); await W(250);
  }
  ok('페이지 오류 없음', !errs.length, errs.slice(0, 3).join(' | '));
  const bad = results.filter(x => !x.pass);
  console.log('\n' + (results.length - bad.length) + '/' + results.length + ' 통과');
  await b.close(); process.exit(bad.length ? 1 : 0);
})();
