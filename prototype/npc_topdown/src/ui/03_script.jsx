//@조각 03_script — 모듈 도우미 — 재판 대본(trCond 조건·trLineOf 변형·trSegs 강조·증거 그림·논스톱 빗나감/독백·꿈 조각 기본값), 인물 그림 trActor (원래 component.jsx 288~453줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
// ---------- 재판 대본 도우미 ----------
// 재판 진행자: 이름은 세계 데이터(host.name)에서만. 정체를 드러내는 이름은 화면에 쓰지 않는다.
const TR_HOST = TN_WORLD.host || { name: '진행자' };
const trIdByName = name => name === TR_HOST.name ? 'host' : name === '나' ? 'me' : ((TN_WORLD.npcs.find(n => trNameIs(n, name)) || {}).id || '');
// 조건: talked·seen(인물 id), fact, scene, item, flag, rel. not:{…}은 반대. 여러 키는 모두 만족해야 함
// rel: {who?: 인물 id(없으면 그 줄의 화자), trust: [최소, 최대] 단계 또는 최소 단계 숫자, affection: …}
function trCond(st, c, who) {
  if (!c) return true; const p = st.player;
  if (c.not) return !trCond(st, c.not, who);
  if (c.here && !trHere(st, c.here === true ? who : c.here)) return false;
  if (c.allHere && !st.npcs.every(n => trHere(st, n.id))) return false;
  if (c.hold) { const T = st.trial, TR = T && TN_WORLD.trials[T.i], k = TR ? (TR.issues || []).findIndex(x => x.id === c.hold) : -1; if (k < 0 || !((T.hold || 0) & (1 << k))) return false; }
  if (c.rel) { const id = c.rel.who || who; for (const sc in c.rel) { if (sc === 'who') continue; const lv = TroemereiNPC.relLevel(TN_WORLD, st, id, sc), r = c.rel[sc], [a, b] = Array.isArray(r) ? r : [r, 99]; if (!lv || lv < a || lv > b) return false; } }
  if (c.talked && (p.talked || {})[c.talked] === undefined) return false;
  if (c.seen && !(p.seen || {})[c.seen]) return false;
  if (c.fact && !(p.mem || []).some(m => m[0] === c.fact)) return false;
  if (c.heard && !(p.mem || []).some(m => m[0] === c.heard && m[1] >= 2)) return false; // 누군가에게 직접 들은 기억(증언)
  if (c.scene && (p.scenes || {})[c.scene] === undefined) return false;
  if (c.item && (p.items || {})[c.item] === undefined) return false;
  if (c.flag && !st.flags[c.flag]) return false;
  if (c.lean && ![].concat(c.lean).every(t => trLeanOk(st, t))) return false; // 플레이어 성향
  return true;
}
// 그 인물이 지금 플레이어와 같은 방에 있는가(집합 장면에서 아직 안 온 사람은 말하지 않는다)
function trHere(st, id) { const n = st.npcs.find(v => v.id === id); return !!n && TroemereiNPC.areaOf(TN_WORLD, n.x, n.y) === TroemereiNPC.areaOf(TN_WORLD, st.player.x, st.player.y); }
// 실제 기록 끼워 넣기: {{fact:ID}} → 그 일이 처음 일어난 시각(누군가의 기억에 남은 가장 이른 시각)
function trFill(st, o) {
  if (!JSON.stringify(o).includes('{{')) return o;
  return JSON.parse(JSON.stringify(o).replace(/\{\{fact:(\w+)\}\}/g, (_, id) => { let t = Infinity; for (const m of [...st.npcs.flatMap(n => n.mem || []), ...(st.player.mem || [])]) if (m[0] === id) t = Math.min(t, m[2]); return t < Infinity ? trHM(t) : '??:??'; }));
}
// 대본 한 줄 → {who, face, text, fx, speed, cut}. 문자열 '이름(표정):대사' / '*서술'도 받는다. alt는 앞에서부터 조건이 맞는 첫 변형.
function trLineOf(st, x) {
  if (typeof x === 'string') { const L = TroemereiTalk.parse(x)[0] || { text: x, narration: true }; return { who: L.narration ? '' : trIdByName(L.speaker), name: L.speaker, face: L.expression, pose: L.pose || '', text: L.text }; }
  const alt = (x.alt || []).find(a => trCond(st, a.if, x.who)), o = { ...x, ...(alt || {}), alt: undefined, if: undefined, _c: trCondTag(alt ? alt.if : x.if, st, x.who) };
  if (typeof o.text === 'string') o.text = trUserName(st, o.text);
  return o;
}
// 플레이어 이름 자리: {{user}}(UUMMAI 공식 매크로, 12-03 사용자 확정) · {me}(예전 내부 표기, 호환) → 체크인 이름
function trUserName(st, t) { const me = (st && st.player && st.player.look && st.player.look.name) || '손님'; return String(t).replace(/\{\{\s*user\s*\}\}|\{me\}/g, me); }
// 강조 표기: [[강조]] 붉게·굵게, <<크게>> 크고 금빛, ((속삭임)) 작고 흐리게
function trSegs(t) {
  const out = []; const re = /\[\[(.+?)\]\]|<<(.+?)>>|\(\((.+?)\)\)/g; let i = 0, m;
  while ((m = re.exec(t))) { if (m.index > i) out.push({ t: t.slice(i, m.index), c: '' }); out.push({ t: m[1] || m[2] || m[3], c: m[1] ? 'em' : m[2] ? 'big' : 'wh' }); i = re.lastIndex; }
  if (i < t.length) out.push({ t: t.slice(i), c: '' }); return out;
}
function trTyped(segs, n) {
  const out = []; let left = n;
  segs.forEach((g, i) => { if (left <= 0) return; const ch = Array.from(g.t), part = ch.slice(0, left).join(''); left -= ch.length; out.push(g.c ? <span key={i} className={'trm-' + g.c}>{part}</span> : <span key={i}>{part}</span>); });
  return out;
}
// 화면이 깨지는 조각(반론·모순 연출)
const trItem = id => TN_WORLD.items.find(x => x.id === id);
// 증거 그림: 자산에 그림이 있으면 그것, 없으면 종류별 임시 아이콘
function trItemPic(it, size) {
  const u = ((TR_A.items || {})[it.id]);
  if (u) return <img src={trUrl(u)} alt="" style={{ width: size, height: size, objectFit: 'contain' }} />;
  const btn = /단추|버튼/.test(it.name);
  return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">{btn ? <><circle cx="20" cy="20" r="12" fill="#c9b48a" stroke="#6b5530" strokeWidth="1.5" />{[[16, 16], [24, 16], [16, 24], [24, 24]].map(([x, y]) => <circle key={x + '' + y} cx={x} cy={y} r="1.8" fill="#6b5530" />)}</>
    : <><path d="M10 5 H26 L32 11 V35 H10 Z" fill="#f3ead6" stroke="#8a7550" strokeWidth="1.2" /><path d="M26 5 V11 H32" fill="#d9ccb0" stroke="#8a7550" strokeWidth="1" />{[15, 19, 23, 27].map(y => <path key={y} d={`M14 ${y} H${y === 27 ? 22 : 28}`} stroke="#9a8a6a" strokeWidth="1.2" />)}</>}</svg>;
}
// 논스톱에서 빗나갔을 때: 맞힌 줄의 인물 한마디(관계 단계 1~5에 따라) + 주인공 혼잣말. ph.miss[who] / ph.mono 로 덮어쓸 수 있다.
const TR_MISS = [
  { if: { rel: { trust: [4, 5] } }, text: '음…… 그건 좀 아닌 것 같아요. 제 말을 한 번만 더 들어 봐 주실래요?', face: '' },
  { if: { rel: { trust: [1, 2] } }, text: '하, 엉뚱한 데를 찌르시네. 똑바로 좀 들어요.', face: '불만' },
  { text: '에? 그게 지금 이 얘기랑 무슨 상관인데요?', face: '놀람' }];
const TR_MONO = ['……아니야, 그게 아니야. 다시 생각해 보자.', '엉뚱한 곳을 찔렀다. 증언 어딘가에 진짜 모순이 숨어 있을 거야…….', '침착하자. 누가 무슨 말을 했는지, 처음부터 다시 듣자.',
  '조급했다. 증거가 정말 말하는 게 뭔지부터 다시 보자.', '그 말이 아니었어. 어디가 걸렸는지 다시 짚어야 해.', '……숨 고르자. 아직 끝난 게 아니야.',
  '틀렸다. 하지만 어디가 틀렸는지는 알았어.', '내 말이 엇나갔다. 상대의 말 한 마디 한 마디를 다시 떠올려 보자.', '이대로는 안 된다. 증거와 증언, 어디가 맞물리지 않지?', '……다시. 이번엔 정확하게.'];
// 반론(자유 입력)이 받아들여지지 않았을 때의 독백
const TR_MONO_RB = ['……설명이 모자랐다. 증거가 무엇을 말하는지 더 정확히 짚어야 해.', '빈틈은 맞아. 그런데 내 말이 거기까지 닿지 못했다.', '그 증거로 무엇이 틀렸는지, 한 문장으로 말해 보자.',
  '상대의 주장 중 정확히 어디가 무너지는지부터 말해야 해.', '……흥분했다. 차분하게, 사실만으로.', '내 말엔 근거가 빠져 있었다. 증거를 붙여서 다시.',
  '다시 하자. 무엇이, 언제, 왜 맞지 않는지.', '아직이야. 이 빈틈은 확실히 있어.'];
// 독백 고르기: 이 재판에서 깎인 체력 수로 고른다(같은 체력 줄 안에서는 겹치지 않고, 새 화면이 떠도 같은 결과).
function trMono(st, ph, kind) { const T = st.trial, TR = T ? TN_WORLD.trials[T.i] : null, pool = kind === 'rb' ? ((ph && ph.monoRb) || (TR && TR.monoRb) || TR_MONO_RB) : ((ph && ph.mono) || (TR && TR.mono) || TR_MONO);
  const hits = TR ? Math.max(1, (TR.hp || 5) - T.hp) : 1; return pool[(hits - 1 + (T ? T.i * 3 : 0)) % pool.length]; }
function trMissLine(st, ph, who) {
  const own = (ph.miss || {})[who];
  if (own) return trLineOf(st, { who, ...own });
  const m = TR_MISS.find(a => trCond(st, a.if, who)) || TR_MISS[TR_MISS.length - 1]; return { who, text: m.text, face: m.face };
}
// 논스톱 증언: {구절}이 약점(쏠 수 있는 말). 괄호는 화면에 보이지 않는다.
function trNsParse(text) {
  const out = []; let seg = 0; String(text).split(/(\{[^}]*\})/).forEach(t => { if (!t) return; if (t[0] === '{') out.push({ t: t.slice(1, -1), s: seg++ }); else out.push({ t, s: -1 }); });
  return out;
}
function trShards() {
  const pieces = [[0, 0, 50, 0, 35, 45], [50, 0, 100, 0, 70, 40], [100, 0, 100, 50, 70, 40], [0, 0, 35, 45, 0, 60], [35, 45, 70, 40, 55, 75], [70, 40, 100, 50, 100, 100], [0, 60, 35, 45, 55, 75], [0, 60, 55, 75, 0, 100], [55, 75, 100, 100, 0, 100], [70, 40, 55, 75, 100, 100]];
  return <div className="tr-shards">{pieces.map((q, i) => <i key={i} style={{ clipPath: `polygon(${q[0]}% ${q[1]}%,${q[2]}% ${q[3]}%,${q[4]}% ${q[5]}%)`, animationDelay: (i % 4) * 0.04 + 's', '--dx': ((q[0] + q[2] + q[4]) / 3 - 50) * 0.6 + 'px', '--dy': ((q[1] + q[3] + q[5]) / 3 - 50) * 0.6 + 'px' }} />)}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="35,45 70,40 55,75 35,45 0,60 M70,40 100,50" fill="none" stroke="#fff" strokeWidth=".6" /><polyline points="35,45 50,0 M70,40 100,0 M55,75 100,100 M55,75 0,100" fill="none" stroke="#fff" strokeWidth=".6" /></svg></div>;
}

// 인물 레이어: 자세 그림(평상시 얼굴 포함) 위에 표정 조각, 그 위에 '맨 위 조각'(턱 앞 손 등)을 같은 비율 좌표로 겹친다.
// 인물마다 fit = {s: 배율, dy: 위아래 보정(px)} 으로 키·머리 크기를 맞춘다. 그림이 없으면 임시 실루엣.
// 꿈 조각 문장 틀(칸, 조사): 대본이 R.sa / R.sb로 바꿀 수 있다
const TR_DREAM_DEF = { a: [['who', '가'], ['time', '에'], ['at', '의'], ['obj', '을'], ['to', '에게'], ['act', '']], b: [['who', '가'], ['obj', '을'], ['at', '에'], ['to', '에게'], ['act', '']] };
const TR_U = .55, TR_FLOOR = 500; // 인물 그림 기본 배율(캔버스 1px → 화면 px)과 바닥선(인물 상자 위에서부터 px)
// 동선 재현용 최단 걸음 수: 점들을 차례로 지나 마지막 점(또는 그 옆 칸)까지
function trShortest(pts, end) {
  const W = TN_WORLD, bfs = (a, goal) => { const seen = new Set([a + '']), q = [[a, 0]];
    while (q.length) { const [[x, y], d] = q.shift(); if (goal(x, y)) return d;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (!seen.has(k) && TroemereiNPC.walkable(W, nx, ny)) { seen.add(k); q.push([[nx, ny], d + 1]); } } } return 999; };
  let n = 0; for (let i = 1; i < pts.length; i++) n += bfs(pts[i - 1], (x, y) => x === pts[i][0] && y === pts[i][1]);
  return n + bfs(pts[pts.length - 1], (x, y) => Math.abs(x - end[0]) + Math.abs(y - end[1]) <= 1);
}
// 작은 자리(꿈 조각 등)용 인물 그림: 예전 한 장 그림(src) 또는 기본 자세 그림, 없으면 머리색 점
function trThumb(id) {
  const c = (TR_A.chars || {})[id], n = trNpc(id);
  if (c && c.src) return { src: c.src };
  const P = c && c.poses && c.poses.default;
  if (!P || !P.src) return { hair: n.hair || n.color || '#999' };
  const k = P.ed ? 24 / P.ed : 150 / P.w; // 눈 사이 24px 로 맞춘다
  const crop = { width: P.w * k, maxWidth: 'none', marginLeft: P.eye ? 75 - P.eye[0] * k : 75 - P.w * k / 2, marginBottom: P.eye ? 300 - (P.h - P.eye[1]) * k - 14 : 0 }, F = (P.faces || {})[P.def || '기본'];
  return { src: P.src, crop, face: F ? { P, F, style: { position: 'absolute', left: '50%', bottom: 0, maxWidth: 'none', width: F.w * k, height: F.h * k, marginLeft: crop.marginLeft - 75 + F.x * k, marginBottom: crop.marginBottom + (P.h - F.y - F.h) * k } } : null };
}
// 레이어 방식 의상: 몸(P.src) 위에 얹는다. 인물별로 고른 옷(TR_WEAR) → 그림표의 wear → casual 순.
// 방 이름으로 배경 찾기: 정확한 이름 → 끝 번호를 뗀 이름(객실 201 → 객실).
const trBgOf = name => { const B = TR_A.bg || {}, n = String(name || ''); return B[n] || B[n.replace(/\s*\d+$/, '')] || ''; };
const TR_WEAR = {};
// 보행 도트: 시트 여러 장(sprites + spritesExtra) 중에서 '인물@의상' 줄을 먼저 찾고, 없으면 기본 줄.
function trSprite(id) {
  const sheets = [TR_A.sprites, ...(TR_A.spritesExtra || [])].filter(Boolean), ch = (TR_A.chars || {})[id] || {};
  const wear = TR_WEAR[id] || ch.wear || 'casual', want = wear !== 'casual' && wear !== '-' ? [id + '@' + wear, id] : [id];
  for (const k of want) for (const sp of sheets) { const row = (sp.ids || []).indexOf(k); if (row >= 0) return { sp, row }; }
  return { sp: TR_A.sprites || null, row: -1 };
}
function trWear(id, c, P) {
  const O = P.outfits; if (!O || TR_WEAR[id] === '-') return null;   // '-' = 맨몸(디버그 갤러리)
  return O[TR_WEAR[id]] || O[(c && c.wear) || 'casual'] || O[Object.keys(O)[0]] || null;
}
function trActor(id, expr, pose, onBad, bad, talking) {
  const c = (TR_A.chars || {})[id], pick = trPick(c, expr, pose), P = pick.P;
  if (!P || !P.src || bad[trUrl(P.src)]) return trActorStub(id, pick.face, pose || TR_AUTO_POSE[pick.face] || 'default');
  // 표시 규칙(docs/DISPLAY_RULES.md): 같은 인물의 그림(자세·표정·의상)은 모두 같은 배율·같은 자리.
  // 인물마다 배율 s 와 y 하나씩만 쓴다(줄 세우기 도구 결과, docs/LINEUP_B.json). 그림별 자동 맞춤은 하지 않는다.
  // y = 그림 아래 끝이 바닥선보다 내려가는 거리(캔버스 px, 배율 적용 전) — 줄 세우기 도구와 같은 뜻.
  const R = (c.poses || {}).default || P, d = (c && c.disp) || {}, u = TR_U * (d.s || 1);
  const W = P.w * u, H = P.h * u, left = (TR_W - R.w * u) / 2, top = TR_FLOOR + (d.y || 0) * u - R.h * u;
  const f = (P.faces || {})[pick.face]; // 빈 얼굴 방식이면 기본 표정도 조각으로 덮는다
  const pct = (a, b) => (a / b * 100) + '%', layer = (L, k) => L && !bad[trUrl(L.src)] ? <img key={k} src={trUrl(L.src)} alt="" onError={() => onBad(trUrl(L.src))} style={{ position: 'absolute', left: pct(L.x, P.w), top: pct(L.y, P.h), width: pct(L.w, P.w), height: pct(L.h, P.h) }} /> : null;
  // 입 모션(12-01, tools/mouth_kit.py): 말하는 동안(talking)만 표정의 입 두 개(f.m.t, 'own' = 원래 입)를 번갈아 보인다. 끝나면 원래 입.
  // 공용 입 조각 판(P.mouth)에서 칸을 잘라, 표정마다 원래 입 자리(f.m.d 보정)에 덮는다.
  const M = P.mouth, fm = f && f.m, mouthCell = (k, cls) => { const i = M.keys.indexOf(k); if (i < 0) return null; const x = M.x + fm.d[0], y = M.y + fm.d[1];
    return <div key={'m' + k} className={cls} style={{ position: 'absolute', left: pct(x, P.w), top: pct(y, P.h), width: pct(M.tw, P.w), height: pct(M.th, P.h), backgroundImage: `url(${trUrl(M.src)})`, backgroundRepeat: 'no-repeat',
      backgroundSize: `${M.w / M.tw * 100}% 100%`, backgroundPosition: `${M.w > M.tw ? i * (M.tw + M.pad) / (M.w - M.tw) * 100 : 0}% 0%` }} />; };
  const mouth = talking && M && fm && !bad[trUrl(M.src)] ? [fm.t[0] !== 'own' ? mouthCell(fm.t[0], '') : null, fm.t[1] !== 'own' ? mouthCell(fm.t[1], 'tr-mouth') : null] : null;
  // 하라구로: 그림에는 그림자를 넣지 않고, 눈 위쪽에 어두운 그늘을 인물 윤곽 안에만 덮는다.
  const E = P.eye, D = P.ed || P.w * .12, shade = pick.face === '하라구로' && E && !P.noShade ? <div className="tr-shade" style={{ WebkitMaskImage: `url(${trUrl(P.src)})`, maskImage: `url(${trUrl(P.src)})`,
    background: `radial-gradient(ellipse ${D * 1.7 / P.w * 100}% ${D * 1.05 / P.h * 100}% at ${E[0] / P.w * 100}% ${(E[1] - D * .42) / P.h * 100}%, rgba(28,8,44,.62), rgba(28,8,44,.42) 55%, rgba(28,8,44,0) 100%)` }} /> : null;
  return <div style={{ position: 'absolute', left, top, width: W, height: H }}>
    <img src={trUrl(P.src)} alt="" onError={() => onBad(trUrl(P.src))} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
    {layer(trWear(id, c, P), 'w')}{f && !bad[trUrl(f.src)] ? trFaceImg(P, f, { position: 'absolute', left: pct(f.x, P.w), top: pct(f.y, P.h), width: pct(f.w, P.w), height: pct(f.h, P.h) }, () => onBad(trUrl(f.src))) : null}{mouth}{layer(P.over, 'o')}{shade}
    {/* 미리 받기: 표정 모음판(없으면 낱장 표정 전부)을 숨긴 채 불러 두어, 표정이 바뀔 때 기다리지 않게 한다 */}
    <div style={{ display: 'none' }}>{P.atlas ? <img src={trUrl(P.atlas.src)} alt="" /> : Object.values(P.faces || {}).map(F => <img key={F.src} src={trUrl(F.src)} alt="" />)}{M ? <img src={trUrl(M.src)} alt="" /> : null}</div>
  </div>;
}
// 임시 실루엣: 머리색·옷색과 자세(팔 모양), 표정(눈·입)을 대충 그려 그림 없이도 연출을 확인한다.
function trActorStub(id, face, pose) {
  const n = trNpc(id), hair = n.hair || n.color || '#999', cloth = n.cloth || '#3a3346', skin = '#f3dccb';
  const eye = { 놀람: 'o', 패닉: 'o', 부끄러움: '^', 웃음: '^', 미소: '^', 슬픔: 'v', 의심: '-', 하라구로: '-', 격노: '>', 불만: '-', 곤란: 'v', 기본: '.' }[face] || '.';
  const mouth = { 웃음: 'M162 214 Q180 232 198 214', 미소: 'M168 216 Q180 224 192 216', 놀람: 'M176 216 a4 6 0 1 0 8 0 a4 6 0 1 0 -8 0', 패닉: 'M170 214 Q180 206 190 214 Q180 226 170 214', 슬픔: 'M168 222 Q180 214 192 222', 격노: 'M166 218 L194 218', 불만: 'M168 220 Q180 216 192 220', 곤란: 'M168 218 Q174 214 180 218 Q186 222 192 218', 하라구로: 'M162 212 Q182 230 200 208', 의심: 'M170 218 L190 216', 부끄러움: 'M172 218 Q180 222 188 218', 기본: 'M172 218 L188 218' }[face];
  const E = (x) => eye === 'o' ? <circle cx={x} cy="186" r="7" fill="#fff" stroke="#222" strokeWidth="2" /> : eye === '^' ? <path d={`M${x - 8} 190 Q${x} 180 ${x + 8} 190`} stroke="#222" strokeWidth="3" fill="none" /> : eye === 'v' ? <path d={`M${x - 8} 182 Q${x} 192 ${x + 8} 186`} stroke="#222" strokeWidth="3" fill="none" /> : eye === '>' ? <path d={`M${x - 9} 180 L${x + 9} 188`} stroke="#222" strokeWidth="4" /> : eye === '-' ? <path d={`M${x - 8} 186 L${x + 8} 186`} stroke="#222" strokeWidth="4" /> : <ellipse cx={x} cy="186" rx="5" ry="7" fill="#222" />;
  const arms = { default: <><path d="M110 300 Q90 400 104 470" stroke={cloth} strokeWidth="30" fill="none" strokeLinecap="round" /><path d="M250 300 Q270 400 256 470" stroke={cloth} strokeWidth="30" fill="none" strokeLinecap="round" /></>,
    think: <><path d="M110 300 Q90 400 104 470" stroke={cloth} strokeWidth="30" fill="none" strokeLinecap="round" /><path d="M250 300 Q262 330 214 250" stroke={cloth} strokeWidth="30" fill="none" strokeLinecap="round" /><circle cx="204" cy="238" r="16" fill={skin} /></>,
    point: <><path d="M110 300 Q90 400 104 470" stroke={cloth} strokeWidth="30" fill="none" strokeLinecap="round" /><path d="M250 300 Q300 300 330 262" stroke={cloth} strokeWidth="30" fill="none" strokeLinecap="round" /><circle cx="336" cy="254" r="14" fill={skin} /></>,
    crossed: <path d="M112 330 Q180 380 248 330 M112 360 Q180 320 248 362" stroke={cloth} strokeWidth="30" fill="none" strokeLinecap="round" /> }[pose] || null;
  return <svg viewBox="0 0 360 528" width={TR_W} height="528" style={{ position: 'absolute', bottom: 0, left: 0 }} aria-hidden="true">
    <path d="M60 528 Q70 300 180 270 Q290 300 300 528 Z" fill={cloth} /><rect x="166" y="236" width="28" height="40" fill={skin} />
    <ellipse cx="180" cy="190" rx="62" ry="72" fill={skin} /><path d="M112 200 Q104 100 180 104 Q256 100 248 200 Q238 140 180 142 Q122 140 112 200 Z" fill={hair} />
    {E(158)}{E(202)}<path d={mouth} stroke="#7a2e2e" strokeWidth="3" fill={face === '놀람' || face === '패닉' ? '#7a2e2e' : 'none'} />
    {face === '부끄러움' ? <><ellipse cx="146" cy="206" rx="12" ry="6" fill="#f08a8a" opacity=".6" /><ellipse cx="214" cy="206" rx="12" ry="6" fill="#f08a8a" opacity=".6" /></> : null}
    {face === '하라구로' ? <rect x="112" y="118" width="136" height="60" fill="#000" opacity=".28" /> : null}
    {arms}<text x="180" y="512" textAnchor="middle" fontSize="15" fill="#fff" opacity=".75">{n.name} · {face} · {TR_POSE_NAME[pose] || pose}</text>
  </svg>;
}

