/* Troemerei 상태 압축 코덱 v2 — AI가 매 턴 그대로 복사하는 문자열을 최소화한다.
   상태 JSON(약 1,000자 이상) → base64url 약 100~150자. 끝 2바이트는 손상 검사용 체크섬.
   로그는 화면 표시용이라 저장하지 않는다. 경로·타이머·완료 기록은 그대로 보존해 결정성을 유지한다. */
const TroemereiCodec = (() => {
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const MODES = ['idle', 'moving', 'busy', 'paused', 'accompany'];
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const VERSION = 16;   // 16: 플레이어 거짓말 판정 횟수(1일 능력 소개, 화면 비공개) · 13: 플레이어 성향(pers) · 14: 경로의 건너뛰는 칸(계단·정문) 저장 · 15: 성향 사건 사용 표시·자유 판정 남은 간격
  // 플레이어 외형 항목(체크인): 성별·앞머리·뒷머리·머리색·눈 모양·눈동자색·피부·옷·옷 색·장신구
  const LOOK_KEYS = ['g', 'hf', 'hb', 'hc', 'eye', 'ec', 'sk', 'of', 'oc', 'ac'];
  const KINDS = ['', 'T', 'I', 'A', 'P', 'R', 'S', 'J'];   // S: 장면 속 자유 발언(12-03, 1일 능력 소개) · J: 장면 속 끼어들기(12-07, 반응 뒤 trial.sub 줄로 복귀)

  function hash32(text) { let h = 0x811c9dc5; for (const ch of text) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  const hash16 = text => { const h = hash32(text); return (h ^ (h >>> 16)) & 0xffff; };
  // 세계 지문: 맵·일정·후속 규칙·사실·플래그 정의가 하나라도 바뀌면 달라진다 → 옛 코드를 조용히 잘못 읽지 않는다.
  // 세계 지문: 상태 해석·판정에 영향을 주는 규칙은 전부 넣는다(설명 문구·그림은 제외). dataVersion을 올려도 거부된다.
  function fingerprint(w) {
    const strip = o => JSON.parse(JSON.stringify(o, (k, v) => ['desc', 'text', 'caption', 'title', 'profile', 'notes', 'self', 'seen', 'player', 'log', 'publicLog', 'name', 'color', 'symbol', 'icon', 'img'].includes(k) ? undefined : v));
    return hash32(JSON.stringify(strip({ id: w.map.id, v: w.version || 1, dv: w.dataVersion || 0, rows: w.map.rows, areas: w.map.areas.map(a => [a.x0, a.y0, a.x1, a.y1]),
      lm: w.map.landmarks, props: w.map.props || [], npcs: w.npcs, rules: w.onComplete || [], pl: w.player, facts: (w.facts || []).map(f => [f.id, f.code]),
      flags: w.flagNames || [], items: w.items || [], scenes: w.scenes || [], events: w.events || {}, branches: w.branches || [], notices: (w.notices || []).map(n => n.time),
      cases: w.cases || [], rel: ((w.rel || {}).scales || []).map(x => [x.id, x.key, (x.levels || []).length, !!x.opposite]), relGain: [(w.rel || {}).aiStep || 0, (w.rel || {}).firstTalk || {}], slots: w.slots || [], pers: ((w.pers || {}).axes || []).map(a => a.id), persEv: ((w.pers || {}).events || []).map(e => [e.code, e.axis, e.w, e.from, e.until]), persGap: (w.pers || {}).freeGap || 0, markers: w.markers || [], trials: w.trials || [], chapter: w.chapter || 1, search: w.searchSeconds || 0 })));
  }
  function taskTable(w) {
    const list = [];
    const add = t => { if (t && t.id && !list.some(x => x.id === t.id)) list.push(t); };
    for (const n of w.npcs) for (const t of n.agenda || []) add(t);
    for (const r of w.onComplete || []) add(r.queueTask);
    for (const c of w.cases || []) { add(c.task); if (c.gather) { add(c.gather.task); add(c.gather.fetchTask); } } // 사건 발견 시 모두 현장으로 · 재판장 소집·마중
    return list;
  }
  function meta(w) {
    if (w.__codec) return w.__codec;
    const tasks = taskTable(w);
    const facts = (w.facts || []).map(f => f.id);
    const m = { tasks, index: new Map(tasks.map((t, i) => [t.id, i])), flags: w.flagNames || [], facts, fidx: new Map(facts.map((f, i) => [f, i])), fp: fingerprint(w) };
    Object.defineProperty(w, '__codec', { value: m, enumerable: false });
    return m;
  }

  function writer() {
    const b = [];
    const api = {
      byte(v) { b.push(v & 255); },
      uint(v) { v = Math.floor(v); if (v < 0) throw Error('음수 저장 불가'); do { let x = v % 128; v = Math.floor(v / 128); if (v) x |= 128; b.push(x); } while (v); },
      sint(v) { api.uint(v < 0 ? -2 * v - 1 : 2 * v); },
      u32(v) { for (let i = 0; i < 4; i++) b.push((v >>> (i * 8)) & 255); },
      bytes: b,
    };
    return api;
  }
  function reader(b) {
    let p = 0;
    const need = () => { if (p >= b.length) throw Error('상태 코드가 잘렸습니다'); };
    const api = {
      byte() { need(); return b[p++]; },
      uint() { let v = 0, mul = 1, x; do { need(); x = b[p++]; v += (x & 127) * mul; mul *= 128; } while (x & 128); return v; },
      sint() { const v = api.uint(); return v % 2 ? -(v + 1) / 2 : v / 2; },
      u32() { let v = 0; for (let i = 0; i < 4; i++) { need(); v |= b[p++] << (i * 8); } return v >>> 0; },
      done() { return p === b.length; },
    };
    return api;
  }
  function fletcher(bytes) { let a = 0, c = 0; for (const x of bytes) { a = (a + x) % 255; c = (c + a) % 255; } return [a, c]; }
  function toB64(bytes) { let out = '', i = 0; for (; i + 2 < bytes.length; i += 3) { const n = bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2]; out += B64[n >> 18] + B64[n >> 12 & 63] + B64[n >> 6 & 63] + B64[n & 63]; } const r = bytes.length - i; if (r === 1) { const n = bytes[i] << 16; out += B64[n >> 18] + B64[n >> 12 & 63]; } else if (r === 2) { const n = bytes[i] << 16 | bytes[i + 1] << 8; out += B64[n >> 18] + B64[n >> 12 & 63] + B64[n >> 6 & 63]; } return out; }
  function fromB64(text) {
    const clean = String(text || '').trim();
    if (!/^[A-Za-z0-9_-]+$/.test(clean)) throw Error('상태 코드에 허용되지 않은 문자가 있습니다');
    const vals = Array.from(clean, ch => B64.indexOf(ch)), out = [];
    for (let i = 0; i < vals.length; i += 4) { const n = (vals[i] << 18) | ((vals[i + 1] || 0) << 12) | ((vals[i + 2] || 0) << 6) | (vals[i + 3] || 0); out.push(n >> 16 & 255); if (i + 2 < vals.length) out.push(n >> 8 & 255); if (i + 3 < vals.length) out.push(n & 255); }
    return out;
  }

  // 시각: 0은 '없음', 그 외에는 현재 시각과의 차이를 저장해 짧게 만든다.
  const putTime = (o, t, clock) => o.uint(!t ? 0 : (t - clock < 0 ? -2 * (t - clock) - 1 : 2 * (t - clock)) + 1);
  const getTime = (r, clock) => { const v = r.uint(); if (!v) return 0; const z = v - 1; return clock + (z % 2 ? -(z + 1) / 2 : z / 2); };
  function putRoute(o, from, route) {
    // 경로 = 이어진 걸음 조각들. 계단·정문·사다리처럼 한 걸음에 건너뛰는 칸은 조각 사이에 도착 좌표를 그대로 적는다
    // (v14, 12-02: 예전엔 건너뛰는 칸 앞까지만 저장해서 불러온 뒤 길을 다시 찾아 원래 진행과 달라졌다 — 동업자 회귀 검토 재현 1·2).
    const segs = []; let cur = [], q = from;
    for (const p of route) { if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) === 1) cur.push(p); else { segs.push([cur, p]); cur = []; } q = p; }
    segs.push([cur, null]);
    o.uint(segs.length - 1); let prev = from;
    for (const [steps, jump] of segs) {
      o.uint(steps.length); let acc = 0, k = 0;
      for (const p of steps) {
        const d = DIRS.findIndex(([dx, dy]) => prev.x + dx === p.x && prev.y + dy === p.y);
        acc |= d << (k * 2); k++; prev = p;
        if (k === 4) { o.byte(acc); acc = 0; k = 0; }
      }
      if (k) o.byte(acc);
      if (jump) { o.uint(jump.x); o.uint(jump.y); prev = jump; }
    }
  }
  function getRoute(r, from) {
    const jumps = r.uint(), out = []; let prev = from;
    for (let s = 0; s <= jumps; s++) {
      const len = r.uint(); let acc = 0;
      for (let i = 0; i < len; i++) { if (i % 4 === 0) acc = r.byte(); const [dx, dy] = DIRS[(acc >> ((i % 4) * 2)) & 3]; prev = { x: prev.x + dx, y: prev.y + dy }; out.push(prev); }
      if (s < jumps) { prev = { x: r.uint(), y: r.uint() }; out.push(prev); }
    }
    return out;
  }
  const putList = (o, ids, m) => { const set = [...new Set(ids)].filter(id => m.index.has(id)); o.uint(set.length); for (const id of set) o.uint(m.index.get(id)); };
  const getList = (r, m) => { const n = r.uint(), out = []; for (let i = 0; i < n; i++) out.push(task(m, r.uint()).id); return out; };
  const task = (m, i) => { if (!m.tasks[i]) throw Error('상태 코드의 행동 번호가 세계 데이터에 없습니다'); return m.tasks[i]; };
  const putMem = (o, mem, m, clock) => { const list = (mem || []).filter(x => m.fidx.has(x[0])); o.uint(list.length); for (const [f, role, t] of list) { o.uint(m.fidx.get(f)); o.uint(role | 0); o.uint(Math.max(0, clock - t)); } };
  const getMem = (r, m, clock) => { const n = r.uint(), out = []; for (let i = 0; i < n; i++) { const f = m.facts[r.uint()]; if (f === undefined) throw Error('상태 코드의 사실 번호가 세계 데이터에 없습니다'); const role = r.uint(); out.push([f, role, clock - r.uint()]); } return out; };

  function pack(w, s) {
    const m = meta(w), o = writer(), clock = s.clock;
    o.byte(VERSION); o.u32(m.fp);
    o.uint(s.revision || 0); o.uint(s.day || 1); o.uint(clock); o.u32(s.rng >>> 0);
    const fb = Math.ceil(m.flags.length / 8);
    for (let i = 0; i < fb; i++) { let v = 0; for (let j = 0; j < 8; j++) if (s.flags[m.flags[i * 8 + j]]) v |= 1 << j; o.byte(v); }
    o.uint(s.pend ? s.npcs.findIndex(n => n.id === s.pend) + 1 : 0);
    o.byte(Math.max(0, KINDS.indexOf(s.pk || ''))); o.uint(s.pc || 0); o.uint(s.pv ? (w.items || []).findIndex(x => x.id === s.pv) + 1 : 0); // 대화 중 제시한 증거
    o.byte(s.player.x); o.byte(s.player.y); putRoute(o, s.player, s.player.route); putTime(o, s.player.route.length ? s.player.nextMoveAt : 0, clock);
    putMem(o, s.player.mem, m, clock);
    for (const it of w.items || []) { const v = (s.player.items || {})[it.id]; o.uint(v === undefined ? 0 : clock - v + 1); } // 0 = 아직 안 가짐
    { let gv = 0; (w.items || []).forEach((it, i) => { if ((s.player.given || {})[it.id]) gv += 2 ** i; }); o.uint(gv); } // 지배인이 지급한 자료
    // 체크인 외형: 없으면 0. 있으면 1 + 항목 번호들 + 이름(UTF-8)
    { const L = s.player.look; if (!L) o.uint(0); else { o.uint(1); for (const k of LOOK_KEYS) o.uint(Math.max(0, L[k] | 0)); const nb = Array.from(new TextEncoder().encode(String(L.name || '').slice(0, 12))); o.uint(nb.length); nb.forEach(v => o.byte(v)); } }
    for (const a of (w.pers || {}).axes || []) o.uint(Math.max(0, Math.min(100, (((s.player.pers || {})[a.id]) | 0) + 50))); // 성향(−50~+50 → 0~100)
    { let pu = 0; ((w.pers || {}).events || []).forEach((e, i) => { if ((s.player.persUsed || {})[e.code]) pu += 2 ** i; }); o.uint(pu); } // 쓴 성향 사건
    o.uint(Math.max(0, Math.min(99, s.player.lies | 0))); // 거짓말 판정 횟수(12-03)
    { const gap = (w.pers || {}).freeGap || 0; for (const a of (w.pers || {}).axes || []) { const t = (s.player.persFree || {})[a.id]; o.uint(t === undefined || !gap ? 0 : Math.max(0, Math.ceil((t + gap - clock) / 60))); } } // 자유 판정 남은 간격(분)
    for (const sc of w.scenes || []) { const v = (s.player.scenes || {})[sc.id]; o.uint(v === undefined ? 0 : clock - v + 1); } // 목격 장면 해금 시각
    let tk = 0; w.npcs.forEach((n, i) => { if ((s.player.talked || {})[n.id] !== undefined) tk |= 1 << i; }); o.uint(tk); // 말 걸어 본 인물
    const rs = (w.rel || {}).scales || [];
    for (const spec of w.npcs) for (const sc of rs) if (spec.rel && spec.rel[sc.id] !== undefined) { const v = ((s.player.rel || {})[spec.id] || {})[sc.id]; o.uint(Math.max(0, Math.min(100, v === undefined ? spec.rel[sc.id] : v))); } // 관계 값
    for (const c of w.cases || []) { const v = (s.cases || {})[c.id]; if (!v) o.uint(0); else { o.uint(v[0]); o.uint(Math.max(0, clock - v[1])); o.uint(v[2]); } } // 사건 진행
    if (s.trial) { o.uint(s.trial.i + 1); o.uint(s.trial.phase); o.uint(s.trial.hp); o.uint(s.trial.sub); o.uint(s.trial.failed ? 1 : 0); o.uint(s.trial.hold || 0); } else o.uint(0); // 재판 진행
    for (const spec of w.npcs) { const v = (s.player.seen || {})[spec.id]; if (!v) o.uint(0); else { o.uint(v[0] + 2); o.uint(Math.max(0, clock - v[1])); } }
    if (w.device) { o.uint(Math.max(0, clock - (s.player.batAt || 0))); o.uint(Math.round((s.player.batUsed || 0) / 60)); o.uint(s.player.cells | 0); } // 팔찌 전지(끼운 뒤 지난 초·기능 소모 분·예비)
    for (const spec of w.npcs) {
      const n = s.npcs.find(x => x.id === spec.id);
      o.byte(n.x); o.byte(n.y); o.byte(MODES.indexOf(n.mode));
      o.uint(n.intent ? m.index.get(n.intent.id) + 1 : 0);
      putRoute(o, n, n.route);
      putTime(o, n.nextMoveAt, clock); putTime(o, n.busyUntil, clock);
      o.uint(n.blockedSince === null ? 0 : clock - n.blockedSince + 1);
      const done = [...new Set(n.completed)].filter(id => m.index.has(id));
      o.uint(done.length); for (const id of done) { o.uint(m.index.get(id)); o.uint(Math.max(0, clock - (n.lastCompleted[id] || clock))); }
      putList(o, n.excluded, m); putList(o, n.queued.map(t => t.id), m);
      o.uint(n.lastTask && m.index.has(n.lastTask) ? m.index.get(n.lastTask) + 1 : 0);
      putMem(o, n.mem, m, clock);
      const asks = Object.entries(n.asks || {}).filter(([id]) => m.index.has(id)); o.uint(asks.length); for (const [id, k] of asks) { o.uint(m.index.get(id)); o.uint(k); } // 비켜 달라는 부탁 횟수
    }
    const sum = fletcher(o.bytes);
    return toB64([...o.bytes, ...sum]);
  }

  function unpack(w, text) {
    const m = meta(w), all = fromB64(text);
    if (all.length < 6) throw Error('상태 코드가 너무 짧습니다');
    const body = all.slice(0, -2), [a, c] = fletcher(body);
    if (a !== all[all.length - 2] || c !== all[all.length - 1]) throw Error('상태 코드가 손상되었습니다(체크섬 불일치)');
    const r = reader(body);
    if (r.byte() !== VERSION) throw Error('상태 코드 형식 버전이 다릅니다(이전 버전에서 만든 코드)');
    if (r.u32() !== m.fp) throw Error('세계 데이터(맵·일정)가 바뀌어 이 상태 코드를 읽을 수 없습니다');
    const s = { schema: 'TROEMEREI_NPC_V1', version: 1, worldId: w.map.id, logs: [] };
    s.revision = r.uint(); s.day = r.uint(); const clock = s.clock = r.uint(); s.rng = r.u32();
    s.flags = {}; const fb = Math.ceil(m.flags.length / 8);
    for (let i = 0; i < fb; i++) { const v = r.byte(); for (let j = 0; j < 8 && i * 8 + j < m.flags.length; j++) s.flags[m.flags[i * 8 + j]] = !!(v & (1 << j)); }
    const pend = r.uint(); s.pk = KINDS[r.byte()] || ''; s.pc = r.uint(); const pv = r.uint(); s.pv = pv ? ((w.items || [])[pv - 1] || {}).id || '' : '';
    const px = r.byte(), py = r.byte();
    s.player = { x: px, y: py }; s.player.route = getRoute(r, s.player); s.player.nextMoveAt = getTime(r, clock);
    s.player.mem = getMem(r, m, clock); s.player.seen = {}; s.player.items = {};
    for (const it of w.items || []) { const v = r.uint(); if (v) s.player.items[it.id] = clock - (v - 1); }
    s.player.given = {}; { let gv = r.uint(); (w.items || []).forEach((it, i) => { if (Math.floor(gv / 2 ** i) % 2) s.player.given[it.id] = 1; }); }
    { if (r.uint()) { const L = {}; for (const k of LOOK_KEYS) L[k] = r.uint(); const n = r.uint(), nb = []; for (let q = 0; q < n; q++) nb.push(r.byte()); L.name = new TextDecoder().decode(new Uint8Array(nb)); s.player.look = L; } else s.player.look = null; }
    s.player.pers = {}; for (const a of (w.pers || {}).axes || []) s.player.pers[a.id] = r.uint() - 50;
    s.player.lies = 0; s.player.persUsed = {}; { const pu = r.uint(); ((w.pers || {}).events || []).forEach((e, i) => { if (Math.floor(pu / 2 ** i) % 2) s.player.persUsed[e.code] = 1; }); }
    s.player.lies = r.uint();
    s.player.persFree = {}; { const gap = (w.pers || {}).freeGap || 0; for (const a of (w.pers || {}).axes || []) { const v = r.uint(); if (v) s.player.persFree[a.id] = clock + v * 60 - gap; } }
    s.player.scenes = {}; for (const sc of w.scenes || []) { const v = r.uint(); if (v) s.player.scenes[sc.id] = clock - (v - 1); }
    s.player.talked = {}; const tk = r.uint(); w.npcs.forEach((n, i) => { if (tk & (1 << i)) s.player.talked[n.id] = 0; });
    s.player.rel = {}; for (const spec of w.npcs) { const o = {}; for (const sc of ((w.rel || {}).scales || [])) if (spec.rel && spec.rel[sc.id] !== undefined) o[sc.id] = r.uint(); s.player.rel[spec.id] = o; }
    s.cases = {}; for (const c of w.cases || []) { const st = r.uint(); if (st) s.cases[c.id] = [st, clock - r.uint(), r.uint()]; }
    const ti = r.uint(); s.trial = ti ? { i: ti - 1, phase: r.uint(), hp: r.uint(), sub: r.uint(), failed: r.uint(), hold: r.uint() } : null;
    if (s.trial && !(w.trials || [])[s.trial.i]) throw Error('상태 코드의 재판 번호가 세계 데이터에 없습니다');
    for (const spec of w.npcs) { const a = r.uint(); if (a) s.player.seen[spec.id] = [a - 2, clock - r.uint()]; }
    if (w.device) { s.player.batAt = clock - r.uint(); s.player.batUsed = r.uint() * 60; s.player.cells = r.uint(); }
    s.npcs = w.npcs.map(() => {
      const n = { x: r.byte(), y: r.byte() };
      n.mode = MODES[r.byte()]; if (!n.mode) throw Error('NPC 상태 값 오류');
      const it = r.uint(); n.intent = it ? JSON.parse(JSON.stringify(task(m, it - 1))) : null;
      n.route = getRoute(r, n); n.nextMoveAt = getTime(r, clock); n.busyUntil = getTime(r, clock);
      const bs = r.uint(); n.blockedSince = bs ? clock - (bs - 1) : null;
      n.completed = []; n.lastCompleted = {};
      const dn = r.uint(); for (let i = 0; i < dn; i++) { const id = task(m, r.uint()).id; n.completed.push(id); n.lastCompleted[id] = clock - r.uint(); }
      n.excluded = getList(r, m); n.queued = getList(r, m).map(id => JSON.parse(JSON.stringify(m.tasks[m.index.get(id)])));
      const lt = r.uint(); n.lastTask = lt ? task(m, lt - 1).id : '';
      n.meetings = []; n.followOffset = 0; n.mem = getMem(r, m, clock);
      n.asks = {}; const an = r.uint(); for (let i = 0; i < an; i++) { const id = task(m, r.uint()).id; n.asks[id] = r.uint(); }
      return n;
    });
    w.npcs.forEach((spec, i) => { s.npcs[i] = { id: spec.id, ...s.npcs[i] }; });
    s.pend = pend ? s.npcs[pend - 1].id : null;
    if (!r.done()) throw Error('상태 코드 뒤에 알 수 없는 데이터가 있습니다');
    return s;
  }
  return { pack, unpack, hash16, fingerprint };
})();
if (typeof module !== 'undefined') module.exports = TroemereiCodec;
