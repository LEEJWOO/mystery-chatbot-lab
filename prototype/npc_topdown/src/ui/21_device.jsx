//@조각 21_device — 모듈 — 팔찌(전지·층 지도·공지 trNews·위치 조회 카메라·전체 지도 TrWorldMap·단말 메뉴 trSheet·휴식 trRest) (원래 component.jsx 1474~1681줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
// ---------- 팔찌 ----------
// 팔찌 전지 남은 시간: 시계와 헷갈리지 않게 「11시간 59분」(12-02 사용자)
const trBatLeft = sec => { const m = Math.max(0, Math.floor(sec / 60)), h = Math.floor(m / 60); return h ? h + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '') : (m % 60) + '분'; };
const trDur = sec => { const m = Math.max(0, Math.floor(sec / 60)), h = Math.floor(m / 60); return h ? h + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '') : (m % 60) + '분'; };
function trBatPill(state, onClick) {
  const b = TroemereiNPC.battery(TN_WORLD, state); if (!b) return null;
  const low = b.left < 3600, pct = Math.max(0, Math.min(1, b.left / b.cap));
  return <button className={'tr-pill tr-bat' + (low ? ' low' : '')} onClick={onClick} title="팔찌 전지">
    <span className="tr-batbar"><i style={{ width: (pct * 100).toFixed(0) + '%' }} /></span>{trBatLeft(b.left)}<small>×{b.cells}</small></button>;
}
// SD(데포르메) 얼굴 아이콘. 없으면 스탠딩 그림에서 잘라 낸 얼굴로 대신한다.
function trSd(id, size) { const s = (TR_A.sd || {})[id]; return s ? <img src={trUrl(s)} alt="" width={size} height={size} style={{ display: 'block', width: size, height: size }} /> : trPortrait(id, size, size); }
// 층 축약 지도: 그 층의 칸을 줄여서 그리고, 대상 위치에 빛나는 빨간 점 + 얼굴 말풍선.
function trFloorMap(x, y, id, W0) {
  const M = TN_WORLD.map, L = (M.levels || []).find(l => x >= l.x0 && x <= l.x1 && y >= l.y0 && y <= l.y1) || { name: '', x0: 0, y0: 0, x1: M.width - 1, y1: M.height - 1 };
  const cols = L.x1 - L.x0 + 1, rows = L.y1 - L.y0 + 1, k = Math.min(W0 / cols, 220 / rows), cells = [];
  for (let yy = L.y0; yy <= L.y1; yy++) for (let xx = L.x0; xx <= L.x1; xx++) { const wall = M.rows[yy][xx] === '#', tc = trTerrain(xx, yy); if (wall && !tc) continue; const i = TroemereiNPC.areaOf(TN_WORLD, xx, yy);
    cells.push(<rect key={xx + '-' + yy} x={(xx - L.x0) * k} y={(yy - L.y0) * k} width={k + .3} height={k + .3} fill={wall ? tc : i >= 0 ? ((M.areas[i] || {}).color || '#3a4656') : '#4a5260'} />); }
  const px = (x - L.x0 + .5) * k, py = (y - L.y0 + .5) * k, area = trArea(x, y);
  return <div className="tr-fmap"><div className="tr-mut">{L.name} · {area}</div>
    <div style={{ position: 'relative', width: cols * k, height: rows * k, margin: '4px auto' }}>
      <svg width={cols * k} height={rows * k} style={{ display: 'block', background: '#0f1a27', borderRadius: 4 }}>{cells}
        <circle cx={px} cy={py} r={k * 1.6 + 3} fill="#ff3b3b" opacity=".25" className="tr-ping" /><circle cx={px} cy={py} r={Math.max(3, k * .7)} fill="#ff3b3b" stroke="#fff" strokeWidth="1" /></svg>
      <div className={'tr-fbub' + ((TR_A.sd || {})[id] ? ' sd' : '')} style={{ left: px + 8, top: py - 54 }}>{trSd(id, 42)}</div></div></div>;
}
// 지배인 공지 화면(속보풍): 긴급 표식·LIVE·시각·제목·흐르는 자막. 그림 파일 없이 코드로 그리고, 인물 사진은 기존 초상을 흑백으로 액자에 넣는다(시험용 — 나중에 전용 그림으로 바꿀 자리).
// o: { kind: 'dead'|'call', id?(인물), head, sub?, t, place?, ticker }
function trNews(o) {
  const dead = o.kind === 'dead', tk = o.ticker || '';
  return <div className={'tr-news ' + (o.kind || '')}>
    <div className="tr-news-top"><b className="tr-news-urg">긴급</b><span>호텔 레브리 · 안내 방송</span><i className="tr-news-live"><u />LIVE</i><time>{o.t || ''}</time></div>
    <div className="tr-news-body">
      {o.kind === 'me' ? <div className="tr-news-frame me"><div className="tr-news-me">{o.look ? (TR_A.parts ? trAvatarImg(o.look, .47, { left: -15, top: -23 }) : null) : null}</div></div>
      : dead && o.id ? <div className="tr-news-frame"><div className="tr-news-ph">{trPortrait(o.id, 92, 118)}</div>
        <svg className="tr-news-rib" viewBox="0 0 40 40" aria-hidden="true"><path d="M0 0 L40 40 M14 0 L40 26" /></svg></div>
        : <svg className="tr-news-icon" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" /><path d="M20 44 L36 28 M30 22 l12 12 M26 26 l8 -8 l12 12 l-8 8 Z M14 50 h22" /></svg>}
      <div className="tr-news-txt"><div className="tr-news-kick">{dead ? '사망 확인' : o.kind === 'me' ? '호출' : '안내'}</div><div className="tr-news-head">{o.head}</div>
        {o.sub ? <div className="tr-news-sub">{o.sub}</div> : null}{o.place ? <div className="tr-news-meta">{o.place}</div> : null}</div>
    </div>
    <svg className="tr-news-scan" aria-hidden="true"><defs><pattern id="trNewsScan" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".22" /></pattern></defs><rect width="100%" height="100%" fill="url(#trNewsScan)" /></svg>
    {tk ? <div className="tr-news-tick"><b>속보</b><div><span>{tk}　◆　{tk}　◆　</span></div></div> : null}
  </div>;
}
// 위치 조회 결과(감시 카메라풍 SVG). 그림 파일 없이 코드로 그린다 — 지도 그림 위에 화면 틀·주사선·조준선·빨간 점.
// o: { id, x, y, at(초) | area·day·t, w, h, still(애니메이션 없이 마지막 장면), pip(작은 창) }
function trCamSpot(o) {
  if (o.area) { const a = TN_WORLD.map.areas.find(v => v.name === o.area); if (a) return { x: Math.floor((a.x0 + a.x1) / 2), y: Math.floor((a.y0 + a.y1) / 2) }; }
  return { x: o.x | 0, y: o.y | 0 };
}
function trLocateCam(o) {
  const M = TN_WORLD.map, sp = trCamSpot(o), x = sp.x, y = sp.y;
  const L = (M.levels || []).find(l => x >= l.x0 && x <= l.x1 && y >= l.y0 && y <= l.y1) || { name: '', x0: 0, y0: 0, x1: M.width - 1, y1: M.height - 1 };
  const cols = L.x1 - L.x0 + 1, rows = L.y1 - L.y0 + 1, k = Math.min((o.w || 320) / cols, (o.h || 240) / rows), W = cols * k, H = rows * k;
  const px = (x - L.x0 + .5) * k, py = (y - L.y0 + .5) * k, area = o.area || trArea(x, y), img = TR_A.map, nm = trNpc(o.id).name;
  const day = o.day || (o.at != null ? Math.floor(o.at / 86400) + 1 : 1), hm = o.t || (o.at != null ? trHM(o.at) : '--:--'), s0 = o.at != null ? Math.floor(o.at % 60) : 0;
  const cells = [];
  if (!img) for (let yy = L.y0; yy <= L.y1; yy++) for (let xx = L.x0; xx <= L.x1; xx++) { const wall = M.rows[yy][xx] === '#', tc = trTerrain(xx, yy); if (wall && !tc) continue; const i = TroemereiNPC.areaOf(TN_WORLD, xx, yy);
    cells.push(<rect key={xx + '-' + yy} x={(xx - L.x0) * k} y={(yy - L.y0) * k} width={k + .3} height={k + .3} fill={wall ? tc : i >= 0 ? ((M.areas[i] || {}).color || '#3a4656') : '#4a5260'} />); }
  const sm = o.pip, f = sm ? .62 : 1, fs = sm ? 9 : 10, tw = sm ? 54 : Math.max(96, 26 + nm.length * 10), lx = px > W * .58 ? px - 12 - tw : px + 12, ly = Math.min(Math.max(py - (sm ? 26 : 30), sm ? 18 : 28), H - (sm ? 28 : 44));
  const ss = Array.from({ length: 6 }, (_, i) => String((s0 + i) % 60).padStart(2, '0')), c = 14 * f, br = (x0, y0, dx, dy) => `M${x0 + dx * c},${y0} L${x0},${y0} L${x0},${y0 + dy * c}`;
  const R = Math.max(26, k * 4) * f;
  return <div className={'tr-cam' + (o.still ? ' still' : '') + (sm ? ' pip' : '')} style={{ width: W, height: H }}>
    {img ? <div className="tr-px tr-cam-map" style={{ backgroundImage: `url(${trUrl(img.src)})`, backgroundSize: `${M.width * k}px ${M.height * k}px`, backgroundPosition: `${-L.x0 * k}px ${-L.y0 * k}px` }} />
      : <svg className="tr-cam-map" width={W} height={H}>{cells}</svg>}
    <svg className="tr-cam-svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs><pattern id="trScan" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".32" /></pattern>
        <radialGradient id="trVig" cx="50%" cy="50%" r="70%"><stop offset="60%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity=".6" /></radialGradient></defs>
      <rect width={W} height={H} fill="url(#trScan)" /><rect width={W} height={H} fill="url(#trVig)" />
      <rect className="tr-cam-sweep" x="0" y="0" width={W} height={H * .14} fill="#9fffd0" style={{ '--H': H + 'px' }} />
      <g stroke="#cfe" strokeWidth={1.6 * f} fill="none" opacity=".85">
        <path d={br(6, 6, 1, 1)} /><path d={br(W - 6, 6, -1, 1)} /><path d={br(6, H - 6, 1, -1)} /><path d={br(W - 6, H - 6, -1, -1)} /></g>
      {/* 조준선: 가장자리에서 점으로 모인다 */}
      <g className="tr-cam-aim" stroke="#ff5a5a" strokeWidth={f} opacity=".8">
        <line className="tr-cam-v" x1={px} y1="0" x2={px} y2={H} style={{ '--d': (W - px) + 'px' }} />
        <line className="tr-cam-h" x1="0" y1={py} x2={W} y2={py} style={{ '--d': (H - py) + 'px' }} /></g>
      <g className="tr-cam-ret" style={{ transformOrigin: `${px}px ${py}px` }} stroke="#ff5a5a" strokeWidth={1.4 * f} fill="none">
        <path d={`M${px - R},${py - R + 8 * f}V${py - R}H${px - R + 8 * f}M${px + R - 8 * f},${py - R}H${px + R}V${py - R + 8 * f}M${px + R},${py + R - 8 * f}V${py + R}H${px + R - 8 * f}M${px - R + 8 * f},${py + R}H${px - R}V${py + R - 8 * f}`} /></g>
      <g className="tr-cam-dot">
        <circle className="tr-cam-ping" style={{ transformOrigin: `${px}px ${py}px` }} cx={px} cy={py} r={Math.max(9, k * 1.8) * f} fill="#ff3b3b" />
        <circle className="tr-cam-ping b" style={{ transformOrigin: `${px}px ${py}px` }} cx={px} cy={py} r={Math.max(9, k * 1.8) * f} fill="#ff3b3b" />
        <circle cx={px} cy={py} r={Math.max(3.5, k * .7) * f} fill="#ff3b3b" stroke="#fff" strokeWidth={1.2 * f} /></g>
      <g className="tr-cam-tag" fontSize={fs} fontWeight="700">
        <line x1={px} y1={py} x2={lx + (lx < px ? tw : 0)} y2={ly + (sm ? 10 : 14)} stroke="#ff5a5a" strokeWidth={f} />
        <rect x={lx} y={ly} width={tw} height={sm ? 21 : 36} rx={3} fill="#120a0c" fillOpacity=".82" stroke="#ff5a5a" strokeWidth={f} />
        {sm ? <text x={lx + 5} y={ly + 15} fill="#fff">{area}</text> : <><text x={lx + 6} y={ly + 14} fill="#ffb3b3">대상 · {nm}</text><text x={lx + 6} y={ly + 29} fill="#fff">{area}</text></>}</g>
      <g fontSize={fs} fontWeight="700" fill="#e8fff4" style={{ fontVariantNumeric: 'tabular-nums' }}>
        <circle className="tr-cam-rec" cx={16 * f + 4} cy={17 * f} r={3.6 * f} fill="#ff3b3b" />
        {sm ? null : <text x={24 * f + 4} y={20 * f}>REC · 위치 조회 · {L.name}</text>}
        {ss.map((v, i) => <text key={i} className="tr-cam-sec" style={{ animationDelay: i + 's' }} x={W - 10} y={20 * f} textAnchor="end">{day}일 {hm}:{v}</text>)}
        <text className="tr-cam-seek" x={10 + 4 * f} y={H - 12 * f}>신호 탐색 중 ▮▮▯</text>
        {sm ? null : <text className="tr-cam-done" x={10 + 4 * f} y={H - 12 * f} fill="#9fffd0">신호 확인 — 조회 완료</text>}</g>
      {sm ? null : <g className="tr-cam-stamp" style={{ transformOrigin: `${W - 58}px ${H - 22}px` }}>
        <rect x={W - 104} y={H - 36} width="92" height="22" rx="2" fill="none" stroke="#ff4d4d" strokeWidth="2" />
        <text x={W - 58} y={H - 20} textAnchor="middle" fontSize="12" fontWeight="900" fill="#ff4d4d" letterSpacing="2">LOCATED</text></g>}
    </svg>
    {(TR_A.sd || {})[o.id] ? (() => { const z = sm ? 22 : 34, sx = Math.min(Math.max(lx < px ? px + 8 : px - z - 8, 2), W - z - 2), top0 = sm ? 16 : 26, sy = Math.min(py - z - 6 >= top0 ? py - z - 6 : py + 8, H - z - 2);   // 맨 위 글자(REC·시각)와 겹치면 점 아래로
      return <div className="tr-cam-sd" style={{ left: sx, top: sy, width: z, height: z }}>{trSd(o.id, z - 4)}</div>; })() : null}
  </div>;
}
// 전체 지도: 층을 골라 보고, 내 위치(빨간 점)와 방 이름을 표시한다. 지도 그림이 있으면 그것을, 없으면 칸 색을 그린다.
function TrWorldMap({ state }) {
  const M = TN_WORLD.map, LV = M.levels || [], p = state.player;
  const here = LV.findIndex(l => p.x >= l.x0 && p.x <= l.x1 && p.y >= l.y0 && p.y <= l.y1);
  const [li, setLi] = useState(here < 0 ? 0 : here); const L = LV[li] || LV[0];
  const cols = L.x1 - L.x0 + 1, rows = L.y1 - L.y0 + 1, W0 = 330, k = Math.min(W0 / cols, 420 / rows), img = TR_A.map;
  const cells = [];
  if (!img) for (let yy = L.y0; yy <= L.y1; yy++) for (let xx = L.x0; xx <= L.x1; xx++) { const wall = M.rows[yy][xx] === '#', tc = trTerrain(xx, yy); if (wall && !tc) continue; const i = TroemereiNPC.areaOf(TN_WORLD, xx, yy);
    cells.push(<rect key={xx + '-' + yy} x={(xx - L.x0) * k} y={(yy - L.y0) * k} width={k + .3} height={k + .3} fill={wall ? tc : i >= 0 ? ((M.areas[i] || {}).color || '#3a4656') : '#4a5260'} />); }
  const names = M.areas.filter(a => a.y0 >= L.y0 && a.y1 <= L.y1 && !/^객실 \d/.test(a.name) || (a.y0 >= L.y0 && a.y1 <= L.y1 && a.name === '객실 201'));
  return <div style={{ display: 'grid', gap: 6, paddingTop: 4 }}>
    <div className="tr-dbgrw">{LV.map((l, i) => <button key={l.name} className={i === li ? 'on' : ''} onClick={() => setLi(i)}>{l.name}{i === here ? ' ●' : ''}</button>)}</div>
    <div style={{ position: 'relative', width: cols * k, height: rows * k, margin: '0 auto', borderRadius: 8, overflow: 'hidden', background: '#0f1a27' }}>
      {img ? <div className="tr-px" style={{ position: 'absolute', inset: 0, backgroundImage: `url(${trUrl(img.src)})`, backgroundSize: `${M.width * k}px ${M.height * k}px`, backgroundPosition: `${-L.x0 * k}px ${-L.y0 * k}px` }} />
        : <svg width={cols * k} height={rows * k} style={{ position: 'absolute', inset: 0 }}>{cells}</svg>}
      {(TR_A.mapOverlays || []).filter(o => !(o.unless && state.flags[o.unless]) && o.y >= L.y0 && o.y <= L.y1).map(o => <img key={o.src} className="tr-px" src={trUrl(o.src)} alt="" style={{ position: 'absolute', left: (o.x - L.x0) * k, top: (o.y - L.y0) * k, width: o.w * k, height: o.h * k }} />)}
      {names.map(a => <span key={a.name + a.x0} className="tr-wm-name" style={{ left: ((a.x0 + a.x1 + 1) / 2 - L.x0) * k, top: ((a.y0 + a.y1 + 1) / 2 - L.y0) * k }}>{a.name === '객실 201' ? '객실' : a.name}</span>)}
      {li === here ? <><i className="tr-wm-dot" style={{ left: (p.x - L.x0 + .5) * k, top: (p.y - L.y0 + .5) * k }} /><span className="tr-wm-me" style={{ left: (p.x - L.x0 + .5) * k, top: (p.y - L.y0 + .5) * k }}>나</span></> : null}
    </div>
    <div className="tr-mut">{here >= 0 ? '지금: ' + LV[here].name + ' · ' + trArea(p.x, p.y) : ''}</div>
  </div>;
}
function trDevice(state, busy, onDev, pick, setPick) {
  const b = TroemereiNPC.battery(TN_WORLD, state), C = (TN_WORLD.device || {}).cost || {}; if (!b) return <div className="tr-mut">팔찌가 없다.</div>;
  const ppl = state.npcs.filter(n => !(TN_WORLD.npcs.find(s => s.id === n.id) || {}).hidden), L = state.player.lastLocate;
  return <div style={{ display: 'grid', gap: 6, paddingTop: 4 }}>
    <div className="tr-devhead"><b>남은 전지</b> {b.left > 0 ? trDur(b.left) : '없음'} <span className="tr-mut">· 예비 {b.cells}개 · 1개 = {trDur(b.cap)}</span></div>
    {b.empty ? <div className="tr-devwarn">전지가 다 됐다. 1분 안에 갈아 끼우지 않으면 위험하다.</div> : b.left < 3600 ? <div className="tr-devwarn">전지가 1시간도 남지 않았다.</div> : null}
    <div className="tr-dbgrw">
      <button disabled={busy || b.cells <= 0} onClick={() => onDev({ op: 'swap' })}>전지 교체 (1분)</button>
      <button disabled={busy || b.empty || b.left < (C.photo || 300)} onClick={() => onDev({ op: 'photo' })}>사진 찍기 (−{trDur(C.photo || 300)})</button>
    </div>
    <div className="tr-mut">위치 조회 (1회 −{trDur(C.locate || 10800)}){b.left < (C.locate || 10800) ? <b style={{ color: '#ffb36a' }}> · 남은 전지가 모자라다 — 새 전지로 갈아 끼우면 쓸 수 있다(남은 시간은 버려짐)</b> : null}</div>
    <div className="tr-dbgrw">{ppl.map(n => <button key={n.id} disabled={busy || b.empty} className={pick === 'loc:' + n.id ? 'on' : ''} onClick={() => setPick(pick === 'loc:' + n.id ? null : 'loc:' + n.id)}>{trNpc(n.id).name}</button>)}</div>
    {pick && pick.startsWith('loc:') ? <button className="tr-tbtn gold" disabled={busy || b.empty || b.left < (C.locate || 10800)} onClick={() => { onDev({ op: 'locate', npcId: pick.slice(4) }); setPick(null); }}>{trNpc(pick.slice(4)).name}의 위치 조회하기</button> : null}
    {L ? <div><div className="tr-mut">마지막 조회: {trNpc(L.id).name} · {Math.floor(L.at / 86400) + 1}일 {trHM(L.at)}</div><div key={L.id + L.at} style={{ marginTop: 4 }}>{trLocateCam({ id: L.id, x: L.x, y: L.y, at: L.at, w: 320, h: 230 })}</div></div> : null}
    <div className="tr-mut">통화는 사건 대본이 정해진 뒤 연결한다.</div>
  </div>;
}
function trSheet({ onDev, onDbg, onGal, ev, heard, free, tab, setTab, state, debug, setDebug, busy, onSkip, onUnstuck, onTrial, onTrialAt, onRel, onPers, dbgCol, setDbgCol, onLook, pick, setPick, rest, onWait, codeText, setCodeText, onRestore, onFree, text, setText, send, sent }) {
  const tabs = [...(TN_WORLD.device ? [['dev', '기능']] : []), ...((TN_WORLD.map.levels || []).length > 1 ? [['map', '지도']] : []), ['note', '수첩'], ['scene', '목격'], ['item', '증거'], ['clue', '단서'], ['rest', '휴식'], ['set', '설정']];
  const mem = (state.player.mem || []).slice().reverse();
  // 메뉴 = 손목 단말(스마트폰 같은 화면). 홈에는 앱 아이콘, 앱 안에서는 ‹ 로 홈.
  const APP = { dev: ['⌚', '#2f8f5b'], map: ['📍', '#2f6fb3'], note: ['📒', '#c08a2e'], scene: ['👁', '#7a4fb0'], item: ['🧾', '#b0563c'], clue: ['💬', '#2f9aa0'], rest: ['🌙', '#4a5590'], set: ['⚙', '#5b6470'] };
  const bt = TroemereiNPC.battery(TN_WORLD, state), cur = tabs.find(([k]) => k === tab);
  return <div className="tr-sheet tr-phone">
    <div className="tr-ph-status"><b>{trHM(state.clock)}</b><span>{state.day}일차</span>{bt ? <i className="tr-ph-bat"><span className="tr-batbar"><i style={{ width: (Math.max(0, Math.min(1, bt.left / bt.cap)) * 100).toFixed(0) + '%' }} /></span>잔량 {trBatLeft(bt.left)}</i> : null}</div>
    {tab === 'home' ? null : <div className="tr-ph-bar"><button onClick={() => { setTab('home'); setPick(null); }}>‹</button><b>{cur ? cur[1] : tab === 'free' ? '자유 행동' : ''}</b></div>}
    {tab === 'home' ? <div className="tr-ph-home">{tabs.map(([k, l]) => <button key={k} className="tr-ph-app" onClick={() => { setTab(k); setPick(null); }}><i style={{ background: (APP[k] || ['•', '#556'])[1] }}>{(APP[k] || ['•'])[0]}</i><span>{l}</span></button>)}</div> : null}
    <div className="tr-ph-dock"><button onClick={() => setTab('')}>단말 내려놓기</button><i onClick={() => { setTab('home'); setPick(null); }} /></div>
    <div className="tr-body">
      {tab === 'clue' ? (mem.length ? mem.map((m, i) => <div className="tr-row" key={i}><time>{trHM(m[2])}</time>{trFact(m[0], m[1], 'player')}</div>) : <div className="tr-mut">아직 직접 보거나 들은 단서가 없다.</div>) : null}
      {tab === 'item' ? (() => { const its = (TN_WORLD.items || []).filter(it => (state.player.items || {})[it.id] !== undefined).sort((a, b) => state.player.items[b.id] - state.player.items[a.id]);
        return its.length ? its.map(it => { const l = TN_WORLD.map.landmarks.find(x => x.id === it.at); return <div className="tr-row" key={it.id}><b>{it.name}</b> <span className="tr-mut">{Math.floor(state.player.items[it.id] / 86400) + 1}일 {trHM(state.player.items[it.id])} · {(state.player.given || {})[it.id] ? '지배인에게서 받음' : (l ? l.name : '') + '에서 발견'}</span><div className="tr-mut">{it.desc}</div></div>; }) : <div className="tr-mut">아직 찾은 증거가 없다. 물건을 눌러 「조사」하면 찾을 수 있다.</div>; })() : null}
      {tab === 'dev' ? trDevice(state, busy, onDev, pick, setPick) : null}
      {tab === 'map' ? <TrWorldMap state={state} /> : null}
      {tab === 'rest' ? trRest({ state, busy, onSkip, ...rest }) : null}
      {tab === 'note' ? trNotebook(state, pick, setPick, debug ? onRel : null) : null}
      {tab === 'scene' ? trScenes(state, pick, setPick) : null}
      {tab === 'set' ? <div style={{ display: 'grid', gap: 6, paddingTop: 4 }}>
        <button style={{ height: 32 }} disabled={busy} onClick={onFree}>자유 행동 · 추리 입력</button>
        <button style={{ height: 32 }} disabled={busy} onClick={onUnstuck}>끼임 탈출 (움직일 수 없을 때 가까운 빈칸으로)</button>
        {debug ? <>{(TN_WORLD.trials || []).map(t => <div key={t.code} style={{ display: 'grid', gap: 4 }}><div className="tr-mut">단계 바로가기 · {t.title}</div>
          <div className="tr-grid h">{t.phases.map((ph, i) => <button key={i} disabled={busy || !!state.trial} title={ph.title || ph.type} onClick={() => onTrialAt(t.code, i)}>{i + 1}</button>)}</div>
          <div className="tr-mut">{t.phases.map((ph, i) => (i + 1) + '.' + ({ talk: '대사', rebut: 'AI 반론', develop: '기억 현상', route: '동선 재현', strings: '실 엮기', dream: '꿈 조각', crystal: '진상 결정', vote: '투표', choice: '고르기', logs: '기록 대조', table: '표 채우기', nonstop: '엇갈린 증언', trans: '전환', investigate: '조사', speak: '자유 발언' }[ph.type] || ph.type)).join(' · ')}</div></div>)}</> : null}
        <button onClick={onLook}>외형 다시 고르기(체크인 카드)</button>
        {debug ? <><div className="tr-mut">관계 조절</div>
        {TN_WORLD.npcs.map(n => <div key={n.id} className="tr-relbox one"><b>{trShort(n.id)}</b>{trRelBars(state, n.id, onRel)}</div>)}
        {TR_PERS.length ? <><div className="tr-mut">성향 조절</div><div className="tr-perslist">{trPersBars(state, onPers)}</div></> : null}
        <label className="tr-mut"><input type="checkbox" checked={!!dbgCol} onChange={e => setDbgCol(e.target.checked)} /> 대사 분기 색표시</label></> : null}
        <div className="tr-mut">최근 기록</div>
        <div style={{ maxHeight: 130, overflowY: 'auto' }}>{state.logs.filter(e => debug || e.visible).slice(-20).reverse().map((e, i) => <div className="tr-row" key={i} style={{ fontSize: 12 }}><time>{trHM(e.time)}</time>{e.text}</div>)}</div>
        <label className="tr-mut"><input type="checkbox" checked={debug} onChange={e => setDebug(e.target.checked)} /> 디버그 (숨은 인물·기록 표시)</label>
        {debug ? trDebugBox(state, onDbg, onGal) : null}
        {/* 장 전환 시험(12-07, 디버그 전용): 지금 상태를 다른 장 컴포넌트(시험용 TrBridge)로 넘긴다 — uummai/ch_switch_test/ 등록 작품에서만 쓴다 */}
        {debug ? <button style={{ height: 30 }} disabled={busy} onClick={() => { if (typeof sendMessage !== 'function') return;
          const st = { ...TroemereiNPC.clone(state), pk: 'P', pend: null, pc: 0 };
          sendMessage('TRMX ch=2 | ' + st.day + '일 ' + trHM(st.clock) + ' ' + trArea(st.player.x, st.player.y) + '\n장 전환 시험: 다른 장 화면으로 넘어간다\ns=' + TroemereiCodec.pack(TN_WORLD, st)); }}>장 전환 시험 · 다른 장 화면으로 보내기</button> : null}
        <div className="tr-mut">상태 코드</div><div className="tr-mono">{TroemereiCodec.pack(TN_WORLD, state)}</div>
        {/* 12-07: 일반 입력 카드의 「최신 상태로 맞추기」에 붙일 수 있게 복사(클립보드가 막히면 글자를 선택해 둔다) */}
        <button style={{ height: 28 }} onClick={ev => { const b = ev.currentTarget, code = TroemereiCodec.pack(TN_WORLD, state);
          const pick = () => { const m = b.previousSibling; if (m && typeof window !== 'undefined' && window.getSelection) { const r2 = document.createRange(); r2.selectNodeContents(m); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r2); } b.textContent = '선택됨 · 직접 복사(Ctrl+C)'; };
          try { navigator.clipboard.writeText(code).then(() => { b.textContent = '복사됨'; }, pick); } catch (er) { pick(); } }}>상태 코드 복사</button>
        <textarea className="tr-ta" rows={2} value={codeText} onChange={e => setCodeText(e.target.value)} placeholder="복원할 상태 코드" />
        <button style={{ height: 30 }} disabled={busy} onClick={onRestore}>이 코드로 복원</button>
        {free ? <div className="tr-mut">이 화면: 화면 밖 일반 입력의 응답(같은 페이지의 최신 상태에서 이어짐, 시간 흐름 — 12-07)</div> : null}
        {heard ? <div className="tr-mut">받은 증언 코드: {heard.raw} · {heard.wait ? '대사를 다 들으면 반영' : '인정 ' + (heard.accepted.join(',') || '없음')}{heard.rejected.length ? ' · 거부 ' + heard.rejected.map(r => r[0] + '(' + r[1] + ')').join(', ') : ''}</div> : null}
        {ev ? <div className="tr-mut">받은 사건 코드: {ev.code} · {ev.accepted ? '인정' : '거부(' + (ev.reason || '조건 불일치') + ')'}</div> : null}
        <div className="tr-mut">표식: {TroemereiNPC.markers(TN_WORLD, state).join(' ')}</div>
        {debug ? <div className="tr-mut">{TN_WORLD.title}</div> : null}</div> : null}
      {tab === 'free' ? <div style={{ display: 'grid', gap: 6, paddingTop: 4 }}>
        <div className="tr-mut">인물이 아닌 상대로 하는 행동이나, 지금까지의 추리를 적는다.</div>
        <textarea className="tr-ta" rows={4} value={text} onChange={e => setText(e.target.value.slice(0, 500))} placeholder="행동이나 추리" />
        <div style={{ display: 'flex', gap: 4 }}><button style={{ flex: 1, height: 34 }} disabled={!text.trim() || !!sent} onClick={() => send('P')}>행동 전달</button><button style={{ flex: 1, height: 34 }} disabled={!text.trim() || !!sent} onClick={() => send('A')}>추리 제시</button></div>
        {sent ? <div className="tr-mut">전달했습니다. 새 화면에서 이어집니다.</div> : null}</div> : null}
    </div></div>;
}

// 휴식 패널: 다음 시간대까지 / 자고 아침으로 / 시각 지정. 미리보기는 공지 일정만(남의 계획은 보이지 않는다).
function trRest({ state, busy, onSkip, h, setH, mi, setMi }) {
  const now = state.clock, D = 86400, sl = TroemereiNPC.slotOf(TN_WORLD, state), slots = TN_WORLD.slots || [];
  const nextSlot = (() => { for (let d = Math.floor(now / D); d <= Math.floor(now / D) + 1; d++) for (const x of slots) { const t = d * D + TroemereiNPC.absTime(x.from); if (t > now) return { t, name: x.name }; } return null; })();
  const morning = (() => { const t = Math.floor(now / D) * D + 7 * 3600; return t > now + 3600 ? t : t + D; })();
  const pick = h >= 0 ? (() => { const t = Math.floor(now / D) * D + h * 3600 + mi * 60; return t > now ? t : t + D; })() : 0;
  const label = t => (Math.floor(t / D) + 1) + '일 ' + trHM(t), dur = t => { const m = Math.round((t - now) / 60); return (m >= 60 ? Math.floor(m / 60) + '시간 ' : '') + (m % 60) + '분 뒤'; };
  const notes = pick ? trNotices(now, pick) : [];
  return <div style={{ display: 'grid', gap: 6, paddingTop: 4 }}>
    <div className="tr-mut">지금 {label(now)}{sl ? ' · ' + sl.name : ''} · 쉬는 동안에도 다른 사람들은 움직인다. 누가 나타나거나 공지가 있으면 멈춘다.</div>
    {nextSlot ? <button className="tr-big" disabled={busy} onClick={() => onSkip(nextSlot.t)}>다음 시간대까지 쉬기<small>{nextSlot.name} {label(nextSlot.t)} · {dur(nextSlot.t)}</small></button> : null}
    <button className="tr-big" disabled={busy} onClick={() => onSkip(morning)}>자고 아침으로<small>{label(morning)} · {dur(morning)}</small></button>
    <div className="tr-mut" style={{ marginTop: 4 }}>시각 지정</div>
    <div className="tr-grid h">{Array.from({ length: 24 }, (_, i) => <button key={i} className={h === i ? 'on' : ''} onClick={() => setH(i)}>{String(i).padStart(2, '0')}</button>)}</div>
    <div className="tr-grid m">{[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map(m => <button key={m} className={mi === m ? 'on' : ''} onClick={() => setMi(m)}>:{String(m).padStart(2, '0')}</button>)}</div>
    {pick ? <div className="tr-prev"><b>{label(pick)}</b> · {dur(pick)}{notes.length ? notes.map((x, i) => <div key={i} className="tr-mut">{trHM(x.t)} 공지 · {x.n.text}{x.n.place ? ' (' + x.n.place + ')' : ''} — 공지에서는 멈추지 않지만, 그 시각에 소집 같은 사건이 일어나면 거기서 멈춤</div>) : <div className="tr-mut">그 사이 공지 없음</div>}</div> : null}
    <button className="tr-big" disabled={busy || !pick} onClick={() => onSkip(pick, true)} style={pick && Math.floor(pick / D) > Math.floor(now / D) ? { borderColor: '#d07070' } : null}>{!pick ? '시각을 고르세요' : Math.floor(pick / D) > Math.floor(now / D) ? '이미 지난 시각 → 내일 ' + trHM(pick) + '까지 건너뛰기' : trHM(pick) + '까지 건너뛰기'}</button>
  </div>;
}

