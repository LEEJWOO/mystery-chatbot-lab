// node test/test.cjs — 엔진·압축 코덱·대사 해석 회귀 테스트
const assert = require('node:assert/strict');
const E = require('../src/engine.js'), C = require('../src/codec.js'), T = require('../src/dialogue.js');
// 엔진 회귀 시험은 1장 세계의 메모리 사본(test/lab.cjs)으로 한다(12-02 — 옛 체험판 고정 세계 대신). 1장에 아직 없는 기능(만남·연쇄·장면·갈래 등)만 사본에 시험용으로 덧붙임.
const { lab, ALL, A, B, C: CC, D, LM, deep } = require('./lab.cjs');
// 기본 사본은 사건(C1) 없이 — 사건 집합은 「사건 연결」 테스트에서만 켠다(동업자 12-02: 테스트마다 필요한 기능만). 집합 때 11명이 한 곳에 몰리면 계산이 매우 느려지는 엔진 문제(STATUS 기록)도 다른 테스트에 번지지 않게.
const W = lab(ALL.filter(f => f !== 'case'));
const W1 = require('../src/world_ch1.json');   // 정본 1장 세계(실제 사건·기억 확인용 — 사본은 클라라 등 4명의 일정을 바꿈)
let pass = 0; const tests = [];
// 성능 경고(실패 아님): 끝에 모아 보여 주고 test/perf_log.txt(git 제외)에 측정값을 덧붙인다
const perfWarns = [];
const perfWarn = msg => {
  perfWarns.push(msg);
  try { require('node:fs').appendFileSync(require('node:path').join(__dirname, 'perf_log.txt'), new Date().toISOString() + ' ' + msg + '\n'); } catch (e) { perfWarns.push('(측정값 기록 실패)'); }
};
// 12-07 사용자 승인: 성능 측정과 기능 검사를 나눈다. soft(기준)를 넘으면 경고 + 측정값 기록(배터리 전원 등 환경 탓일 수 있음),
// hard(실제 플레이가 멈출 수준)를 넘으면 언제나 실패. 엄격 벤치마크는 선택: PERF_STRICT=1 이면 soft 초과도 실패.
const perfCheck = (label, ms, soft, hard) => {
  assert.ok(ms < hard, label + ' ' + ms + 'ms — ' + hard / 1000 + '초 초과(멈춤 수준)');
  if (ms < soft) return;
  if (process.env.PERF_STRICT) assert.fail(label + ' ' + ms + 'ms (PERF_STRICT 기준 ' + soft / 1000 + '초)');
  perfWarn(label + ' ' + ms + 'ms — 기준 ' + soft / 1000 + '초 초과(배터리 전원이면 흔함, 엄격 측정은 PERF_STRICT=1)');
};
const test = (name, fn) => tests.push([name, fn]);
const pk = s => C.pack(W, s);
const npcOf = (s, id) => s.npcs.find(n => n.id === id);
const idx = id => W.npcs.findIndex(n => n.id === id);
const lmk = id => W.map.landmarks.find(l => l.id === id);
// (x, y)에서 가장 가까운 걸을 수 있는 칸
const spot = (x, y) => { for (let r = 0; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (E.walkable(W, x + dx, y + dy)) return { x: x + dx, y: y + dy }; throw new Error('칸 없음'); };
const nextTo = (s, id) => { const n = npcOf(s, id); for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) if (E.walkable(W, n.x + dx, n.y + dy) && !s.npcs.some(v => v.x === n.x + dx && v.y === n.y + dy)) { s.player.x = n.x + dx; s.player.y = n.y + dy; s.player.route = []; return s; } throw new Error('옆 칸 없음'); };
const P0 = { x: W.player.x, y: W.player.y };
// 절대 시각 t까지 진행(advance는 한 번에 최대 7,200초)
// 장면(1일 저녁 등, 시간이 멈춤)이 열리면 자동으로 넘김: 대사 단계는 다음으로, 자유 발언은 판정 0
const skipScene = (w, s) => { while (s.trial && w.trials[s.trial.i].scene) { const ph = w.trials[s.trial.i].phases[s.trial.phase]; s = ph && ph.type === 'speak' ? E.applySpeak(w, s, '0').state : E.trialStep(w, s, 'NEXT'); } return s; };
const goTo = (w, s, t) => { while (s.clock < t) s = skipScene(w, E.advance(w, s, Math.min(7200, t - s.clock))); return s; };
const LOBBY_FAR = spot(lmk(LM.fountain).x, lmk(LM.fountain).y + 1);      // 로비 정문 앞(같은 층, 링크 없음)
const KITCHEN = spot(lmk(LM.desk).x - 2, lmk(LM.desk).y + 2);             // 만남 장소 근처(연회장 탁자 — 이름은 옛 주방 배치에서 남음)
const UPSTAIRS = spot(lmk(LM.arch).x - 3, lmk(LM.arch).y + 2);           // 2층 리넨실(계단을 지나는 길)

test('개입 없음: 5분 안에 만남 발생, 이후 리넨실 전달 완료', () => {
  let s = E.createWorld(W); s = E.advance(W, s, 300);
  assert.equal(s.flags.meeting_occurred, true);
  s = E.advance(W, s, 600); assert.equal(s.flags.delivery_done, true);
});
test('사전 개입: 동행하면 만남이 무산되고 이후에도 발생하지 않음', () => {
  let s = E.createWorld(W); s = E.dispatch(W, s, { type: 'ACCOMPANY', npcId: A });
  assert.equal(s.flags.meeting_prevented, true);
  s = E.advance(W, s, 300); assert.equal(s.flags.meeting_occurred, false);
  const before = { ...s.player };
  s = E.dispatch(W, s, { type: 'MOVE_TO', x: LOBBY_FAR.x, y: LOBBY_FAR.y }); s = E.advance(W, s, 20);
  const c = npcOf(s, A);
  assert.notDeepEqual({ x: s.player.x, y: s.player.y }, { x: before.x, y: before.y });
  assert.equal(Math.abs(c.x - s.player.x) + Math.abs(c.y - s.player.y), 1, '동행자가 바로 뒤를 따라와야 함');
});
test('결정성: 같은 행동이면 같은 상태 코드', () => {
  const run = () => { let s = E.createWorld(W); s = E.dispatch(W, s, { type: 'MOVE_TO', x: UPSTAIRS.x, y: UPSTAIRS.y }); s = E.advance(W, s, 777); return pk(s); };
  assert.equal(run(), run());
});
test('코덱 왕복: 여러 시점에서 복원 후 같은 코드, 이어서 진행해도 같은 결과(계단을 지나는 이동 포함)', () => {
  let max = 0;
  for (const dest of [LOBBY_FAR, UPSTAIRS]) {
    let s = E.createWorld(W);
    s = E.dispatch(W, s, { type: 'MOVE_TO', x: dest.x, y: dest.y });
    for (let i = 0; i < 60; i++) {
      s = E.advance(W, s, 7 + (i % 13) * 9);
      const code = pk(s); max = Math.max(max, code.length);
      const back = C.unpack(W, code);
      assert.equal(pk(back), code);
      assert.equal(pk(E.advance(W, back, 120)), pk(E.advance(W, s, 120)), '복원 상태와 원래 상태의 진행 결과가 달라짐(' + dest.x + ',' + dest.y + ' ' + i + ')');
    }
  }
  assert.ok(max < 640, '상태 코드가 너무 김: ' + max);   // 1장(인물 11명·지도 55×149) 실측 + 여유. 체험판(6명) 기준 260자는 1장에 맞지 않음
  console.log('   상태 코드 최대 길이', max, '자');
});
test('손상 검출: 한 글자 바뀌면 체크섬 오류, 다른 맵이면 거부', () => {
  const code = pk(E.advance(W, E.createWorld(W), 90));
  const i = Math.floor(code.length / 2), bad = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
  assert.throws(() => C.unpack(W, bad), /손상|잘렸|알 수 없는|오류/);
  const other = deep(W); other.map.id = 'other';
  assert.throws(() => C.unpack(other, code), /세계 데이터/);
  assert.throws(() => C.unpack(W, code + '\''), /허용되지 않은/);
});
test('대화 요청: 인접해야 하고, 응답 시간 반영은 다시 마운트해도 동일', () => {
  let s = E.createWorld(W);
  const far = E.dispatch(W, s, { type: 'TALK_REQUEST', npcId: B });
  assert.equal(far.pend, null);
  s = E.dispatch(W, s, { type: 'TALK_REQUEST', npcId: A });
  assert.equal(s.pend, A);
  const code = pk(s);
  const a = E.applyTalk(W, C.unpack(W, code), 45), b = E.applyTalk(W, C.unpack(W, code), 45);
  assert.equal(pk(a), pk(b)); assert.equal(a.clock, s.clock + 45); assert.equal(a.pend, null);
});
test('대화 중에는 상대가 멈추고, 그 사이 다른 인물은 계속 움직임', () => {
  let s = E.dispatch(W, E.createWorld(W), { type: 'TALK_REQUEST', npcId: A });
  const before = s.npcs.map(n => n.x + ',' + n.y);
  const after = E.applyTalk(W, s, 60);
  const comp = npcOf(after, A);
  assert.equal(comp.x + ',' + comp.y, before[idx(A)], '대화 상대는 대화 시간 동안 제자리');
  assert.ok(after.npcs.some((n, i) => n.id !== A && n.x + ',' + n.y !== before[i]), '다른 NPC는 움직여야 함');
});
test('대화 상대가 아니어도 자유 행동 응답 시간은 반영', () => {
  const s = E.createWorld(W), a = E.applyTalk(W, s, 120);
  assert.equal(a.clock, s.clock + 120);
  assert.equal(E.applyTalk(W, s, 99999).clock, s.clock + 900, '최대 900초 제한');
});
test('대사 해석: 이름·표정·서술 구분, 숫자 시각은 화자로 오인하지 않음', () => {
  const l = T.parse('유태윤(긴장):……대장까지 확인하셨군요.|*그는 안경을 밀어 올렸다.|김민서:9시 7분이었어요!|09:07에 종이 울렸다.');
  assert.equal(l.length, 4);
  assert.deepEqual([l[0].speaker, l[0].expression, l[0].narration], ['유태윤', '긴장', false]);
  assert.equal(l[1].narration, true); assert.equal(l[2].text, '9시 7분이었어요!'); assert.equal(l[3].narration, true);
});
test('끼어들기: 내 말은 전부, 상대 대사는 읽은 위치까지만 시간 반영', () => {
  const l = T.parse('가:1234567890|나:1234567890');
  assert.equal(T.partialSeconds(l, 0, 0, 500), Math.ceil(500 / 6) + 4, '응답을 0자 보고 끊어도 내 말 시간은 남음');
  assert.equal(T.partialSeconds(l, 1, 10, 10), Math.ceil(30 / 6) + 4);
  assert.equal(T.partialSeconds(l, 0, 0, 0), 5, '최소 5초');
});
test('긴 대사: 3줄(54칸)을 넘으면 같은 화자의 여러 페이지로 나눔, 글자 수는 그대로', () => {
  const long = '가'.repeat(30) + ' ' + '나'.repeat(40) + '. ' + '다'.repeat(50);
  const l = T.paginate(T.parse('유리(놀람):' + long + '|*짧은 서술'));
  assert.ok(l.length >= 4, '페이지가 나뉘어야 함');
  assert.ok(l.slice(0, -1).every(x => x.speaker === '유리' && x.expression === '놀람'));
  assert.equal(l.slice(0, -1).map(x => x.text).join('').replace(/\s/g, ''), long.replace(/\s/g, ''));
  assert.ok(l.every(x => Array.from(x.text).length <= 54));
  assert.equal(T.paginate(T.parse('a:' + 'x'.repeat(90))).length, 1, '반각 90자는 한 페이지(0.55칸)');
});
test('인계 메시지 형식: 한 줄 머리말 + 입력 + 상태 코드', () => {
  const msg = T.handoff({ kind: 'I', target: '유리', cut: '2/3:15', where: '정원', time: '09:01', ctx: ['유리 상태: 한가함', ''], text: '잠깐만요', code: 'AbC' });
  assert.equal(msg, 'TRM1 I 유리 cut=2/3:15 | 09:01 정원\n유리 상태: 한가함\n잠깐만요\ns=AbC');
});
test('매 턴 저장해도 사건 결과는 연속 진행과 같음(1장 진열장 전지를 가져가는 사건이 실제로 일어나는 구간)', () => {
  // 1일 23:45부터 45초×20 = 15분: 23:55쯤 저스틴이 진열장 전지를 가져가 spares_taken가 이 구간 안에서 켜진다(12-03 1일 저녁 장면이 20:30에 끝나 전 23:45 → 23:55)
  const p1 = x => C.pack(W1, x);
  let a = goTo(W1, E.createWorld(W1), 23 * 3600 + 45 * 60);
  const before = a.flags.spares_taken; let b = C.unpack(W1, p1(a));
  for (let i = 0; i < 20; i++) { a = E.advance(W1, a, 45); b = C.unpack(W1, p1(E.advance(W1, b, 45))); }
  assert.notEqual(!!before, !!a.flags.spares_taken, '구간 안에서 사건 플래그가 실제로 바뀌어야 함(전제)');
  assert.deepEqual(b.flags, a.flags); assert.equal(p1(a), p1(b));
});
test('단일 JSX 산출물에 import/export/fetch/localStorage 없음', () => {
  const fs = require('node:fs'), src = fs.readFileSync(__dirname + '/../dist/Troemerei_ch1.jsx', 'utf8');
  for (const bad of [/^\s*import\s/m, /^\s*export\s/m, /\bfetch\(/, /localStorage/, /\bmodule\.exports/]) assert.ok(!bad.test(src), '금지 패턴: ' + bad);
  assert.ok(/function Troemerei\(/.test(src));
});

test('세계 지문: 일정 정의가 바뀌면 옛 상태 코드를 거부(조용히 다른 행동으로 읽지 않음)', () => {
  let s = E.advance(W, E.createWorld(W), 400);
  const code = pk(s);
  const changed = deep(W);
  changed.npcs[3].agenda.unshift({ id: 'new_task', kind: 'visit', landmark: LM.garden, from: '18:00', until: '23:00', durationSeconds: 30, priority: 10, weight: 1 });
  assert.throws(() => C.unpack(changed, code), /세계 데이터/);
  const renamed = deep(W); renamed.facts[0].id = 'tell_other';
  assert.throws(() => C.unpack(renamed, code), /세계 데이터/);
});
test('날짜 넘김: 자정이 지나면 날짜가 늘고, 다음 날 09시 이후 일정이 다시 진행됨', () => {
  let s = E.createWorld(W);
  const target = 86400 + 9 * 3600 + 1800; while (s.clock < target) s = E.advance(W, s, Math.min(7200, target - s.clock));
  assert.equal(s.day, 2);
  assert.equal(E.clock(s.clock).slice(0, 2), '09');
  assert.ok(s.npcs.some(n => n.intent || n.mode === 'busy'), '둘째 날 아침에 일정을 고른 NPC가 있어야 함');
  s = E.advance(W, s, 1800);
  assert.ok(s.npcs.some(n => n.lastCompleted && Object.values(n.lastCompleted).some(t => t > 86400 + 9 * 3600)), '둘째 날 완료한 행동이 있어야 함');
});
test('연기(postpone): 동행을 끝내면 미뤘던 만남을 다시 진행 / 취소(cancel)는 다시 안 함', () => {
  const P = deep(W); P.npcs[idx(A)].agenda[0].onAccompany = 'postpone';
  let a = E.dispatch(P, E.createWorld(P), { type: 'ACCOMPANY', npcId: A });
  a = E.advance(P, a, 30); a = E.dispatch(P, a, { type: 'RELEASE', npcId: A }); a = E.advance(P, a, 600);
  assert.equal(a.flags.meeting_occurred, true);
  let b = E.dispatch(W, E.createWorld(W), { type: 'ACCOMPANY', npcId: A });
  b = E.advance(W, b, 30); b = E.dispatch(W, b, { type: 'RELEASE', npcId: A }); b = E.advance(W, b, 600);
  assert.equal(b.flags.meeting_occurred, false);
});
test('인물 기억: 당사자는 직접, 근처 사람은 목격으로 알고, 먼 사람은 모름(1장 실제 기억 2일 08:30 포함)', () => {
  let s = E.createWorld(W); s.player.x = KITCHEN.x; s.player.y = KITCHEN.y;
  s = E.advance(W, s, 400);
  const mem = (st, id) => npcOf(st, id).mem.map(m => m[0] + ':' + m[1]);
  assert.ok(mem(s, A).includes('lab_met:0')); assert.ok(mem(s, B).includes('lab_met:0'));
  assert.ok(s.player.mem.some(m => m[0] === 'lab_met' && m[1] === 1), '근처(연회장)에 있던 플레이어는 목격');
  const far = E.advance(W, E.createWorld(W), 400);
  assert.ok(!far.player.mem.some(m => m[0] === 'lab_met'), '로비에 있던 플레이어는 모름');
  const acc = E.dispatch(W, E.createWorld(W), { type: 'ACCOMPANY', npcId: A });
  assert.ok(npcOf(acc, A).mem.some(m => m[0] === 'lab_missed'), '취소된 만남은 당사자 기억(중단 기억)');
  // 1장 정본: 2일 08:30 로비 tell_clara — 클라라는 직접, 다른 방(객실)에 있던 플레이어는 모름
  const r0 = E.createWorld(W1), room = W1.map.areas.find(a => a.name === '객실 201');   // 로비 면담을 못 보는 곳(일정상 아무도 안 쓰는 객실)
  for (let y = room.y0; y <= room.y1 && r0.player.x === W1.player.x; y++) for (let x = room.x0; x <= room.x1; x++) if (E.walkable(W1, x, y)) { r0.player.x = x; r0.player.y = y; break; }
  let r = goTo(W1, r0, 86400 + 9 * 3600);   // 08:30~08:55 면담이 끝난 뒤
  assert.ok(npcOf(r, 'clara').mem.some(m => m[0] === 'tell_clara' && m[1] === 0), '클라라는 tell_clara를 직접 겪음');
  assert.ok(!r.player.mem.some(m => m[0] === 'tell_clara'), '로비에 없던 플레이어는 모름');
});
test('대화 시간은 글자 수로 계산하고, 대기 정보(종류·글자 수)는 코드에 보존', () => {
  assert.equal(E.talkSeconds(60, 120), 34); assert.equal(E.talkSeconds(0, 0), 5);
  let s = E.dispatch(W, E.createWorld(W), { type: 'TALK_REQUEST', npcId: A, kind: 'T', chars: 42 });
  const back = C.unpack(W, pk(s));
  assert.equal(back.pk, 'T'); assert.equal(back.pc, 42); assert.equal(back.pend, A);
  assert.deepEqual(back.player.seen, s.player.seen);
});

test('빠른 계산: 다음 사건 시각으로 건너뛰어도 1초씩 계산한 결과와 완전히 같음', () => {
  const strip = s => JSON.stringify({ ...s, logs: s.logs.map(l => [l.time, l.text]) });
  const scenarios = [
    s => s,
    s => E.dispatch(W, s, { type: 'ACCOMPANY', npcId: A }),
    s => E.dispatch(W, s, { type: 'MOVE_TO', x: LOBBY_FAR.x, y: LOBBY_FAR.y }),
    s => E.dispatch(W, s, { type: 'MOVE_TO', x: UPSTAIRS.x, y: UPSTAIRS.y }),
    s => { s.player.x = KITCHEN.x; s.player.y = KITCHEN.y; return s; },
  ];
  for (const [i, prep] of scenarios.entries()) {
    let a = prep(E.createWorld(W)), b = prep(E.createWorld(W));
    for (const step of [1, 7, 33, 120, 600, 1800, 7200, 7200, 7200]) {
      a = E.advance(W, a, step); b = E.advanceSlow(W, b, step);
      assert.equal(strip(a), strip(b), '시나리오 ' + i + ' 시각 ' + E.clock(b.clock) + '에서 달라짐');
    }
  }
});
test('빠른 계산: 하루를 건너뛰어도 1.5초 안에 끝남(정본 1장 세계)', () => {
  // 12-02: 체험판(6명·30×18) 기준 1초를 1장(11명·55×149)으로 옮김. 이 PC 실측 약 1.0초(길찾기 개선 뒤, 개선 전 약 2.0초) → 1.5초
  // 전체 실행 안에서는 앞 테스트 영향으로 시간이 들쭉날쭉해 두 번 재서 짧은 쪽(12-02)
  const once = () => { let s = E.createWorld(W1); const t0 = Date.now(); s = goTo(W1, s, s.clock + 86400); return Date.now() - t0; };   // 12-03: 1일 저녁 장면은 자동으로 넘김
  const ms = Math.min(once(), once());
  // 12-07 사용자 승인: 성능 측정과 기능 검사를 나눈다. 기본은 1.5초를 넘어도 경고 + 측정값 기록(배터리 전원 등 환경 탓으로 느려질 수 있음).
  // 엄격 벤치마크는 선택: PERF_STRICT=1 이면 1.5초 초과를 실패로. 10초를 넘으면(실제 플레이가 멈출 수준) 언제나 실패.
  console.log('   하루(86,400초) 계산', ms, 'ms');
  perfCheck('하루 계산', ms, 1500, 10000);
});
test('사건 코드: 조건이 맞을 때만 인정(대상 인물·대화 종류), 두 번은 기록 안 함', () => {
  let s = E.dispatch(W, E.createWorld(W), { type: 'TALK_REQUEST', npcId: A, kind: 'T', chars: 5 });
  const ok = E.applyEvent(W, s, 'TRUE'); assert.equal(ok.accepted, true); assert.equal(ok.state.flags.true_route, true);
  assert.equal(E.applyEvent(W, ok.state, 'TRUE').accepted, false);
  let far = nextTo(E.createWorld(W), D);
  far = E.dispatch(W, far, { type: 'TALK_REQUEST', npcId: D, kind: 'T', chars: 5 }); assert.equal(far.pend, D, '전제: 메이벨과 대화 중');
  const wrongNpc = E.applyEvent(W, far, 'TRUE'); assert.equal(wrongNpc.accepted, false);
  assert.equal(E.applyEvent(W, s, 'HACK').accepted, false);
  assert.equal(E.applyEvent(W, s, '').accepted, false);
});
test('로어북 표식: 장 표식은 항상, 시간대·갈래, 진엔딩 표식은 플래그가 있을 때만', () => {
  const s = E.createWorld(W);
  assert.deepEqual(E.markers(W, s), ['#장1', '#1일저녁A']);
  s.flags.true_route = true; assert.deepEqual(E.markers(W, s), ['#장1', '#1일저녁A', '#진루트']);
  s.flags.meeting_prevented = true; assert.equal(E.markers(W, s)[1], '#1일저녁B', '조건이 맞으면 갈래 B');
  const night = { ...E.clone(s), clock: 86400 + 2 * 3600 }; assert.equal(E.markers(W, night)[1], '#1일밤B', '새벽은 전날 밤');
  const morn = { ...E.clone(E.createWorld(W)), clock: 86400 + 9 * 3600, day: 2 }; assert.equal(E.markers(W, morn)[1], '#2일아침A');
  assert.equal(T.handoff({ kind: 'T', target: '유리', where: '정원', time: '1일 09:00', marks: ['#장1', '#진루트'], text: 'x', code: 'A' }).split('\n')[0], 'TRM1 T 유리 | 1일 09:00 정원 #장1 #진루트');
});

test('만남: 도중에 상대를 데려가면 성립하지 않고, 성립 안 한 일은 기억에도 없음', () => {
  let s = E.createWorld(W), guard = 0;
  while (guard++ < 400) { s = E.advance(W, s, 1); if (npcOf(s, A).mode === 'busy') break; }
  const c = npcOf(s, A), d = npcOf(s, B);
  assert.equal(c.mode, 'busy'); assert.equal(d.mode, 'paused', '상대도 만남 동안 붙잡힘');
  s = nextTo(s, B);
  s = E.dispatch(W, s, { type: 'ACCOMPANY', npcId: B });
  assert.equal(npcOf(s, B).mode, 'accompany');
  s = E.dispatch(W, s, { type: 'MOVE_TO', x: LOBBY_FAR.x, y: LOBBY_FAR.y }); s = E.advance(W, s, 200);
  assert.equal(s.flags.meeting_occurred, false, '데려갔으므로 만남 불성립');
  assert.ok(!s.npcs.some(n => (n.mem || []).some(m => m[0] === 'lab_met')), '아무도 만남을 기억하지 않음');
});
test('로그 공개: 다른 구역에서 일어난 일은 보이지 않음(시야 판정과 같은 기준)', () => {
  let s = E.createWorld(W); s = E.advance(W, s, 900);
  assert.equal(s.flags.meeting_occurred, true);
  const done = s.logs.filter(l => /만남을 마쳤다/.test(l.text));
  assert.ok(done.length && done.every(l => !l.visible), '로비에서 연회장 만남은 안 보임(로그가 실제로 있어야 함)');
});
test('증언(k): 대상이 아는 기억만 「들음」 단서로 기록, 모르는 일·없는 번호는 거부, 코드 왕복 보존', () => {
  let s = E.createWorld(W); s = E.advance(W, s, 900);
  s = nextTo(s, A);
  s = E.dispatch(W, s, { type: 'TALK_REQUEST', npcId: A, kind: 'T', chars: 5 });
  assert.equal(s.pend, A);
  assert.equal(E.factCode(W, 'lab_met'), '기억LB1M');
  const r = E.hearFacts(W, s, '기억LB1M@2,기억LB5C, 기억ZZZZ');   // LB5C = 카림의 대리 전달(만남이 막혔을 때만 생김 — 클라라는 모름)
  assert.deepEqual(r.accepted, ['LB1M']);
  assert.deepEqual(r.rejected.map(x => x[0]), ['LB5C', 'ZZZZ']);
  assert.deepEqual(E.parseK('기억LB1M@2,기억LB3D'), [{ code: 'LB1M', line: 2 }, { code: 'LB3D', line: 0 }]);
  const heard = r.state.player.mem.find(m => m[0] === 'lab_met');
  assert.equal(heard[1], 2 + idx(A), '역할 = 2 + 말한 인물 번호');
  const back = C.unpack(W, C.pack(W, r.state));
  assert.deepEqual(back.player.mem.map(m => m.slice(0, 2)), r.state.player.mem.map(m => m.slice(0, 2)));
  assert.equal(E.hearFacts(W, E.createWorld(W), '기억LB1M').accepted.length, 0, '대화 상대가 없으면 거부');
});
test('사건 코드: 끼어들기(I)도 일반 대화(T)와 같이 인정, 자유 행동(P)은 거부', () => {
  let s = E.createWorld(W);
  const i = E.dispatch(W, s, { type: 'TALK_REQUEST', npcId: A, kind: 'I', chars: 5 });
  assert.equal(E.applyEvent(W, i, 'TRUE').accepted, true);
  const p = { ...E.clone(s), pend: A, pk: 'P' };
  assert.equal(E.applyEvent(W, p, 'TRUE').accepted, false);
});

test('물건: 등장 조건 전에는 없고, 조건 뒤 조사하면 소지품(발견 시각 보존), 두 번은 못 가져감', () => {
  const g = lmk(LM.garden), at = spot(g.x, g.y + 1);
  let s = E.createWorld(W); s.player.x = at.x; s.player.y = at.y;
  let r = E.dispatch(W, s, { type: 'SEARCH', landmark: LM.garden });
  assert.equal(r.player.items.button, undefined, '18:30 전에는 없음');
  assert.ok(r.clock > s.clock, '조사에 시간이 듦');
  s = E.advance(W, r, 1800); s.player.x = at.x; s.player.y = at.y; s.player.route = [];
  r = E.dispatch(W, s, { type: 'SEARCH', landmark: LM.garden });
  assert.ok(r.player.items.button >= 18 * 3600 + 1800);
  const back = C.unpack(W, C.pack(W, r)); assert.equal(back.player.items.button, r.player.items.button);
  assert.equal(E.itemsAt(W, r, LM.garden).length, 0, '이미 가져감');
  assert.equal(E.itemsAt(W, E.createWorld(W), LM.arch).length, 0, '메모 사본은 전달 전엔 없음');
  assert.equal(r.flags.delivery_done, true); assert.equal(E.itemsAt(W, r, LM.arch).length, 1, '전달(플래그) 뒤에는 있음');
  const far = E.dispatch(W, E.createWorld(W), { type: 'SEARCH', landmark: LM.arch });
  assert.ok(/가까이/.test(far.logs[far.logs.length - 1].text), '멀면 조사 불가');
  // 1장 정본: 진열장의 빈 전지 홈은 2일 07:00 전에는 없음
  assert.equal(E.itemsAt(W, E.createWorld(W), 'case').length, 0, '1일 저녁 진열장엔 빈 홈 단서가 아직 없음');
});
test('시간 건너뛰기: 조건이 참이 되는 순간 멈추고, 아니면 끝까지(하루 넘게도)', () => {
  const s = E.createWorld(W);
  const all = E.advanceUntil(W, s, 24 * 3600, null);   // 1일 18:00 → 2일 18:00(하루를 넘김)
  assert.equal(all.stopped, false); assert.equal(all.state.clock, s.clock + 24 * 3600); assert.equal(all.state.day, 2);
  const seen0 = new Set(s.npcs.filter(n => E.sees(W, s.player, n)).map(n => n.id));
  const r = E.advanceUntil(W, s, 6 * 3600, x => x.npcs.some(n => E.sees(W, x.player, n) && !seen0.has(n.id)));
  assert.equal(r.stopped, true); assert.ok(r.state.clock < s.clock + 6 * 3600);
  assert.equal(pk(E.advanceUntil(W, s, 600, null).state), pk(E.advance(W, s, 600)), '멈춤 없으면 일반 진행과 같음');
});
test('끼임 탈출: 움직일 수 있으면 그대로, 사방이 막히면 가장 가까운 빠져나갈 칸으로(시간 0)', () => {
  let s = E.createWorld(W);
  assert.deepEqual([E.dispatch(W, s, { type: 'UNSTUCK' }).player.x, E.dispatch(W, s, { type: 'UNSTUCK' }).player.y], [s.player.x, s.player.y]);
  // 시작 근처의 가구 칸(막힘) 중 바로 옆이 걸을 수 있는 칸인 곳
  const D4 = [[0, -1], [1, 0], [-1, 0], [0, 1]];
  const stuck = W.map.props.map(p => [p.x, p.y]).filter(([x, y]) => !E.walkable(W, x, y) && D4.some(([dx, dy]) => E.walkable(W, x + dx, y + dy)))
    .sort((a, b) => (Math.abs(a[0] - s.player.x) + Math.abs(a[1] - s.player.y)) - (Math.abs(b[0] - s.player.x) + Math.abs(b[1] - s.player.y)))[0];
  assert.ok(stuck, '옆이 트인 가구 칸이 있어야 함');
  s.player.x = stuck[0]; s.player.y = stuck[1];
  const r = E.dispatch(W, s, { type: 'UNSTUCK' });
  assert.ok(E.walkable(W, r.player.x, r.player.y)); assert.equal(Math.abs(r.player.x - stuck[0]) + Math.abs(r.player.y - stuck[1]), 1); assert.equal(r.clock, s.clock);
});
test('목격 장면·말 건 인물: 조건이 맞을 때만 해금, 증언으로 들은 건 장면 해금 안 함, 코드 왕복 보존', () => {
  let s = E.createWorld(W);
  s = E.dispatch(W, s, { type: 'TALK_REQUEST', npcId: A, kind: 'T', chars: 3 });
  assert.ok(s.player.talked[A] !== undefined);
  let t = E.advance(W, E.applyTalk(W, s, 5), 3600);
  const sb = t.player.scenes.d_piano;
  const back = C.unpack(W, C.pack(W, t));
  assert.deepEqual(Object.keys(back.player.scenes).sort(), Object.keys(t.player.scenes).sort());
  assert.ok(back.player.talked[A] !== undefined);
  assert.equal(t.player.scenes.meet, undefined, '연회장 만남은 로비에서 못 봄');
  const h = nextTo({ ...E.clone(t) }, A), hr = E.dispatch(W, h, { type: 'TALK_REQUEST', npcId: A, kind: 'T', chars: 3 });
  assert.equal(hr.pend, A, '전제: 클라라와 대화 중');
  const r = E.hearFacts(W, hr, '기억LB1M');
  assert.equal(r.accepted.length, 1, '전제: 증언 수락'); assert.equal(r.state.player.scenes.meet, undefined, '증언은 목격 장면이 아님');
  console.log('   메이벨 피아노 장면:', sb === undefined ? '이번 실행에선 안 봄' : '해금');
});
test('먼저 말 걸기: 정해진 시간에 플레이어를 찾아와 곁에서 기다리고, 대화하면 끝·거절하면 돌아감·안 받으면 지쳐 돌아감(찾아오기만 켠 사본)', () => {
  const W = lab(['call']), pk = s => C.pack(W, s);
  let s = E.createWorld(W); s = E.advance(W, s, 20 * 60); // 18:20
  let c = E.caller(W, s), guard = 0;
  while (!c && guard++ < 60) { s = E.advance(W, s, 30); c = E.caller(W, s); }
  assert.ok(c, '카림이 찾아와야 함'); assert.equal(c.id, CC);
  const talk = E.dispatch(W, s, { type: 'TALK_REQUEST', npcId: CC, kind: 'T', chars: 3 });
  assert.equal(talk.pend, CC); assert.equal(E.caller(W, talk), null);
  const no = E.dispatch(W, s, { type: 'DISMISS_CALL', npcId: CC }); assert.equal(E.caller(W, no), null);
  assert.ok(npcOf(no, CC).completed.includes('call_player'), '한 번만');
  const wait = E.advance(W, s, 200); assert.equal(E.caller(W, wait), null, '기다리다 돌아감');
  const back = C.unpack(W, C.pack(W, s)); assert.ok(E.caller(W, back), '상태 코드 왕복 후에도 기다리는 중');
});
test('시선: 같은 방·6칸 안이어도 키 큰 가구에 가리면 안 보이고, 낮은 가구는 가리지 않음(1장 실제 가구)', () => {
  // 12-03 바로잡음: 키 큰 가구(옷장·책장·선반·생울타리·조리대·와인 선반 등 textmap TALL·TALL_LM)는 map.props에 안 들어가고 '#' 칸으로 시야를 막는다.
  // map.props는 낮은 가구만 담는 목록이라 「가구가 전부 low」로 보였던 것(12-02 잘못 기록). 실제 지도에서 양쪽이 같은 방 바닥인 가구 칸으로 확인한다.
  const area = (x, y) => E.areaOf(W, x, y), low = new Set(W.map.props.map(p => p.x + ',' + p.y));
  const pair = (x, y) => { for (const [dx, dy] of [[1, 0], [0, 1]]) { const a = { x: x - dx, y: y - dy }, b = { x: x + dx, y: y + dy };
    if (E.walkable(W, a.x, a.y) && E.walkable(W, b.x, b.y) && area(a.x, a.y) >= 0 && area(a.x, a.y) === area(b.x, b.y)) return [a, b]; } return null; };
  let tall = null; W.map.rows.forEach((r, y) => [...r].forEach((c, x) => { if (!tall && c === '#' && !low.has(x + ',' + y) && area(x, y) >= 0) { const q = pair(x, y); if (q) tall = q; } }));
  let lw = null; for (const p of W.map.props) { if (lw) break; if (W.map.rows[p.y][p.x] !== '#') continue; const q = pair(p.x, p.y); if (q) lw = [...q, p]; }
  assert.ok(tall && lw, '전제: 양쪽이 같은 방 바닥인 키 큰 가구 칸·낮은 가구 칸');
  assert.equal(E.lineOfSight(W, tall[0], tall[1]), false, '키 큰 가구가 가림');
  assert.equal(E.sees(W, tall[0], tall[1]), false);
  assert.equal(E.lineOfSight(W, lw[0], lw[1]), true, '낮은 가구(' + lw[2].t + ')는 안 가림');
});
test('세계 지문: 공지·사건·갈래·장면 조건이 바뀌면 이전 코드 거부, 설명 문구만 바뀌면 허용', () => {
  const code = pk(E.createWorld(W));
  const mut = f => { const w2 = deep(W); f(w2); try { C.unpack(w2, code); return '허용'; } catch (e) { return '거부'; } };
  assert.equal(mut(w => { w.notices[0].time = '18:45'; }), '거부');
  assert.equal(mut(w => { w.events.TRUE.flag = 'delivery_done'; }), '거부');
  assert.equal(mut(w => { w.branches[0].letter = 'C'; }), '거부');
  assert.equal(mut(w => { w.scenes[1].radius = 3; }), '거부');
  assert.equal(mut(w => { w.dataVersion = (w.dataVersion || 0) + 1; }), '거부');
  assert.equal(mut(w => { w.rel.scales[0].levels.push('맹신'); }), '거부');
  assert.equal(mut(w => { w.npcs[0].rel.trust = 60; }), '거부');
  assert.equal(mut(w => { w.items[0].desc = '다른 설명'; }), '허용');
  assert.equal(mut(w => { w.npcs[idx(A)].notes[0].text = '다른 메모'; }), '허용');
});
test('대화 중 증거 제시: 사건 규칙의 present는 그 증거를 낸 대화에서만, 코드 왕복', () => {
  const W2 = deep(W); W2.events.SHOW = { kinds: ['T'], present: 'band_log', flag: 'delivery_done', log: '(시험) 기록을 보여 줌' };
  const base = { ...E.createWorld(W2), pend: A, pk: 'T', pv: '' };
  assert.equal(E.applyEvent(W2, base, 'SHOW').accepted, false);
  const withIt = { ...base, pv: 'band_log' }; assert.equal(E.applyEvent(W2, withIt, 'SHOW').accepted, true);
  assert.equal(C.unpack(W2, C.pack(W2, withIt)).pv, 'band_log');
});
test('사건 연결: 실제 행동 → 발견 → 현장 입장 시 집합 → 조사(마감·자료) → 개정 → 갈래별 재판(A=T1, B=T1B), 막으면 사건 없음', () => {
  const W = lab(), pk = s => C.pack(W, s);   // 사건 C1·재판 T1/T1B까지 켠 사본
  const go = (prep) => { let s = E.createWorld(W); if (prep) s = prep(s); for (let i = 0; i < 1440 && !(s.cases && s.cases.C1); i++) s = E.advance(W, s, 5); return s; };
  const toCase = s => { const d = lmk(W.cases.find(c => c.id === 'C1').spot), p = spot(d.x, d.y + 2); s = E.dispatch(W, s, { type: 'MOVE_TO', x: p.x, y: p.y }); for (let i = 0; i < 400 && !s.trial; i++) s = E.advance(W, s, 4); return s; };
  for (const [prep, want, inv] of [[null, 'T1', '#조사C1A'], [s => { s = E.dispatch(W, s, { type: 'ACCOMPANY', npcId: A }); for (let i = 0; i < 6; i++) s = E.advance(W, s, 5); return E.dispatch(W, s, { type: 'RELEASE', npcId: A }); }, 'T1B', '#조사C1B']]) {
    let s = go(prep); assert.ok(s.cases.C1, '사건 발견');
    assert.ok(s.npcs.every(n => n.mode === 'accompany' || n.queued.some(t => t.id === 'gather_C1') || (n.intent && n.intent.id === 'gather_C1') || n.completed.includes('gather_C1')), '모두 현장으로');
    s = toCase(s); assert.ok(s.trial, '현장 방에 들어가면 사건 대본'); assert.equal(W.trials[s.trial.i].code, 'C1');
    const room = E.areaOf(W, s.player.x, s.player.y); assert.ok(s.npcs.every(n => E.areaOf(W, n.x, n.y) === room) || s.clock - s.cases.C1[1] >= 600, '집합 조건');
    assert.equal(s.player.items.work_order, undefined, '연쇄 시작에는 자료를 지급하지 않음');
    s = E.trialStep(W, s, 'NEXT'); assert.ok(E.inInvestigation(W, s)); assert.ok(s.player.items.work_order !== undefined && s.player.given.work_order, '조사 시작 때 지급(출처: 지배인)');
    assert.equal(s.trial.sub, s.cases.C1[1] + 50 * 60 > s.clock + 300 ? s.cases.C1[1] + 50 * 60 : s.clock + 300, '마감은 발견 시각 + 50분(최소 5분)');
    assert.ok(E.markers(W, s).includes(inv), '조사 표식 ' + inv);
    assert.ok(s.npcs.every(n => !n.queued.some(t => t.id === 'gather_C1')), '조사 중엔 각자 일정');
    const dl = s.trial.sub; const t30 = E.applyTalk(W, E.advance(W, s, dl - s.clock - 1), 30); assert.equal(t30.clock, dl, '마감을 넘기는 대화도 시간은 마감에서 멈춤');
    const lm = lmk(LM.arch), lp = spot(lm.x, lm.y + 1); let sr = E.advance(W, s, dl - s.clock - 5); sr.player.x = lp.x; sr.player.y = lp.y; const got = E.dispatch(W, sr, { type: 'SEARCH', landmark: LM.arch });
    assert.ok(!E.inInvestigation(W, got) && got.player.items.memo_copy === sr.player.items.memo_copy, '마감에 걸친 조사는 성공하지 않음');
    s = E.advance(W, s, dl - s.clock + 5); assert.ok(!E.inInvestigation(W, s), '마감에 개정');
    s = E.trialStep(W, s, 'NEXT'); assert.equal(W.trials[s.trial.i].code, want, '갈래별 재판 ' + want);
    assert.ok(C.unpack(W, C.pack(W, s)).cases.C1, '코드 왕복');
  }
  // 막기: 클라라 동행 뒤 카림도 붙잡아 두면 카림의 전달이 막혀 순서표가 안 바뀐다 → 사건 없음
  let s = E.dispatch(W, E.createWorld(W), { type: 'ACCOMPANY', npcId: A });
  for (let i = 0; i < 6; i++) s = E.advance(W, s, 5);
  s = E.dispatch(W, s, { type: 'RELEASE', npcId: A });
  s = nextTo(s, CC); s = E.dispatch(W, s, { type: 'ACCOMPANY', npcId: CC });
  assert.equal(npcOf(s, CC).mode, 'accompany', '전제: 카림 동행');
  for (let i = 0; i < 1440; i++) s = E.advance(W, s, 5);
  assert.ok(npcOf(s, CC).mode === 'accompany' && !(s.cases && s.cases.C1), '전달을 막으면 사건 없음');
});
test('반론 보류: 입증 부족 지적(K1_R1H)은 쟁점을 보류로 두고 다음 단계로, 코드 왕복(1장 재판)', () => {
  const RB = W.events.K1_R1H.phase;
  let s = E.startTrial(W, E.createWorld(W), 'K1'); for (let i = 0; i < RB; i++) s = E.trialStep(W, s, 'NEXT');
  const r = E.applyEvent(W, { ...E.clone(s), pend: W.events.K1_R1H.npcs[0], pk: 'R' }, 'K1_R1H');
  assert.ok(r.accepted && r.hold); assert.equal(r.state.trial.phase, RB + 1); assert.ok(r.state.trial.hold > 0, '보류 비트');
  assert.equal(C.unpack(W, C.pack(W, r.state)).trial.hold, r.state.trial.hold);
});
test('체크인 외형: 코드 왕복(한글 이름 포함)', () => {
  const s = E.createWorld(W); assert.equal(s.player.look, null);
  s.player.look = { g: 1, hf: 2, hb: 3, hc: 7, eye: 1, ec: 4, sk: 2, of: 4, oc: 5, ac: 3, name: '키와무 하지메' };
  assert.deepEqual(C.unpack(W, C.pack(W, s)).player.look, s.player.look);
});
test('말 걸기: 2칸 이내·시야 트임이면 상대가 일하는 중이어도 가능, 대화 시간만큼 그 일이 늦어짐', () => {
  let s = E.createWorld(W); for (let i = 0; i < 400; i++) { s = E.advance(W, s, 5); if (s.npcs.some(n => n.mode === 'busy' && !n.intent?.targetPlayer && n.busyUntil - s.clock > 30)) break; }
  const n = s.npcs.find(v => v.mode === 'busy' && !v.intent?.targetPlayer && v.busyUntil - s.clock > 30); assert.ok(n, '30초 넘게 일하는 인물');
  const sp = [[0, 2], [2, 0], [0, -2], [-2, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [1, 0]].map(([dx, dy]) => ({ x: n.x + dx, y: n.y + dy })).find(p => E.walkable(W, p.x, p.y) && !s.npcs.some(v => v.x === p.x && v.y === p.y) && E.lineOfSight(W, p, n));
  s.player.x = sp.x; s.player.y = sp.y;
  const t = E.dispatch(W, s, { type: 'TALK_REQUEST', npcId: n.id, kind: 'T', chars: 5 }); assert.equal(t.pend, n.id);
  const before = npcOf(t, n.id).busyUntil, after = npcOf(E.applyTalk(W, t, 30), n.id);
  assert.ok(after.busyUntil >= before + 30 || after.mode !== 'busy', '하던 일이 늦어짐');
  const far = E.clone(s); far.player.x = n.x + 6; assert.notEqual(E.dispatch(W, far, { type: 'TALK_REQUEST', npcId: n.id }).pend, n.id, '멀면 불가');
});
test('시선 대칭: 1장 지도의 모든 두 칸(각 축 ±6)에서 A가 B를 보면 B도 A를 본다', () => {
  let bad = 0, n = 0;
  for (let y = 0; y < W.map.height; y++) for (let x = 0; x < W.map.width; x++) {
    if (!E.walkable(W, x, y)) continue;
    for (let dy = 0; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { if (dy === 0 && dx <= 0) continue; const b = { x: x + dx, y: y + dy }; if (!E.walkable(W, b.x, b.y)) continue; n++;
      if (E.lineOfSight(W, { x, y }, b) !== E.lineOfSight(W, b, { x, y })) bad++; }
  }
  assert.ok(n > 1000); assert.equal(bad, 0);
});
test('관계: 시작값·단계·첫 대화 보너스·AI r(±1단계 제한·대상만)·사건/단계 보상·코드 왕복', () => {
  let s = E.createWorld(W);
  assert.equal(E.relLevel(W, s, B, 'trust'), 2, '킬리언 신뢰 35 → 경계(2)');
  assert.equal(E.relLevel(W, s, B, 'affection'), 3, '애정은 성별과 관계없이 열림(남성 플레이어 → 남성 인물)');
  const fem = E.clone(s); fem.player.look = { g: 1, hf: 0, hb: 0, hc: 0, eye: 0, ec: 0, sk: 0, of: 0, oc: 0, ac: 0, name: '여' };
  assert.equal(E.relLevel(W, fem, B, 'affection'), 3, '여성 플레이어 → 남성 인물');
  assert.ok(E.relLevel(W, fem, A, 'affection') > 0, '여성 플레이어 → 여성 인물도 열림');
  const W2 = deep(W); W2.rel.scales[1].opposite = true;
  assert.equal(E.relLevel(W2, s, B, 'affection'), 0, 'opposite:true로 켜면 이성에게만(옵션은 남겨 둠)');
  const near = nextTo(deep(s), B);
  let t = E.dispatch(W, near, { type: 'TALK_REQUEST', npcId: B, kind: 'T', chars: 5 });
  assert.equal(t.pend, B, '전제: 킬리언과 대화'); assert.equal(t.player.rel[B].trust, 41, '첫 대화 +6');
  const r1 = E.applyRel(W, s, A, 't+3a-1');
  assert.equal(r1.state.player.rel[A].trust, 50, '척도마다 한 번에 ±1단계(5점)까지');
  assert.equal(r1.state.player.rel[A].affection, 45);
  assert.deepEqual(E.applyRel(W, s, B, 'a+1').changed, { affection: 5 }, '동성 인물에게도 애정 반영');
  assert.deepEqual(E.applyRel(W2, s, B, 'a+1').changed, {}, '꺼진 척도는 무시');
  const r2 = E.applyRel(W, s, CC, '신뢰+1'); assert.equal(r2.state.player.rel[CC].trust, 55, '한글 척도 이름도 허용');
  let x = E.clone(s); E.relAdd(W, x, D, { trust: 200 }); assert.equal(x.player.rel[D].trust, 100, '0~100으로 묶임');
  assert.equal(E.relLevel(W, x, D, 'trust'), 5);
  const back = C.unpack(W, C.pack(W, x)); assert.deepEqual(back.player.rel, x.player.rel, '코드 왕복');
  const W3 = deep(W), RB = W3.events.K1_R1.phase; W3.trials.find(q => q.code === 'K1').phases[RB].rel = { [D]: { trust: 6 } };   // 단계 보상(1장 대본엔 아직 없음 — 사본에만)
  let tr = E.startTrial(W3, s, 'K1'); tr.trial.phase = RB; tr = E.trialStep(W3, tr, 'NEXT');
  assert.equal(tr.player.rel[D].trust, 46, '반론 단계를 넘기면 메이벨 신뢰 +6');
});
test('재판: 시작·단계 진행·체력·되감기(꿈)·실패(현실)·AI 반론 사건 코드는 그 단계에서만, 코드 왕복(1장 재판 K1)', () => {
  const KI = W.trials.findIndex(q => q.code === 'K1'), K = W.trials[KI], RB = W.events.K1_R1.phase, who = W.events.K1_R1.npcs[0];
  let s = E.startTrial(W, E.createWorld(W), 'K1');
  assert.deepEqual([s.trial.phase, s.trial.hp], [0, 5]); assert.ok(K.evidence.some(id => s.player.items[id] !== undefined), '재판 자료 지급');
  assert.ok(E.markers(W, s).includes('#재판K1'));
  for (let i = 0; i < RB; i++) s = E.trialStep(W, s, 'NEXT'); assert.equal(s.trial.phase, RB);
  const back = C.unpack(W, C.pack(W, s)); assert.deepEqual(back.trial, { i: KI, phase: RB, hp: 5, sub: 0, failed: 0, hold: 0 });
  const r = { ...E.clone(s), pend: who, pk: 'R' };
  assert.equal(E.applyEvent(W, r, 'K1_R1').state.trial.phase, RB + 1, '반론 성공 → 다음 단계');
  const early = { ...E.clone(E.trialStep(W, E.startTrial(W, E.createWorld(W), 'K1'), 'NEXT')), pend: who, pk: 'R' };
  assert.equal(E.applyEvent(W, early, 'K1_R1').accepted, false, '다른 단계에서는 무효');
  let h = s; for (let i = 0; i < 4; i++) h = E.trialHit(W, h).state;
  const rw = E.trialHit(W, h); assert.equal(rw.result, 'rewind'); assert.equal(rw.state.trial.hp, 5); assert.equal(rw.state.trial.phase, RB);
  h.flags.true_route = true; assert.equal(E.trialHit(W, h).result, 'fail', '진엔딩은 되감기 없음');
  let e = s; for (let i = RB; i < K.phases.length; i++) e = E.trialStep(W, e, 'NEXT'); assert.equal(e.trial, null); assert.equal(e.flags.k1_done, true);
});


test('층 연결(계단)과 숨은 공간: 경로가 계단을 지나고, 정해진 칸에서 벽으로 한 번 더 가면 열림', () => {
  const w = deep(W), M = w.map, rows = M.rows.map(r => [...r]);
  const open = []; rows.forEach((r, y) => r.forEach((c, x) => { if (c !== '#') open.push([x, y]); }));
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], s0 = E.createWorld(W), npcAt = new Set(s0.npcs.map(n => n.x + ',' + n.y));
  // 1장 지도는 층이 갈라져 있으므로 플레이어 시작 층(같은 층) 안에서 고른다
  const lv = (M.levels || []).find(L => W.player.y >= L.y0 && W.player.y <= L.y1);
  const inLv = ([x, y]) => !lv || (y >= lv.y0 && y <= lv.y1);
  const wallN = ([x, y]) => dirs.some(([dx, dy]) => rows[y + dy] && rows[y + dy][x + dx] === '#' && y + dy > 0 && x + dx > 0 && y + dy < rows.length - 1 && x + dx < rows[0].length - 1);
  const openN = ([x, y]) => dirs.some(([dx, dy]) => rows[y + dy] && rows[y + dy][x + dx] !== '#' && !npcAt.has((x + dx) + ',' + (y + dy)));
  const P = open.find(c => inLv(c) && E.walkable(W, c[0], c[1]) && !npcAt.has(c + '') && wallN(c) && openN(c)); w.player.x = P[0]; w.player.y = P[1];
  const d = dirs.find(([dx, dy]) => { const x = P[0] + dx, y = P[1] + dy; return rows[y] && rows[y][x] === '#' && y > 0 && x > 0 && y < rows.length - 1 && x < rows[0].length - 1; });
  assert.ok(d, '플레이어 옆에 벽이 있어야 시험 가능');
  const sx = P[0] + d[0], sy = P[1] + d[1];
  M.secrets = [{ id: 'hid', x: sx, y: sy, from: P, flag: 'secret_test' }]; w.flagNames = [...(w.flagNames || []), 'secret_test'];
  const far = open.filter(c => inLv(c) && E.walkable(W, c[0], c[1]) && !npcAt.has(c + '')).reduce((a, b) => Math.abs(b[0] - P[0]) + Math.abs(b[1] - P[1]) > Math.abs(a[0] - P[0]) + Math.abs(a[1] - P[1]) ? b : a);
  const near = dirs.map(([dx, dy]) => [P[0] + dx, P[1] + dy]).find(([x, y]) => rows[y] && rows[y][x] !== '#' && E.walkable(W, x, y) && !npcAt.has(x + ',' + y));
  M.links = [{ a: near, b: far, name: '계단' }];
  let s = E.createWorld(w);
  assert.equal(E.walkable(w, sx, sy, s), false);
  s = E.dispatch(w, s, { type: 'MOVE_ONE', dx: d[0], dy: d[1] }); s = E.advance(w, s, 10);
  assert.equal(s.flags.secret_test, true); assert.deepEqual([s.player.x, s.player.y], [sx, sy], '숨은 칸으로 들어가야 함');
  assert.equal(C.unpack(w, C.pack(w, s)).flags.secret_test, true, '열린 숨은 공간은 상태 코드에 남아야 함');
  let t = E.createWorld(w);
  t = E.dispatch(w, t, { type: 'MOVE_ONE', dx: near[0] - P[0], dy: near[1] - P[1] }); t = E.advance(w, t, 30);
  assert.deepEqual([t.player.x, t.player.y], far, '계단 반대쪽으로 이어져야 함');
});

test('1장 모이기: 시신 발견 뒤 20:30까지 전원이 전망 바위에 모이고, 서로 다른 칸에 서고, 맴돌지 않으며, 계산이 빠름(12-02 몰림 수정)', () => {
  const w = W1, J = w.cases.find(c => c.id === 'J1'), A_ = w.map.areas.findIndex(a => a.name === J.task.area);
  let walk = 0; const a = w.map.areas[A_]; for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) if (E.walkable(w, x, y) && E.areaOf(w, x, y) === A_) walk++;
  assert.ok(walk >= w.npcs.length * 2, '모이는 방의 걷는 칸(' + walk + ')이 인원의 두 배 이상');
  let s = goTo(w, E.createWorld(w), 86400 + 20 * 3600 + 15 * 60), most = 0; const t0 = Date.now();
  // 12-02 사용자 제보: 20:30까지 못 모이는 사람(입구에서 일을 시작했다가 맞바꾸기로 이끼 비탈에 밀려남). 희생자 빼고 전원이 방 안 머무는 칸에
  { const s30 = goTo(w, JSON.parse(JSON.stringify(s)), 86400 + 20 * 3600 + 30 * 60), vic = J.gather.victim;
    const out = s30.npcs.filter(n => n.id !== vic && E.areaOf(w, n.x, n.y) !== A_).map(n => n.id + '@' + n.x + ',' + n.y);
    assert.deepEqual(out, [], '20:30에 전망 바위 밖'); }
  for (let k = 0; k < 8; k++) {
    s = E.advance(w, s, 600);
    const g = s.npcs.filter(n => n.intent && n.intent.id === J.task.id), busy = g.filter(n => n.mode === 'busy');
    most = Math.max(most, busy.length);
    assert.equal(new Set(busy.map(n => n.x + ',' + n.y)).size, busy.length, E.clock(s.clock) + ' 같은 칸에 둘');
    if (k >= 2) assert.equal(g.filter(n => n.mode === 'moving' && !n.route.length).length, 0, E.clock(s.clock) + ' 길 없이 맴도는 사람');
  }
  const ms = Date.now() - t0;
  assert.ok(most >= 5, '실제로 여럿이 모였어야 함(전제): ' + most);
  // 수정 전 약 50초, 수정 뒤 약 0.1초 — 기준 1초(넘으면 경고), 10초 넘으면 실패(몰림 버그 재발 수준)
  perfCheck('모이기 80분 계산', ms, 1000, 10000);
  // 수정 전 약 200초 — 기준 4초(넘으면 경고), 40초 넘으면 실패
  const t1 = Date.now(); goTo(w, s, 86400 + 30 * 3600); perfCheck('2일 밤~3일 새벽 계산', Date.now() - t1, 4000, 40000);
});
test('1장 시작 위치: 플레이어와 인물 모두 걸을 수 있는 칸·방 안에서 시작(지도 줄 수가 바뀌어도)', () => {
  const w = require('../src/world_ch1.json'), s = E.createWorld(w);
  assert.ok(E.walkable(w, s.player.x, s.player.y) && E.areaOf(w, s.player.x, s.player.y) >= 0, '플레이어 시작 칸 ' + s.player.x + ',' + s.player.y);
  assert.equal(w.map.areas[E.areaOf(w, s.player.x, s.player.y)].name, '로비');
  for (const n of s.npcs) assert.ok(E.walkable(w, n.x, n.y), n.id + ' 시작 칸 ' + n.x + ',' + n.y);
});
test('1장 지도: 모든 방이 이어지고(잠긴 옥상·재판장·지배인실 제외), 계단으로 층을 넘고, 숨은 공간 2곳이 열림', () => {
  const w = require('../src/world_ch1.json'); let s = E.createWorld(w);
  const A = w.map.areas, cell = a => { for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) if (E.walkable(w, x, y, s) && !s.npcs.some(n => n.x === x && n.y === y)) return { x, y }; };
  for (const a of A) {
    if (['옥상', '재판장', '지배인실', '갯바위'].includes(a.name)) continue;
    const r = E.dispatch(w, s, { type: 'MOVE_TO', ...cell(a) });
    assert.ok(r.player.route.length > 0 || (r.player.x === cell(a).x && r.player.y === cell(a).y), a.name + '(으)로 가는 길이 없음');
  }
  for (const nm of ['옥상', '재판장', '지배인실']) { const a = A.find(x => x.name === nm); assert.equal(E.dispatch(w, s, { type: 'MOVE_TO', ...cell(a) }).player.route.length, 0, nm + '은(는) 막혀 있어야 함'); }
  for (const q of w.map.secrets) {
    let t = JSON.parse(JSON.stringify(s)); t.player.x = q.from[0]; t.player.y = q.from[1]; t.player.route = [];
    t = E.dispatch(w, t, { type: 'MOVE_ONE', dx: q.x - q.from[0], dy: q.y - q.from[1] }); t = E.advance(w, t, 10);
    assert.equal(t.flags[q.flag], true, q.id); assert.deepEqual([t.player.x, t.player.y], [q.x, q.y], q.id + ' 안으로');
  }
  const lv = w.map.levels.map(l => l.name); assert.deepEqual(lv, ['외부', '1층', '2층', '옥상', '지하']);
  assert.equal(C.pack(w, C.unpack(w, C.pack(w, s))), C.pack(w, s), '1장 세계 상태 코드 왕복');
});

test('비밀 해금 표식(12-06): 메이벨 = 조사 시간 + 신뢰 4단계 → #메이해금, 밝힌 뒤 #메이정체 / 바룬 = 고백 단계 뒤 #바룬과거 / 서하·저스틴은 1장에서 없음', () => {
  const w = require('../src/world_ch1.json'); let s = E.createWorld(w);
  const has = (st, t) => E.markers(w, st).includes(t);
  s.player.rel = Object.assign({}, s.player.rel, { mei: { trust: 90, affection: 50 } });
  s.clock = E.absTime('2일 19:00'); assert.ok(!has(s, '#메이해금'), '조사 시간 전에는 메이벨 해금 표식이 없어야 함');
  s.clock = E.absTime('2일 21:00'); assert.ok(has(s, '#메이해금'), '조사 시간 + 신뢰 4단계면 #메이해금');
  s.player.rel.mei.trust = 50; assert.ok(!has(s, '#메이해금'), '신뢰가 4단계 미만이면 표식 없음'); s.player.rel.mei.trust = 90;
  s.flags.mei_real = true; assert.ok(has(s, '#메이정체') && !has(s, '#메이해금'), '밝힌 뒤에는 #메이정체만'); delete s.flags.mei_real;
  const K = w.trials.find(t => t.code === 'K1'), mk = K.phases.findIndex(p => p.mark === 'barun_confess');
  assert.ok(mk > 0, '재판 K1에 바룬 고백 단계 표시(mark)가 있어야 함');
  let t = E.startTrial(w, E.createWorld(w), 'K1'); t.trial.phase = mk; assert.ok(!has(t, '#바룬과거'), '고백 단계 중에는 아직 없음');
  t.trial.phase = mk + 1; assert.ok(has(t, '#바룬과거'), '고백 단계를 지나면 #바룬과거');
  const z = E.createWorld(w); z.flags.k1_done = true; assert.ok(has(z, '#바룬과거'), '재판이 끝난 뒤에도 #바룬과거');
  for (const tk of ['#서하신분', '#저스틴한계', '#저스틴부상']) assert.ok(![s, t, z].some(st => has(st, tk)), tk + '는 1장에서 붙지 않아야 함');
  const ev = E.applyEvent(w, Object.assign(E.clone(s), { pk: 'T', pend: 'mei' }), 'MEI_REAL'); assert.ok(ev.accepted && ev.state.flags.mei_real, 'MEI_REAL 사건 코드로 mei_real 깃발');
});

test('1장 물때·사다리: 갯바위는 썰물 때만, 밧줄 사다리는 걷으면 끊김, 바다는 시야를 막지 않음', () => {
  const w = require('../src/world_ch1.json'), T = w.map.areas.find(a => a.name === '갯바위'), R = w.map.areas.find(a => a.name === '바위 해안');
  const lad = w.map.links.find(l => l.name === '밧줄 사다리'), [tx, ty] = lad.b[1] > lad.a[1] ? lad.b : lad.a, [vx, vy] = lad.b[1] > lad.a[1] ? lad.a : lad.b;
  let s = E.createWorld(w); s.player.x = 32; s.player.y = R.y1; s.player.route = [];
  assert.equal(E.walkable(w, tx, ty, s), false, '1일 저녁(밀물)엔 갯바위가 잠김');
  s.clock = E.absTime('2일 15:50'); assert.equal(E.walkable(w, tx, ty, s), true, '썰물엔 걸을 수 있음');
  assert.ok(E.dispatch(w, s, { type: 'MOVE_TO', x: tx, y: ty }).player.route.length > 0, '썰물엔 바위 해안에서 갯바위로 감');
  let v = E.createWorld(w); v.clock = E.absTime('2일 15:50'); v.player.x = vx; v.player.y = vy - 1; v.player.route = [];
  let d = E.dispatch(w, v, { type: 'MOVE_ONE', dx: 0, dy: 1 }); d = E.advance(w, d, 20); assert.deepEqual([d.player.x, d.player.y], [tx, ty], '사다리로 내려감');
  v.flags.ladder_gone = true; d = E.dispatch(w, v, { type: 'MOVE_ONE', dx: 0, dy: 1 }); d = E.advance(w, d, 20); assert.deepEqual([d.player.x, d.player.y], [vx, vy], '사다리를 걷으면 내려가지 못함');
  const dock = w.map.landmarks.find(l => l.id === 'dock_end'), spot = w.map.landmarks.find(l => l.id === 'rope_spot');
  assert.ok(E.lineOfSight(w, dock, { x: spot.x, y: ty }), '선착장 끝에서 바다 건너 바위벽 밑(갯바위)까지 보임');
  // 시야 약속(동업자 확인 11-28): ① 선착장 끝 → 바위벽 ② 벤치 → 비탈 입구는 보이고 바다 쪽 바위벽은 안 보임 ③ 바위 끝 → 바위틈
  const L = id => w.map.landmarks.find(l => l.id === id), cr = L('crevice'), foot = { x: spot.x, y: ty };   // 바위벽 밑 = 사다리 아래 끝 줄의 갯바위(12-06: 절벽 2줄로 rope_spot이 한 줄 올라가 spot.y + 2 대신)
  assert.ok(E.lineOfSight(w, L('bench'), L('slope_foot')), '벤치에서 비탈 입구가 보여야 함');
  assert.ok(!E.lineOfSight(w, L('bench'), foot) && !E.lineOfSight(w, L('bench'), cr), '벤치에서 바다 쪽 바위벽·바위틈은 안 보여야 함');
  assert.ok(E.lineOfSight(w, L('rock_edge'), cr), '바위 끝에서 바위틈이 내려다보여야 함');
  { const T = w.map.areas.findIndex(a => a.name === '갯바위'), b = L('bench');
    for (let y = 0; y < w.map.rows.length; y++) for (let x = 0; x < w.map.rows[0].length; x++) if (E.areaOf(w, x, y) === T) assert.ok(!E.lineOfSight(w, b, { x, y }), '벤치에서 갯바위(' + x + ',' + y + ')가 보이면 안 됨(능선)');
    assert.ok(!E.lineOfSight(w, b, L('shore_ledge')), '벤치에서 물가 바위턱(팔찌 떨어진 자리)이 보이면 안 됨'); }
  for (const nm of ['바위 해안', '해안 산책로', '해변', '이끼 비탈', '앞마당']) { const a = w.map.areas.find(x => x.name === nm);
    for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) if (w.map.rows[y][x] !== '#') assert.ok(!E.lineOfSight(w, { x, y }, cr) && !E.lineOfSight(w, { x, y }, foot), nm + ' ' + x + ',' + y + '에서 바위틈·바위벽 밑이 보이면 안 됨'); }
});

test('1장 기본 루트 일정: 시간표 v2.1 순서대로 흘러가고, 20:10 전 비탈을 밟은 사람은 바룬 한 명', () => {
  const w = require('../src/world_ch1.json'); let s = E.createWorld(w); s.player.x = 1; s.player.y = w.map.levels[1].y0 + 1;
  const at = {}, slope = new Set(), J = () => s.npcs.find(n => n.id === 'justin'), slopeI = w.map.areas.findIndex(a => a.name === '이끼 비탈');
  const until = E.absTime('2일 20:40'), t10 = E.absTime('2일 20:10');
  while (s.clock < until) { s = E.advance(w, s, 60); if (s.trial && w.trials[s.trial.i].scene) { s = skipScene(w, s); s.player.x = 1; s.player.y = w.map.levels[1].y0 + 1; s.player.route = []; }   // 12-03: 1일 저녁 장면은 넘기고 화장실로 되돌림
    for (const f of Object.keys(s.flags)) if (s.flags[f] && at[f] === undefined) at[f] = s.clock;
    if (s.clock < t10) for (const n of s.npcs) if (E.areaOf(w, n.x, n.y) === slopeI) slope.add(n.id);
    if (s.cases && s.cases.J1 && at.case === undefined) at.case = s.clock; }
  const T = v => E.absTime(v), inn = (f, a, b) => assert.ok(at[f] >= T(a) && at[f] <= T(b), f + ' 시각 ' + (at[f] === undefined ? '없음' : ((at[f] / 3600) % 24).toFixed(2)) + ' (기대 ' + a + '~' + b + ')');
  inn('spares_taken', '1일 23:20', '2일 00:10'); inn('spares_hidden', '2일 02:20', '2일 04:40'); inn('suzune_told', '2일 09:40', '2일 10:10');
  inn('ladder_gone', '2일 12:40', '2일 13:20'); inn('justin_fell', '2일 16:00', '2일 16:40'); inn('band_thrown', '2일 18:30', '2일 18:50');
  inn('justin_dead', '2일 18:40', '2일 19:00'); inn('case', '2일 20:15', '2일 20:40');
  assert.deepEqual([...slope], ['varun'], '20:10 전에 비탈을 밟은 사람: ' + [...slope].join(','));
  assert.ok(['varun', 'suzune', 'killian'].includes(s.npcs[s.cases.J1[2] - 1].id), '발견자는 수색대(바위 끝)');
  const knows = (id, f, role) => (s.npcs.find(n => n.id === id).mem || []).some(m => m[0] === f && (role === undefined || m[1] === role));
  for (const [who, f, partner] of [['clara', 'tell_clara', 'karim'], ['killian', 'tell_killian', 'odile'], ['freddie', 'tell_freddie', 'mei'], ['suzune', 'tell_suzune', 'varun'], ['seoha', 'tell_seoha', 'ruoxi']]) {
    assert.ok(knows(who, f, 0), who + '는 들은 말을 기억'); assert.ok(knows(partner, f, 1), partner + '는 면담 장면을 봄'); assert.ok(!knows(partner, f, 0), partner + '는 내용은 모름'); }
  assert.ok(knows('varun', 'suzune_shared', 0) && knows('varun', 'varun_ladder', 0) && knows('freddie', 'freddie_locate', 0) && knows('odile', 'odile_ladder', 0), '바룬·프레디·오딜의 기억');
  s.player.batAt = s.clock; s.player.batUsed = 0;   // 시험용 플레이어는 내내 화장실에 있었으니 전지만 새로
  const loc = E.dispatch(w, s, { type: 'DEVICE', op: 'locate', npcId: 'justin' }).player.lastLocate, sl = w.map.landmarks.find(l => l.id === 'shore_ledge');
  assert.deepEqual([loc.x, loc.y], [sl.x, sl.y], '팔찌를 던진 뒤 위치 조회는 팔찌 자리(바위 해안)');
  // 사건 → 집합 대본(J1) → 조사(22:55 마감, 필수 단서 지급) → 마감 대사 → 재판 K1
  const re = w.map.landmarks.find(l => l.id === 'rock_edge'); s.player.x = re.x; s.player.y = re.y; s.player.route = [];
  for (let k = 0; k < 15 && !s.trial; k++) s = E.advance(w, s, 60);
  assert.ok(s.trial && w.trials[s.trial.i].code === 'J1', '바위 끝에 가면 집합 대본이 열림');
  s = E.trialStep(w, s, 'NEXT'); s = E.trialStep(w, s, 'NEXT'); assert.ok(E.inInvestigation(w, s), '집합 대사·자유 선택 뒤 조사');
  assert.equal(E.clock(s.trial.sub).slice(0, 5), '22:55', '조사 마감 22:55');
  const K1 = w.trials.find(t => t.code === 'K1'); for (const e of w.trials.find(t => t.code === 'J1').phases.find(p => p.type === 'investigate').grant) assert.ok(s.player.items[e] !== undefined, '조사 시작 때 지급: ' + e);
  while (E.inInvestigation(w, s)) s = E.advance(w, s, 300);
  assert.ok(E.clock(s.clock) >= '22:55', '마감 전에 조사가 끝나면 안 됨');
  s = E.trialStep(w, s, 'NEXT'); assert.ok(!s.trial && s.flags.court_open && s.cases.J1[0] === 3, '마감 대사 뒤 재판장 소집(문 열림, 모이는 중)');
  // 소집 뒤 시뮬레이션: 플레이어가 안 오면 마중(친한 정도+가중치 1위) → 지목 공지 3번 → 강제로 모셔 감(체력 −1)
  const G = w.cases[0].gather, sv = E.clone(s);
  let t = E.clone(s), fetched = null, calls = 0;
  for (let k = 0; k < 400 && !t.trial; k++) { t = E.advance(w, t, 10);
    if (t.block && t.block.kind === 'fetch') { fetched = fetched || t.block.npc; t = E.dispatch(w, t, { type: 'FETCH_REPLY', npcId: t.block.npc, go: false }); }
    calls = G.callFlags.filter(f => t.flags[f]).length; }
  assert.equal(fetched, 'suzune', '관계가 같으면 가중치 1위(스즈네)가 마중');
  assert.equal(calls, 3, '지목 공지 3번'); assert.ok(t.flags[G.forceFlag], '강제 집행');
  assert.ok(t.trial && w.trials[t.trial.i].code === 'K1' && t.trial.hp === (K1.hp || 5) - 1, '강제로 모셔 간 뒤 K1 개정, 체력 −1');
  // 관계가 바뀌면 마중 오는 사람도 바뀐다
  // 12-01 맵 확대로 지하 재판장 → 전망 바위가 멀어져 마중 도착이 약 11분 — 기준: 세 번째 지목 공지(15분) 전에 온다
  let u = E.clone(sv); E.relAdd(w, u, 'seoha', { trust: 40, affection: 40 }); let who = null;
  for (let k = 0; k < 90 && !who; k++) { u = E.advance(w, u, 10); if (u.block && u.block.kind === 'fetch') who = u.block.npc; }
  assert.equal(who, 'seoha', '서하와 친하면 서하가 마중');
  // 스스로 재판장에 들어가면 바로 개정(체력 그대로)
  let v = E.clone(sv); const ct = w.map.areas.find(a => a.name === '재판장'); v.player.x = ct.x0 + 2; v.player.y = ct.y0 + 2; v = E.advance(w, v, 5);
  assert.ok(v.trial && w.trials[v.trial.i].code === 'K1' && v.trial.hp === (K1.hp || 5), '재판장에 들어가면 K1 개정');
  for (const e of K1.evidence) assert.ok(v.player.items[e] !== undefined, 'K1 증거 보유: ' + e);
  assert.deepEqual(C.unpack(w, C.pack(w, t)).cases, t.cases);
});

test('1장 재판(K1) 데이터: 인물·표정(36종+상태)·증거·정답 위치·보기·동선·반론 연결이 맞음', () => {
  const w = require('../src/world_ch1.json'), T = w.trials.find(t => t.code === 'K1'); assert.ok(T, 'K1 재판');
  const uiDir = require('path').join(__dirname, '../src/ui'); // 화면 코드 조각(이름순으로 합침, build.mjs와 같음)
  const src = require('fs').readdirSync(uiDir).filter(f => f.endsWith('.jsx')).sort().map(f => require('fs').readFileSync(uiDir + '/' + f, 'utf8')).join('');
  const core = src.match(/const TR_FACES = \[([^\]]+)\]/)[1].match(/'([^']+)'/g).map(x => x.slice(1, -1));
  const fb = src.match(/const TR_FB = \{([\s\S]+?)\};/)[1].match(/'?([가-힣 ]+)'?:/g).map(x => x.replace(/[':]/g, '').trim());
  const states = src.match(/const TR_FACE_STATES = \[([^\]]+)\]/)[1].match(/'([^']+)'/g).map(x => x.slice(1, -1));   // 상태 얼굴(12-01: 기본+눈 감음)
  const FACES = new Set([...core, ...fb, ...states]), ids = new Set(w.npcs.map(n => n.id)), items = new Set(w.items.map(i => i.id)), iss = new Set(T.issues.map(i => i.id));
  const see = (l, where) => { if (!l) return; if (l.face) assert.ok(FACES.has(l.face), where + ' 표정 ' + l.face); if (l.who && !['host', 'me'].includes(l.who)) assert.ok(ids.has(l.who), where + ' 인물 ' + l.who); (l.alt || []).forEach(a => see(a, where)); if (l.if && l.if.item) assert.ok(items.has(l.if.item), where + ' 물건 ' + l.if.item); };
  T.evidence.forEach(e => assert.ok(items.has(e), '증거 ' + e));
  T.phases.forEach((ph, k) => { const at = 'K1 ' + k + ' ' + ph.type;
    if (ph.issue) assert.ok(iss.has(ph.issue), at + ' 쟁점');
    (ph.lines || []).forEach(l => see(l, at)); Object.values(ph.miss || {}).forEach(l => see(l, at)); (ph.show || []).forEach(l => see(l, at));
    if (ph.type === 'nonstop' || (ph.type === 'rebut' && ph.lines)) { const segs = ph.lines.map(l => (l.text.match(/\{[^}]+\}/g) || []).length);
      ph.answers.forEach(a => { assert.ok(a.at[1] < segs[a.at[0]], at + ' 구절 위치'); (a.ev || []).forEach(e => assert.ok(T.evidence.includes(e), at + ' 증거 ' + e)); }); }
    if (ph.type === 'choice') { assert.equal(ph.options.filter(o => o.ok).length, 1, at + ' 정답 하나'); ph.options.forEach(o => see(o.miss, at)); }
    if (ph.type === 'crystal') ph.slots.forEach(sl => assert.ok(sl.options.includes(sl.answer), at + ' ' + sl.label));
    if (ph.type === 'table') ph.rows.forEach(r => r.forEach((c, ci) => { if (c.ask) assert.ok((ph.opts[ci] || []).includes(c.a), at + ' 표 보기 ' + c.a); }));
    if (ph.type === 'logs') { [].concat(ph.answer).forEach(a => assert.ok(a >= 0 && a < ph.logs.length, at + ' 정답 줄')); ph.logs.forEach(l => assert.ok(ids.has(l.who), at + ' 기록 인물')); see(ph.claim, at); }
    if (ph.type === 'vote') assert.ok(ph.options.includes(ph.answer) && ph.options.every(o => ids.has(o)), at);
    if (ph.type === 'dream') ph.rounds.forEach((r, ri) => r.ask.forEach(([sd, f]) => { const v = r[sd][f], opt = { who: [...ph.cast, ''], obj: [...ph.objs, ''], at: ph.ats, time: ph.times, act: ph.acts, to: ph.cast }[f];
      assert.ok(opt && opt.includes(v), at + ' 조각 ' + ri + ' ' + sd + '.' + f + '=' + v); (ph.objs || []).forEach(o => assert.ok(items.has(o), at + ' 물건 ' + o)); }));
    if (ph.type === 'route') { assert.ok(E.walkable(w, ...ph.start) && E.walkable(w, ...ph.end) && ph.via.every(v => E.walkable(w, ...v)), at + ' 동선 칸');
      let s = E.createWorld(w); s.clock = E.absTime('2일 15:50'); s.player.x = ph.start[0]; s.player.y = ph.start[1]; assert.ok(E.dispatch(w, s, { type: 'MOVE_TO', x: ph.end[0], y: ph.end[1] }).player.route.length > 0, at + ' 길이 이어짐'); }
  });
  T.issues.filter(i => i.confirmAt !== undefined).forEach(i => assert.equal(T.phases[i.confirmAt].type, 'crystal'));
  for (const [k, ev] of Object.entries(w.events)) { if (!ev.trial) continue; const TT = w.trials.find(t => t.code === ev.trial); assert.ok(TT, k + ' 재판'); assert.equal(TT.phases[ev.phase].type, 'rebut', k); }   // 재판 밖 사건 코드(MEI_REAL 등, 12-06)는 건너뜀
  const C = w.trials.find(t => t.code === 'J1'); assert.deepEqual(C.then, [{ code: 'K1', defer: true }]); C.phases.find(p => p.type === 'investigate').grant.forEach(g => assert.ok(items.has(g), '조사 지급 ' + g));
});

test('성향: 극 이름·축 id로 기울고, 단계(10·30)·한계(±50), AI p는 축마다 한 번·무게 1~5, 상태 코드 왕복', () => {
  const w = require('../src/world_ch1.json'); let s = E.createWorld(w);
  assert.deepEqual(s.player.pers, { e: 0, b: 0, h: 0, o: 0 });
  E.persAdd(w, s, { '감정': 12, '신중': 31, o: -60 }); assert.deepEqual(s.player.pers, { e: 12, b: -31, h: 0, o: -50 });
  assert.equal(E.persLevel(w, s, 'e'), 1); assert.equal(E.persLevel(w, s, 'b'), -2); assert.equal(E.persLevel(w, s, 'h'), 0); assert.equal(E.persLevel(w, s, 'o'), -2);
  const r = E.applyPers(w, s, '이성+3 이성+ 대담+9 없는축+'); assert.deepEqual(r.state.player.pers, { e: 9, b: -26, h: 0, o: -50 }); assert.deepEqual(r.changed, { e: -3, b: 5 });
  const back = C.unpack(w, C.pack(w, r.state)); assert.deepEqual(back.player.pers, r.state.player.pers);
});

test('성향 사건·자유 판정 간격(12-02): 열린 사건 코드만 한 번, 반대 극으로 다시 와도 무시, 자유 p는 축마다 2시간에 한 번, 상태 코드 왕복', () => {
  const w = require('../src/world_ch1.json'), P = w.pers; assert.equal(P.events.length, 8); assert.equal(P.freeGap, 7200);
  let s = E.createWorld(w); s.clock = 86400 + 8 * 3600; s.day = 2;   // 2일 08:00: K1P2(07~12시)·K1P4 열림, K1P5(19:30~) 안 열림
  const open = E.persOpen(w, s).map(e => e.code); assert.ok(open.includes('K1P2') && open.includes('K1P4') && !open.includes('K1P5'), open.join(','));
  let r = E.applyPers(w, s, "K1P2:대담 K1P5:대담"); assert.deepEqual(r.changed, { b: 3 }); assert.deepEqual(r.events, ['K1P2'], '안 열린 K1P5는 무시');
  s = r.state; assert.ok(!E.persOpen(w, s).some(e => e.code === 'K1P2'), '쓴 사건은 더 안 열림');
  r = E.applyPers(w, s, "K1P2:신중"); assert.deepEqual(r.changed, {}, '같은 사건을 반대 극으로 다시 보내도 무시');
  r = E.applyPers(w, s, '감정+2'); assert.deepEqual(r.changed, { e: 2 }); s = r.state;
  r = E.applyPers(w, s, '감정+2 진실+1'); assert.deepEqual(r.changed, { h: 1 }, '같은 축 자유 판정은 2시간 안에 다시 안 됨');
  s = r.state; const back = C.unpack(w, C.pack(w, s));
  assert.deepEqual(back.player.persUsed, { K1P2: 1 }); assert.equal(C.pack(w, back), C.pack(w, s), '상태 코드 왕복');
  s.clock += 7200; r = E.applyPers(w, s, '감정+2'); assert.deepEqual(r.changed, { e: 2 }, '2시간 뒤에는 다시');
  const b2 = C.unpack(w, C.pack(w, back)); b2.clock = back.clock + 3600; assert.deepEqual(E.applyPers(w, b2, '감정+1').changed, {}, '상태 코드를 거쳐도 남은 간격 유지');
});

test('1일 저녁 장면(12-03): 18:30·19:00 연회장 소집 → 들어가면 장면(시간 멈춤), 자유 발언은 판정 l이 맞아야 다음 단계·거짓말 횟수 저장, 끝나면 20:30·각자 일정, 안 오면 인솔', () => {
  const w = W1, A_ = w.map.areas.findIndex(a => a.name === '연회장'), code = s => s.trial && w.trials[s.trial.i].code;
  const cellIn = s => { const a = w.map.areas[A_]; for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) if (E.walkable(w, x, y) && !s.npcs.some(n => n.x === x && n.y === y)) return { x, y }; };
  let s = E.createWorld(w); assert.equal(E.clock(s.clock).slice(0, 5), '18:00');
  s = E.advance(w, s, 30 * 60 + 5); assert.equal((s.cases.D1A || [])[0], 3, '18:30 연회장 소집'); assert.ok(s.npcs.some(n => (n.queued || []).some(t => t.id === 'gather_D1A') || (n.intent && n.intent.id === 'gather_D1A')));
  const c = cellIn(s); s.player.x = c.x; s.player.y = c.y; s.player.route = []; s = E.advance(w, s, 5);
  assert.equal(code(s), 'D1A', '연회장에 들어가면 규칙 안내 장면'); const t0 = s.clock; s = E.advance(w, s, 600); assert.equal(s.clock, t0, '장면 중에는 시간이 멈춤');
  // 12-07 전지 찾기: 규칙 안내 대사 → 수색(조사 단계, 지도로 풀림) → 프런트를 조사하면 찾음 → 장면 끝 → 연회장에 다시 모여 분배(D1S) → 19:00 저녁
  s = E.trialStep(w, s, 'NEXT'); assert.equal(w.trials[s.trial.i].phases[s.trial.phase].type, 'investigate', '대사 뒤 수색'); assert.ok(s.flags.bat_search);
  assert.ok(!s.npcs.some(n => n.intent && /^gather_D1A/.test(n.intent.id)), '수색이 시작되면 모였던 사람을 풀어 줌');
  const s0 = s; s = E.advance(w, s, 120); assert.ok(s.npcs.some(n => n.intent && /^bat_search_/.test(n.intent.id)), '다른 사람도 방을 둘러봄');
  const fr = w.map.landmarks.find(l => l.id === 'front'), fc = [[fr.x, fr.y], ...(fr.hit || [])].map(([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]).flat().find(([x, y]) => E.walkable(w, x, y));
  s.player.x = fc[0]; s.player.y = fc[1]; s.player.route = []; s = E.dispatch(w, s, { type: 'SEARCH', landmark: 'front' });
  assert.ok(s.flags.bat_by_me && !s.flags.bat_by_npc, '플레이어가 찾음'); assert.equal(s.trial, null); assert.ok(s.flags.d1a_done);
  s = E.advance(w, s, 5); assert.equal((s.cases.D1S || [])[0], 3, '찾으면 연회장으로 다시 모임');
  const c2 = cellIn(s); s.player.x = c2.x; s.player.y = c2.y; s.player.route = []; s = E.advance(w, s, 5); assert.equal(code(s), 'D1S', '분배 장면');
  s = E.trialStep(w, s, 'NEXT'); assert.equal(s.trial, null); assert.ok(s.flags.d1s_done);
  // 마감까지 못 찾으면 카림이 찾은 것으로
  let m = E.advance(w, s0, (w.trials[s0.trial.i].phases[s0.trial.phase].minutes + 1) * 60); assert.ok(m.flags.bat_by_npc && !m.flags.bat_by_me && m.flags.d1a_done, '마감 → 다른 사람이 찾음');
  // 장면 끼어들기(J): 줄 번호(sub)·종류가 상태 코드에 남는다
  const jj = { ...s0, pk: 'J', pend: null, pc: 5, trial: { ...s0.trial, phase: 0, sub: 17 } }, jb = C.unpack(w, C.pack(w, jj)); assert.equal(jb.pk, 'J'); assert.equal(jb.trial.sub, 17);
  s = E.advance(w, s, 7200); assert.equal(code(s), 'D1B', '19:00 저녁 장면(이미 연회장 안)');
  s = E.trialStep(w, s, 'NEXT'); assert.equal(E.clock(s.clock).slice(0, 5), '19:00', '자막 단계에서 19:00');
  s = E.trialStep(w, s, 'NEXT'); assert.equal(w.trials[s.trial.i].phases[s.trial.phase].type, 'speak');
  for (const bad of ['', 'x', '12', undefined]) assert.equal(E.applySpeak(w, s, bad).ok, false, '형식이 틀린 판정은 진행 안 함: ' + bad);
  const q = E.applySpeak(w, s, '?'); assert.ok(q.ok); assert.equal(q.state.player.lies | 0, 0, '판정 불명은 0');
  const r = E.applySpeak(w, s, '2'); assert.ok(r.ok); s = r.state; assert.equal(s.player.lies, 2); assert.equal(w.trials[s.trial.i].phases[s.trial.phase].type, 'talk', '판정 뒤 다음 고정 단계');
  const sp = { ...s, pk: 'S', pend: 'killian', pc: 10 }, back = C.unpack(w, C.pack(w, sp)); assert.equal(back.player.lies, 2); assert.equal(back.pk, 'S'); assert.equal(C.pack(w, back), C.pack(w, sp), '상태 코드 왕복');
  s = E.trialStep(w, s, 'NEXT'); assert.equal(s.trial, null); assert.equal(E.clock(s.clock).slice(0, 5), '20:30', '저녁 장면이 끝나면 20:30');
  assert.ok(!s.npcs.some(n => n.mode === 'busy' && n.intent && /^gather_/.test(n.intent.id)), '각자 일정으로');
  // 안 오면: 방송 3번 → 지배인이 모셔 감(벌칙 없음)
  let f = E.createWorld(w); for (let i = 0; i < 60 && !f.trial; i++) f = E.advance(w, f, 60);
  assert.equal(code(f), 'D1A', '안 와도 인솔되어 장면'); assert.ok(f.flags.d1a_force && f.flags.d1a_call3); assert.equal(E.areaOf(w, f.player.x, f.player.y), A_);
});

test('팔찌 전지: 시간·기능으로 줄고, 교체하면 새로, 0 뒤 1분이면 사망, 상태 코드에 남음', () => {
  const w = require('../src/world_ch1.json'); let s = E.createWorld(w); s.cases = { D1A: [4, 0, 0], D1B: [4, 0, 0] };   // 1일 저녁 장면(시간 멈춤)은 지난 것으로
  let b = E.battery(w, s); assert.equal(b.left, 43200); assert.equal(b.cells, 7);
  s = E.advance(w, s, 3600); assert.equal(E.battery(w, s).left, 43200 - 3600);
  s = E.dispatch(w, s, { type: 'DEVICE', op: 'locate', npcId: 'justin' }); assert.equal(E.battery(w, s).left, 43200 - 3600 - 10800);
  assert.ok(s.player.lastLocate && s.player.lastLocate.id === 'justin');
  s = E.dispatch(w, s, { type: 'DEVICE', op: 'photo' }); s = E.dispatch(w, s, { type: 'DEVICE', op: 'call', minutes: 2 });
  assert.equal(E.battery(w, s).left, 43200 - 3600 - 10800 - 300 - 1200);
  const back = C.unpack(w, C.pack(w, s)); assert.equal(E.battery(w, back).left, E.battery(w, s).left); assert.equal(E.battery(w, back).cells, 7);
  s = E.dispatch(w, s, { type: 'DEVICE', op: 'swap' }); s = E.advance(w, s, 60); assert.equal(E.battery(w, s).left, 43200); assert.equal(E.battery(w, s).cells, 6);
  let q = JSON.parse(JSON.stringify(s)); q.player.batUsed = 43200 - 6900; q = E.dispatch(w, q, { type: 'DEVICE', op: 'locate', npcId: 'justin' });
  assert.equal(E.battery(w, q).left, 6900, '남은 1시간 55분으로는 3시간짜리 조회를 못 함(쓰다 꺼지지 않음)'); assert.ok(q.devShort && q.devShort.op === 'locate');
  q = E.dispatch(w, q, { type: 'DEVICE', op: 'swap' }); q = E.advance(w, q, 60); q = E.dispatch(w, q, { type: 'DEVICE', op: 'locate', npcId: 'justin' });
  assert.equal(E.battery(w, q).left, 43200 - 10800, '일찍 갈아 끼우면(남은 시간은 버려짐) 바로 조회 가능');
  let d = JSON.parse(JSON.stringify(s)); d.player.batUsed = 43200; d = E.advance(w, d, 59); assert.equal(E.battery(w, d).dead, false);
  d = E.advance(w, d, 2); assert.equal(E.battery(w, d).dead, true);
});

test('재판장 문: 공지 전에는 막히고 1·2회 경고, 3회째 게임 오버, 열리면 통과', () => {
  const w = require('../src/world_ch1.json'), G = w.map.guards[0]; let s = E.createWorld(w);
  const [gx, gy] = G.cells[0]; s.player.x = gx - 1; s.player.y = gy; s.player.route = [];
  for (let i = 1; i <= 3; i++) { s = E.dispatch(w, s, { type: 'MOVE_ONE', dx: 1, dy: 0 }); assert.deepEqual([s.player.x, s.player.y], [gx - 1, gy], '들어가면 안 됨'); assert.equal(s.guardHit.n, i); }
  assert.equal(!!s.flags.court_warn1 && !!s.flags.court_warn2 && !!s.flags.court_over, true);
  let o = E.createWorld(w); o.player.x = gx - 1; o.player.y = gy; o.flags.court_open = true;
  o = E.dispatch(w, o, { type: 'MOVE_ONE', dx: 1, dy: 0 }); o = E.advance(w, o, 10); assert.deepEqual([o.player.x, o.player.y], [gx, gy], '열리면 지나감');
});
test('도구가 만드는 문서가 최신: 표정 연결표(EXPRESSION_TABLE.md)·타일 사용 목록(TILE_USAGE.md)', () => {
  for (const tool of ['expr_table.py', 'tile_usage.py']) {   // 12-01 타일 사용 목록 추가 — theme.txt를 바꾸고 문서를 안 고치면 실패
    const r = require('child_process').spawnSync('python3', [require('path').join(__dirname, '../tools/' + tool), '--check'], { encoding: 'utf8' });
    assert.equal(r.status, 0, tool + ': ' + (r.stdout || '') + (r.stderr || ''));
  }
});
test('1장 조 편성(12-03): 1일 저녁 장면에서 정한 다섯 조가 1일 21:00·2일 14:00에 짝과 같은 방(저스틴은 혼자)', () => {
  const area = (x, y) => (W1.map.areas.find(a => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1) || {}).name;
  const P = [['karim', 'clara'], ['killian', 'odile'], ['varun', 'suzune'], ['mei', 'freddie'], ['ruoxi', 'seoha']];
  let s = E.createWorld(W1);
  for (const t of [86400 * 0 + 21 * 3600, 86400 + 14 * 3600]) {
    s = goTo(W1, s, t);
    for (const [p, q] of P) { const a = s.npcs.find(n => n.id === p), b = s.npcs.find(n => n.id === q); assert.equal(area(a.x, a.y), area(b.x, b.y), `${t}초 ${p}-${q}`); }
  }
  let s1 = goTo(W1, E.createWorld(W1), 21 * 3600 + 5 * 60);
  const at = id => { const n = s1.npcs.find(v => v.id === id); return area(n.x, n.y); };
  assert.ok(['주방', '식료품 창고'].includes(at('karim')), '카림·클라라 = 건물 안 부엌 쪽: ' + at('karim'));
  assert.ok(['선착장', '앞마당'].includes(at('odile')), '오딜·킬리언 = 선착장 쪽: ' + at('odile'));
});
// ── 실행기(12-03 개선): 시작하는 테스트 이름을 먼저 찍고, 테스트마다 시간 제한 ──
// TEST_ONLY=정규식 → 이름이 맞는 테스트만, TEST_SKIP=정규식 → 그 테스트 빼고, TEST_MS=1 → 테스트별 시간, TEST_TIMEOUT=초 → 테스트 하나 제한(기본 60초)
// 테스트가 멈추면(무한 반복 등) 감시 스레드가 「멈춤: 테스트 이름」을 찍고 프로세스를 끝낸다 — 본 스레드가 바쁘면 타이머가 돌지 않으므로 별도 스레드(Worker)가 지킴.
// 글은 fs.writeSync로 바로 쓴다(멈춘 뒤 버퍼에 남아 안 보이는 일이 없게).
const fs = require('node:fs'), util = require('node:util'), { Worker } = require('node:worker_threads');
const ONLY = process.env.TEST_ONLY, SKIP = process.env.TEST_SKIP;
const picked = tests.filter(([n]) => (!ONLY || new RegExp(ONLY).test(n)) && !(SKIP && new RegExp(SKIP).test(n)));
if (!picked.length) { fs.writeSync(1, '고른 테스트가 0개 — TEST_ONLY·TEST_SKIP 이름을 확인하세요\n'); process.exit(1); }   // 오타로 0/0 통과가 되지 않게(12-05 GPT 검토)
const LIMIT = Math.max(1, Number(process.env.TEST_TIMEOUT) || 60) * 1000;
const out = s => fs.writeSync(1, s);
// 감시 스레드: sh[0] = 지금 테스트 번호(1부터, 0 = 쉬는 중, -1 = 끝), sh[1] = 바뀔 때마다 1씩 늘어남
const sh = new Int32Array(new SharedArrayBuffer(8));
const dog = new Worker(`
  const { workerData: { sh, names, limit }, parentPort } = require('node:worker_threads'); const fs = require('node:fs');
  parentPort.postMessage('ready');
  for (;;) {
    const g = Atomics.load(sh, 1), k = Atomics.load(sh, 0);
    if (k < 0) break;
    if (Atomics.wait(sh, 1, g, k > 0 ? limit : Infinity) === 'timed-out' && Atomics.load(sh, 0) === k && k > 0) {
      const NL = String.fromCharCode(10);   // 바깥이 템플릿 문자열이라 역슬래시 대신
      fs.writeSync(2, NL + '✗ 멈춤: ' + names[k - 1] + ' — ' + (limit / 1000) + '초 안에 끝나지 않음(TEST_TIMEOUT=초로 늘릴 수 있음)' + NL);
      process.kill(process.pid, 'SIGTERM');
    }
  }`, { eval: true, workerData: { sh, names: picked.map(([n]) => n), limit: LIMIT } });
dog.unref();
// 감시 스레드가 실제로 돌기 시작한 뒤에 테스트를 시작한다(본 스레드가 먼저 바빠지면 감시 스레드가 못 뜸)
dog.once('message', () => {
const mark = k => { Atomics.store(sh, 0, k); Atomics.add(sh, 1, 1); Atomics.notify(sh, 1); };
// 테스트 안의 console.log는 시작 줄을 닫고 다음 줄에 찍는다
let open = false; const log0 = console.log;
console.log = (...a) => { if (open) { out('\n'); open = false; } out(util.format(...a) + '\n'); };
const failed = [];
picked.forEach(([name, fn], i) => {
  out(`▶ ${name}`); open = true; mark(i + 1);
  const t0 = Date.now(); let err = null;
  try { fn(); } catch (e) { err = e instanceof Error ? e : new Error('던진 값: ' + String(e)); }   // throw null·0·''도 실패로(12-05 GPT 검토)
  mark(0);
  const ms = process.env.TEST_MS ? ` (${Date.now() - t0}ms)` : '';
  const head = open ? ' …' : `  └ ${name} …`; open = false;
  if (!err) { pass++; out(`${head} ✓${ms}\n`); } else { failed.push(name); out(`${head} ✗${ms}\n   ${err.message}\n`); }
});
mark(-1); console.log = log0;
out(`${pass}/${picked.length} 통과\n`);
if (perfWarns.length) out('⚠ 성능 경고(실패 아님): ' + perfWarns.join(' / ') + '\n');
if (failed.length) out('실패: ' + failed.join(' / ') + '\n');
process.exit(pass === picked.length ? 0 : 1);
});
