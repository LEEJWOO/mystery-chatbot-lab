//@조각 10_main — 본체 Troemerei 시작 — 상태·효과(지목 공지·비켜 달라는 말·이동·배율)·입력·AI 인계(send·applyReply)·휴식 skipTo (원래 component.jsx 454~773줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
// AI 출력: <Troemerei s='상태코드' d='이름:대사|*서술' />  (자유 행동 P에만 t='초', 사건 코드는 e='…', 대화 상대의 마음 변화는 r='t+1')
// ── 화면 밖 일반 입력(f='1')의 최신 상태 다리(12-07 사용자: 일반 입력도 정식 행동, 옛 s로 되돌아가지 않기) ──
// UUMMAI 입력창의 글은 화면을 거치지 않아 AI는 마지막으로 채팅에 남은 s만 안다(그 뒤 화면에서 걷거나 대화를 읽은 시간은 채팅에 없다).
// 그래서 같은 페이지의 카드들이 「지금 가장 최신 상태」를 메모리(window)에 적어 두고, 일반 입력 응답 카드는 그것에서 이어 간다.
// 브라우저 저장소가 아니라 메모리라 새로고침하면 비워진다 — 그때는 AI가 옮긴 s에서 이어 가고, 카드에 「최신 상태로 맞추기」 상자를 띄운다.
// (12-07 Codex 검토) UUMMAI는 카드마다 about:srcdoc iframe — 같은 출처면 맨 바깥 창(top)을 함께 쓰므로 top → parent → 자기 창 순서로 시도한다.
//  범위: 맨 바깥 창 주소(대화방 경로)마다 따로 둔다 → 다른 대화방과 섞이지 않음. 같은 대화방 안에서도 「같은 판」일 때만 쓴다(trSameRun).
const TR_LATEST_LOCAL = { code: '', clock: -1, rev: -1, done: {} };
function trLatestBox() {
  let host = null, key = '';
  for (const g of [() => window.top, () => window.parent, () => window]) { try { const w = g(); if (w && w.location && typeof w.location.href === 'string') { host = w; break; } } catch (er) { /* 다른 출처면 다음 */ } }
  if (!host) return TR_LATEST_LOCAL;
  try { key = String(host.location.pathname || ''); } catch (er) { key = ''; }
  const all = host.__TRM_LATEST_BY || (host.__TRM_LATEST_BY = {});
  const box = all[key] || (all[key] = { code: '', clock: -1, rev: -1, done: {} });
  try { window.__TRM_LATEST = box; } catch (er) { /* 시험·점검용 별칭 */ }
  return box;
}
// force: 사용자가 일부러 복원·맞추기를 했을 때 — 더 오래된 상태라도 그것을 최신으로(의도한 되돌리기를 존중)
function trLatestPut(st, force) {
  if (!st) return; const B = trLatestBox(), c = st.clock || 0, rv = st.revision || 0;
  if (!force && (c < B.clock || (c === B.clock && rv < B.rev))) return;
  try { B.code = TroemereiCodec.pack(TN_WORLD, st); B.clock = c; B.rev = rv; } catch (er) { /* 저장 못 하면 다음 기회에 */ }
}
// 같은 판인지: 체크인 외형·이름이 같고, AI가 옮긴 옛 상태(a)의 사건 깃발·기억이 최신 상태(b)에 모두 들어 있고, b가 a보다 늦되 6시간 이내.
//  (상태 코드에 판 고유값이 없어서 쓰는 계통 확인 — 같은 대화방에서 새로 시작한 판이나 다른 판의 상태를 집어 오지 않기 위함)
function trSameRun(a, b) {
  if (!a || !b) return false;
  if (JSON.stringify((a.player || {}).look || null) !== JSON.stringify((b.player || {}).look || null)) return false;
  if (b.clock < a.clock || b.clock - a.clock > 6 * 3600) return false;
  const fa = a.flags || {}, fb = b.flags || {}; if (Object.keys(fa).some(k => fa[k] && !fb[k])) return false;
  const mb = new Set(((b.player || {}).mem || []).map(m => JSON.stringify(m)));
  return ((a.player || {}).mem || []).every(m => mb.has(JSON.stringify(m)));
}
function trHashStr(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
// 일반 입력의 시간 흐름: 「쉬기」(skipTo)와 같은 중단 조건 — 공지 시각, 전지 1분 남음, 누가 곁에 다가옴, 보이는 사건 기록. 위치는 바꾸지 않는다.
function trFreeAdvance(st, sec) {
  const start = TroemereiNPC.dispatch(TN_WORLD, st, { type: 'CLEAR_ROUTE' });
  let end = start.clock + Math.max(0, sec | 0), why = '';
  const note = trNotices(start.clock, end)[0]; if (note) { end = note.t; why = '공지 · ' + trHM(note.t) + ' ' + note.n.text; }
  const b0 = TroemereiNPC.battery(TN_WORLD, start);
  if (b0 && !b0.dead && b0.left <= 60) return { state: start, why: '팔찌 전지가 1분도 남지 않아 시간이 흐르지 않았다' };
  if (b0 && !b0.dead && start.clock + b0.left - 60 < end) { end = start.clock + b0.left - 60; why = '팔찌 전지가 1분 남아 멈췄다'; }
  const near = x => x.npcs.filter(n => n.mode !== 'accompany' && n.mode !== 'moving' && Math.abs(n.x - x.player.x) + Math.abs(n.y - x.player.y) <= 1 && trVisible(x, n)).map(n => n.id);
  const seen0 = new Set(near(start));
  const r = TroemereiNPC.advanceUntil(TN_WORLD, start, end - start.clock, x => near(x).some(id => !seen0.has(id)) || x.logs.some(l => l.visible && (l.type === 'world' || l.type === 'call') && l.time > start.clock));
  if (r.stopped) { const who = near(r.state).filter(id => !seen0.has(id)).map(id => trNpc(id).name), lg = r.state.logs.filter(l => l.visible && l.type === 'world' && l.time > start.clock).slice(-1)[0];
    why = who.length ? trJosa(who.join('·'), '이', '가') + ' 다가와서 멈췄다' : lg ? lg.text : '무슨 일이 생겨 멈췄다'; }
  return { state: r.state, why };
}
function Troemerei({ s = '', t = '', d = '', e = '', k = '', f = '', r = '', p: pTag = '', l: lTag = '' }) {
  const parsed = useMemo(() => TroemereiTalk.parse(d), [d]), lines = useMemo(() => TroemereiTalk.paginate(parsed), [parsed]);
  const free = !!String(f).trim();
  const [boot] = useState(() => {
    // 화면 밖 대화 응답(f)인데 상태 코드가 없으면 새 세계로 시작하지 않고 복원 화면을 띄운다.
    if (!s) return free ? { base: null, error: '화면 밖 대화의 응답에 상태 코드가 없습니다', ev: null } : { base: TroemereiNPC.createWorld(TN_WORLD), error: '', ev: null };
    try {
      let base = TroemereiCodec.unpack(TN_WORLD, s), ev = null, heard = null;
      // 화면 밖(UUMMAI 입력창) 일반 입력의 응답(12-07): 정식 행동이다. 같은 페이지에 더 최신 상태가 있으면 거기서 이어 가고,
      // 시간은 t(플레이어가 적은 걸린 시간, 최대 4시간) 또는 JSX와 같은 글자 수 규칙으로 흐른다(쉬기와 같은 중단 조건). 위치·사건·관계는 바꾸지 않는다.
      // 같은 응답 카드가 다시 그려져도 시간이 두 번 흐르지 않게, 응답(s·t·d)마다 결과를 한 번만 계산해 메모리에 둔다.
      if (free) {
        // 같은 응답인지: s·t·d가 모두 같으면 같은 응답 카드가 다시 그려진 것으로 본다(AI가 다른 턴에서 s·t·d를 글자 하나까지 똑같이 낼 일은 드묾 — 그 경우엔 시간이 한 번만 흐른다).
        const TL = trLatestBox(), key = trHashStr(s + '|' + t + '|' + d), done = TL.done[key];
        if (done) { try { return { base: TroemereiCodec.unpack(TN_WORLD, done.code), error: '', ev: null, heard: null, freeInfo: done.info }; } catch (er) { /* 다시 계산 */ } }
        let b0 = base, src = 's';
        if (TL.code && TL.clock >= base.clock) { try { const lat = TroemereiCodec.unpack(TN_WORLD, TL.code); if (trSameRun(base, lat)) { b0 = lat; src = 'latest'; } else src = 'other'; } catch (er) { /* 옛 세계 코드면 s에서 */ } }
        b0 = { ...TroemereiNPC.clone(b0), pend: null, pk: '', pc: 0 };
        const explicit = String(t).trim() !== '', sec = explicit ? Math.max(0, Math.min(14400, Math.floor(Number(t) || 0))) : TroemereiNPC.talkSeconds(0, trChars(lines));
        const adv = trFreeAdvance(b0, sec), info = { src, from: b0.clock, to: adv.state.clock, asked: sec, explicit, why: adv.why };
        try { TL.done[key] = { code: TroemereiCodec.pack(TN_WORLD, adv.state), info }; } catch (er) { /* 다시 그릴 때 다시 계산 */ }
        return { base: adv.state, error: '', ev: null, heard: null, freeInfo: info };
      }
      // 사건 코드·증언은 화면이 조건을 검사한 뒤에만 상태에 반영한다(대화 시간 반영 전에 검사).
      if (e) { const r = TroemereiNPC.applyEvent(TN_WORLD, base, e); base = r.state; ev = { code: String(e), accepted: r.accepted, reason: r.reason }; }
      // 마음 변화(r): 대화(T·I)·반론(R) 상대에게만, 척도마다 ±1단계까지
      let rc = null; if (r && base.pend && ['T', 'I', 'R'].includes(base.pk)) { const x = TroemereiNPC.applyRel(TN_WORLD, base, base.pend, r); base = x.state; if (Object.keys(x.changed).length) rc = { id: base.pend, changed: x.changed }; }
      // 성향 변화(p): 플레이어가 말이나 행동을 보낸 응답에만(T·I·R·P·A), 축마다 한 번에 조금씩
      let pcg = null; if (pTag && ['T', 'I', 'R', 'P', 'A', 'S', 'J'].includes(base.pk)) { const x = TroemereiNPC.applyPers(TN_WORLD, base, pTag); base = x.state; if (Object.keys(x.changed).length) pcg = x.changed; }
      if (pcg) rc = { ...(rc || {}), pers: pcg };
      // 재판 반론(R)의 응답: 사건 코드가 인정되면 다음 단계(applyEvent가 처리), 아니면 재판 체력 -1. 재판 중에는 시간이 흐르지 않는다.
      // 장면 속 자유 발언(S)의 응답: 거짓말 판정 l이 맞는 형식이면 다음 단계, 아니면 같은 입력 창으로(다시 보내기). 시간은 흐르지 않는다.
      // 장면 속 끼어들기(J, 12-07)의 응답: 반응 대사를 보여 준 뒤 끼어들었던 줄(trial.sub)부터 원래 장면을 잇는다. 시간·단계는 그대로.
      if (base.pk === 'J' && base.trial) return { base: TroemereiNPC.applyTalk(TN_WORLD, base, 0), error: '', ev, heard, rmode: true, tres: '', jres: true, rc };
      if (base.pk === 'S') { const x = TroemereiNPC.applySpeak(TN_WORLD, base, lTag); if (x.ok) base = x.state;
        return { base: TroemereiNPC.applyTalk(TN_WORLD, base, 0), error: '', ev, heard, rmode: true, tres: x.ok ? 'ok' : 'retry', rc }; }
      if (base.pk === 'R') {
        let tres = 'ok';
        if (!(ev && ev.accepted)) { const h = TroemereiNPC.trialHit(TN_WORLD, base); base = h.state; tres = h.result; }
        return { base: TroemereiNPC.applyTalk(TN_WORLD, base, 0), error: '', ev, heard, rmode: true, tres, rc };
      }
      return { base, error: '', ev, heard, rc };
    } catch (err) { return { base: null, error: err.message, ev: null, heard: null }; }
  });
  const replySec = b => (b && b.pk === 'P' && String(t).trim() !== '') ? Math.max(0, Math.min(900, Math.floor(Number(t) || 0))) : TroemereiNPC.talkSeconds(b ? b.pc : 0, trChars(lines));
  const pendNpc = boot.base && boot.base.pend;
  const stRef = useRef(null), trLock = useRef('');
  const [state, setState] = useState(() => !boot.base ? null : (boot.rmode || boot.freeInfo) ? boot.base : (s && !lines.length) ? TroemereiNPC.applyTalk(TN_WORLD, boot.base, replySec(boot.base)) : boot.base);
  // 이 카드의 상태가 지금 가장 최신이면 메모리 다리에 적는다(더 오래된 카드가 다시 그려져도 덮어쓰지 않음).
  useEffect(() => { if (state) trLatestPut(state); }, [state]);
  const [talk, setTalk] = useState(() => boot.base && lines.length && !boot.rmode ? { npc: free ? null : pendNpc || null, idx: 0, shown: 0, cut: false, fresh: false } : null);
  // 받은 응답의 대화 시간을 이미 반영했는지(대사가 있으면 다 읽거나 끊을 때 반영).
  const [consumed, setConsumed] = useState(() => !lines.length || free || !!boot.rmode);
  // 재판 화면 상태(화면 안에서만 쓰는 값)
  const [tv, setTv] = useState(() => ({ reply: !!boot.rmode && lines.length > 0, idx: boot.jres && !lines.length ? (boot.base.trial.sub || 0) : 0, shown: 0, stmt: 0, drawer: false, vote: '', ev: '', fx: boot.rmode && !lines.length ? boot.tres : '', voted: false, g: {} }));
  const [trText, setTrText] = useState('');
  // 재판 대사 타자 효과(대사별 속도)
  const typeRef = useRef(null);
  // 반론: 상대 주장이 흐르다(0) → 끊고 들어가는 컷인(1) → 반론 입력(2)
  useEffect(() => { const R = rbRef.current; if (!R) return; const id = setTimeout(() => setTv(v => { const g = v.g || {};
    if ((g.rb || 0) === 0) { const rs = (g.rs || 0) + 1; return { ...v, g: { ...g, rs, rb: rs > R.cut ? 1 : 0 } }; } return g.rb === 1 ? { ...v, g: { ...g, rb: 2 } } : v; }), R.rb === 1 ? 1150 : R.ms); return () => clearTimeout(id); });
  // 논스톱 증언: 한 글자씩 천천히 → 잠시 머문 뒤 다음 사람 → 끝나면 처음부터(멈춤·발사 중엔 정지)
  useEffect(() => { const N = nsRef.current; if (!N) return; const id = setTimeout(() => setTv(v => { const g = v.g || {}, li = g.li || 0, sh = (g.sh || 0) + 1;
    return { ...v, g: sh > N.lens[li] + N.hold ? { ...g, li: (li + 1) % N.lens.length, sh: 0 } : { ...g, sh } }; }), N.ms); return () => clearTimeout(id); });
  useEffect(() => { const L = typeRef.current; if (!L || tv.shown >= L.len) return; const id = setTimeout(() => setTv(v => ({ ...v, shown: v.shown + 1 })), L.ms); return () => clearTimeout(id); });
  const [menu, setMenu] = useState(null), [readCard, setReadCard] = useState(null); // readCard: 관찰한 표지판 등의 읽을 내용(12-01)
  const [preview, setPreview] = useState(null);
  const [sheet, setSheet] = useState('');
  // 체크인(외형 고르기): 새 게임 첫 화면, 또는 설정에서 다시 열기. AI 호출 없음.
  const [ck, setCk] = useState(null), [ckTick, setCkTick] = useState(0);
  const [ckPg, setCkPg] = useState(0), [ckAns, setCkAns] = useState({}), [ckSig, setCkSig] = useState([]), [ckFx, setCkFx] = useState(''); // 체크인: 쪽·문진 답·서명 획·입장 연출
  const [dbgCol, setDbgCol] = useState(false); TR_DBGCOL = dbgCol;
  const ckShow = !!(state && !state.trial && (ck || (!state.player.look && !state.revision)));
  useEffect(() => { if (!ckShow) return; const h = setInterval(() => setCkTick(v => v + 1), 140); return () => clearInterval(h); }, [ckShow]);
  const [drop, setDrop] = useState(false);
  const [text, setText] = useState('');
  const [pres, setPres] = useState(''); // 대화 중 제시할 증거(소지품 id)
  const [codeText, setCodeText] = useState('');
  // 일반 입력 카드가 최신 상태를 못 받았을 때(새로고침·격리된 화면·다른 판) 「최신 상태로 맞추기」 상자 — 앞 카드의 상태 코드를 붙이면 그 상태에서 이번 응답의 시간을 다시 계산한다.
  const [syncOpen, setSyncOpen] = useState(() => !!(boot.freeInfo && boot.freeInfo.src !== 'latest'));
  const [syncText, setSyncText] = useState('');
  function syncApply() {
    try {
      const v = TroemereiCodec.unpack(TN_WORLD, syncText.trim()), fi = boot.freeInfo || { asked: 0 };
      const adv = trFreeAdvance({ ...TroemereiNPC.clone(v), pend: null, pk: '', pc: 0 }, fi.asked);
      setState(adv.state); trLatestPut(adv.state, true); setSyncOpen(false); setSyncText('');
      setToast('최신 상태로 맞췄습니다 · ' + trHM(v.clock) + ' → ' + trHM(adv.state.clock) + (adv.why ? ' · ' + adv.why : ''));
    } catch (er) { setToast('상태 코드를 읽지 못했습니다: ' + (er && er.message)); }
  }
  const [toast, setToast] = useState(() => {
    if (!boot.base) return '';
    if (free) { const fi = boot.freeInfo; if (!fi) return '화면 밖 대화 · ' + trHM(boot.base.clock) + ' 시점에서 이어집니다';
      const m = Math.round((fi.to - fi.from) / 60);
      return '화면 밖 행동 · ' + trHM(fi.from) + ' → ' + trHM(fi.to) + (m ? ' (' + m + '분)' : '') + (fi.why ? ' · ' + fi.why : '') + (fi.src === 's' ? ' · 마지막으로 보낸 시점에서 이어짐(새로고침 등으로 최신 화면 정보 없음)' : ''); }
    if (boot.ev && boot.ev.accepted) return (boot.base.logs.slice(-1)[0] || {}).text || '';
    if (boot.rc && !trRelHidden(boot.base)) return [boot.rc.id ? trNpc(boot.rc.id).name + ' · ' + Object.entries(boot.rc.changed).map(([sc, d2]) => trRelName(sc) + (d2 > 0 ? ' ▲' : ' ▼')).join(' ') : '',
      boot.rc.pers ? '성향 · ' + Object.entries(boot.rc.pers).map(([id, d2]) => { const a = TR_PERS.find(x => x.id === id); return a ? (d2 > 0 ? a.l : a.r) + ' 쪽으로' : ''; }).join(' · ') : ''].filter(Boolean).join(' / ');
    return s && !lines.length && boot.base.pk ? '응답을 반영했습니다' : '';
  });
  const [manual, setManual] = useState('');
  const [debug, setDebug] = useState(false);
  const [dbgOpen, setDbgOpen] = useState(true), [dbgPlay, setDbgPlay] = useState(true); // 디버그 대화: 오른쪽 버튼 줄 펼침, 직접 재생(보내기 → AI 없이 화면에) — 화면 상태일 뿐 상태 코드에 안 들어감
  const [sent, setSent] = useState('');
  const [scale, setScale] = useState(1);
  const [gal, setGal] = useState(null); // 디버그: 표정·자세 갤러리
  const [badImg, setBadImg] = useState({}); // 불러오지 못한 그림은 임시 그림으로 대체
  const rbRef = useRef(null);
  const nsBox = useRef(null), nsGun = useRef(null), nsRef = useRef(null);
  // 엇갈린 증언: 탄창 높이(안내 줄이 두 줄이 되는 때 포함)를 재서, 대사 띠가 그 위에 붙게 한다 — 긴 대사가 탄창 뒤로 숨지 않게
  useEffect(() => { const g = nsGun.current, bx = nsBox.current; if (g && bx) bx.style.setProperty('--gunH', g.offsetHeight + 'px'); });
  const outRef = useRef(null), padRef = useRef(null), svgRef = useRef(null), farRef = useRef([0, 0]), heardRef = useRef(null);
  // 걷기 연출: 인물별 직전 칸·방향·걸음 수. 칸이 바뀌면 그쪽을 보고 한 걸음 걷는다(우는 좌 그림을 뒤집음).
  const animRef = useRef({}), movedRef = useRef(false), roomRef = useRef(-1);
  const [wokeBy, setWokeBy] = useState(''), [pick, setPick] = useState(null), [found, setFound] = useState(null), [restH, setRestH] = useState(-1), [restM, setRestM] = useState(0);
  const [, setTick] = useState(0);
  // 걷는 인물이 있으면 걷기 칸이 넘어가도록 짧게 다시 그린다(걸음이 끝나면 멈춤).
  // 비켜 달라는 말(엔진 state.block): AI 없이 그 인물의 대본 대사를 재판 대화처럼 흘려 보여 주고, 끝나면 맵으로 돌아온다.
  const blockSeen = useRef('');
  const callSeen = useRef(null);
  useEffect(() => {
    const c = state && (TN_WORLD.cases || []).find(c => c.gather && ((state.cases || {})[c.id] || [])[0] === 3), st = c && (state.cases || {})[c.id]; if (!st || st[0] !== 3 || state.trial) { callSeen.current = null; return; }
    const G = c.gather, n = G.callFlags.filter(f => state.flags[f]).length, forced = !!state.flags[G.forceFlag], key = n + (forced ? 'F' : '');
    if (callSeen.current === null) { callSeen.current = key; if (!n && !forced) return; } else if (callSeen.current === key) return; callSeen.current = key;
    const me = (state.player.look && state.player.look.name) || '손님', here = trArea(state.player.x, state.player.y);
    const door = TN_WORLD.map.landmarks.find(l => l.id === (G.door || 'court_door')), path = door ? TroemereiNPC.route(TN_WORLD, state, state.player, door, { ignorePlayer: true }) : [];
    const names = []; for (const q of path) { const a = trArea(q.x, q.y); if (a !== '통로' && a !== names[names.length - 1] && a !== here) names.push(a); }
    const way = names.length ? '혹시 길을 모르셔서 못 오시는 거라면, 지금 계신 ' + here + '에서 ' + names.join(' → ') + ' 순서로 오시면 됩니다.' : '';
    const what = G.what || '재판', L = forced ? ['기다리게 해 드려 송구합니다만, ' + me + ' 님. 이제 제가 직접 모시겠습니다.', G.what ? '' : '재판에 늦으신 만큼의 책임은 지셔야 합니다.'].filter(Boolean)
      : [['손님 여러분께 안내 말씀 드립니다. ' + me + ' 님, 다른 손님들께서는 ' + G.area + '으로 모이고 계십니다.', me + ' 님께서 오셔야 ' + (G.what ? '안내를' : '재판을') + ' 시작할 수 있습니다.'],
         [me + ' 님. 다시 한번 말씀드립니다. 손님 모두가 모이셨습니다. ' + me + ' 님만 오시면 됩니다.'],
         [me + ' 님, 마지막으로 안내해 드립니다. 잠시 뒤에도 오지 않으시면 제가 직접 모시겠습니다.']][Math.min(n, 3) - 1] || [];
    const lines = [...L, ...(forced ? [] : [way])].filter(Boolean).map(t => ({ speaker: TR_HOST.name, expression: '', text: t, narration: false }));
    setTalk({ npc: null, local: TroemereiTalk.paginate(lines), idx: 0, shown: 0, fresh: false, done: false, block: TR_HOST.name + ' · ' + G.area + ' 호출',
      news: { kind: 'me', look: state.player.look, head: forced ? '모셔 가겠습니다' : me + ' 님 호출', sub: forced ? me + ' 님' : what + ' 소집 · ' + (forced ? '' : n + '번째 안내'), t: trHM(state.clock), place: G.place || ('지하 ' + G.area), ticker: me + ' 님, ' + G.area + '으로 와 주십시오 · 모든 손님이 모여야 ' + (G.what ? '안내를' : '재판을') + ' 시작할 수 있습니다' } });
    setSheet(''); setMenu(null);
  }, [state ? JSON.stringify((TN_WORLD.cases || []).filter(c => c.gather).map(c => [((state.cases || {})[c.id] || [])[0], c.gather.callFlags.map(f => !!state.flags[f]), !!state.flags[c.gather.forceFlag]])) : '']);
  useEffect(() => { const b = state && state.block; if (!b || state.trial) return; const key = b.npc + '@' + b.at; if (blockSeen.current === key) return; blockSeen.current = key;
    setTalk({ npc: b.npc, local: TroemereiTalk.paginate(trBlockLines(state, b)), idx: 0, shown: 0, fresh: false, done: false, block: trNpc(b.npc).name + ' · ' + b.reason, fetch: b.kind === 'fetch' ? b.npc : '' }); setSheet(''); setMenu(null);
  }, [state && state.block ? state.block.npc + '@' + state.block.at : '']);
  useEffect(() => { if (!movedRef.current) return; movedRef.current = false; const id = setTimeout(() => setTick(v => v + 1), TR_FRAME_MS); return () => clearTimeout(id); });

  useEffect(() => {
    // 높이 기준은 화면(screen) 크기로 잡는다. UUMMAI는 컴포넌트를 내용 높이에 맞춘 iframe에 넣으므로
    // innerHeight를 쓰면 '작아짐→iframe 작아짐→더 작아짐' 순환이 생긴다(v0.4 PC·모바일 축소 원인).
    let lastW = -1;
    const fit = () => { const el = outRef.current; if (!el) return; const w = el.getBoundingClientRect().width || TR_W; if (Math.abs(w - lastW) < 1) return; lastW = w;
      const sh = (typeof screen !== 'undefined' && screen.availHeight) || 0; const h = sh > 300 ? sh - 200 : 99999;
      setScale(Math.max(0.6, Math.min(1.6, w / TR_W, h / TR_H))); };
    fit();
    if (typeof ResizeObserver === 'function' && outRef.current) { const ro = new ResizeObserver(fit); ro.observe(outRef.current); return () => ro.disconnect(); }
    if (typeof window !== 'undefined') { window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }
  }, []);
  TR_FLAGS = (state && state.flags) || {};
  typeRef.current = null; nsRef.current = null; rbRef.current = null; // 재판 화면이 그려질 때만 다시 채운다
  const tlines = talk && talk.local ? talk.local : lines; // 디버그 시험 대사는 AI 응답과 따로(시간·기억에 반영 안 함)
  const line = talk && !talk.fresh && !talk.done ? tlines[talk.idx] : null;
  const segsL = line ? trSegs(line.text) : [], chars = Array.from(segsL.map(g => g.t).join('')); // 강조 표기를 뺀 실제 글자
  const full = !line || talk.shown >= chars.length;
  const lastLine = !!line && talk.idx === tlines.length - 1;
  const closed = !!(state && state.trial && !TroemereiNPC.inInvestigation(TN_WORLD, state)); // 조사 마감 뒤: 듣던 대화만 마저 듣는다
  const canInput = talk && !talk.block && !sent && !closed && (talk.fresh || talk.cut || (lastLine && full) || talk.done);
  // 되감아 다시 읽어도 '이미 말해진 위치'는 줄지 않는다(끼어들기 시간·cut 기준).
  if (line) { const [fi, fs] = farRef.current; if (talk.idx > fi || (talk.idx === fi && talk.shown > fs)) farRef.current = [talk.idx, talk.shown]; }
  useEffect(() => {
    if (!line || talk.cut || full) return;
    const id = setInterval(() => setTalk(v => v && ({ ...v, shown: Math.min(chars.length, v.shown + 1) })), 30);
    return () => clearInterval(id);
  }, [talk && talk.idx, talk && talk.cut, full, chars.length]);

  // 이동 중에만 시간이 흐른다. 새 인물이 시야에 들어오면 자동으로 멈춘다.
  useEffect(() => {
    if (!state || sent || talk || !state.player.route.length) return;
    const id = setTimeout(() => {
      const before = new Set(state.npcs.filter(n => trVisible(state, n)).map(n => n.id));
      let next = TroemereiNPC.advance(TN_WORLD, state, TN_WORLD.player.moveSeconds || 4);
      const fresh = next.npcs.filter(n => trVisible(next, n) && !before.has(n.id));
      if (fresh.length && next.player.route.length) { next = TroemereiNPC.dispatch(TN_WORLD, next, { type: 'CLEAR_ROUTE' }); setToast(fresh.map(n => trNpc(n.id).name).join('·') + '이(가) 보여 멈췄다'); }
      setState(next);
    }, 160);
    return () => clearTimeout(id);
  }, [state, sent, talk]);

  if (!state) return <div className="tr-out" ref={outRef} style={{ height: TR_H * scale }}><style>{TN_CSS}</style><div className="tr-card" style={{ transform: `scale(${scale})` }}>
    <div className="tr-err"><b>상태 코드를 읽을 수 없습니다</b><div className="tr-mut">{boot.error}</div>
      <div>직전 인계 메시지의 <b>s=</b> 뒤 값을 붙여넣으면 이어서 진행할 수 있습니다.</div>
      <textarea className="tr-ta" rows={4} value={codeText} onChange={e => setCodeText(e.target.value)} />
      <button style={{ height: 34 }} onClick={() => { try { const v = TroemereiNPC.applyTalk(TN_WORLD, TroemereiCodec.unpack(TN_WORLD, codeText.trim()), 0); setState(v); trLatestPut(v, true); } catch (e) { setToast(e.message); } }}>이 코드로 복원</button>
      <button style={{ height: 34 }} onClick={() => setState(TroemereiNPC.createWorld(TN_WORLD))}>처음부터 시작</button>
      {toast ? <div className="tr-mut">{toast}</div> : null}</div></div></div>;

  const p = state.player, area = TroemereiNPC.areaOf(TN_WORLD, p.x, p.y);
  // 방 하나 = 한 화면. 문 칸(통로)에 서 있으면 직전 방을 계속 보여 준다. 계산은 층 전체 격자 그대로.
  let room = area >= 0 ? area : roomRef.current; if (room < 0) room = 0;
  const roomChanged = roomRef.current >= 0 && roomRef.current !== room; roomRef.current = room;
  const RM = TN_WORLD.map.areas[room], rx0 = (RM.x0 - 1) * TR_CELL, ry0 = (RM.y0 - 1) * TR_CELL, rx1 = (RM.x1 + 2) * TR_CELL, ry1 = (RM.y1 + 2) * TR_CELL;
  const HUD_H = 56, fitAxis = (lo, hi, view, c, off) => hi - lo <= view ? lo - (view - (hi - lo)) / 2 - off : Math.max(lo - off, Math.min(hi - view, c - view / 2));
  const camX = fitAxis(rx0, rx1, TR_W, (p.x + .5) * TR_CELL, 0);
  const camY = fitAxis(ry0, ry1, TR_H - HUD_H, (p.y + .5) * TR_CELL + 20, HUD_H);
  const inRoom = (x, y) => x >= RM.x0 - 1 && x <= RM.x1 + 1 && y >= RM.y0 - 1 && y <= RM.y1 + 1;
  const busy = !!sent;

  function act(a) { if (busy) return; setState(v => TroemereiNPC.dispatch(TN_WORLD, v, a)); }
  function step(dx, dy) {
    setPreview(null);
    { const b = TroemereiNPC.battery(TN_WORLD, state); if (b && b.dead) return; }
    // 바로 옆(상하좌우 1칸) 인물 쪽으로 한 칸 더 가려 하면, 그 인물을 눌렀을 때와 같은 행동 창을 연다.
    const P0 = state.player, nb = !P0.route.length && state.npcs.find(n => n.x === P0.x + dx && n.y === P0.y + dy && (debug || trVisible(state, n)));
    if (nb) { padUp(); keyRef.current = ''; setMenu({ kind: 'npc', id: nb.id }); return; }
    setMenu(null);
    setState(v => { if (v.player.route.length) return v; const a = TroemereiNPC.dispatch(TN_WORLD, v, { type: 'MOVE_ONE', dx, dy }); return a.player.route.length ? TroemereiNPC.advance(TN_WORLD, a, TN_WORLD.player.moveSeconds || 4) : a; });
  }
  function padDown(dx, dy) { if (busy) return; step(dx, dy); clearInterval(padRef.current); padRef.current = setInterval(() => step(dx, dy), 240); }
  function padUp() { clearInterval(padRef.current); padRef.current = null; }
  // 키보드 방향키 = 십자 패드(누르고 있으면 계속 걷는다). 글 입력 중에는 무시.
  const keyRef = useRef('');
  // 막는 칸(지배인 등)에 부딪히면 경고 대사를 띄운다. 경고 수를 넘기면 게임 오버.
  const [guardMsg, setGuardMsg] = useState(null), guardRef = useRef(state.guardHit ? state.guardHit.at : -1);
  useEffect(() => { const h = state.guardHit; if (!h || h.at === guardRef.current) return; guardRef.current = h.at;
    const G = (TN_WORLD.map.guards || []).find(x => x.id === h.id); if (G) { padUp(); keyRef.current = ''; setGuardMsg({ who: G.who, text: (G.lines || [])[Math.min(h.n, (G.lines || []).length) - 1] || '', over: !!state.flags[G.over] }); } });
  useEffect(() => {
    // 방향키는 e.key, WASD는 e.code(한글 입력 상태에서도 같은 자판 위치로 동작).
    const K = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
    const kid = e => K[e.key] ? e.key : K[e.code] ? e.code : '';
    const typing = e => /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
    const down = e => {
      if (typing(e)) return;
      if (e.key === 'Escape') { e.preventDefault(); if (sheet) setSheet(''); else if (menu) setMenu(null); else setSheet('home'); return; }
      if (e.code === 'Space') { const r = outRef.current, el = r && [...r.querySelectorAll('[data-adv]')].pop(); if (el) { e.preventDefault(); if (!e.repeat) el.click(); } return; }
      const id = kid(e), d = K[id]; if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
      if (talk || sheet || gal) return;   // 대화창·시트가 열려 있으면 이동하지 않는다
      e.preventDefault(); if (keyRef.current === id) return; keyRef.current = id; padDown(d[0], d[1]); };
    const up = e => { const id = kid(e); if (!id || keyRef.current !== id) return; keyRef.current = ''; padUp(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); const bl = () => { if (keyRef.current) { keyRef.current = ''; padUp(); } }; window.addEventListener('blur', bl);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', bl); };
  });

  function tapMap(e) {
    if (busy) return;
    const r = svgRef.current.getBoundingClientRect();
    const x = Math.floor((camX + (e.clientX - r.left) * TR_W / r.width) / TR_CELL), y = Math.floor((camY + (e.clientY - r.top) * TR_H / r.height) / TR_CELL);
    // 인물 그림은 1.5칸 높이라 머리 쪽(한 칸 위)을 눌러도 그 인물로 본다.
    const who = state.npcs.find(n => n.x === x && (n.y === y || n.y === y + 1) && (debug || trVisible(state, n)));
    if (who) { setPreview(null); setMenu({ kind: 'npc', id: who.id }); return; }
    const lm = TN_WORLD.map.landmarks.find(l => (l.x === x && l.y === y || (l.hit || []).some(h => h[0] === x && h[1] === y)) && TroemereiNPC.areaOf(TN_WORLD, l.x, l.y) === room);
    if (lm) { setPreview(null); setMenu({ kind: 'lm', id: lm.id }); return; }
    setMenu(null);
    { const G = (TN_WORLD.map.guards || []).find(g2 => g2.cells.some(q => q[0] === x && q[1] === y)); if (G && !state.flags[G.open] && Math.abs(x - p.x) + Math.abs(y - p.y) === 1) { setPreview(null); step(x - p.x, y - p.y); return; } }
    if (!TroemereiNPC.walkable(TN_WORLD, x, y, state)) { setPreview(null); return; }
    const ta = TroemereiNPC.areaOf(TN_WORLD, x, y);
    // 다른 방(문 너머)도 눌러서 갈 수 있다. 그 방 사람은 들어가기 전까지 보이지 않는다.
    if (preview && preview.x === x && preview.y === y) { setPreview(null); act({ type: 'MOVE_TO', x, y }); return; }
    const path = TroemereiNPC.route(TN_WORLD, state, p, { x, y }, { ignorePlayer: true });
    if (!path.length) { setPreview(null); return; }
    setPreview({ x, y, path, sec: path.length * (TN_WORLD.player.moveSeconds || 4) });
  }

  function npcContext(next, id) {
    const n = next.npcs.find(v => v.id === id), name = trNpc(id).name;
    const mem = (n.mem || []).slice(-5).map(m => trHM(m[2]) + ' ' + trMemCode(m[0], m[1]));
    const rel = trRelLine(next, id);
    return [name + ' 상태: ' + TroemereiNPC.describe(TN_WORLD, next, n), rel ? name + ' → 플레이어: ' + rel : '', mem.length ? name + ' 기억: ' + mem.join(' / ') : ''];
  }
  // 추리(A)·자유 행동(P): 지금 같은 방에서 보이는 사람과 그들이 하던 일(대상이 없으므로 현장 인물을 알려 준다)
  function presentLine(next) { const v = next.npcs.filter(n => trVisible(next, n)); return '함께 있는 사람: ' + (v.length ? v.map(n => trNpc(n.id).name + '(' + TroemereiNPC.describe(TN_WORLD, next, n) + ')').join(', ') : '없음'); }
  function meLine(next) { const L = next.player.look; if (!L) return ''; const pl = TR_PERS.map(a => { const lv = TroemereiNPC.persLevel(TN_WORLD, next, a.id); return lv ? trPersWord(a, lv) : ''; }).filter(Boolean);
    const ev = TroemereiNPC.persOpen(TN_WORLD, next).map(e => '성향' + e.code);   // 열린 성향 사건(로어북 「성향+코드」가 상황을 알려 줌, 12-02)
    return '나: ' + L.name + ' (' + AV.g[L.g] + ')' + (pl.length ? ' · 성향: ' + pl.join(', ') : '') + (ev.length ? ' · 열린 성향 사건: ' + ev.join(', ') : ''); }
  function evidLine(next) { const it = (TN_WORLD.items || []).filter(x => (next.player.items || {})[x.id] !== undefined); return it.length ? '내 증거: ' + it.map(x => x.name).join(', ') : ''; }
  // A·P: 현장 인물마다 관계와 최근 기억(코드). 반응할 사람이 아는 것만 넘긴다.
  function presentCtx(next) { return next.npcs.filter(n => trVisible(next, n)).flatMap(n => npcContext(next, n.id).slice(1)); }
  function settledLine(next) { const T = next.trial; if (!T) return ''; const TR = TN_WORLD.trials[T.i]; const done = (TR.issues || []).filter(x => { let last = -1; TR.phases.forEach((p, i) => { if (p.issue === x.id) last = i; }); return last >= 0 && T.phase > last; });
    return done.length ? '재판에서 확정된 것: ' + done.map(x => x.q + ' → ' + x.a).join(' / ') : ''; }
  function clueLine(next) { const c = (next.player.mem || []).slice(-6).map(m => trFact(m[0], m[1], 'player')); return c.length ? '내 단서: ' + c.join(' / ') : ''; }
  function applyReply(kind) {
    if (!lines.length || consumed) return state;
    const full = replySec(boot.base);
    const [fi, fs] = farRef.current;
    // 증언(k)은 그 줄을 실제로 끝까지 들은 경우에만 단서가 된다(끼어들어 끊으면 뒤쪽 증언은 무효).
    let base = boot.base;
    if (k) {
      const [os, oc] = TroemereiTalk.origPos(lines, fi, fs), heardAll = kind !== 'I';
      const items = TroemereiNPC.parseK(k).map(x => ({ ...x, at: x.line ? Math.min(parsed.length, x.line) - 1 : parsed.length - 1 }));
      const ok = items.filter(x => heardAll || x.at < os || (x.at === os && oc >= Array.from((parsed[os] || { text: '' }).text).length));
      const r = TroemereiNPC.hearFacts(TN_WORLD, base, ok);
      base = r.state; heardRef.current = { raw: String(k), accepted: r.accepted, rejected: [...r.rejected, ...items.filter(x => !ok.includes(x)).map(x => [x.code, '끊겨서 못 들음'])] };
    }
    return TroemereiNPC.applyTalk(TN_WORLD, base, kind === 'I' ? TroemereiTalk.partialSeconds(lines, fi, fs, boot.base.pc) : full);
  }
  function send(kind, opt) {
    const pIt = !opt && pres ? (TN_WORLD.items || []).find(x => x.id === pres) : null;
    const msg = (opt && opt.text) || text.trim() || (pIt ? '(' + pIt.name + '을(를) 내민다)' : ''); if (!msg || busy) return;
    const chars = Array.from(msg).length;
    let next = applyReply(kind), target = '', ctx = [], cut = '';
    if (kind === 'I') { const [os, oc] = TroemereiTalk.origPos(lines, farRef.current[0], farRef.current[1]); cut = `${os + 1}/${parsed.length}:${oc}`; }
    const id = (opt && opt.npc) || ((kind === 'T' || kind === 'I') && talk ? talk.npc : null);
    if (id) {
      next = TroemereiNPC.dispatch(TN_WORLD, next, { type: 'TALK_REQUEST', npcId: id, kind, chars });
      if (next.pend !== id) { setToast('지금은 말을 걸 수 없습니다'); return; }
      target = trNpc(id).name; ctx = [meLine(next), ...npcContext(next, id), opt && opt.situation, pIt ? '제시한 증거: ' + pIt.name + '(' + pIt.desc + ')' : '', clueLine(next), evidLine(next)];
      next = { ...next, pv: pIt ? pIt.id : '' };
    } else {
      next = { ...TroemereiNPC.clone(next), pk: kind === 'T' ? 'P' : kind, pc: chars, pend: null, pv: '' };
      ctx = [meLine(next), presentLine(next), ...presentCtx(next), clueLine(next), evidLine(next)];
    }
    const code = TroemereiCodec.pack(TN_WORLD, next);
    const message = TroemereiTalk.handoff({ kind: id ? kind : (kind === 'T' ? 'P' : kind), target, cut, where: trArea(next.player.x, next.player.y), time: next.day + '일 ' + trHM(next.clock), marks: TroemereiNPC.markers(TN_WORLD, next), ctx, text: msg, code });
    // 전송 함수가 없으면 보낼 문장을 직접 보여 준다. 실패하면(비동기 포함) 잠금을 풀고 원래 상태로 돌린다.
    if (typeof sendMessage !== 'function') { setManual(message); return; }
    const prev = { state, consumed };
    const fail = err => { setState(prev.state); setConsumed(prev.consumed); setSent(''); setToast('전송 실패: ' + ((err && err.message) || '알 수 없는 오류') + ' · 다시 보내 주세요'); };
    try {
      const r = sendMessage(message);
      setState(next); setConsumed(true); setSent(message); setText(''); setDrop(false); setPres('');
      if (r && typeof r.then === 'function') r.then(v => { if (v === false) fail(); }, fail);
    } catch (e) { fail(e); }
  }
  function heardToast() { const h = heardRef.current; if (h && h.accepted.length) setToast('단서 추가: ' + trNpc(boot.base.pend).name + '의 증언 ' + h.accepted.length + '건'); }
  function endTalk() {
    if (talk && talk.fetch) { setState(v => TroemereiNPC.dispatch(TN_WORLD, v, { type: 'FETCH_REPLY', npcId: talk.fetch, go: false })); setTalk(null); return; } // 마중을 넘기고 닫으면 '조금만 있다 갈게'
    if (talk && talk.block) { setToast(talk.block); setTalk(null); return; } // 비켜 달라는 대본 대화는 AI 응답과 무관
    if (!consumed) { const nx = applyReply('T'); setState(nx); setConsumed(true); heardToast(); }
    setTalk(null); setText(''); setDrop(false); setPres('');
  }
  function talkAction(type) {
    let next = applyReply(talk.cut ? 'I' : 'T'); setConsumed(true); heardToast();
    if (type === 'LOOK') { setState(next); setTalk(v => ({ ...v, done: true })); setToast(trNpc(talk.npc).name + ' · ' + TR_IMP[next.npcs.find(n => n.id === talk.npc).mode]); setDrop(false); return; }
    next = TroemereiNPC.dispatch(TN_WORLD, next, { type, npcId: talk.npc });
    setState(next); setTalk(null); setDrop(false); setToast((next.logs[next.logs.length - 1] || {}).text || '');
  }
  // 시간 건너뛰기: 공지 시각, 새로 보이는 인물, 보이는 사건 기록에서 멈춘다.
  function skipTo(target, exact) {
    if (busy) return;
    const start = TroemereiNPC.dispatch(TN_WORLD, state, { type: 'CLEAR_ROUTE' });
    // 시각 지정(exact)은 공지에서 멈추지 않고 그 시각까지 간다(지나간 공지는 알림으로만). 다른 쉬기는 공지 시각에서 멈춘다.
    const passed = trNotices(start.clock, target), note = exact ? null : passed[0]; let end = note ? note.t : target;
    // 쉬는 동안 팔찌 전지가 1분 남는 시각이 오면 거기서 멈춘다.
    const b0 = TroemereiNPC.battery(TN_WORLD, start);
    // 전지가 1분 이하로 남았으면 쉬지 않는다(쉬는 사이 그대로 사망하는 함정 방지) — 먼저 갈아 끼우게 팔찌 화면을 연다.
    if (b0 && !b0.dead && b0.left <= 60) { setToast(b0.left > 0 ? '팔찌 전지가 1분도 남지 않았다 — 전지를 갈아 끼운 뒤에 쉴 수 있다' : '전지가 다 됐다 — 먼저 전지를 갈아 끼워야 한다'); setSheet('dev'); return; }
    const batStop = b0 && b0.left > 60 && start.clock + b0.left - 60 < end ? start.clock + b0.left - 60 : 0; if (batStop) end = batStop;
    // 지나가는 사람(이동 중)은 무시하고, 누군가 내 곁(1칸)에 멈춰 서면 멈춘다.
    const near = x => x.npcs.filter(n => n.mode !== 'accompany' && n.mode !== 'moving' && Math.abs(n.x - x.player.x) + Math.abs(n.y - x.player.y) <= 1 && trVisible(x, n)).map(n => n.id);
    const seen0 = new Set(near(start));
    const r = TroemereiNPC.advanceUntil(TN_WORLD, start, end - start.clock, x => near(x).some(id => !seen0.has(id)) || x.logs.some(l => l.visible && (l.type === 'world' || l.type === 'call') && l.time > start.clock));
    const s2 = r.state, who = near(s2).filter(id => !seen0.has(id)).map(id => trNpc(id).name);
    const lg = s2.logs.filter(l => l.visible && l.type === 'world' && l.time > start.clock).slice(-1)[0];
    setState(s2); setSheet(''); setPreview(null); setMenu(null);
    const cl = TroemereiNPC.caller(TN_WORLD, s2); setWokeBy(r.stopped && cl ? cl.id : '');
    if (batStop && !r.stopped && s2.clock >= batStop) { setToast('팔찌 전지가 1분 남아 쉬던 것을 멈췄다'); return; }
    setToast(r.stopped ? (who.length ? trJosa(who.join('·'), '이', '가') + ' 다가와서 쉬던 것을 멈췄다' : lg ? lg.text : '무슨 일이 생겨 멈췄다') : note ? '공지 · ' + trHM(note.t) + ' ' + note.n.text + (note.n.place ? ' (' + note.n.place + ')' : '') : TroemereiNPC.clock(s2.clock).slice(0, 5) + '까지 쉬었다');
  }
  stRef.current = state;
  if (!state || !state.trial) trLock.current = '';
