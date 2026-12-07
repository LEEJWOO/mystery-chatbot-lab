// 엔진 회귀 시험용 1장 사본(12-02). 정본 src/world_ch1.json을 메모리에서 복사하고, 1장 대본에 아직 없는 엔진 기능만 시험용으로 덧붙인다.
// (옛 체험판 고정 세계 fixture_world_v1.json을 대신한다 — 동업자 검토표 docs/partner/ENGINE_REGRESSION_REVIEW.md의 「1장 데이터로 재현할 조건」을 따름)
// 덧붙이는 것: 만남(meet)·완료 연쇄(onComplete·queueTask)·중단 기억·찾아오기(call)·일반 대화 사건(TRUE)·장면·갈래·표식·시간대·시험 사건(C1)과 짧은 재판(T1·T1B)·시험 물건.
// 배역: A 클라라(만남을 거는 사람) · B 킬리언(만남 상대, 연회장 탁자 옆에 머묾) · C 카림(전달·찾아오기) · D 메이벨(라운지 바 순회·장면). 나머지 7명은 1장 일정 그대로 움직인다.
const E = require('../src/engine.js');
const CH1 = require('../src/world_ch1.json');
const deep = o => JSON.parse(JSON.stringify(o));
const A = 'clara', B = 'killian', C = 'karim', D = 'mei';
const LM = { arch: 'linen_shelf', desk: 'table', garden: 'bar', notice: 'piano', fountain: 'front' };   // desk = 순서표를 붙이는 자리(연회장 긴 탁자 — 넓어서 사건 때 11명이 모여도 막히지 않음)

function freeNear(w, x, y, taken) {
  for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const p = [x + dx, y + dy]; if (E.walkable(w, p[0], p[1]) && !taken.has(p + '')) { taken.add(p + ''); return p; }
  }
  throw new Error('빈 칸 없음 ' + x + ',' + y);
}

// features: 켤 시험 기능만 고른다(동업자 12-02 제안 — 테스트마다 필요한 것만 켜면 실패 원인을 찾기 쉽다). 생략하면 전부.
//   meet(만남·연쇄·중단 기억) · call(찾아오기) · scene(목격 장면) · branch(갈래·표식·시간대) · event(TRUE 사건) · items(시험 물건) · case(사건 C1·재판 T1/T1B — meet·items 필요)
const ALL = ['meet', 'call', 'scene', 'branch', 'event', 'items', 'case'];
function lab(features = ALL) {
  const on = f => features.includes(f);
  const w = deep(CH1);
  w.kind = 'troemerei-ch1-lab';
  const lm = id => w.map.landmarks.find(l => l.id === id);
  const taken = new Set([w.player.x + ',' + w.player.y, ...w.npcs.filter(n => ![A, B, C, D].includes(n.id)).map(n => n.x + ',' + n.y)]);
  const npc = id => w.npcs.find(n => n.id === id);
  const place = (id, x, y) => { const p = freeNear(w, x, y, taken); npc(id).x = p[0]; npc(id).y = p[1]; };
  place(A, w.player.x + 1, w.player.y);                                  // 플레이어 바로 옆(로비)
  place(B, lm(LM.desk).x, lm(LM.desk).y + 2);                            // 연회장 탁자 옆
  place(C, w.player.x + 8, w.player.y - 4);                              // 1층 복도 쪽
  place(D, lm(LM.notice).x + 1, lm(LM.notice).y + 1);                    // 라운지 바 피아노 옆
  Object.assign(npc(A), { stepSeconds: 5, rel: { trust: 45, affection: 50 } });
  Object.assign(npc(B), { stepSeconds: 8, rel: { trust: 35, affection: 40 } });
  Object.assign(npc(C), { stepSeconds: 7, rel: { trust: 50, affection: 40 } });
  Object.assign(npc(D), { stepSeconds: 9, rel: { trust: 40, affection: 45 } });
  npc(A).agenda = [
    { id: 'meet_lab', kind: 'meet', targetNpc: B, from: '18:00', until: '18:25', durationSeconds: 45, priority: 90, weight: 5, once: true, interruptible: true, onComplete: 'lab_met', onInterrupt: 'meeting_prevented', onInterruptFact: 'lab_missed', onAccompany: 'cancel' },
    { id: 'handover_lab', kind: 'meet', targetNpc: C, ifFlag: 'meeting_prevented', from: '18:00', until: '21:00', durationSeconds: 30, priority: 95, weight: 1, once: true, interruptible: true, onComplete: 'lab_handover' },
    { id: 'bar_break', kind: 'visit', landmark: LM.garden, from: '18:00', until: '23:59', durationSeconds: 100, priority: 10, weight: 3, cooldownSeconds: 180, interruptible: true },
    { id: 'front_walk', kind: 'visit', landmark: LM.fountain, from: '18:00', until: '23:59', durationSeconds: 80, priority: 10, weight: 2, cooldownSeconds: 150, interruptible: true }];
  npc(B).agenda = [
    { id: 'attach_lab', kind: 'visit', landmark: LM.desk, ifFlag: ['meeting_occurred', 'memo_handed'], from: '18:00', until: '23:59', durationSeconds: 30, priority: 80, weight: 1, once: true, interruptible: false, onCompleteFlag: 'order_changed', onCompleteFact: 'lab_attached' }];
  npc(C).agenda = [
    { id: 'deliver_lab', kind: 'meet', targetNpc: B, ifFlag: 'memo_with_taesu', from: '18:00', until: '21:00', durationSeconds: 40, priority: 60, weight: 1, once: true, interruptible: true, onComplete: 'lab_courier' },
    { id: 'post_round', kind: 'visit', landmark: LM.notice, from: '18:00', until: '23:59', durationSeconds: 40, priority: 10, weight: 4, cooldownSeconds: 140, interruptible: true },
    { id: 'fetch_material', kind: 'visit', landmark: LM.desk, from: '18:00', until: '23:59', durationSeconds: 90, priority: 10, weight: 2, cooldownSeconds: 150, interruptible: true },
    { id: 'call_player', kind: 'call', targetPlayer: true, from: '18:20', until: '19:00', durationSeconds: 120, priority: 50, weight: 1, once: true, interruptible: false }];
  npc(D).agenda = [
    { id: 'bar_patrol', kind: 'visit', landmark: LM.garden, from: '18:00', until: '23:59', durationSeconds: 90, priority: 10, weight: 4, cooldownSeconds: 120, interruptible: true },
    { id: 'piano_review', kind: 'visit', landmark: LM.notice, from: '18:00', until: '23:59', durationSeconds: 40, priority: 10, weight: 1, cooldownSeconds: 180, interruptible: true }];
  for (const id of [A, B, C, D]) npc(id).notes = [{ text: '(시험) 메모', unlock: { talked: true } }];
  w.onComplete = [
    { id: 'lab_met', when: { npc: A, task: 'meet_lab', targetNpc: B }, setFlag: 'meeting_occurred', fact: 'lab_met', publicLog: '두 사람이 만남을 마쳤고, 클라라에게 리넨실 방문 일정이 새로 생겼다.',
      queueTask: { id: 'deliver_request', kind: 'visit', landmark: LM.arch, durationSeconds: 70, priority: 100, interruptible: false, once: true, onCompleteFlag: 'delivery_done', onCompleteFact: 'lab_delivered' } },
    { id: 'lab_courier', when: { npc: C, task: 'deliver_lab', targetNpc: B }, setFlag: 'memo_handed', fact: 'lab_courier', publicLog: '카림이 킬리언에게 무언가를 건넸다.' },
    { id: 'lab_handover', when: { npc: A, task: 'handover_lab', targetNpc: C }, setFlag: 'memo_with_taesu', fact: 'lab_handover', publicLog: '클라라가 카림에게 무언가를 건넸다.' }];
  w.flagNames = [...new Set([...w.flagNames, 'meeting_occurred', 'meeting_prevented', 'delivery_done', 'trial_only', 'trial_memo_done', 'memo_handed', 'order_changed', 'memo_with_taesu'])];
  w.facts = [...w.facts,
    { id: 'lab_met', code: 'LB1M', self: { [A]: '(시험) 킬리언에게 메모를 전했다', [B]: '(시험) 클라라에게 메모를 받았다' }, seen: '(시험) 클라라와 킬리언이 이야기하는 걸 봤다', player: '(시험) 클라라와 킬리언이 이야기했다' },
    { id: 'lab_missed', code: 'LB2X', self: { [A]: '(시험) 동행하느라 메모를 직접 전하지 못했다' }, seen: '', player: '' },
    { id: 'lab_delivered', code: 'LB3D', self: { [A]: '(시험) 리넨실 선반에 메모 사본을 두었다' }, seen: '(시험) 클라라가 리넨실 선반에 무언가 두는 걸 봤다', player: '(시험) 클라라가 리넨실 선반에 무언가를 두었다' },
    { id: 'lab_attached', code: 'LB4A', self: { [B]: '(시험) 받은 메모를 탁자 위 순서표에 붙였다' }, seen: '(시험) 킬리언이 순서표에 종이를 붙이는 걸 봤다', player: '(시험) 킬리언이 순서표에 종이를 붙였다' },
    { id: 'lab_courier', code: 'LB5C', self: { [C]: '(시험) 부탁받아 킬리언에게 메모를 전했다', [B]: '(시험) 카림에게서 메모를 받았다' }, seen: '(시험) 카림이 킬리언에게 종이를 건네는 걸 봤다', player: '(시험) 카림이 킬리언에게 종이를 건넸다' },
    { id: 'lab_handover', code: 'LB6H', self: { [A]: '(시험) 메모를 카림에게 맡겼다', [C]: '(시험) 클라라에게 메모를 받았다' }, seen: '(시험) 클라라가 카림에게 종이를 건네는 걸 봤다', player: '(시험) 클라라가 카림에게 종이를 건넸다' }];
  w.events = { ...w.events, TRUE: { npcs: [A], flag: 'true_route', log: '(시험) 진엔딩 루트 표식이 인정되었다.', kinds: ['T', 'I'] } };
  w.markers = [{ flag: 'true_route', token: '#진루트' }];
  w.slots = [{ name: '아침', from: '06:00' }, { name: '오후', from: '12:00' }, { name: '저녁', from: '18:00' }, { name: '밤', from: '22:00' }];
  w.branches = [{ flag: 'meeting_prevented', letter: 'B' }];
  w.scenes = [
    { id: 'meet', title: '(시험) 만남', fact: 'lab_met', caption: '(시험) 클라라와 킬리언' },
    { id: 'd_piano', title: '(시험) 피아노 앞의 메이벨', npc: D, from: '18:00', to: '21:00', caption: '(시험)', near: LM.notice, radius: 1 },
    { id: 'shelf', title: '(시험) 선반 앞의 클라라', fact: 'lab_delivered', caption: '(시험)' }];
  w.items = [...w.items,
    { id: 'memo_copy', name: '(시험) 메모 사본', at: LM.arch, flag: 'delivery_done', desc: '(시험) 사본' },
    { id: 'memo_note', name: '(시험) 순서표 메모', at: LM.desk, flag: 'order_changed', desc: '(시험) 원본' },
    { id: 'button', name: '(시험) 단추', at: LM.garden, from: '1일 18:30', desc: '(시험) 단추' },
    { id: 'work_order', name: '(시험) 순서표', at: LM.desk, flag: 'trial_only', desc: '(시험) 순서표' }];
  const talk = t => ({ type: 'talk', lines: [{ who: 'host', text: '(시험) ' + t }] });
  w.cases = [...w.cases, { id: 'C1', flag: 'order_changed', spot: LM.desk, watchers: [C, D], trial: 'C1', notice: '(시험) 순서표가 바뀌었습니다. 모두 연회장으로.', from: '19:00', wait: 600,
    task: { id: 'gather_C1', kind: 'visit', spread: true, area: '연회장', durationSeconds: 3600, priority: 300, weight: 1, interruptible: false, once: true } }];
  w.trials = [...w.trials,
    { id: 'lab_c1', code: 'C1', kind: 'case', title: '(시험) 순서표 소동', hp: 5, evidence: [], issues: [], phases: [talk('모이셨군요'), { type: 'investigate', grant: ['work_order'], declare: true, afterFound: 50 }, talk('재판을 시작합니다')], then: [{ if: 'meeting_prevented', code: 'T1B' }, { code: 'T1' }] },
    { id: 'lab_t1', code: 'T1', title: '(시험) 재판 A', hp: 5, flag: 'trial_memo_done', evidence: ['memo_copy', 'memo_note', 'button', 'work_order'], issues: [], phases: [talk('A')] },
    { id: 'lab_t1b', code: 'T1B', title: '(시험) 재판 B', hp: 5, flag: 'trial_memo_done', evidence: ['memo_note', 'work_order', 'button'], issues: [], phases: [talk('B')] }];
  // 끈 기능은 덜어 낸다
  const LABN = [A, B, C, D].map(npc);
  if (!on('meet')) { for (const n of LABN) n.agenda = n.agenda.filter(t => t.kind !== 'meet'); w.onComplete = []; }
  if (!on('call')) npc(C).agenda = npc(C).agenda.filter(t => t.kind !== 'call');
  if (!on('scene')) w.scenes = [];
  if (!on('branch')) { w.markers = []; w.slots = []; w.branches = []; }
  if (!on('event')) delete w.events.TRUE;
  if (!on('items')) w.items = w.items.filter(i => !['memo_copy', 'memo_note', 'button', 'work_order'].includes(i.id));
  if (!on('day1')) { w.cases = w.cases.filter(c => c.at == null && !c.onFlag); w.trials = w.trials.filter(t => !t.scene); }   // 1일 저녁 장면(12-03)은 정본 세계 테스트에서만
  if (!on('case')) { w.cases = w.cases.filter(c => c.id !== 'C1'); w.trials = w.trials.filter(t => !['C1', 'T1', 'T1B'].includes(t.code)); }
  return w;
}
module.exports = { lab, ALL, CH1, A, B, C, D, LM, deep };
