// 360×540(2:3) 기준 화면. 폭이 다르면 비율을 유지한 채 통째로 확대·축소한다.
const TR_W = 360, TR_H = 540, TR_CELL = 36;
const TR_IMP = { idle: '한가해 보인다', moving: '어딘가 바빠 보인다', busy: '무언가에 집중하고 있다', paused: '이야기를 들어 주고 있다', accompany: '곁에서 함께 걷고 있다' };
const TR_BG = ['#25344a', '#2d3a30', '#283a4a', '#2c3550'];
// 화면 이름: 가명(alias)이 있으면 그 깃발이 서기 전까지 가명으로 보인다. TR_FLAGS는 그릴 때마다 상태의 깃발로 갱신.
let TR_FLAGS = {};
const trNpcRaw = id => TN_WORLD.npcs.find(n => n.id === id);
const trNpc = id => { const n = trNpcRaw(id); if (!n) { const c = (TR_A.chars || {})[id]; return { name: (c && c.label) || id, color: '#999', symbol: '?' }; } return n.alias && !TR_FLAGS[n.alias.until] ? { ...n, name: n.alias.name, real: n.name } : n; };
// 탐색 지도 이름표: 이름만(가명이 살아 있으면 가명, 아니면 short 또는 부르는 이름 첫째).
const trShort = id => { const n = trNpcRaw(id); if (!n) return trNpc(id).name; if (n.alias && !TR_FLAGS[n.alias.until]) return n.alias.name; return n.short || (n.call || [])[0] || n.name; };
// 대사의 화자 이름 → 인물 id. 본명·가명·부르는 이름(call) 모두 받는다.
const trNameIs = (n, name) => n.name === name || (n.alias && n.alias.name === name) || (n.call || []).includes(name);
const trArea = (x, y) => { const i = TroemereiNPC.areaOf(TN_WORLD, x, y); return i < 0 ? '통로' : TN_WORLD.map.areas[i].name; };
const trHM = n => TroemereiNPC.clock(n).slice(0, 5);
const trFact = (id, role, who) => {
  const f = (TN_WORLD.facts || []).find(x => x.id === id); if (!f) return id;
  if (who === 'player' && role >= 2) { const src = TN_WORLD.npcs[role - 2]; return src ? src.name + '의 증언: ' + ((f.self || {})[src.id] || f.seen || id) : id; }
  if (who === 'player') return f.player || f.seen || id;
  return role === 0 ? ((f.self || {})[who] || f.seen || id) : (f.seen || id);
};
// 대상 기억은 코드로만 보낸다(채팅에 비밀이 그대로 보이지 않게). 내용은 같은 코드를 키워드로 켜지는 로어북 항목에 있다.
const trMemCode = (id, role) => TroemereiNPC.factCode(TN_WORLD, id) + (role === 0 ? '직' : role === 1 ? '목' : '들');
// 공지(매일 반복) 중 (from, to] 사이의 것들. [{t: 절대 시각, n: 공지}]
const trNotices = (from, to) => { const out = []; for (let d = Math.floor(from / 86400); d <= Math.floor(to / 86400); d++) for (const n of TN_WORLD.notices || []) { if (n.day && d + 1 !== n.day) continue; const t = d * 86400 + TroemereiNPC.absTime(n.time); if (t > from && t <= to) out.push({ t, n }); } return out.sort((a, b) => a.t - b.t); };
// 받침에 따라 조사 고르기(이/가, 을/를)
// 받침: 0 없음 · 1 있음 · 2 ㄹ받침. 숫자는 읽는 소리로(0영 1일 3삼 6육 7칠 8팔).
const trBat = w => { const s = String(w), ch = s[s.length - 1] || '', c = ch.charCodeAt(0) - 0xac00; if (c >= 0 && c < 11172) return c % 28 ? (c % 28 === 8 ? 2 : 1) : 0; return '013678'.includes(ch) && ch ? ('178'.includes(ch) ? 2 : 1) : 0; };
// 문장형 조사: 대본에는 '가·을·와·은·로'로 적고, 고른 말의 받침에 맞춰 바꾼다. 아직 안 고른 칸은 (이)가 꼴.
const trJ = (w, p) => { if (w === undefined || w === null) return ({ 가: '(이)가', 을: '(을)를', 와: '(와)과', 은: '(은)는', 로: '(으)로' })[p] ?? p; const b = trBat(w);
  return p === '가' ? (b ? '이' : '가') : p === '을' ? (b ? '을' : '를') : p === '와' ? (b ? '과' : '와') : p === '은' ? (b ? '은' : '는') : p === '로' ? (b === 1 ? '으로' : '로') : p; };
const trJosa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const trVisible = (s, n) => TroemereiNPC.sees(TN_WORLD, s.player, n);
const trChars = lines => lines.reduce((k, l) => k + Array.from(l.text).length, 0);

// ---------- 그림: 장소 배경 + 인물 레이어(몸 + 표정 조각) ----------
// 주소 표(TN_ASSETS)는 빌드할 때 끼워 넣는다. 파일 이름은 내용 해시라 이름만으로 무엇인지 알 수 없다.
const TR_A = typeof TN_ASSETS === 'object' && TN_ASSETS ? TN_ASSETS : {};
const trUrl = f => f ? (/^(https?:|data:|blob:)/.test(f) ? f : (TR_A.url || '') + f) : '';
// AI가 쓴 표정 낱말 → 준비된 표정. 목록에 없으면 기본 표정.
// 표정 12종(대본·AI 공통 이름). AI가 쓴 낱말은 아래 유의어로 맞춘다. 앞쪽이 우선.
const TR_FACES = ['기본', '미소', '웃음', '의심', '놀람', '곤란', '부끄러움', '불만', '슬픔', '격노', '패닉', '하라구로'];
const TR_SYN = {
  하라구로: ['하라구로', '음흉', '사악', '비열', '속검', '흑심', '비웃', '냉소', '악랄'], 격노: ['격노', '분노', '격분', '노발', '버럭', '폭발', '화가 치'],
  패닉: ['패닉', '공포', '겁', '질린', '비명', '혼란', '사색', '경악'], 부끄러움: ['부끄', '수줍', '쑥스', '민망', '홍조', '얼굴이 붉', '창피'],
  슬픔: ['슬', '울', '눈물', '침울', '서글', '애통', '우울', '풀죽'], 곤란: ['곤란', '난처', '당황', '쩔쩔', '머쓱', '진땀', '어색'],
  의심: ['의심', '수상', '미심', '갸웃', '노려', '흘겨', '경계', '날카'], 불만: ['불만', '짜증', '삐', '언짢', '뾰로통', '찡그', '못마땅', '부루퉁', '토라', '화'],
  놀람: ['놀', '깜짝', '어리둥절', '의아', '멍', '헉'], 웃음: ['웃음', '활짝', '폭소', '깔깔', '신나', '즐거', '기뻐', '환하', '장난'],
  미소: ['미소', '웃', '흐뭇', '반가', '상냥', '다정', '부드'], 기본: ['기본', '평상', '무표정', '담담', '차분', '진지', '덤덤'] };
// 추가 표정 25종 → 그림이 없을 때 대신 보여 줄 핵심 표정.
const TR_FB = { 진지: '기본', '눈 감음': '기본', 멍함: '놀람', 폭소: '웃음', '수줍은 미소': '부끄러움', 의기양양: '미소', 장난: '웃음', 냉소: '하라구로',
  안도: '미소', 감동: '미소', 노려봄: '의심', 짜증: '불만', 질림: '불만', 혐오: '불만', 충격: '놀람', 당황: '곤란', '눈물 참기': '슬픔', 오열: '슬픔',
  고통: '곤란', 공포: '패닉', 절망: '슬픔', 붕괴: '패닉', 결의: '기본', 피곤: '곤란' };
const TR_FACES_ALL = [...TR_FACES, ...Object.keys(TR_FB)];
const TR_FB_BY_LEN = Object.keys(TR_FB).sort((a, b) => b.length - a.length);
function trFaceWord(expr) {
  const e = String(expr || '').trim(); if (!e) return '기본';
  if (TR_FACES_ALL.includes(e)) return e;
  const x = TR_FB_BY_LEN.find(k => e.includes(k)); if (x) return x;
  for (const k of Object.keys(TR_SYN)) if (TR_SYN[k].some(w => e.includes(w))) return k;
  return '기본';
}
// 자세 4종. 자세를 안 정했으면 표정에 따라 고른다(그 자세에 그 표정 그림이 있을 때만).
const TR_POSE_NAME = { default: '기본', think: '생각', point: '지목', crossed: '팔짱' };
const TR_AUTO_POSE = { 의심: 'think', 곤란: 'think', 격노: 'point', 하라구로: 'point', 불만: 'crossed', 진지: 'think', 노려봄: 'point', 냉소: 'crossed' };
const trPoses = c => c ? (c.poses || { default: c }) : {};
const trHasFace = (P, f) => !!P && (f === (P.def || '기본') || !!(P.faces || {})[f]);
// 고를 그림: {pose, P, face}. 요청 자세에 그 표정이 없으면 기본 자세로.
function trPick(c, expr, pose) {
  const ps = trPoses(c), f0 = trFaceWord(expr), f = TR_FB[f0] && Object.values(ps).some(P => trHasFace(P, f0)) ? f0 : (TR_FB[f0] || f0), want = pose && ps[pose] ? pose : (TR_AUTO_POSE[f] && ps[TR_AUTO_POSE[f]] && trHasFace(ps[TR_AUTO_POSE[f]], f) ? TR_AUTO_POSE[f] : 'default');
  const k = trHasFace(ps[want], f) ? want : (ps.default ? 'default' : want);
  const P = ps[k] || ps.default; return { pose: k, P, face: trHasFace(P, f) ? f : (P && P.def) || '기본' };
}
function trFace(c, expr) { return trPick(c, expr, '').face; }

const TR_STEP_MS = 180, TR_FRAME_MS = 90;
// 탐색 화면 인물: 스프라이트 묶음에서 방향(하·상·좌·우)과 걷기 단계에 맞는 칸을 고른다.
// 칸 번호는 주소 표의 sprites.dirs = {down:{idle, walk:[…]}, …}를 따른다(걷기 장수 자유). 우가 없으면 좌를 뒤집는다.
// ---------- 플레이어 외형(체크인) ----------
// 지금 그림은 임시(코드로 그리는 벡터·자동 도트). 부품 그림(투명 PNG)이 오면 같은 항목 번호로 바꿔 끼운다.
const AV = {
  g: ['남성', '여성'],
  hf: ['일자 앞머리', '옆가르마', '가운데 가르마', '넘긴 머리', '삐침 머리'],
  hb: ['짧게', '단발', '긴 머리', '포니테일', '양갈래'],
  hc: [['흑', '#25222b'], ['갈', '#6b4630'], ['밤', '#3d2a22'], ['금', '#e2bd5e'], ['백', '#ecebf0'], ['은', '#aab2c0'], ['적', '#a83a3a'], ['분홍', '#eea0b8'], ['청', '#4a6ab0'], ['녹', '#4f8a6a']],
  eye: ['둥근 눈', '올라간 눈', '처진 눈', '가는 눈'],
  ec: [['갈', '#6b4630'], ['흑', '#2a2230'], ['청', '#4a78c8'], ['녹', '#3f9a6a'], ['회', '#8a96a6'], ['적', '#b04a4a'], ['금', '#d0a040']],
  sk: [['1', '#f6d7c0'], ['2', '#eec3a0'], ['3', '#d9a078'], ['4', '#a8704c'], ['5', '#6e4630']],
  of: ['셔츠', '후드', '코트', '니트', '원피스', '정장'],
  oc: [['남색', '#2f3f5f'], ['먹색', '#3a3a3a'], ['베이지', '#e3dccd'], ['와인', '#7a2f3a'], ['초록', '#3f6a4f'], ['흰색', '#f2f2f2'], ['파랑', '#4a6ab0'], ['겨자', '#c48a3a']],
  ac: ['없음', '둥근 안경', '각진 안경', '머리핀', '리본', '귀걸이'],
};
// 체크인 문진(첫 체크인에만): 문항마다 5지선다(왼쪽 극 +2 … 0 … 오른쪽 극 −2). 처음 값 = 그 축 답의 평균 × 7
// (전부 끝까지 한쪽이면 ±14 → 첫 단계(10)를 넘어 첫 장면부터 한 단계 기운 대사를 본다. 더 기우는 건 플레이로). o[0] = 왼쪽 극 문장, o[1] = 오른쪽 극 문장.
const TR_CK_Q = [
  { ax: 'e', q: '가까워진 사람이 의심받고 있습니다. 증거는 그 사람을 가리킵니다.', o: [['그 사람의 사정부터 듣는다', 1], ['증거가 가리키는 쪽을 따른다', -1]] },
  { ax: 'b', q: '확신은 없지만, 지금 나서지 않으면 기회가 사라질 것 같습니다.', o: [['일단 나선다', 1], ['한 번 더 확인한다', -1]] },
  { ax: 'h', q: '사실을 밝히면 누군가 크게 상처받고, 모두가 동요할 것 같습니다.', o: [['그래도 사실을 밝힌다', 1], ['지금은 덮어 두는 편을 택한다', -1]] },
  { ax: 'o', q: '모두 함께 정한 약속이 지금 상황에는 맞지 않는 것 같습니다.', o: [['내 판단대로 움직인다', 1], ['정한 약속을 먼저 지킨다', -1]] },
];
const trCkInit = ans => { const d = {}; for (const a of TR_PERS) { if (ans['@' + a.id] !== undefined) { d[a.id] = ans['@' + a.id] * 7; continue; }
  const qs = TR_CK_Q.filter(q => q.ax === a.id && ans[q.ax + q.q.length] !== undefined).map(q => ans[q.ax + q.q.length]); if (qs.length) d[a.id] = Math.round(qs.reduce((x, y) => x + y, 0) / qs.length * 7); } return d; };
const trCkLv = v => v >= 2 ? 2 : v <= -2 ? -2 : Math.round(v); // 처음 경향 표시용(평균 답 → −2~+2)
const AV_DEFAULT = { g: 0, hf: 1, hb: 0, hc: 0, eye: 0, ec: 0, sk: 0, of: 0, oc: 0, ac: 0, name: '' };
const avC = (k, i) => typeof i === 'string' ? i : (AV[k][i] || AV[k][0])[1]; // 인물 데이터는 색을 직접(#hex) 줄 수도 있다
const avShade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
// 걷기 도트: 회색조 층(윤곽·머리·상의·하의·피부) 위에 고른 색을 곱해 입힌다(CSS 마스크 — 그림 서버의 CORS 허용 필요)
function avMap(L) { return { sheet: ((L.hb >= 2) ? 'long' : L.hb === 1 ? 'bob' : L.hf === 4 ? 'messy' : 'short') + '_' + (L.of === 4 ? 'skirt' : 'pants'), cols: [null, avC('hc', L.hc), avC('oc', L.oc), L.of === 4 ? avShade(avC('oc', L.oc), .8) : '#3a3a48', avC('sk', L.sk)] }; }
function trAvatarPx(L, col, style) {
  const A = TR_A.avatar; if (!A) return null; const m = avMap(L), url = trUrl(A.sheets[m.sheet]); if (!url) return null;
  const n = A.layers.length, W = A.cw * 20, H = A.ch * n, at = r => `${-col * A.cw}px ${-r * A.ch}px`;
  const lay = r => ({ position: 'absolute', inset: 0, backgroundImage: `url(${url})`, backgroundSize: `${W}px ${H}px`, backgroundPosition: at(r), imageRendering: 'pixelated' });
  return <div style={{ position: 'absolute', width: A.cw, height: A.ch, isolation: 'isolate', ...style }}>
    {A.layers.map((_, r) => r === 0 ? null : <React.Fragment key={r}><div style={lay(r)} /><div style={{ position: 'absolute', inset: 0, background: m.cols[r], mixBlendMode: 'multiply', WebkitMaskImage: `url(${url})`, maskImage: `url(${url})`, WebkitMaskSize: `${W}px ${H}px`, maskSize: `${W}px ${H}px`, WebkitMaskPosition: at(r), maskPosition: at(r), WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' }} /></React.Fragment>)}
    <div style={lay(0)} /></div>;
}
// ---------- 파츠 초상·컷인 (TR_A.parts: tools/avatar_parts.py) ----------
// 머리·눈썹·눈동자는 회색조 파츠에 SVG 그라데이션 맵(어두움→기본색→밝음)을 씌워 칠한다. 그림 서버 CORS가 필요 없다.
const avMix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
function trTintDefs(L) {
  const hc = avC('hc', L.hc), ec = avC('ec', L.ec), ch = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3));
  const f = (id, cs) => { const T = cs.map(ch), t = j => T.map(x => x[j]).join(' '); return <filter key={id} id={id} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0" />
    <feComponentTransfer><feFuncR type="table" tableValues={t(0)} /><feFuncG type="table" tableValues={t(1)} /><feFuncB type="table" tableValues={t(2)} /></feComponentTransfer></filter>; };
  // 밝은 머리색(금·백·은·분홍)은 그림자를 덜 어둡게
  const lt = (parseInt(hc.slice(1, 3), 16) + parseInt(hc.slice(3, 5), 16) + parseInt(hc.slice(5, 7), 16)) / 765 > .55;
  return <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs>
    {f('trt-h' + L.hc, lt ? [avShade(hc, .35), avShade(hc, .6), avShade(hc, .82), hc, avMix(hc, '#ffffff', .6)] : [avShade(hc, .25), avShade(hc, .5), avShade(hc, .78), hc, avMix(hc, '#ffffff', .4)])}
    {f('trt-b' + L.hc, [avShade(hc, .2), avShade(hc, .4), avShade(hc, .6), avShade(hc, .8), hc])}
    {f('trt-e' + L.ec, [avShade(ec, .2), avShade(ec, .5), ec, avMix(ec, '#ffffff', .25), avMix(ec, '#ffffff', .6)])}</defs></svg>;
}
const AV_SKIN = [[1, 'brightness(1.04)'], [1, 'brightness(.95) saturate(1.06)'], [2, ''], [2, 'brightness(.86)'], [3, '']];
function trPart(P, L, k, at) {
  const m = P.map[k]; if (!m) return null;
  const tint = m[6] === 'h' ? 'url(#trt-h' + L.hc + ')' : m[6] === 'b' ? 'url(#trt-b' + L.hc + ')' : m[6] === 'e' ? 'url(#trt-e' + L.ec + ')' : '';
  return <div key={k + (at ? at.join(',') : '')} style={{ position: 'absolute', left: at ? at[0] : m[4], top: at ? at[1] : m[5], width: m[2], height: m[3], backgroundImage: `url(${trUrl(P.src)})`, backgroundSize: `${P.w}px ${P.h}px`, backgroundPosition: `${-m[0]}px ${-m[1]}px`, filter: [tint, at && at[2]].filter(Boolean).join(' ') || undefined, mixBlendMode: /fs\d/.test(k) ? 'multiply' : undefined }} />;
}
// 옷: 초상 좌표(240×280)에서 목 아래를 덮는다
function trOutfit(L) {
  const oc = avC('oc', L.oc), od = avShade(oc, .78), ol = avMix(oc, '#ffffff', .35), m = L.g === 0 ? 10 : 0, cx = 120;
  const body = `M${cx - 21} 213 Q${cx - 44} 219 ${cx - 72 - m} 221 Q${30 - m} 226 ${20 - m} 256 L${14 - m} 281 L${230 + m} 281 L${222 + m} 256 Q${212 + m} 224 ${cx + 72 + m} 219 Q${cx + 44} 216 ${cx + 21} 211`;
  const close = ` Q${cx} 234 ${cx - 21} 214 Z`, sh = <path d={`M${cx - 72 - m} 224 Q${cx - 20} 242 ${cx} 240 Q${cx + 22} 242 ${cx + 72 + m} 222`} fill="none" stroke={od} strokeWidth="2" opacity=".5" />;
  const pieces = {
    0: <><path d={body + close} fill={oc} /><path d={`M${cx - 23} 212 L${cx - 4} 238 L${cx - 30} 236 Z M${cx + 23} 210 L${cx + 4} 238 L${cx + 30} 234 Z`} fill="#f4f2ee" stroke={od} strokeWidth="1" />{[248, 262, 276].map(y => <circle key={y} cx={cx} cy={y} r="2" fill={od} />)}</>,
    1: <><path d={`M${cx - 46} 222 Q${cx} 200 ${cx + 46} 220 L${cx + 52} 236 Q${cx} 222 ${cx - 52} 238 Z`} fill={od} /><path d={body + ` Q${cx} 222 ${cx - 21} 214 Z`} fill={oc} /><path d={`M${cx - 10} 232 L${cx - 12} 262 M${cx + 10} 231 L${cx + 12} 260`} stroke="#f2f2f2" strokeWidth="2" /></>,
    2: <><path d={body + close} fill={oc} /><path d={`M${cx - 21} 214 L${cx} 270 L${cx + 21} 212 Z`} fill="#f2efe8" /><path d={`M${cx - 21} 214 L${cx - 40} 226 L${cx - 18} 250 L${cx} 270 Z M${cx + 21} 212 L${cx + 40} 224 L${cx + 18} 250 L${cx} 270 Z`} fill={od} /></>,
    3: <><path d={body + ` Q${cx} 226 ${cx - 21} 214 Z`} fill={oc} /><path d={`M${cx - 22} 214 Q${cx} 230 ${cx + 22} 212`} fill="none" stroke={ol} strokeWidth="6" />{[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${46 + i * 30} 250 l0 30`} stroke={od} strokeWidth="1" opacity=".35" />)}</>,
    4: <><path d={body + ` Q${cx} 240 ${cx - 21} 214 Z`} fill={oc} /><path d={`M${cx - 34} 224 Q${cx} 246 ${cx + 34} 222`} fill="none" stroke="#f4f2ee" strokeWidth="5" /><path d={`M${cx - 8} 240 l-10 10 l10 -2 l10 2 Z`} fill={avC('oc', (L.oc + 3) % 8)} /></>,
    5: <><path d={body + close} fill={avShade('#2a2a33', 1)} /><path d={`M${cx - 21} 214 L${cx} 274 L${cx + 21} 212 Z`} fill="#f4f2ee" /><path d={`M${cx - 4} 232 L${cx + 4} 232 L${cx + 7} 270 L${cx} 278 L${cx - 7} 270 Z`} fill={oc} /><path d={`M${cx - 21} 214 L${cx - 38} 228 L${cx - 16} 252 L${cx} 274 Z M${cx + 21} 212 L${cx + 38} 226 L${cx + 16} 252 L${cx} 274 Z`} fill="#1c1c24" /></>,
  };
  return <svg width="240" height="280" viewBox="0 0 240 280" style={{ position: 'absolute', left: 0, top: 0 }}>{pieces[L.of] || pieces[0]}{sh}</svg>;
}
function trAccPortrait(L, E) {
  const [a, b] = E, gl = '#3a3040';
  if (L.ac === 1) return <svg width="240" height="280" style={{ position: 'absolute', left: 0, top: 0 }}><g fill="none" stroke={gl} strokeWidth="2"><circle cx={a[0]} cy={a[1]} r="15" /><circle cx={b[0]} cy={b[1]} r="15" /><path d={`M${a[0] + 15} ${a[1] - 2} Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - 8} ${b[0] - 15} ${b[1] - 2}`} /></g></svg>;
  if (L.ac === 2) return <svg width="240" height="280" style={{ position: 'absolute', left: 0, top: 0 }}><g fill="#ffffff22" stroke={gl} strokeWidth="2"><rect x={a[0] - 17} y={a[1] - 11} width="34" height="22" rx="3" /><rect x={b[0] - 17} y={b[1] - 11} width="34" height="22" rx="3" /><path d={`M${a[0] + 17} ${a[1] - 4} L${b[0] - 17} ${b[1] - 4}`} /></g></svg>;
  if (L.ac === 3) return <svg width="240" height="280" style={{ position: 'absolute', left: 0, top: 0 }}><path d="M150 96 l20 -8 l3 6 l-20 8 Z" fill="#e9c98c" stroke="#8a6a30" /><circle cx="168" cy="90" r="4" fill="#d06a8a" /></svg>;
  if (L.ac === 4) return <svg width="240" height="280" style={{ position: 'absolute', left: 0, top: 0 }}><path d="M160 74 l-18 -12 l2 22 Z M160 74 l20 -12 l-2 22 Z" fill="#c0504a" stroke="#7a2a2a" /><circle cx="160" cy="74" r="4" fill="#9a3a3a" /></svg>;
  if (L.ac === 5) return <svg width="240" height="280" style={{ position: 'absolute', left: 0, top: 0 }}><circle cx="165" cy="168" r="3" fill="#e9c98c" stroke="#8a6a30" /><circle cx="165" cy="176" r="4.5" fill="#e9c98c" stroke="#8a6a30" /></svg>;
  return null;
}
// 입식 초상: 240×280 좌표의 파츠를 scale 배로. 파츠가 없으면 임시 벡터.
function trAvatarImg(L, scale, style) {
  const P = TR_A.parts; if (!P) return null;
  const sk = AV_SKIN[L.sk] || AV_SKIN[0], E = (P.eyes.p[L.eye] || P.eyes.p[0]), im = P.map['p.iris'];
  return <div style={{ position: 'absolute', width: 240, height: 280, transform: `scale(${scale})`, transformOrigin: '0 0', ...style }}>{trTintDefs(L)}
    {trPart(P, L, 'p.b' + L.hb)}
    <div style={{ position: 'absolute', inset: 0, filter: sk[1] || undefined }}>{trPart(P, L, 'p.skin' + sk[0])}</div>
    {trOutfit(L)}{trPart(P, L, 'p.ew' + L.eye)}
    {E.map(([x, y], i) => <React.Fragment key={i}>{trPart(P, L, 'p.iris', [x - im[2] / 2, y - im[3] / 2])}{trPart(P, L, 'p.hl', [x - im[2] / 2, y - im[3] / 2])}</React.Fragment>)}
    {trPart(P, L, 'p.el' + L.eye)}{trPart(P, L, 'p.brow' + (L.g === 0 ? 1 : 0))}{trPart(P, L, 'p.mouth')}{trPart(P, L, 'p.fs' + L.hf)}{trPart(P, L, 'p.f' + L.hf)}{trAccPortrait(L, E)}</div>;
}
// 반론 컷인: 틀(409×238) 안 사선 칸에 얼굴을 맞춘다
function trCutinImg(L, style) {
  const P = TR_A.parts; if (!P) return null;
  const sk = AV_SKIN[L.sk] || AV_SKIN[0], E = P.eyes.c[L.eye] || P.eyes.c[0], ec = avC('ec', L.ec);
  return <div style={{ position: 'absolute', width: 409, height: 238, ...style }}>{trTintDefs(L)}
    <div style={{ position: 'absolute', inset: 0, clipPath: 'polygon(402px 31px,405px 31px,405px 186px,36px 186px)', background: 'linear-gradient(100deg,#06050a 30%,#1d1424)' }}>{trPart(P, L, 'c.bg')}
      {trPart(P, L, 'c.b' + L.hb)}<div style={{ position: 'absolute', inset: 0, filter: sk[1] || undefined }}>{trPart(P, L, 'c.skin' + sk[0])}{trPart(P, L, 'c.ear' + sk[0])}</div>
      {trPart(P, L, 'c.ew' + L.eye)}
      <svg width="409" height="238" style={{ position: 'absolute', left: 0, top: 0 }}>{E.map(([x, y], i) => { const r = i ? 1 : .6; return <g key={i}><ellipse cx={x} cy={y + 2} rx={12 * r} ry={17 * r} fill={avShade(ec, .55)} /><ellipse cx={x} cy={y + 4} rx={9 * r} ry={13 * r} fill={ec} /><ellipse cx={x} cy={y + 3} rx={4.5 * r} ry={7 * r} fill={avShade(ec, .25)} /><circle cx={x - 4 * r} cy={y - 6 * r} r={3.4 * r} fill="#fff" /></g>; })}</svg>
      {trPart(P, L, 'c.el' + L.eye)}{trPart(P, L, 'c.brow' + (L.g === 0 ? 1 : 0))}{trPart(P, L, 'c.mouth')}{trPart(P, L, 'c.fs' + L.hf)}{trPart(P, L, 'c.f' + L.hf)}</div>
    {trPart(P, L, 'c.line')}</div>;
}
// 상반신 초상(임시 벡터). 360×540 좌표. 파츠가 있으면 파츠 초상을 쓴다.
function trAvatar(L, style) {
  if (TR_A.parts) { const w = style.width || 150; return <div style={{ ...style, overflow: 'hidden' }}>{trAvatarImg(L, w / 168, { left: -30 * w / 168, top: -40 * w / 168 })}</div>; }
  const hc = avC('hc', L.hc), hd = avShade(hc, .78), hl = avShade(hc, 1.15), sk = avC('sk', L.sk), sd = avShade(sk, .88), ec = avC('ec', L.ec), oc = avC('oc', L.oc), od = avShade(oc, .8), f = L.g === 1;
  const sh = f ? 96 : 112; // 어깨 반폭
  const back = [null,
    <path key="b" d="M108 190 Q100 300 128 330 L232 330 Q260 300 252 190 Z" fill={hd} />,
    <path key="b" d="M104 190 Q84 380 120 460 L240 460 Q276 380 256 190 Z" fill={hd} />,
    <g key="b"><path d="M248 150 Q320 190 300 330 Q292 380 270 400 Q286 320 250 230 Z" fill={hd} /></g>,
    <g key="b"><path d="M110 170 Q50 230 64 360 Q70 400 90 410 Q84 320 118 240 Z" fill={hd} /><path d="M250 170 Q310 230 296 360 Q290 400 270 410 Q276 320 242 240 Z" fill={hd} /></g>][L.hb] || null;
  const front = [
    <path key="f" d="M110 175 Q112 100 180 96 Q248 100 250 175 Q236 150 230 178 L200 160 L180 182 L160 160 L130 178 Q124 150 110 175 Z" fill={hc} />,
    <path key="f" d="M108 190 Q104 104 180 96 Q256 100 252 180 Q230 140 196 136 Q150 140 132 196 Q122 170 108 190 Z" fill={hc} />,
    <path key="f" d="M108 192 Q104 102 180 96 Q256 102 252 192 Q240 140 186 128 L180 150 L174 128 Q120 140 108 192 Z" fill={hc} />,
    <path key="f" d="M110 170 Q114 96 180 92 Q246 96 250 170 Q236 120 180 116 Q124 120 110 170 Z" fill={hc} />,
    <path key="f" d="M106 190 L118 120 Q150 88 196 96 Q246 104 254 176 L240 160 L236 186 L216 150 L200 180 L184 146 L166 182 L150 150 L134 188 L124 160 Z" fill={hc} />][L.hf] || null;
  const ey = 222, eye = (x, k) => { const e = L.eye;
    if (e === 3) return <path key={k} d={`M${x - 14} ${ey} Q${x} ${ey - 6} ${x + 14} ${ey}`} stroke="#2a2230" strokeWidth="3.5" fill="none" />;
    const tilt = e === 1 ? -5 : e === 2 ? 5 : 0, mir = x > 180 ? -1 : 1;
    return <g key={k}><ellipse cx={x} cy={ey + 2} rx="11" ry={e === 0 ? 14 : 12} fill="#fff" /><ellipse cx={x} cy={ey + 4} rx="8" ry={e === 0 ? 11 : 9} fill={ec} /><circle cx={x + 3} cy={ey} r="2.6" fill="#fff" />
      <path d={`M${x - 15} ${ey - 9 - tilt * mir} Q${x} ${ey - 16} ${x + 15} ${ey - 9 + tilt * mir}`} stroke="#2a2230" strokeWidth="4" fill="none" strokeLinecap="round" /></g>; };
  const outfit = [
    <g key="o"><path d={`M${180 - sh} 540 Q${180 - sh} 380 150 352 L210 352 Q${180 + sh} 380 ${180 + sh} 540 Z`} fill={oc} /><path d="M150 352 L180 392 L210 352 L196 346 L180 368 L164 346 Z" fill="#f4f2ee" /></g>,
    <g key="o"><path d={`M${180 - sh} 540 Q${180 - sh} 372 146 350 L214 350 Q${180 + sh} 372 ${180 + sh} 540 Z`} fill={oc} /><path d="M140 352 Q180 400 220 352 Q216 380 180 396 Q144 380 140 352 Z" fill={od} /><path d="M172 400 L172 440 M188 400 L188 440" stroke="#eee" strokeWidth="3" /></g>,
    <g key="o"><path d={`M${180 - sh} 540 Q${180 - sh} 372 150 350 L210 350 Q${180 + sh} 372 ${180 + sh} 540 Z`} fill={oc} /><path d="M150 350 L180 440 L210 350 L200 346 L180 410 L160 346 Z" fill="#33303a" /><path d="M150 350 L132 420 L176 470 Z M210 350 L228 420 L184 470 Z" fill={od} /></g>,
    <g key="o"><path d={`M${180 - sh} 540 Q${180 - sh} 376 150 352 L210 352 Q${180 + sh} 376 ${180 + sh} 540 Z`} fill={oc} /><path d="M150 352 Q180 374 210 352" stroke={od} strokeWidth="10" fill="none" /><path d="M120 460 L240 460" stroke={od} strokeWidth="4" strokeDasharray="6 6" /></g>,
    <g key="o"><path d={`M${180 - sh + 10} 540 Q${180 - sh + 6} 380 152 352 L208 352 Q${180 + sh - 6} 380 ${180 + sh - 10} 540 Z`} fill={oc} /><path d="M152 352 Q180 380 208 352" stroke="#f4f2ee" strokeWidth="6" fill="none" /><path d="M140 452 L220 452" stroke={od} strokeWidth="6" /></g>,
    <g key="o"><path d={`M${180 - sh} 540 Q${180 - sh} 372 150 350 L210 350 Q${180 + sh} 372 ${180 + sh} 540 Z`} fill={oc} /><path d="M154 350 L180 420 L206 350 Z" fill="#f4f2ee" /><path d="M176 372 L184 372 L188 430 L180 440 L172 430 Z" fill="#7a2f3a" /><path d="M154 350 L140 410 L180 470 L170 420 Z M206 350 L220 410 L180 470 L190 420 Z" fill={od} /></g>][L.of] || null;
  const acc = [null,
    <g key="a" stroke="#2a2a30" strokeWidth="3.5" fill="none"><circle cx="152" cy="226" r="19" /><circle cx="208" cy="226" r="19" /><path d="M171 224 L189 224" /></g>,
    <g key="a" stroke="#2a2a30" strokeWidth="3.5" fill="none"><rect x="132" y="212" width="40" height="28" rx="4" /><rect x="188" y="212" width="40" height="28" rx="4" /><path d="M172 224 L188 224" /></g>,
    <g key="a"><rect x="216" y="132" width="34" height="8" rx="3" fill="#e8c66a" transform="rotate(-20 233 136)" /></g>,
    <g key="a" fill="#c0303a"><path d="M226 112 L250 98 L250 126 Z M226 112 L202 98 L202 126 Z" transform="translate(16 0)" /><circle cx="242" cy="112" r="6" /></g>,
    <g key="a" fill="#e8c66a"><circle cx="113" cy="262" r="5" /><circle cx="247" cy="262" r="5" /></g>][L.ac] || null;
  return <svg viewBox="0 0 360 540" style={style} aria-hidden="true">
    {back}
    <path d="M164 300 L164 352 L196 352 L196 300 Z" fill={sd} />
    {outfit}
    <ellipse cx="114" cy="234" rx="10" ry="16" fill={sk} /><ellipse cx="246" cy="234" rx="10" ry="16" fill={sk} />
    <path d="M114 190 Q114 300 180 320 Q246 300 246 190 Q246 120 180 116 Q114 120 114 190 Z" fill={sk} />
    {eye(152, 'l')}{eye(208, 'r')}
    <path d="M172 276 Q180 282 188 276" stroke="#a0505a" strokeWidth="3" fill="none" strokeLinecap="round" />
    <ellipse cx="140" cy="258" rx="10" ry="5" fill="#f2a8a0" opacity=".5" /><ellipse cx="220" cy="258" rx="10" ry="5" fill="#f2a8a0" opacity=".5" />
    {front}<path d="M150 110 Q180 100 214 112" stroke={hl} strokeWidth="5" fill="none" opacity=".6" />
    {acc}
  </svg>;
}
function trCharSprite(c, animRef, movedRef, sel, bad, look) {
  const now = Date.now(), A = animRef.current;
  const a = A[c.id] || (A[c.id] = { x: c.x, y: c.y, dir: 'down', step: 0, at: -1e9 });
  if (a.x !== c.x || a.y !== c.y) {
    const dx = c.x - a.x, dy = c.y - a.y;
    a.jump = Math.abs(dx) + Math.abs(dy) > 1 ? now : a.jump || 0;   // 계단·문처럼 한 번에 건너뛴 이동은 미끄러지듯 보이지 않게
    if (Math.abs(dx) + Math.abs(dy) <= 1) a.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    a.step++; a.at = now; a.x = c.x; a.y = c.y;
  }
  const el = now - a.at, walking = el < TR_STEP_MS;
  if (el < TR_STEP_MS + TR_FRAME_MS) movedRef.current = true;
  const { sp, row } = trSprite(c.id);
  const df = c.n ? trNpc(c.id) : { name: '나', color: '#f6dfab', symbol: '나' };
  const pos = { transform: `translate(${c.x * TR_CELL}px,${c.y * TR_CELL}px)`, ...(now - (a.jump || 0) < 400 ? { transition: 'none' } : null) };
  // 이름표: 옆 칸 인물과 겹치지 않게 홀수 열은 한 줄 위로 엇갈린다.
  const tag = c.n ? <div className="tr-tag" style={{ borderColor: df.color, ...(c.x % 2 ? { transform: 'translate(-50%, -15px)' } : null) }}>{trShort(c.id)}{c.n.mode === 'accompany' ? ' ★' : ''}</div> : null;
  if (c.n) { const raw = trNpcRaw(c.id); look = raw && raw.look && !(sp && row >= 0 && !bad[trUrl(sp.src)]) ? raw.look : null; } // 보행 도트 시트에 없는 인물만 조립 도트(체크인 부품)로
  if ((c.id === 'player' || (c.n && trNpcRaw(c.id) && trNpcRaw(c.id).look)) && look && TR_A.avatar) { const ac = TR_A.avatar.dirs[a.dir] || TR_A.avatar.dirs.down; let k = ac.idle;
    if (walking) { const per = Math.max(1, Math.ceil(ac.walk.length / 2)); k = ac.walk[((a.step - 1) * per + Math.min(per - 1, Math.floor(el / (TR_STEP_MS / per)))) % ac.walk.length]; }
    return <div key={c.id} className="tr-ch" style={pos}><div className={'tr-shadow' + (sel ? ' sel' : '')} />{trAvatarPx(look, k, { left: (TR_CELL - TR_A.avatar.cw) / 2, bottom: 2 })}{tag}</div>; }
  if (!sp || row < 0 || bad[trUrl(sp.src)]) return <div key={c.id} className="tr-ch" style={pos}>
    <div className="tr-tok" style={{ background: df.color, outline: sel ? '2px dashed #f0d29a' : 'none' }}>{df.symbol}</div>{tag}</div>;
  const dirs = sp.dirs || {}, flip = a.dir === 'right' && !dirs.right, set = dirs[flip ? 'left' : a.dir] || dirs.down || { idle: 0, walk: [] };
  let col = set.idle;
  if (walking && set.walk && set.walk.length) {
    // 한 칸 이동 동안 걷기 그림을 (장수/2)장씩 넘긴다 → 두 칸에 한 주기.
    const per = Math.max(1, Math.ceil(set.walk.length / 2));
    col = set.walk[((a.step - 1) * per + Math.min(per - 1, Math.floor(el / (TR_STEP_MS / per)))) % set.walk.length];
  }
  return <div key={c.id} className="tr-ch" style={pos}>
    <div className={'tr-shadow' + (sel ? ' sel' : '')} />
    <div className="tr-px" style={{ position: 'absolute', left: (TR_CELL - sp.cw) / 2, bottom: 2, width: sp.cw, height: sp.ch, backgroundImage: `url(${trUrl(sp.src)})`, backgroundSize: `${sp.w}px ${sp.h}px`, backgroundPosition: `${-col * sp.cw}px ${-row * sp.ch}px`, transform: flip ? 'scaleX(-1)' : 'none' }} />
    {tag}</div>;
}

// ---------- 관계 ----------
const TR_REL = (TN_WORLD.rel || {}).scales || [];
// 플레이어 성향(인격) 4축. 왼쪽 극 = +, 오른쪽 극 = −. 단계 −2~+2(크게 오른쪽 ~ 크게 왼쪽).
const TR_PERS = (TN_WORLD.pers || {}).axes || [];
let TR_DBGCOL = false; // 시험용: 관계·성향 때문에 바뀐 대사를 색으로 표시(설정 → 디버그)
const trPersWord = (a, lv) => lv === 0 ? '치우치지 않음' : (Math.abs(lv) > 1 ? '크게 ' : '') + (lv > 0 ? a.l : a.r) + ' 쪽';
// 성향 조건 한 개: '감정'(감정 쪽 1단계 이상) · '감정!'(2단계) · 'e+' 'e++' 'e-' 'e--' 'e0'(치우치지 않음)
function trLeanOk(st, tok) {
  const m = /^([a-z])(\+\+|\+|--|-|0)$/.exec(tok);
  if (m) { const lv = TroemereiNPC.persLevel(TN_WORLD, st, m[1]), need = { '++': 2, '+': 1, '-': -1, '--': -2, '0': 0 }[m[2]]; return need === 0 ? lv === 0 : need > 0 ? lv >= need : lv <= need; }
  const strong = /!$/.test(tok), nm = tok.replace(/!$/, ''), a = TR_PERS.find(x => x.l === nm || x.r === nm); if (!a) return false;
  return (nm === a.l ? 1 : -1) * TroemereiNPC.persLevel(TN_WORLD, st, a.id) >= (strong ? 2 : 1);
}
// 시험용 색 표시: 이 조건이 무엇 때문에 맞았나 → lo(관계 1·2단계, 분홍) hi(4·5단계, 하늘) y(성향 왼쪽 극, 연노랑) g(오른쪽 극, 연두)
function trCondTag(c, st, who) {
  if (!c) return '';
  if (c.lean) { const t = String([].concat(c.lean)[0]), m = /^([a-z])([+-])/.exec(t), a = m ? TR_PERS.find(x => x.id === m[1]) : TR_PERS.find(x => x.l === t.replace(/!$/, '') || x.r === t.replace(/!$/, ''));
    if (!a) return ''; const left = m ? m[2] === '+' : a.l === t.replace(/!$/, ''); return (left ? 'y' : 'g') + ':' + (left ? a.l : a.r); }
  if (c.rel) for (const sc in c.rel) { if (sc === 'who') continue; const r = c.rel[sc], [a, b] = Array.isArray(r) ? r : [r, 99], S = TR_REL.find(x => x.id === sc), lv = st ? TroemereiNPC.relLevel(TN_WORLD, st, c.rel.who || who, sc) : 0, lab = (S ? S.name : sc) + ' ' + lv;
    if (a >= 4) return 'hi:' + lab; if (b <= 2) return 'lo:' + lab; }
  return '';
}
// 시험용 표식(대사창 왼쪽 세로선 + 작은 글자): '종류:이유'
const trDbgCls = tag => TR_DBGCOL && tag ? ' dbg-' + tag.split(':')[0] : '';
const trDbgChip = tag => TR_DBGCOL && tag ? <i className={'tr-dbgchip dbg-' + tag.split(':')[0]}>{tag.split(':')[1]}</i> : null;
const trRelHidden = st => !!(st && st.flags && st.flags[TN_WORLD.realityFlag || 'true_route']); // 진엔딩 루트에서는 관계를 보여 주지 않는다
const trRelName = id => (TR_REL.find(x => x.id === id) || { name: id }).name;
// '신뢰 보통 · 애정 호감' (그 인물에게 있는 척도만)
function trRelLine(st, id) {
  return TR_REL.map(sc => { const lv = TroemereiNPC.relLevel(TN_WORLD, st, id, sc.id); return lv ? sc.name + ' ' + sc.levels[lv - 1] : ''; }).filter(Boolean).join(' · ');
}
// 시험용 표시: 단계 칸
// 성향 막대: 왼쪽 극 ← ● → 오른쪽 극, 단계 이름. onPers가 있으면 시험용 ± 버튼.
function trPersBars(st, onPers) {
  const M = (TN_WORLD.pers || {}).max || 50;
  return TR_PERS.map(a => { const v = ((st.player.pers || {})[a.id]) | 0, lv = TroemereiNPC.persLevel(TN_WORLD, st, a.id);
    return <div key={a.id} className="tr-persrow"><span className="l">{a.l}</span><span className="bar"><i style={{ left: (50 - v / M * 50) + '%' }} /></span><span className="r">{a.r}</span>
      <em>{trPersWord(a, lv)}{onPers ? <span className="tr-relrow" style={{ display: 'inline-flex', marginLeft: 4 }}><button onClick={() => onPers(a.id, 10)}>◀</button><button onClick={() => onPers(a.id, -10)}>▶</button></span> : null}</em></div>; });
}
function trRelBars(st, id, onRel) {
  if (!onRel && trRelHidden(st)) return null;
  return TR_REL.map(sc => { const lv = TroemereiNPC.relLevel(TN_WORLD, st, id, sc.id); if (!lv) return null;
    return <div key={sc.id} className="tr-relrow"><span>{sc.name}</span><span className="tr-relpips">{sc.levels.map((_, i) => <i key={i} className={i < lv ? 'on ' + sc.id : ''} />)}</span><em>{sc.levels[lv - 1]}</em>
      {onRel ? <><button onClick={() => onRel(id, sc.id, -10)}>－</button><button onClick={() => onRel(id, sc.id, 10)}>＋</button></> : null}</div>; });
}
// 디버그: 대화 화면에서 돈 들이지 않고 확인하는 고정 대사(관계 반영 인사 + 표정·움직임·글자 연출)
function trDebugTalk(st, id) {
  const D = TN_WORLD.debugTalk || {}, name = trNpc(id).name, mk = (x, extra) => ({ speaker: name, expression: x.face || '', pose: x.pose || '', fx: x.fx || '', text: x.text, narration: false, ...extra });
  const g = D.greet ? (D.greet.alt || []).find(a => trCond(st, a.if, id)) || D.greet : null;
  const rel = trRelLine(st, id);
  return [g ? { label: '관계 인사', lines: [{ speaker: '', expression: '', fx: '', text: '(시험) ' + name + ' → 나: ' + (rel || '관계 없음'), narration: true }, mk(g)] } : null,
    ...(D.tests || []).map(t => ({ label: t.label, lines: [mk(t)] }))].filter(Boolean);
}
// 비켜 달라는 대사: 인물 데이터 block[부탁 차례] (없으면 공통 한 줄). 관계에 따라 alt.
function trBlockLines(st, b) {
  const spec = trNpcRaw(b.npc) || {}, name = trNpc(b.npc).name, me = (st.player.look && st.player.look.name) || '손님';
  const set = b.kind === 'fetch' ? (spec.fetch || [[{ text: '{me}, 다들 재판장으로 내려갔어. 같이 가자.', face: '곤란' }]]) : (spec.block || [[{ text: '저기, 거기 잠깐만 비켜 주시겠어요?', face: '곤란' }]]);
  return set[Math.min(b.n, set.length) - 1].map(x => { const L = trLineOf(st, { who: b.npc, ...x }); return { speaker: name, expression: L.face || '', pose: L.pose || '', fx: L.fx || '', text: String(L.text).replace(/\{me\}/g, me), narration: false }; });
}
// 진행자·나의 실루엣(얼굴 그림 없이)
function trHostSil() {
  return <svg className="tr-host-sil" viewBox="0 0 160 260" aria-hidden="true"><defs><linearGradient id="trhs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d1830" /><stop offset="1" stopColor="#07060c" /></linearGradient></defs>
    <path d="M80 18c22 0 36 17 36 40s-14 44-36 44-36-21-36-44 14-40 36-40z M32 122c12-10 30-14 48-14s36 4 48 14c14 12 22 40 24 138H8c2-98 10-126 24-138z" fill="url(#trhs)" stroke="#e9c98c" strokeOpacity=".55" strokeWidth="1.5" />
    <path d="M66 122l14 10 14-10-4 18-10-6-10 6z" fill="#e9c98c" opacity=".7" /></svg>;
}
function trMeSil() {
  return <svg className="tr-me-sil" viewBox="0 0 160 260" aria-hidden="true"><path d="M80 30c20 0 33 15 33 36s-13 40-33 40-33-19-33-40 13-36 33-36z M30 126c13-9 31-13 50-13s37 4 50 13c14 11 20 40 22 134H8c2-94 8-123 22-134z" fill="#0d1726" stroke="#8fc3ff" strokeOpacity=".7" strokeWidth="1.5" /></svg>;
}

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
  const alt = (x.alt || []).find(a => trCond(st, a.if, x.who));
  return { ...x, ...(alt || {}), alt: undefined, if: undefined, _c: trCondTag(alt ? alt.if : x.if, st, x.who) };
}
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
  return { src: P.src, crop, face: F ? { src: F.src, style: { position: 'absolute', left: '50%', bottom: 0, maxWidth: 'none', width: F.w * k, marginLeft: crop.marginLeft - 75 + F.x * k, marginBottom: crop.marginBottom + (P.h - F.y - F.h) * k } } : null };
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
function trActor(id, expr, pose, onBad, bad) {
  const c = (TR_A.chars || {})[id], pick = trPick(c, expr, pose), P = pick.P;
  if (!P || !P.src || bad[trUrl(P.src)]) return trActorStub(id, pick.face, pose || TR_AUTO_POSE[pick.face] || 'default');
  // 표시 규칙(docs/DISPLAY_RULES.md): 같은 인물의 그림(자세·표정·의상)은 모두 같은 배율·같은 자리.
  // 인물마다 배율 s 와 y 하나씩만 쓴다(줄 세우기 도구 결과, docs/LINEUP_B.json). 그림별 자동 맞춤은 하지 않는다.
  // y = 그림 아래 끝이 바닥선보다 내려가는 거리(캔버스 px, 배율 적용 전) — 줄 세우기 도구와 같은 뜻.
  const R = (c.poses || {}).default || P, d = (c && c.disp) || {}, u = TR_U * (d.s || 1);
  const W = P.w * u, H = P.h * u, left = (TR_W - R.w * u) / 2, top = TR_FLOOR + (d.y || 0) * u - R.h * u;
  const f = (P.faces || {})[pick.face]; // 빈 얼굴 방식이면 기본 표정도 조각으로 덮는다
  const pct = (a, b) => (a / b * 100) + '%', layer = (L, k) => L && !bad[trUrl(L.src)] ? <img key={k} src={trUrl(L.src)} alt="" onError={() => onBad(trUrl(L.src))} style={{ position: 'absolute', left: pct(L.x, P.w), top: pct(L.y, P.h), width: pct(L.w, P.w), height: pct(L.h, P.h) }} /> : null;
  // 하라구로: 그림에는 그림자를 넣지 않고, 눈 위쪽에 어두운 그늘을 인물 윤곽 안에만 덮는다.
  const E = P.eye, D = P.ed || P.w * .12, shade = pick.face === '하라구로' && E && !P.noShade ? <div className="tr-shade" style={{ WebkitMaskImage: `url(${trUrl(P.src)})`, maskImage: `url(${trUrl(P.src)})`,
    background: `radial-gradient(ellipse ${D * 1.7 / P.w * 100}% ${D * 1.05 / P.h * 100}% at ${E[0] / P.w * 100}% ${(E[1] - D * .42) / P.h * 100}%, rgba(28,8,44,.62), rgba(28,8,44,.42) 55%, rgba(28,8,44,0) 100%)` }} /> : null;
  return <div style={{ position: 'absolute', left, top, width: W, height: H }}>
    <img src={trUrl(P.src)} alt="" onError={() => onBad(trUrl(P.src))} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
    {layer(trWear(id, c, P), 'w')}{f && !bad[trUrl(f.src)] ? trFaceImg(P, f, { position: 'absolute', left: pct(f.x, P.w), top: pct(f.y, P.h), width: pct(f.w, P.w), height: pct(f.h, P.h) }, () => onBad(trUrl(f.src))) : null}{layer(P.over, 'o')}{shade}
    {/* 미리 받기: 표정 모음판(없으면 낱장 표정 전부)을 숨긴 채 불러 두어, 표정이 바뀔 때 기다리지 않게 한다 */}
    <div style={{ display: 'none' }}>{P.atlas ? <img src={trUrl(P.atlas.src)} alt="" /> : Object.values(P.faces || {}).map(F => <img key={F.src} src={trUrl(F.src)} alt="" />)}</div>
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

// AI 출력: <Troemerei s='상태코드' d='이름:대사|*서술' />  (자유 행동 P에만 t='초', 사건 코드는 e='…', 대화 상대의 마음 변화는 r='t+1')
function Troemerei({ s = '', t = '', d = '', e = '', k = '', f = '', r = '', p: pTag = '' }) {
  const parsed = useMemo(() => TroemereiTalk.parse(d), [d]), lines = useMemo(() => TroemereiTalk.paginate(parsed), [parsed]);
  const free = !!String(f).trim();
  const [boot] = useState(() => {
    // 화면 밖 대화 응답(f)인데 상태 코드가 없으면 새 세계로 시작하지 않고 복원 화면을 띄운다.
    if (!s) return free ? { base: null, error: '화면 밖 대화의 응답에 상태 코드가 없습니다', ev: null } : { base: TroemereiNPC.createWorld(TN_WORLD), error: '', ev: null };
    try {
      let base = TroemereiCodec.unpack(TN_WORLD, s), ev = null, heard = null;
      // 화면 밖(UUMMAI 입력창) 대화의 응답: 시간·사건을 바꾸지 않고 마지막 전송 시점에서 이어진다.
      if (free) return { base: { ...TroemereiNPC.clone(base), pend: null, pk: '', pc: 0 }, error: '', ev: null, heard: null };
      // 사건 코드·증언은 화면이 조건을 검사한 뒤에만 상태에 반영한다(대화 시간 반영 전에 검사).
      if (e) { const r = TroemereiNPC.applyEvent(TN_WORLD, base, e); base = r.state; ev = { code: String(e), accepted: r.accepted, reason: r.reason }; }
      // 마음 변화(r): 대화(T·I)·반론(R) 상대에게만, 척도마다 ±1단계까지
      let rc = null; if (r && base.pend && ['T', 'I', 'R'].includes(base.pk)) { const x = TroemereiNPC.applyRel(TN_WORLD, base, base.pend, r); base = x.state; if (Object.keys(x.changed).length) rc = { id: base.pend, changed: x.changed }; }
      // 성향 변화(p): 플레이어가 말이나 행동을 보낸 응답에만(T·I·R·P·A), 축마다 한 번에 조금씩
      let pcg = null; if (pTag && ['T', 'I', 'R', 'P', 'A'].includes(base.pk)) { const x = TroemereiNPC.applyPers(TN_WORLD, base, pTag); base = x.state; if (Object.keys(x.changed).length) pcg = x.changed; }
      if (pcg) rc = { ...(rc || {}), pers: pcg };
      // 재판 반론(R)의 응답: 사건 코드가 인정되면 다음 단계(applyEvent가 처리), 아니면 재판 체력 -1. 재판 중에는 시간이 흐르지 않는다.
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
  const [state, setState] = useState(() => !boot.base ? null : boot.rmode ? boot.base : (s && !lines.length) ? TroemereiNPC.applyTalk(TN_WORLD, boot.base, replySec(boot.base)) : boot.base);
  const [talk, setTalk] = useState(() => boot.base && lines.length && !boot.rmode ? { npc: free ? null : pendNpc || null, idx: 0, shown: 0, cut: false, fresh: false } : null);
  // 받은 응답의 대화 시간을 이미 반영했는지(대사가 있으면 다 읽거나 끊을 때 반영).
  const [consumed, setConsumed] = useState(() => !lines.length || free || !!boot.rmode);
  // 재판 화면 상태(화면 안에서만 쓰는 값)
  const [tv, setTv] = useState(() => ({ reply: !!boot.rmode && lines.length > 0, idx: 0, shown: 0, stmt: 0, drawer: false, vote: '', ev: '', fx: boot.rmode && !lines.length ? boot.tres : '', voted: false, g: {} }));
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
  const [menu, setMenu] = useState(null);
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
  const [toast, setToast] = useState(() => {
    if (!boot.base) return '';
    if (free) return '화면 밖 대화 · ' + trHM(boot.base.clock) + ' 시점에서 이어집니다';
    if (boot.ev && boot.ev.accepted) return (boot.base.logs.slice(-1)[0] || {}).text || '';
    if (boot.rc && !trRelHidden(boot.base)) return [boot.rc.id ? trNpc(boot.rc.id).name + ' · ' + Object.entries(boot.rc.changed).map(([sc, d2]) => trRelName(sc) + (d2 > 0 ? ' ▲' : ' ▼')).join(' ') : '',
      boot.rc.pers ? '성향 · ' + Object.entries(boot.rc.pers).map(([id, d2]) => { const a = TR_PERS.find(x => x.id === id); return a ? (d2 > 0 ? a.l : a.r) + ' 쪽으로' : ''; }).join(' · ') : ''].filter(Boolean).join(' / ');
    return s && !lines.length && boot.base.pk ? '응답을 반영했습니다' : '';
  });
  const [manual, setManual] = useState('');
  const [debug, setDebug] = useState(false);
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
    const c = (TN_WORLD.cases || []).find(c => c.gather), st = c && state && (state.cases || {})[c.id]; if (!st || st[0] !== 3 || state.trial) { callSeen.current = null; return; }
    const G = c.gather, n = G.callFlags.filter(f => state.flags[f]).length, forced = !!state.flags[G.forceFlag], key = n + (forced ? 'F' : '');
    if (callSeen.current === null) { callSeen.current = key; if (!n && !forced) return; } else if (callSeen.current === key) return; callSeen.current = key;
    const me = (state.player.look && state.player.look.name) || '손님', here = trArea(state.player.x, state.player.y);
    const door = TN_WORLD.map.landmarks.find(l => l.id === 'court_door'), path = door ? TroemereiNPC.route(TN_WORLD, state, state.player, door, { ignorePlayer: true }) : [];
    const names = []; for (const q of path) { const a = trArea(q.x, q.y); if (a !== '통로' && a !== names[names.length - 1] && a !== here) names.push(a); }
    const way = names.length ? '혹시 길을 모르셔서 못 오시는 거라면, 지금 계신 ' + here + '에서 ' + names.join(' → ') + ' 순서로 오시면 됩니다.' : '';
    const L = forced ? ['기다리게 해 드려 송구합니다만, ' + me + ' 님. 이제 제가 직접 모시겠습니다.', '재판에 늦으신 만큼의 책임은 지셔야 합니다.']
      : [['손님 여러분께 안내 말씀 드립니다. ' + me + ' 님, 다른 손님들께서는 ' + G.area + '으로 모이고 계십니다.', me + ' 님께서 오셔야 재판을 시작할 수 있습니다.'],
         [me + ' 님. 다시 한번 말씀드립니다. 손님 모두가 모이셨습니다. ' + me + ' 님만 오시면 됩니다.'],
         [me + ' 님, 마지막으로 안내해 드립니다. 잠시 뒤에도 오지 않으시면 제가 직접 모시겠습니다.']][Math.min(n, 3) - 1] || [];
    const lines = [...L, ...(forced ? [] : [way])].filter(Boolean).map(t => ({ speaker: TR_HOST.name, expression: '', text: t, narration: false }));
    setTalk({ npc: null, local: TroemereiTalk.paginate(lines), idx: 0, shown: 0, fresh: false, done: false, block: TR_HOST.name + ' · ' + G.area + ' 호출',
      news: { kind: 'me', look: state.player.look, head: forced ? '모셔 가겠습니다' : me + ' 님 호출', sub: forced ? me + ' 님' : '재판 소집 · ' + (forced ? '' : n + '번째 안내'), t: trHM(state.clock), place: '지하 ' + G.area, ticker: me + ' 님, ' + G.area + '으로 와 주십시오 · 모든 손님이 모여야 재판을 시작할 수 있습니다' } });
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
      <button style={{ height: 34 }} onClick={() => { try { const v = TroemereiCodec.unpack(TN_WORLD, codeText.trim()); setState(TroemereiNPC.applyTalk(TN_WORLD, v, 0)); } catch (e) { setToast(e.message); } }}>이 코드로 복원</button>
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
    return '나: ' + L.name + ' (' + AV.g[L.g] + ')' + (pl.length ? ' · 성향: ' + pl.join(', ') : ''); }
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
  // ---------- 재판 ----------
  const resetTv = { idx: 0, shown: 0, stmt: 0, drawer: false, vote: '', ev: '', voted: false, g: {}, votes: null, vn: 0, rl: 0 };
  const trKey = st => st && st.trial ? st.trial.i + ':' + st.trial.phase : '';
  const trAt = key => key && trKey(stRef.current) === key; // 타이머가 돌 때 아직 그 재판·그 단계인가
  const trNextIf = key => setState(v => trKey(v) === key ? TroemereiNPC.trialStep(TN_WORLD, v, 'NEXT') : v);
  function trialWrong(key) { if (key && !trAt(key)) return; const cur = stRef.current || state; if (!cur.trial || trLock.current === trKey(cur)) return; const h = TroemereiNPC.trialHit(TN_WORLD, cur); setState(h.state); trLock.current = ''; setTv(v => ({ ...v, drawer: false, fx: h.result })); if (h.result === 'hit') setTimeout(() => setTv(v => ({ ...v, fx: v.fx === 'hit' ? '' : v.fx })), 800); }
  // 정답: 도장(+모순이면 화면 깨짐) → 다음 단계
  // 지금 끝내는 단계가 어떤 쟁점의 마지막 단계면, 그 쟁점의 답 카드가 표시줄로 날아간다
  function flyFor(st, at) { const T = st.trial; if (!T) return null; const TR = TN_WORLD.trials[T.i], ph = TR.phases[at]; if (!ph || !ph.issue) return null;
    let last = -1; TR.phases.forEach((p, i) => { if (p.issue === ph.issue) last = i; }); const k = (TR.issues || []).findIndex(x => x.id === ph.issue);
    return last === at && k >= 0 ? { k, text: TR.issues[k].a } : null; }
  function flyGo(fl) { if (fl) setTimeout(() => setTv(v => ({ ...v, fly: v.fly === fl ? null : v.fly })), 1500); return fl; }
  function trialRight(label, wait) {
    const key = trKey(state); if (!key || trLock.current === key) return; trLock.current = key; // 연출 대기 중 중복 입력 잠금
    const fl = flyFor(state, state.trial.phase); setTv(v => ({ ...v, drawer: false, fx: label || 'ok' }));
    setTimeout(() => { if (!trAt(key)) return; trNextIf(key); setTv(v => ({ ...v, ...resetTv, fx: '', fly: flyGo(fl) })); }, wait || 1100);
  }
  function trialNext() { const key = trKey(state); if (!key || trLock.current === key) return; trLock.current = key; const fl = flyFor(state, state.trial.phase); trNextIf(key); setTv(v => ({ ...v, ...resetTv, fly: flyGo(fl) })); }
  // 투표: 나 → 다른 참가자들이 한 명씩. 각자 자기 판단(ph.beliefs, 없으면 정답)대로 찍되, 나를 깊이 믿는 사람(신뢰 ph.follow단계 이상)은 내 표를 따른다.
  // 최다 득표가 하나면 그 사람으로 결정(동률이면 표가 갈림 = 실패). 결정이 정답이면 다음, 아니면 체력 -1.
  function castVote(ph) {
    const me = tv.vote, voters = (ph.voters || TN_WORLD.npcs.map(n => n.id)).filter(id => id !== 'me');
    const votes = [{ id: 'me', pick: me }, ...voters.map(id => ({ id, pick: TroemereiNPC.relLevel(TN_WORLD, state, id, 'trust') >= (ph.follow || 4) ? me : ((ph.beliefs || {})[id] || ph.answer) }))];
    const cnt = {}; votes.forEach(x => { cnt[x.pick] = (cnt[x.pick] || 0) + 1; }); const top = Math.max(...Object.values(cnt)), tops = Object.keys(cnt).filter(k2 => cnt[k2] === top);
    const result = tops.length === 1 ? tops[0] : '', gap = 520, t0 = votes.length * gap + 500, key = trKey(state); if (tv.voted || trLock.current === key) return;
    setTv(v => ({ ...v, voted: true, votes, vn: 1, result }));
    votes.forEach((_, i) => i && setTimeout(() => setTv(v => ({ ...v, vn: i + 1 })), i * gap));
    setTimeout(() => setTv(v => ({ ...v, rl: 1 })), t0);
    setTimeout(() => setTv(v => ({ ...v, rl: 2 })), t0 + 60);
    setTimeout(() => setTv(v => ({ ...v, rl: 3 })), t0 + (result ? 2700 : 1400));
    setTimeout(() => { if (!trAt(key)) return; (me === ph.answer && result === ph.answer) ? trialRight('결정', 900) : (setTv(v => ({ ...v, ...resetTv })), trialWrong(key)); }, t0 + (result ? 3900 : 2600));
  }
  function trReel(ph, tv) {
    const opts = ph.options, H = 120, idx = Math.max(0, opts.indexOf(tv.result)), strip = Array.from({ length: 7 }, () => opts).flat();
    const y = tv.rl >= 2 && tv.result ? -(6 * opts.length + idx) * H : 0;
    return <div className="tr-reelwrap"><div className="tr-reel-t">투표 결과</div>
      {tv.result ? <div className="tr-reel"><div className="tr-reel-strip" style={{ transform: `translateY(${y}px)`, transition: tv.rl >= 2 ? 'transform 2.5s cubic-bezier(.12,.7,.18,1)' : 'none' }}>
        {strip.map((id, i) => <div key={i} className="tr-reel-cell">{trPortrait(id, 96, 116)}</div>)}</div></div> : <div className="tr-reel split">표가 갈렸다</div>}
      <div className={'tr-reel-name' + (tv.rl >= 3 ? ' on' : '')}>{tv.result ? trNpc(tv.result).name : '결정 없음'}</div></div>;
  }
  function sendRebut(ph) {
    const msg = trText.trim(); if (!msg || busy) return;
    const it = (TN_WORLD.items || []).find(x => x.id === tv.ev), npc = trNpc(ph.npc), TR = TN_WORLD.trials[state.trial.i];
    const next = { ...TroemereiNPC.clone(state), pend: ph.npc, pk: 'R', pc: Array.from(msg).length };
    const ctx = [meLine(next), '재판: ' + TR.title + ' · 반론 상대 ' + npc.name, trRelLine(next, ph.npc) ? npc.name + ' → 플레이어: ' + trRelLine(next, ph.npc) : '', npc.name + '의 주장: ' + (ph.claim || (ph.lines || []).map(L => String(L.text).replace(/[{}]/g, '')).join(' ')), ph.goal ? '판정 기준(플레이어에게 비공개): ' + ph.goal : '', '제시한 증거: ' + (it ? it.name + '(' + it.desc + ')' : '없음'), settledLine(next), clueLine(next), evidLine(next)];
    const message = TroemereiTalk.handoff({ kind: 'R', target: npc.name, where: '재판장', time: next.day + '일 ' + trHM(next.clock), marks: TroemereiNPC.markers(TN_WORLD, next), ctx, text: msg, code: TroemereiCodec.pack(TN_WORLD, next) });
    if (typeof sendMessage !== 'function') { setManual(message); return; }
    try { const r = sendMessage(message); setSent(message); setTrText(''); if (r && typeof r.then === 'function') r.then(v => { if (v === false) setSent(''); }, () => { setSent(''); setToast('전송 실패 · 다시 보내 주세요'); }); }
    catch (err) { setToast('전송 실패: ' + err.message); }
  }
  function trCheckin() {
    const L = ck || state.player.look || AV_DEFAULT, set = (k, v) => setCk({ ...L, [k]: v });
    const A = TR_A.avatar, wk = A ? A.dirs.down.walk : [], col = A ? (ckTick % 8 < 4 ? wk[ckTick % wk.length] : A.dirs[['left', 'up', 'right', 'down'][Math.floor(ckTick / 8) % 4]].idle) : 0;
    const chips = (k, label, en) => <div className="ck-row"><label><i>{en}</i>{label}</label><div>{AV[k].map((o, i) => Array.isArray(o)
      ? <button key={i} className={'ck-sw' + (L[k] === i ? ' on' : '')} style={{ background: o[1] }} title={o[0]} onClick={() => set(k, i)} />
      : <button key={i} className={'ck-opt' + (L[k] === i ? ' on' : '')} onClick={() => set(k, i)}>{o}</button>)}</div></div>;
    const sec = (en, ko) => <div className="ck-sec"><span>{en}</span><b>{ko}</b></div>;
    // 체크인 문서: 첫 체크인은 투숙객·용모 → 복장 → 성향 문진 → 서약·서명(4쪽), 프런트에서 고칠 때는 앞 2쪽만.
    const first = !state.player.look, pages = first && TR_PERS.length ? 4 : 2, pg = Math.min(ckPg, pages - 1), last = pg === pages - 1;
    const signed = !first || ckSig.reduce((n, st) => n + st.length, 0) >= 8;
    const done = () => { if (!signed || ckFx) return; const look = { ...L, name: String(L.name || '').trim().slice(0, 12) || '손님' };
      const apply = v => { const x = TroemereiNPC.clone(v); x.player.look = look; if (first) TroemereiNPC.persAdd(TN_WORLD, x, trCkInit(ckAns)); x.revision++; return x; };
      const end = () => { setState(apply); setCk(null); setCkPg(0); setCkSig([]); setCkFx(''); setToast(look.name + ' 님, 체크인을 마쳤습니다.'); };
      if (first) { setCkFx(look.name); setTimeout(end, 2800); } else end(); };
    const sigPt = e => { const r = e.currentTarget.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 160 / r.width), Math.round((e.clientY - r.top) * 52 / r.height)]; };
    const corner = r => <svg key={r} className={'ck-corner c' + r} viewBox="0 0 40 40" aria-hidden="true"><path d="M2 38 L2 8 Q2 2 8 2 L38 2" /><path d="M7 38 L7 12 Q7 7 12 7 L38 7" /><path d="M12 12 q6 0 6 6 q-6 0 -6 -6 Z" /></svg>;
    return <div className="tr-out" ref={outRef} style={{ height: TR_H * scale }}><style>{TN_CSS}</style>
      <div className="tr-card tr-ck" style={{ transform: `scale(${scale})` }}>
        <div className="ck-paper" />{[0, 1, 2, 3].map(corner)}
        <div className="ck-head">
          <svg className="ck-crest" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="29" className="g1" /><circle cx="32" cy="32" r="25" className="g2" />
            <path d="M14 40 Q12 26 22 16 M50 40 Q52 26 42 16" className="g3" />
            {[0, 1, 2, 3, 4].map(k => <ellipse key={'l' + k} cx={16 + k * 1.2} cy={38 - k * 5} rx="2.2" ry="4" transform={`rotate(${-30 + k * 12} ${16 + k * 1.2} ${38 - k * 5})`} className="lf" />)}
            {[0, 1, 2, 3, 4].map(k => <ellipse key={'r' + k} cx={48 - k * 1.2} cy={38 - k * 5} rx="2.2" ry="4" transform={`rotate(${30 - k * 12} ${48 - k * 1.2} ${38 - k * 5})`} className="lf" />)}
            <text x="32" y="40" textAnchor="middle" className="mono">R</text><path d="M32 9 l2 4 4 .6 -3 2.8 .8 4 -3.8 -2 -3.8 2 .8 -4 -3 -2.8 4 -.6 Z" className="st" />
          </svg>
          <div className="ck-title"><b>HOTEL RÊVERIE</b><span>GUEST REGISTRATION · 숙박 카드</span></div>
          <div className="ck-no"><span>No.</span><b>{String(1 + ((state.rng || 0) % 9000)).padStart(4, '0')}</b><i>DAY 1 · {TroemereiNPC.clock(state.clock).slice(0, 5)}</i></div>
        </div>
        <div className="ck-rule"><i /></div>
        {pg < 2 ? <div className="ck-view">
          <div className="ck-frame"><div className="ck-frame-in">{TR_A.parts ? trAvatarImg(L, .64, { left: -21, top: -32 }) : trAvatar(L, { position: 'absolute', left: -14, top: -4, width: 150, height: 225 })}</div>
            <svg className="ck-arch" viewBox="0 0 124 170" aria-hidden="true"><path d="M4 168 L4 62 Q4 4 62 4 Q120 4 120 62 L120 168 Z" /><path d="M10 162 L10 64 Q10 10 62 10 Q114 10 114 64 L114 162 Z" /></svg></div>
          <div className="ck-side"><div className="ck-cap">PREVIEW · 미리보기</div>
            <div className="ck-stage"><div className="ck-ped" /><div className="ck-px">{A ? trAvatarPx(L, col, { left: 0, bottom: 0, transform: 'scale(1.5)', transformOrigin: 'left bottom' }) : null}</div></div>
            <div className="ck-cap">WALKING · 걸음</div><div className="ck-note">그림은 임시입니다</div></div>
        </div> : null}
        <div className="ck-form">
          {pg === 0 ? <>{sec('GUEST', '투숙객')}
            <div className="ck-row"><label><i>NAME</i>성함</label><input value={L.name || ''} maxLength={12} placeholder="이름을 적어 주십시오" onChange={e => set('name', e.target.value)} /></div>
            {chips('g', '성별', 'SEX')}
            {sec('APPEARANCE', '용모')}
            {chips('hf', '앞머리', 'FRINGE')}{chips('hb', '뒷머리', 'HAIR')}{chips('hc', '머리색', 'COLOR')}{chips('eye', '눈', 'EYES')}{chips('ec', '눈동자', 'IRIS')}{chips('sk', '피부', 'SKIN')}</> : null}
          {pg === 1 ? <>{sec('ATTIRE', '복장')}
            {chips('of', '옷', 'DRESS')}{chips('oc', '옷 색', 'TONE')}{chips('ac', '장신구', 'ACCENT')}
            <div className="ck-terms">※ 용모·복장은 체크인 후에도 프런트(설정)에서 고치실 수 있습니다.</div></> : null}
          {pg === 2 ? <>{sec('TEMPERAMENT', '성향 문진')}
            <div className="ck-terms" style={{ marginTop: 2 }}>※ 편하신 대로 답해 주십시오. 답에 따라 처음 성향이 정해지며, 이후 언행에 따라 달라집니다.</div>
            {TR_CK_Q.map((q, qi) => { const key = q.ax + q.q.length, cur = ckAns[key]; return <div key={key} className="ck-q"><div className="ck-qt"><i>Q{qi + 1}.</i> {q.q}</div>
              <div className="ck-lk"><span className="l">{q.o[0][0]}</span><div className="ck-lk5">{[2, 1, 0, -1, -2].map(v => <button key={v} className={'ck-dot' + (cur === v ? ' on' : '') + (v === 0 ? ' mid' : '')} title={['확실히 왼쪽', '조금 왼쪽', '어느 쪽도 아님', '조금 오른쪽', '확실히 오른쪽'][2 - v]} onClick={() => setCkAns(o => { const n = { ...o, [key]: v }; delete n['@' + q.ax]; return n; })} />)}</div><span className="r">{q.o[1][0]}</span></div></div>; })}</> : null}
          {pg === 3 ? <>{sec('DECLARATION', '서약')}
            <div className="ck-decl"><div><i>성함</i><b>{String(L.name || '').trim() || '손님'}</b></div><div><i>성별</i><b>{AV.g[L.g]}</b></div><div><i>입실</i><b>DAY 1 · {TroemereiNPC.clock(state.clock).slice(0, 5)}</b></div></div>
            {TR_PERS.length ? <div className="ck-lean"><div className="ck-qt"><i>성향</i> 문진에 따른 처음 경향입니다. 고치셔도 됩니다.</div>{TR_PERS.map(a => { const init = trCkInit(ckAns)[a.id] || 0, lv = trCkLv(init / 7); return <div key={a.id} className="ck-qo ck-adj"><b>{a.l}</b>{[2, 1, 0, -1, -2].map(v =>
              <button key={v} className={'ck-opt' + (lv === v ? ' on' : '')} onClick={() => setCkAns(o => ({ ...o, ['@' + a.id]: v }))}>{v === 0 ? '·' : (Math.abs(v) > 1 ? '◀◀' : '◀').replace(/◀/g, v > 0 ? '◀' : '▶')}</button>)}<b>{a.r}</b></div>; })}</div> : null}
            <div className="ck-oath">본인은 위에 기재한 사항이 사실임을 확인하며, 호텔 레브리의 숙박 규정과 안내에 따를 것을 서약합니다. 숙박 중 지급되는 팔찌는 체크아웃할 때까지 풀지 않겠습니다.</div>
            <div className="ck-terms">※ 오른쪽 아래 서명란에 손가락이나 마우스로 서명해 주십시오.</div></> : null}
        </div>
        <div className="ck-foot">
          {last ? (first ? <div className="ck-sign"><span>SIGNATURE · 서명{ckSig.length ? <u onClick={() => setCkSig([])}> 지우기</u> : null}</span>
            <svg className="ck-sigpad" viewBox="0 0 160 52" style={{ touchAction: 'none' }} onPointerDown={e => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } const q = sigPt(e); setCkSig(v => [...v, [q]]); }}
              onPointerMove={e => { if (!e.buttons && e.pointerType !== 'touch') return; const q = sigPt(e); setCkSig(v => { if (!v.length) return v; const c = v.slice(); c[c.length - 1] = [...c[c.length - 1], q]; return c; }); }}>
              {!ckSig.length ? <text x="80" y="32" textAnchor="middle" className="ck-sigph">여기에 서명</text> : null}
              {ckSig.map((st, i) => <polyline key={i} points={st.map(q => q.join(',')).join(' ')} />)}</svg></div>
            : <div className="ck-sign"><span>SIGNATURE · 서명</span><b>{String(L.name || '').trim() || '\u00a0'}</b></div>)
            : <div className="ck-pager"><b>{pg + 1} / {pages}</b><span>{['투숙객·용모', '복장', '성향 문진', '서약·서명'][pg]}</span></div>}
          {pg > 0 ? <button className="ck-cancel" onClick={() => setCkPg(pg - 1)}>‹ 이전</button> : !first ? <button className="ck-cancel" onClick={() => { setCk(null); setCkPg(0); }}>취소</button> : null}
          {last ? <button className={'ck-seal' + (signed ? '' : ' off')} onClick={done}><b>R</b><span>{first ? '체크인' : '고치기'}</span></button>
            : <button className="ck-next" onClick={() => setCkPg(pg + 1)}>다음 ›</button>}
        </div>
        {ckFx ? <div className="ck-fx"><div className="ck-fx-stamp">CHECKED IN</div>
          <svg className="ck-fx-key" viewBox="0 0 120 76" aria-hidden="true"><rect x="2" y="2" width="116" height="72" rx="8" /><text x="14" y="26">HOTEL RÊVERIE</text><text x="14" y="58" className="k">GUEST KEY</text><circle cx="96" cy="50" r="10" /></svg>
          <div className="ck-fx-wel">호텔 레브리에 오신 것을 환영합니다<b>{ckFx} 님</b></div></div> : null}
      </div></div>;
  }
  // ---------- 논스톱 증언(엇갈린 증언) ----------
  // 증언이 돌아가며 흐르고, 빛나는 구절(약점)에 탄환을 쏜다. absorb면 남의 구절을 '회수'해 말 탄환으로 쓸 수 있다.
  function trNonstop(ph, evid, onOk) {
    const g = tv.g || {}, li = g.li || 0, sh = g.sh || 0, lines = ph.lines.map(L => trNsParse(L.text)), mode = g.mode || 'fire', words = g.words || [];
    const lens = lines.map(P => P.reduce((n, x) => n + Array.from(x.t).length, 0));
    nsRef.current = g.shot || g.pause || g.miss || tv.fx ? null : { lens, hold: 26, ms: 80 };
    const bullets = [...evid.map(it => ({ key: 'e:' + it.id, k: 'ev', id: it.id, t: it.name })), ...words.map(x => ({ key: 'w:' + x.l + '.' + x.s, k: 'w', l: x.l, s: x.s, t: x.t }))];
    const sel = bullets.find(b => b.key === g.sel) || null, who = ph.lines[li].who, c = trNpc(who);
    const setG = f => setTv(v => ({ ...v, g: { ...v.g, ...(typeof f === 'function' ? f(v.g || {}) : f) } }));
    const at = el => { const B = nsBox.current.getBoundingClientRect(), k = B.width / (nsBox.current.offsetWidth || 1), r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2 - B.left) / k, y: (r.top + r.height / 2 - B.top) / k }; };
    const hit = (b, l, x) => (ph.answers || []).some(a => a.at[0] === l && a.at[1] === x && (b.k === 'ev' ? [].concat(a.ev || []).includes(b.id) : !!a.word && a.word[0] === b.l && a.word[1] === b.s));
    const onSeg = (l, x, t, e) => {
      if (g.shot || tv.fx || !nsBox.current) return;
      const p = at(e.currentTarget), q = nsGun.current ? at(nsGun.current) : { x: 174, y: 400 };
      if (mode === 'take') { // 회수: 구절이 칼날에 담겨 약실로 빨려 들어온다
        setG({ shot: { kind: 'take', x0: p.x, y0: p.y, x1: q.x, y1: q.y, t } });
        setTimeout(() => setG(o => { const ws = [...(o.words || []).filter(y => !(y.l === l && y.s === x)), { l, s: x, t }].slice(-2); return { shot: null, words: ws, sel: 'w:' + l + '.' + x, mode: 'fire', hint: '「' + t + '」 회수 — 부딪치는 약점에 쏜다' }; }), 520);
        return;
      }
      if (!sel) { setG({ hint: '먼저 아래에서 탄환을 고른다' }); return; }
      const ok = hit(sel, l, x);
      setG({ shot: { kind: 'fire', x0: q.x, y0: q.y, x1: p.x, y1: p.y, t: sel.t, ok } });
      setTimeout(() => {
        if (ok) { setG({ broke: l + '.' + x }); if (sel.k === 'ev') setTv(v => ({ ...v, ev: sel.id })); if (onOk) onOk(sel); else trialRight('모순!', 1500); }
        else { setG(o => ({ shot: { ...o.shot, back: true }, hint: '' })); trialWrong();
          setTimeout(() => setG(o => ({ shot: null, miss: { step: 0, who: ph.lines[l].who, n: o.nmiss || 0, mono: trMono(stRef.current || state, ph) }, nmiss: (o.nmiss || 0) + 1 })), 560); }
      }, 300);
    };
    let n = 0;
    const text = lines[li].map((x, i) => { const L = Array.from(x.t), vis = Math.max(0, Math.min(L.length, sh - n)); n += L.length; if (!vis) return null;
      const part = L.slice(0, vis).join(''); if (x.s < 0) return <span key={i}>{part}</span>;
      const id = li + '.' + x.s, held = words.some(y => y.l === li && y.s === x.s), now = vis < L.length || (sh === n && sh < lens[li]);
      return <span key={i} className={'tr-nseg' + (now ? ' now' : '') + (mode === 'take' ? ' take' : '') + (held ? ' held' : '') + (g.broke === id ? ' broke' : '')} onClick={e => onSeg(li, x.s, x.t, e)}>{part}</span>; });
    const S = g.shot, M = g.miss;
    if (M) { // 빗나간 뒤: 인물의 한마디 → 내 혼잣말 → 다시 증언 처음부터
      const L = M.step === 0 ? trMissLine(state, ph, M.who) : null, mono = M.mono || trMono(state, ph), me = state.player.look ? state.player.look.name : '나';
      return <div className="tr-ns" ref={nsBox} onClick={() => setG(o => o.miss.step === 0 ? { miss: { ...o.miss, step: 1 } } : { miss: null, sh: 0 })}>
        <div className="tr-ns-top"><b>NONSTOP</b><span>{ph.title}</span></div>
        <div key={M.step} className="tr-vn tr-ns-missbox"><div className="tr-vn-name" style={{ '--c': L ? trNpc(L.who).color : '#3a6a8a' }}>{L ? trNpc(L.who).name : me}</div>
          <div className={'tr-ttext' + (L ? '' : ' mono')}>{trTyped(trSegs(L ? L.text : mono), 999)}</div><i className="tr-vn-next">▼</i></div></div>;
    }
    return <div className="tr-ns" ref={nsBox}>
      <div className="tr-ns-top"><b>NONSTOP</b><span>{ph.title}</span><button onClick={() => setG(o => ({ pause: !o.pause }))}>{g.pause ? '▶ 계속' : 'Ⅱ 멈춤'}</button></div>
      <div className="tr-ns-guide">{ph.guide}</div>
      <div key={li} className={'tr-ns-say' + (li % 2 ? ' alt' : '')}><b style={{ color: c.color }}>{c.name}</b><div className={'tr-ns-text' + trDbgCls(trLineOf(state, ph.lines[li])._c)}>{trDbgChip(trLineOf(state, ph.lines[li])._c)}{text}</div></div>
      <div className="tr-ns-dots">{ph.lines.map((L, i) => <i key={i} className={i === li ? 'on' : ''} onClick={() => setG({ li: i, sh: 0 })}>{trNpc(L.who).name}</i>)}</div>
      <div className="tr-ns-gun" ref={nsGun}>
        {ph.absorb ? <div className="tr-ns-mode"><button className={mode === 'fire' ? 'on' : ''} onClick={() => setG({ mode: 'fire', hint: '' })}>발사</button><button className={mode === 'take' ? 'on take' : ''} onClick={() => setG({ mode: 'take', hint: '빛나는 구절을 눌러 회수한다' })}>회수</button></div> : null}
        {/* 탄창: 두 줄로 쌓아 가로로 민다(체험판 방식). 더 있으면 오른쪽 끝이 흐려지고 개수가 보인다 */}
        <div className={'tr-ns-mag' + (bullets.length > 4 ? ' more' : '')}>{bullets.map(b => <button key={b.key} className={'tr-blade' + (b.k === 'w' ? ' word' : '') + (g.sel === b.key ? ' on' : '')} onClick={() => setG({ sel: b.key, mode: 'fire', hint: '' })}>{b.t}</button>)}
          {!bullets.length ? <span className="tr-mut">쓸 수 있는 탄환이 없다</span> : null}</div>
        <div className="tr-ns-hint"><span>{g.hint || (sel ? '장전: ' + sel.t + ' — 빛나는 말을 눌러 쏜다' : '탄환을 고른 뒤, 흐르는 증언의 빛나는 말을 누른다')}</span>{bullets.length > 4 ? <i className="tr-ns-cnt">{bullets.length}발 · 밀기 ⇆</i> : null}</div>
      </div>
      {S ? <div className={'tr-bul ' + S.kind + (S.back ? ' back' : '') + (S.ok ? ' ok' : '')} style={{ '--x0': S.x0 + 'px', '--y0': S.y0 + 'px', '--x1': S.x1 + 'px', '--y1': S.y1 + 'px', '--rot': (S.kind === 'fire' ? Math.atan2(S.y1 - S.y0, S.x1 - S.x0) * 180 / Math.PI : 0) + 'deg' }}><span className={'tr-blade' + (S.kind === 'take' || (sel && sel.k === 'w') ? ' word' : '')}>{S.t}</span></div> : null}
    </div>;
  }
  // ---------- 꿈 조각 잇기: 사선으로 나뉜 '전 → 후' 두 장면. 「?」 칸만 바꿀 수 있다 ----------
  // 장면 = { bg, who, pose, obj, at }. rounds[i].ask = [['a'|'b', 칸], ...]
  // 문장형 편집: 왼쪽 전/후 탭 + 칸·조사로 된 문장. 「?」 칸을 누르면 아래에 고를 말이 뜬다.
  // 조각마다 칸 순서를 R.sa / R.sb = [[칸, 조사], ...] 로 정할 수 있다(없으면 기본 순서).
  // 고르기(문장·숫자·부분): 앞 증언(show)을 띄워 두고 질문 하나에 보기 여럿. 틀리면 그 보기의 반응(miss)과 체력 감소, 다시 같은 질문.
  // ph = { title, guide, show:[{who,text}], question, options:[{t, ok} | {t, miss:{who,text,face}}], num(숫자 보기면 큰 버튼) }
  function trChoice(ph) {
    const g = tv.g || {}, M = g.miss, me = state.player.look ? state.player.look.name : '나';
    const say = L => { const c = L.who === 'me' ? { name: me, color: '#3a6a8a' } : L.who === 'host' ? { name: TR_HOST.name, color: '#e9c98c' } : trNpc(L.who); return <div className="tr-chs-say">{L.who && L.who !== 'me' && L.who !== 'host' ? <div className="tr-tpor sm">{trPortrait(L.who, 44, 54)}</div> : null}<div><b style={{ color: c.color }}>{c.name}</b><div className="tr-ttext">{trTyped(trSegs(String(L.text)), 999)}</div></div></div>; };
    if (ph.free) {
      const R = g.reply !== undefined ? trLineOf(state, ph.options[g.sel].reply || { who: 'me', text: '' }) : null;
      const choose = (o, i) => { if (g.reply !== undefined) return; setState(v => { const x = TroemereiNPC.clone(v); TroemereiNPC.persAdd(TN_WORLD, x, o.pers); TroemereiNPC.relAdd(TN_WORLD, x, o.relWho, o.rel); return x; }); setTv(v => ({ ...v, g: { ...v.g, sel: i, reply: 1 } }));
        const pw = Object.entries(o.pers || {}).map(([k, d2]) => { const a = TR_PERS.find(x => x.id === k || x.l === k || x.r === k); if (!a) return ''; const left = (k === a.r ? -1 : 1) * d2 > 0; return (left ? a.l : a.r) + ' 쪽으로'; }).filter(Boolean); if (pw.length && !trRelHidden(state)) setToast('성향 · ' + pw.join(' · ')); };
      return <div className="tr-debate tr-chs">
        <div className="tr-dv-head"><b>{ph.title || '선택'}</b><span>{ph.guide || '어느 쪽을 골라도 이야기는 이어진다'}</span></div>
        {(ph.show || []).length ? <div className="tr-chs-show">{ph.show.map((L, i) => <div key={i}>{say(trLineOf(state, L))}</div>)}</div> : null}
        <div className="tr-chs-q">{ph.question}</div>
        <div className="tr-chs-opts">{ph.options.map((o, i) => <button key={i} disabled={g.reply !== undefined && g.sel !== i} className={'tr-tbtn' + (g.sel === i ? ' gold' : '')} onClick={() => choose(o, i)}>{o.t}</button>)}</div>
        {R && R.text ? <div className="tr-chs-miss" key="r">{say(R)}</div> : null}
        {g.reply !== undefined ? <button className="tr-tbtn gold" onClick={trialNext}>계속</button> : null}
      </div>;
    }
    const pick = (o, i) => { if (tv.fx) return; if (o.ok) { setTv(v => ({ ...v, g: { ...v.g, miss: null, sel: i } })); trialRight(ph.okLabel || '그거다', 1300); }
      else { setTv(v => ({ ...v, g: { ...v.g, miss: o.miss || null, sel: i } })); trialWrong(); } };
    return <div className="tr-debate tr-chs">
      <div className="tr-dv-head"><b>{ph.title || '고르기'}</b><span>{ph.guide || ''}</span></div>
      {(ph.show || []).length ? <div className="tr-chs-show">{ph.show.map((L, i) => <div key={i}>{say(L)}</div>)}</div> : null}
      <div className="tr-chs-q">{ph.question}</div>
      <div className={'tr-chs-opts' + (ph.num ? ' num' : '')}>{ph.options.map((o, i) => <button key={i} className={'tr-tbtn' + (g.sel === i ? (M ? ' bad' : ' gold') : '')} onClick={() => pick(o, i)}>{o.t}</button>)}</div>
      {M ? <div className="tr-chs-miss" key={g.sel}>{say(M)}</div> : null}
    </div>;
  }
  // 팔찌 기록 대조: 여러 사람의 팔찌 기록을 시각순으로 늘어놓고, 주장(claim)과 어긋나는 한 줄을 찍는다.
  // ph = { title, guide, claim:{who,text}, logs:[{who, t:'16:05', kind:'조회'|'교체'|'사진'|'통화'|'해제', text}], answer: 줄 번호(배열이면 그중 하나), miss:{who,text} }
  function trLogs(ph) {
    const g = tv.g || {}, me = state.player.look ? state.player.look.name : '나', ans = [].concat(ph.answer);
    const rows = ph.logs.map((L, i) => ({ ...L, i })).sort((a, b) => a.t.localeCompare(b.t));
    const icon = { 교체: '🔋', 사진: '📷', 통화: '📞', 조회: '📍', 해제: '⚠' };
    const submit = () => { if (g.sel === undefined || tv.fx) return; if (ans.includes(g.sel)) trialRight(ph.okLabel || '이 기록이다', 1300); else { setTv(v => ({ ...v, g: { ...v.g, bad: (v.g.bad || 0) + 1, sel: undefined, miss: true, last: v.g.sel } })); trialWrong(); } };
    const c = ph.claim && (ph.claim.who === 'me' ? { name: me, color: '#3a6a8a' } : trNpc(ph.claim.who));
    return <div className="tr-debate tr-logs">
      <div className="tr-dv-head"><b>{ph.title || '팔찌 기록 대조'}</b><span>{ph.guide || '주장과 어긋나는 기록 한 줄을 찍는다'}</span></div>
      {ph.claim ? <div className="tr-chs-say">{ph.claim.who !== 'me' ? <div className="tr-tpor sm">{trPortrait(ph.claim.who, 44, 54)}</div> : null}<div><b style={{ color: c.color }}>{c.name}</b><div className="tr-ttext">「{ph.claim.text}」</div></div></div> : null}
      <div className="tr-log-list">{rows.map(L => <button key={L.i} className={'tr-log' + (g.sel === L.i ? ' on' : '')} onClick={() => setTv(v => ({ ...v, g: { ...v.g, sel: L.i, miss: false } }))}>
        <span className="tr-log-t">{L.t}</span><span className="tr-log-who" style={{ color: trNpc(L.who).color }}>{trShort(L.who)}</span><span className="tr-log-k" title={L.kind}>{icon[L.kind] || '·'}</span><span className="tr-log-x">{L.text}</span></button>)}</div>
      {(() => { const M = g.miss && ((ph.missAt || {})[g.last] || ph.miss); if (!M) return null; const P = M.who === 'me' ? { name: me, color: '#3a6a8a' } : trNpc(M.who);
        return <div className="tr-chs-miss" key={g.bad}><div className="tr-chs-say"><div><b style={{ color: P.color }}>{P.name}</b><div className="tr-ttext">{M.text}</div></div></div></div>; })()}
      <button className="tr-tbtn gold" disabled={g.sel === undefined || !!tv.fx} onClick={submit}>이 기록과 어긋난다</button>
    </div>;
  }
  // 시간표 채우기(알리바이·면담표): 빈칸(ask)을 눌러 보기에서 고른다. 다 채우고 내면 틀린 칸만 표시되고 체력이 준다.
  // ph = { title, guide, cols:[이름…], rows:[[{v} | {a, ask:true}]…], opts:{열 번호: [보기…]} }
  function trTable(ph) {
    const g = tv.g || {}, val = g.val || {}, sel = g.cell, bad = g.bad || {};
    const asks = []; ph.rows.forEach((r, ri) => r.forEach((c, ci) => { if (c.ask) asks.push(ri + '.' + ci); }));
    const done = asks.every(k => val[k] !== undefined);
    const set = (k, v) => { const nv = { ...val, [k]: v }, next = asks.find(q => nv[q] === undefined); setTv(t => ({ ...t, g: { ...t.g, val: nv, cell: next, bad: { ...(t.g.bad || {}), [k]: false } } })); };
    const submit = () => { if (tv.fx) return; const wrong = {}; ph.rows.forEach((r, ri) => r.forEach((c, ci) => { const k = ri + '.' + ci; if (c.ask && val[k] !== c.a) wrong[k] = true; }));
      if (!Object.keys(wrong).length) trialRight(ph.okLabel || '표가 맞았다', 1300); else { setTv(t => ({ ...t, g: { ...t.g, bad: wrong } })); trialWrong(); } };
    const [sr, sc] = sel ? sel.split('.').map(Number) : [-1, -1];
    return <div className="tr-debate tr-tbl">
      <div className="tr-dv-head"><b>{ph.title || '시간표 채우기'}</b><span>{ph.guide || '빈칸을 눌러 채운다'}</span></div>
      <div className="tr-tbl-grid" style={{ gridTemplateColumns: ph.cols.map(() => '1fr').join(' ') }}>
        {ph.cols.map((c, i) => <b key={'h' + i} className="tr-tbl-h">{c}</b>)}
        {ph.rows.map((r, ri) => r.map((c, ci) => { const k = ri + '.' + ci; return c.ask
          ? <button key={k} className={'tr-tbl-c ask' + (val[k] === undefined ? ' empty' : '') + (sel === k ? ' sel' : '') + (bad[k] ? ' bad' : '')} onClick={() => setTv(t => ({ ...t, g: { ...t.g, cell: t.g.cell === k ? null : k } }))}>{val[k] === undefined ? '?' : val[k]}</button>
          : <span key={k} className="tr-tbl-c">{c.v}</span>; }))}
      </div>
      {sel ? <div className="tr-dsn-opts"><span>{ph.cols[sc]}</span>{(ph.opts[sc] || []).map(o => <button key={o} className={val[sel] === o ? 'on' : ''} onClick={() => set(sel, o)}>{o}</button>)}</div> : null}
      <button className="tr-tbtn gold" disabled={!done || !!tv.fx} onClick={submit}>{done ? '이 표로 정리한다' : '빈칸을 모두 채운다'}</button>
    </div>;
  }
  function trDreamSentence(ph, R, ri, pick, ask, OPT, NAME, label, dtab) {
    const g = tv.g || {}, DEF = { a: [['who', '가'], ['time', '에'], ['at', '의'], ['obj', '을'], ['to', '에게'], ['act', '']], b: [['who', '가'], ['obj', '을'], ['at', '에'], ['to', '에게'], ['act', '']] };
    const setPick = (k, x) => { const nx = { ...pick, [k]: x }, next = ask.find(a => a.startsWith(dtab + '.') && nx[a] === undefined) || '';
      setTv(v => ({ ...v, g: { ...v.g, bad: 0, ds: next, r: { ...(v.g.r || {}), [ri]: nx } } })); };
    const sentence = side => (R['s' + side] || DEF[side]).filter(([f]) => ask.includes(side + '.' + f) || (R[side][f] !== undefined && R[side][f] !== '')).map(([f, p]) => {
      const k = side + '.' + f, q = ask.includes(k), x = q ? pick[k] : R[side][f], word = x === undefined ? '?' : label(f, x);
      const hand = f === 'at' && x === '손' && p === '의', josa = hand ? '에 든' : x === '' ? '' : p ? trJ(x === undefined ? undefined : word, p) : '';
      return <span key={k} className="tr-dsn-w">{q ? <button className={'tr-dsn-c' + (x === undefined ? ' empty' : '') + (g.ds === k ? ' sel' : '')} onClick={() => setTv(v => ({ ...v, g: { ...v.g, dt: side, dti: ri, ds: v.g.ds === k ? '' : k } }))}>{word}</button>
        : <b className="tr-dsn-f">{word}</b>}{josa ? <i>{josa}</i> : null}</span>; });
    const sel = g.ds && g.ds.startsWith(dtab + '.') ? g.ds : '', f = sel ? sel.split('.')[1] : '';
    const left = s2 => ask.filter(a => a.startsWith(s2 + '.') && pick[a] === undefined).length;
    return <div className="tr-dsn">
      <div className="tr-dsn-tabs">{['a', 'b'].map(s2 => <button key={s2} className={dtab === s2 ? 'on' : ''} onClick={() => setTv(v => ({ ...v, g: { ...v.g, dt: s2, dti: ri, ds: '' } }))}>{s2 === 'a' ? '전' : '후'}{left(s2) ? <i>{left(s2)}</i> : null}</button>)}</div>
      <div className="tr-dsn-body"><div className="tr-dsn-line">{sentence(dtab)}<span className="tr-dsn-end">.</span></div>
        {sel ? <div className="tr-dsn-opts"><span>{NAME[f]}</span>{OPT[f].map(o => <button key={String(o)} className={pick[sel] === o ? 'on' : ''} onClick={() => setPick(sel, o)}>{label(f, o)}</button>)}</div>
          : <div className="tr-dsn-hint">{left(dtab) ? '점선 칸을 눌러 말을 고른다' : left(dtab === 'a' ? 'b' : 'a') ? (dtab === 'a' ? '「후」' : '「전」') + ' 탭에도 빈칸이 있다' : '두 문장이 모두 채워졌다'}</div>}</div>
    </div>;
  }
  function trDream(ph) {
    const g = tv.g || {}, ri = Math.min(state.trial.sub || 0, ph.rounds.length - 1), R = ph.rounds[ri], pick = (g.r || {})[ri] || {};
    const SF = ph.form === 'sentence', times = ph.times || [...new Set(ph.rounds.flatMap(r => [r.a.time, r.b.time]).filter(Boolean))].sort();
    const OPT = { who: [...(ph.cast || []), ''], to: [...(ph.cast || [])], time: times, act: ph.acts || ['꺼냈다', '쥐었다', '건넸다', '숨겼다', '내려놓았다', '달려갔다'], pose: ['서 있음', '달림', '건넴'], at: ph.ats || ['손', '바닥', '선반', '탁자', '순서표'], bg: ph.rooms || ['자료실', '작업실', '정원', '광장'], obj: [...(ph.objs || []), ''] };
    const NAME = { who: '인물', pose: '자세', at: SF ? '위치' : '물건 자리', bg: '장소', obj: '물건', time: '시간', to: '상대', act: '동작' }, ask = R.ask.map(([side, f]) => side + '.' + f);
    const val = (side, f) => ask.includes(side + '.' + f) ? pick[side + '.' + f] : R[side][f];
    const cyc = (side, f, d) => { const k = side + '.' + f, o = OPT[f], cur = pick[k], n = cur === undefined ? (d > 0 ? 0 : o.length - 1) : (o.indexOf(cur) + d + o.length) % o.length;
      setTv(v => ({ ...v, g: { ...v.g, bad: 0, r: { ...(v.g.r || {}), [ri]: { ...pick, [k]: o[n] } } } })); };
    const label = (f, x) => x === undefined ? '?' : f === 'who' || f === 'to' ? (x ? trNpc(x).name : '아무도 없음') : f === 'obj' ? (x ? (trItem(x) || {}).name || x : '없음') : x;
    const room = name => { const b = trBgOf(name); if (b) return { backgroundImage: `url(${trUrl(b)})`, backgroundSize: 'cover', backgroundPosition: 'center' };
      const A = (TN_WORLD.map.areas || []).find(x => x.name === name), M = TR_A.map; if (!A || !M) return { background: '#1a1626' };
      const w = (A.x1 - A.x0 + 1) * TR_CELL, k = 230 / w; // 그 방 부분만 확대
      return { backgroundImage: `url(${trUrl(M.src)})`, backgroundSize: `${M.w * k}px ${M.h * k}px`, backgroundPosition: `${-A.x0 * TR_CELL * k}px ${-A.y0 * TR_CELL * k + 20}px` }; };
    const dtab = g.dti === ri ? g.dt || 'a' : 'a';
    const ACTPOSE = { 건넸다: '건넴', 달려갔다: '달림', 달아났다: '달림' };
    const poseOf = side => { if (!SF) return val(side, 'pose'); const a = val(side, 'act'); return a === undefined && ask.includes(side + '.act') ? undefined : ACTPOSE[a] || R[side].pose || '서 있음'; };
    const scene = side => { const bg = val(side, 'bg'), who = val(side, 'who'), pose = poseOf(side), obj = val(side, 'obj'), at = val(side, 'at'), L = side === 'a', cx = L ? 26 : 74;
      const ch = who ? trThumb(who) : null, it = obj ? trItem(obj) : null, run = pose === '달림', give = pose === '건넴';
      // 물건 자리: 기본 다섯 곳 + 대본이 정한 자리(ph.atProp = {자리: 'shelf'|'desk'|'board'} 로 받침 모양을 고른다)
      const AP = ph.atProp || {}, kind = at === '선반' ? 'shelf' : at === '탁자' ? 'desk' : at === '순서표' ? 'board' : AP[at];
      const atPos = { 손: [cx + (L ? 9 : -9), 52], 바닥: [cx + (L ? 12 : -12), 84], shelf: [L ? 10 : 90, 26], desk: [cx + (L ? 14 : -14), 66], board: [L ? 16 : 82, 25] };
      const ip = !at ? null : atPos[at] || atPos[kind] || atPos.desk;
      return <div className={'tr-dr-pane ' + (L ? 'a' : 'b') + (SF && dtab === side ? ' on' : '')} onClick={SF ? () => setTv(v => ({ ...v, g: { ...v.g, dt: side, dti: ri, ds: '' } })) : undefined}>
        <div className="tr-dr-bg" style={bg === undefined ? { background: '#120f1c' } : room(bg)} />
        {kind ? <i className={'tr-dr-prop ' + kind} style={{ left: ip[0] + '%' }} /> : null}{at && !['손', '바닥', '선반', '탁자', '순서표'].includes(at) ? <span className="tr-dr-atl" style={{ left: ip[0] + '%', top: (ip[1] + 9) + '%' }}>{at}</span> : null}
        {who === undefined ? <div className="tr-dr-ghost" style={{ left: cx + '%' }}>?</div>
          : ch ? <div className={'tr-dr-who' + (run ? ' run' : '') + (give ? ' give' : '')} style={{ left: cx + '%' }}>{ch.src ? <>{<img src={trUrl(ch.src)} alt="" style={ch.crop} />}{ch.face ? <img src={trUrl(ch.face.src)} alt="" style={ch.face.style} /> : null}</> : <i className="tr-dr-dot" style={{ background: ch.hair }} />}{run ? <i className="tr-dr-speed" /> : null}</div> : null}
        {pose === undefined && who ? <b className="tr-dr-q" style={{ left: cx + '%', top: '40%' }}>?</b> : null}
        {it && ip ? <div className={'tr-dr-item' + (give && at === '손' ? ' give' : '')} style={{ left: ip[0] + '%', top: ip[1] + '%' }}>{trItemPic(it, 30)}</div> : it && at === undefined ? <b className="tr-dr-q" style={{ left: (L ? 40 : 60) + '%', top: '62%' }}>?</b> : null}
        <span className="tr-dr-tag">{L ? '전' : '후'}</span></div>; };
    const done = ask.every(k => pick[k] !== undefined);
    const submit = () => { const ok = R.ask.every(([side, f]) => pick[side + '.' + f] === R[side][f]);
      if (!ok) { setTv(v => ({ ...v, g: { ...v.g, bad: (v.g.bad || 0) + 1 } })); trialWrong(); return; }
      if (ri + 1 >= ph.rounds.length) trialRight('이어졌다'); else { setToast('조각 ' + (ri + 1) + ' 이어짐'); setState(v => TroemereiNPC.trialStep(TN_WORLD, v, 'SUB')); } };
    return <div className="tr-debate">
      <div className="tr-dv-head"><b>{ph.title} · 조각 {ri + 1}/{ph.rounds.length}</b><span>{R.cap || ph.guide}</span></div>
      <div className={'tr-dr' + (g.bad ? ' bad' : '')} key={ri + '.' + (g.bad || 0)}>{scene('a')}{scene('b')}<svg className="tr-dr-cut" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="58" y1="0" x2="42" y2="100" /></svg><i className="tr-dr-arrow">▶</i></div>
      {SF ? trDreamSentence(ph, R, ri, pick, ask, OPT, NAME, label, dtab) : <div className="tr-dr-ctl">{R.ask.map(([side, f]) => { const k = side + '.' + f; return <div key={k} className={'tr-dr-row' + (pick[k] === undefined ? ' empty' : '')}>
        <span>{side === 'a' ? '전' : '후'} · {NAME[f]}</span><button onClick={() => cyc(side, f, -1)}>‹</button><b>{label(f, pick[k])}</b><button onClick={() => cyc(side, f, 1)}>›</button></div>; })}</div>}
      <button className="tr-tbtn gold" disabled={!done || !!tv.fx} onClick={submit}>{done ? '이 흐름으로 이어 붙인다' : '「?」를 모두 채운다'}</button>
    </div>;
  }
  // ---------- 반론: 비주얼 노벨식. 상대가 말하는 도중 끊고 들어간다 ----------
  function trRebut(ph, evid, step) {
    const g = tv.g || {}, c = trNpc(ph.npc), segs = trSegs(ph.claim || (ph.lines || []).map(L => String(L.text).replace(/[{}]/g, '')).join(' ')), len = segs.reduce((n, x) => n + Array.from(x.t).length, 0);
    const cut = Math.max(8, Math.floor(len * .7)); // 주장의 7할쯤에서 끊는다
    rbRef.current = step === 2 ? null : { len, cut: cut + 5, ms: 42, rb: step };
    // 주장 글은 끝까지 다 나오지 않고 끊긴다(컷인이 끼어든다). 입력 단계에서는 전체를 다시 보여 준다.
    const shown = step === 2 ? len : Math.min(cut, g.rs || 0), k = Math.max(0, Math.min(evid.length - 1, g.ei || 0)), it = evid[k];
    const box = <div className="tr-vn" onClick={() => step === 0 && setTv(v => ({ ...v, g: { ...v.g, rb: 1, rs: cut } }))}>
      <div className="tr-vn-name" style={{ '--c': c.color }}>{c.name}</div><div className="tr-ttext">{trTyped(segs, shown)}{step < 2 && shown >= cut ? '—' : ''}</div></div>;
    if (step < 2) return box;
    const on = it && tv.ev === it.id;
    if (g.mono) { const me = state.player.look ? state.player.look.name : '나';
      return <div className="tr-rb"><div className="tr-vn tr-ns-missbox" data-adv="1" onClick={() => setTv(v => ({ ...v, g: { ...v.g, mono: '' } }))}><div className="tr-vn-name" style={{ '--c': '#3a6a8a' }}>{me}</div>
        <div className="tr-ttext mono">{trTyped(trSegs(g.mono), 999)}</div><i className="tr-vn-next">▼</i></div></div>; }
    return <div className="tr-rb">
      {it ? <div className={'tr-evc' + (on ? ' on' : '')}>
        <button className="tr-evc-nav" disabled={evid.length < 2} onClick={() => setTv(v => ({ ...v, g: { ...v.g, ei: (k + evid.length - 1) % evid.length } }))}>‹</button>
        <div key={it.id} className="tr-evc-card" onClick={() => setTv(v => ({ ...v, ev: v.ev === it.id ? '' : it.id }))}>
          <div className="tr-evc-pic">{trItemPic(it, 52)}</div>
          <div className="tr-evc-txt"><b>{it.name}</b><span>{it.desc}</span></div>
          <div className="tr-evc-tag">{on ? '함께 제시 ✓' : '눌러서 제시'}</div></div>
        <button className="tr-evc-nav" disabled={evid.length < 2} onClick={() => setTv(v => ({ ...v, g: { ...v.g, ei: (k + 1) % evid.length } }))}>›</button>
        <i className="tr-evc-n">{k + 1}/{evid.length}</i></div> : null}
      <div className="tr-rbin"><textarea rows={2} value={trText} placeholder={ph.placeholder || c.name + '의 주장에 내 말로 맞선다'} onChange={e => setTrText(e.target.value.slice(0, 400))} />
        <button className="tr-rbgo" disabled={!trText.trim() || busy} onClick={() => sendRebut(ph)}>반론하기</button></div></div>;
  }
  function trTrialScreen() {
    const T = state.trial, TR = TN_WORLD.trials[T.i], ph = trFill(state, TR.phases[T.phase] || { type: 'talk', lines: [] });
    const evid = (TR.evidence || []).filter(id => (state.player.items || {})[id] !== undefined).map(id => TN_WORLD.items.find(x => x.id === id));
    // 대사 줄: 대본(조건부 변형 alt) 또는 AI 반론 응답
    let cur = null, total = 0, onEnd = null;
    if (tv.reply && lines.length) {
      const L = lines[Math.min(tv.idx, lines.length - 1)]; total = lines.length;
      cur = { who: L.narration ? '' : trIdByName(L.speaker), name: L.speaker, face: L.expression, pose: L.pose || '', text: L.text };
      onEnd = () => { const fl = boot.tres === 'ok' ? flyFor(state, state.trial.phase - 1) : null, P0 = (TN_WORLD.trials[state.trial.i].phases || [])[state.trial.phase];
        // 반론 개편: 자유 입력이 조건을 못 맞추면(hit) 같은 입력 창으로 — 그 전에 내 독백 한 줄(겹치지 않게)
        const g2 = boot.tres === 'hit' && P0 && P0.type === 'rebut' && P0.lines && P0.lines.length ? { rb: 2, mono: trMono(state, P0, 'rb') } : {};
        setTv(v => ({ ...v, reply: false, ...resetTv, g: g2, fx: boot.tres || '', fly: flyGo(fl) })); if (boot.tres === 'hit' || boot.tres === 'ok') setTimeout(() => setTv(v => ({ ...v, fx: v.fx === boot.tres ? '' : v.fx })), 1000); };
    } else if (ph.type === 'talk') {
      const all = ph.lines.filter(x => !(x.here && x.who && !trHere(state, x.who)) && trCond(state, x.if, x.who)).map(x => trLineOf(state, x)); total = all.length; cur = all[Math.min(tv.idx, total - 1)]; onEnd = trialNext;
    }
    const segs = cur ? trSegs(cur.text) : [], len = segs.reduce((n, g) => n + Array.from(g.t).length, 0), done = tv.shown >= len;
    typeRef.current = cur && !sent ? { len, ms: Math.round(30 / (cur.speed || 1)) } : null;
    const tapLine = () => { if (!cur) return; if (!done) { setTv(v => ({ ...v, shown: len })); return; } if (tv.idx + 1 < total) setTv(v => ({ ...v, idx: v.idx + 1, shown: 0 })); else onEnd && onEnd(); };
    const issues = TR.issues || [], solvedUntil = id => { let last = -1; TR.phases.forEach((p, i) => { if (p.issue === id) last = i; }); return last; };
    const issueOf = TR.phases.slice(0, T.phase + 1).reduce((a, p) => p.issue || a, '');
    const rb2 = ph.type === 'rebut' && !!(ph.lines && ph.lines.length), rb2Talk = rb2 && !(T.sub > 0); // 반론 개편: 먼저 반론자의 연설(논스톱) → 맞히면 입력
    const ns = !cur && !sent && (ph.type === 'nonstop' || rb2Talk), rb = !cur && !sent && ph.type === 'rebut' && !rb2Talk, rbStep = rb ? ((tv.g || {}).rb || (rb2 ? 2 : 0)) : -1;
    const split = rbStep === 1, stageFx = cur && cur.fx ? cur.fx : '', mini = !cur && ph.type !== 'trans' && !rb && !ns;
    const nsMiss = ns && (tv.g || {}).miss, nsMissL = nsMiss && nsMiss.step === 0 ? trMissLine(state, ph, nsMiss.who) : null;
    const nsL = ns && !nsMissL ? trLineOf(state, ph.lines[(tv.g || {}).li || 0]) : null; // 논스톱 지금 줄(표정·자세)
    const speakerId = cur ? cur.who : nsMissL ? nsMissL.who : nsL ? nsL.who : (ph.type === 'debate' ? ph.lines[tv.stmt].who : ph.type === 'rebut' ? ph.npc : '');
    let body = null;
    if (sent) body = <div className="tr-tcard"><div className="tr-mut">반론을 전달했습니다. 상대의 대답이 새 화면에서 이어집니다.</div></div>;
    else if (cur) body = <div className="tr-tbox2" data-adv="1" onClick={tapLine}>
      <div className="tr-name"><b style={{ color: cur.who && cur.who !== 'host' && cur.who !== 'me' ? trNpc(cur.who).color : '#e9c98c' }}>{cur.who === 'host' ? TR_HOST.name : cur.who === 'me' ? '나' : cur.who ? (cur.name || trNpc(cur.who).name) : ''}</b><span>{tv.idx + 1}/{total}{done ? ' ▼' : ''}</span></div>
      <div className={'tr-ttext' + (cur.who ? '' : ' narr') + trDbgCls(cur._c)}>{trDbgChip(cur._c)}{trTyped(segs, tv.shown)}</div></div>;
    else if (ph.type === 'trans') {
      const k = issues.findIndex(x => x.id === ph.issue);
      body = <div className="tr-trans" onClick={trialNext}><div className="tr-trans-n">{ph.text}</div><div className="tr-trans-q">{(issues[k] || {}).q}</div><div className="tr-mut">눌러서 계속</div></div>;
    } else if (ph.type === 'debate') {
      const st = ph.lines[tv.stmt], c = trNpc(st.who);
      body = <div className="tr-debate">
        <div className="tr-mut" style={{ textAlign: 'center' }}>{ph.title} · 모순되는 증언에 증거를 내민다</div>
        <div key={tv.stmt} className="tr-stmt"><div className="tr-tpor sm">{trPortrait(st.who, 64, 80)}</div><div><b style={{ color: c.color }}>{c.name}</b><div className="tr-ttext">「{st.text}」</div></div></div>
        <div className="tr-dots">{ph.lines.map((_, i) => <i key={i} className={i === tv.stmt ? 'on' : ''} />)}</div>
        <div style={{ display: 'flex', gap: 5 }}><button className="tr-tbtn" onClick={() => setTv(v => ({ ...v, stmt: (v.stmt + ph.lines.length - 1) % ph.lines.length, drawer: false }))}>‹ 이전</button>
          <button className="tr-tbtn gold" style={{ flex: 2 }} onClick={() => setTv(v => ({ ...v, drawer: !v.drawer }))}>이 증언에 증거 제시</button>
          <button className="tr-tbtn" onClick={() => setTv(v => ({ ...v, stmt: (v.stmt + 1) % ph.lines.length, drawer: false }))}>다음 ›</button></div>
        {tv.drawer ? <div className="tr-drawer">{evid.map(it => <button key={it.id} className="tr-evi" onClick={() => ([].concat(st.answers || st.answer).includes(it.id) ? (setTv(v => ({ ...v, ev: it.id })), trialRight('모순!', 1400)) : trialWrong())}><b>{it.name}</b><span>{it.desc}</span></button>)}</div> : null}
      </div>;
    } else if (ns) body = trNonstop(ph, evid, rb2Talk ? sel => { const key = trKey(state); if (!key || trLock.current === key) return; trLock.current = key; setTv(v => ({ ...v, fx: '모순!' }));
      setTimeout(() => { setState(v => trKey(v) === key ? TroemereiNPC.trialStep(TN_WORLD, v, 'SUB') : v); trLock.current = ''; setTv(v => ({ ...v, fx: '', g: { rb: 2, ei: Math.max(0, evid.findIndex(x => sel && x.id === sel.id)) }, ev: sel && sel.k === 'ev' ? sel.id : '' })); }, 1400); } : null);
    else if (rb) body = trRebut(ph, evid, rbStep);
    else if (ph.type === 'pairs') {
      // 엇갈린 증언: 여러 사람의 증언에서 서로 부딪치는 두 문장(다른 사람끼리)을 고른다
      const g = tv.g, wi = g.w === undefined ? 0 : g.w, sel = g.sel || [], W0 = ph.witnesses[wi];
      const has = (a, b) => sel.some(x => x[0] === a && x[1] === b);
      const tap = (a, b) => setTv(v => { const cs = v.g.sel || []; const on = cs.some(x => x[0] === a && x[1] === b); const ns = on ? cs.filter(x => !(x[0] === a && x[1] === b)) : [...cs.filter(x => x[0] !== a), [a, b]].slice(-2); return { ...v, g: { ...v.g, sel: ns } }; });
      const ok = sel.length === 2 && (ph.answers || [ph.answer]).some(ans => ans.every(a => sel.some(x => x[0] === a[0] && x[1] === a[1])));  // 정답 짝이 여럿일 수 있다
      body = <div className="tr-debate"><div className="tr-mut" style={{ textAlign: 'center' }}>{ph.title} · {ph.guide}</div>
        <div className="tr-wtabs">{ph.witnesses.map((x, i) => <button key={i} className={(i === wi ? 'on' : '') + (sel.some(s2 => s2[0] === i) ? ' mark' : '')} onClick={() => setTv(v => ({ ...v, g: { ...v.g, w: i } }))}>{trPortrait(x.who, 34, 40)}<span>{trNpc(x.who).name}</span></button>)}</div>
        <div key={wi} className="tr-col" style={{ animation: 'trin .25s' }}>{W0.parts.map((t, i) => <button key={i} className={'tr-part' + (has(wi, i) ? ' on' : '')} onClick={() => tap(wi, i)}>「{t}」</button>)}</div>
        <div className="tr-picked">{sel.length ? sel.map((x, i) => <span key={i}>{trNpc(ph.witnesses[x[0]].who).name} 「{ph.witnesses[x[0]].parts[x[1]]}」</span>) : <span className="tr-mut">다른 두 사람의 문장을 하나씩 고른다</span>}</div>
        <button className="tr-tbtn gold" disabled={sel.length < 2} onClick={() => (ok ? trialRight('모순!', 1400) : (setTv(v => ({ ...v, g: { ...v.g, sel: [] } })), trialWrong()))}>이 두 문장이 부딪친다</button></div>;
    } else if (ph.type === 'combine') {
      const g = tv.g, sel = g.sel || [], got = g.got || [];
      const tap = (d, i) => setTv(v => { const cs = v.g.sel || []; const on = cs.some(x => x[0] === d && x[1] === i); return { ...v, g: { ...v.g, sel: on ? cs.filter(x => !(x[0] === d && x[1] === i)) : [...cs.filter(x => x[0] !== d), [d, i]].slice(-2) } }; });
      const same = (a, b) => a[0] === b[0] && a[1] === b[1];
      const tryIt = () => { const k = ph.combos.findIndex(c => (same(c.a, sel[0]) && same(c.b, sel[1])) || (same(c.a, sel[1]) && same(c.b, sel[0])));
        if (k < 0 || got.includes(k)) { setTv(v => ({ ...v, g: { ...v.g, sel: [] } })); trialWrong(); return; }
        const ng = [...got, k]; setTv(v => ({ ...v, g: { ...v.g, got: ng, sel: [], fresh: k } }));
        if (ng.length >= ph.combos.length) trialRight('추론 완성', 1300); };
      body = <div className="tr-debate"><div className="tr-mut" style={{ textAlign: 'center' }}>{ph.title} · {ph.guide}</div>
        <div className="tr-docs">{ph.docs.map((d, di) => <div key={di} className="tr-doc"><b>{d.title}</b>{d.parts.map((t, i) => <button key={i} className={'tr-part' + (sel.some(x => x[0] === di && x[1] === i) ? ' on' : '')} onClick={() => tap(di, i)}>{t}</button>)}</div>)}</div>
        <div className="tr-facts">{got.map(k => <div key={k} className={'tr-fact' + (g.fresh === k ? ' fresh' : '')}>◆ {ph.combos[k].fact}</div>)}{Array.from({ length: ph.combos.length - got.length }, (_, i) => <div key={'x' + i} className="tr-fact lock">? ? ?</div>)}</div>
        <button className="tr-tbtn gold" disabled={sel.length < 2} onClick={tryIt}>맞대 보기</button></div>;
    } else if (ph.type === 'route') {
      // 동선 재현: 시작·경유·도착 칸 둘레만 잘라 보여 준다(층이 큰 본편 지도에서도 칸이 커 보이게). 지도 그림이 없으면 칸 색으로 그린다.
      const g = tv.g, path = g.path || [ph.start], M = TN_WORLD.map, last = path[path.length - 1], pad = ph.pad === undefined ? 3 : ph.pad;
      const ps = [ph.start, ph.end, ...(ph.via || [])], bx0 = Math.max(0, Math.min(...ps.map(q => q[0])) - pad), by0 = Math.max(0, Math.min(...ps.map(q => q[1])) - pad);
      const bx1 = Math.min(M.width - 1, Math.max(...ps.map(q => q[0])) + pad), by1 = Math.min(M.height - 1, Math.max(...ps.map(q => q[1])) + pad), bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
      const C = Math.max(8, Math.min(30, Math.floor(Math.min(340 / bw, 300 / bh))));
      const tap = e => { if (g.ok) return; const r = e.currentTarget.getBoundingClientRect(), x = bx0 + Math.floor((e.clientX - r.left) / r.width * bw), y = by0 + Math.floor((e.clientY - r.top) / r.height * bh);
        if (path.length > 1 && x === last[0] && y === last[1]) { setTv(v => ({ ...v, g: { ...v.g, path: path.slice(0, -1) } })); return; }
        if (Math.abs(x - last[0]) + Math.abs(y - last[1]) !== 1 || !TroemereiNPC.walkable(TN_WORLD, x, y)) return; // 지난 일을 되짚는 것이라 지금 시각의 물때는 보지 않는다
        setTv(v => ({ ...v, g: { ...v.g, path: [...path, [x, y]] } })); };
      const check = () => { let k = 0; for (const p2 of path) if (k < ph.via.length && p2[0] === ph.via[k][0] && p2[1] === ph.via[k][1]) k++; const end = path[path.length - 1];
        if (!(k === ph.via.length && Math.abs(end[0] - ph.end[0]) + Math.abs(end[1] - ph.end[1]) <= 1)) return false;
        // ph.slack: 최단 경로(꼭 지날 칸을 차례로 거쳐 도착 칸 옆까지)보다 몇 칸까지 더 걸어도 되는가. 없으면 길이는 보지 않는다.
        return ph.slack === undefined || path.length - 1 <= trShortest([ph.start, ...ph.via], ph.end) + ph.slack; };
      const X = q => (q[0] - bx0 + .5) * C, Y = q => (q[1] - by0 + .5) * C, pts = path.map(p2 => X(p2) + ',' + Y(p2)).join(' '), cells = [];
      if (!TR_A.map) for (let yy = by0; yy <= by1; yy++) for (let xx = bx0; xx <= bx1; xx++) { const wall = M.rows[yy][xx] === '#', ai = TroemereiNPC.areaOf(TN_WORLD, xx, yy);
        cells.push(<rect key={xx + '-' + yy} x={(xx - bx0) * C} y={(yy - by0) * C} width={C} height={C} fill={wall ? '#0f1a27' : ((M.areas[ai] || {}).color || '#3a4656')} stroke="#5f7585" strokeOpacity=".25" />); }
      body = <div className="tr-debate"><div className="tr-mut" style={{ textAlign: 'center' }}>{ph.title} · {ph.guide}</div>
        <div className="tr-mini" style={{ width: bw * C, height: bh * C, margin: '0 auto' }} onClick={tap}>
          {TR_A.map ? <div className="tr-px" style={{ position: 'absolute', inset: 0, backgroundImage: `url(${trUrl(TR_A.map.src)})`, backgroundSize: `${M.width * C}px ${M.height * C}px`, backgroundPosition: `${-bx0 * C}px ${-by0 * C}px`, opacity: .85 }} /> : null}
          <svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%">{cells}<polyline points={pts} fill="none" stroke="#f2c46d" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" opacity={g.ok ? .35 : 1} />
            {g.ok ? <polyline className="tr-draw" points={pts} fill="none" stroke="#fff6d0" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" pathLength="1" /> : null}
            <circle cx={X(ph.start)} cy={Y(ph.start)} r="5" fill="#9ad87a" /><rect x={(ph.end[0] - bx0) * C - 2} y={(ph.end[1] - by0) * C - 2} width={C + 4} height={C + 4} fill="none" stroke="#ff9a8a" strokeWidth="2" />
            <circle cx={X(last)} cy={Y(last)} r="5" fill="#fff" stroke="#3a2a14" /></svg></div>
        <div className="tr-mut" style={{ textAlign: 'center' }}>{path.length - 1}칸 · 이웃 칸을 눌러 잇고, 끝 칸을 다시 누르면 지운다</div>
        <div style={{ display: 'flex', gap: 5 }}><button className="tr-tbtn" disabled={g.ok} onClick={() => setTv(v => ({ ...v, g: { ...v.g, path: [ph.start] } }))}>처음부터</button>
          <button className="tr-tbtn gold" style={{ flex: 2 }} disabled={path.length < 3 || g.ok} onClick={() => { if (check()) { setTv(v => ({ ...v, g: { ...v.g, ok: true } })); setTimeout(() => trialRight('동선 일치'), 1000); } else trialWrong(); }}>이 길이었다</button></div></div>;
    } else if (ph.type === 'dream') body = trDream(ph);
    else if (ph.type === 'choice') body = trChoice(ph);
    else if (ph.type === 'logs') body = trLogs(ph);
    else if (ph.type === 'table') body = trTable(ph);
    else if (ph.type === 'crystal') {
      // 진상 결정: 모서리를 누르면 그 자리 단서 다섯 장이 부채꼴로 펼쳐진다
      const g = tv.g, put = g.put || {}, open = g.open, R2 = 88, cx = 174, cy = 118;
      const pts = ph.slots.map((_, i) => { const a2 = -Math.PI / 2 + i * 2 * Math.PI / ph.slots.length; return [cx + R2 * Math.cos(a2), cy + R2 * Math.sin(a2)]; });
      const filled = Object.keys(put).length;
      body = <div className="tr-debate"><div className="tr-mut" style={{ textAlign: 'center' }}>{ph.title} · {ph.guide}</div>
        <div className={'tr-crys' + (g.win ? ' win' : '')}><svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%"><polygon points={pts.map(p2 => p2.join(',')).join(' ')} fill="#9a7ad822" stroke="#9a7ad8" strokeWidth="2" />
          {pts.map((p2, i) => put[i] ? <line key={i} x1={cx} y1={cy} x2={p2[0]} y2={p2[1]} stroke="#f2c46d" strokeWidth="2" opacity=".7" /> : null)}
          <polygon className="tr-core" points={pts.map(p2 => [cx + (p2[0] - cx) * .32, cy + (p2[1] - cy) * .32].join(',')).join(' ')} fill="#f2c46d" opacity={filled / ph.slots.length * .8 + .12} /></svg>
          {ph.slots.map((sl, i) => <button key={i} className={'tr-face' + (open === i ? ' on' : '') + (put[i] ? ' set' : '')} style={{ left: pts[i][0], top: pts[i][1] }} onClick={() => setTv(v => ({ ...v, g: { ...v.g, open: v.g.open === i ? undefined : i } }))}><small>{sl.label}</small>{put[i] || '?'}</button>)}
          {open !== undefined ? <div className="tr-fan" onClick={() => setTv(v => ({ ...v, g: { ...v.g, open: undefined } }))}>{ph.slots[open].options.map((o, k) => { const ang = -Math.PI / 2 + k * 2 * Math.PI / 5; // 가운데에서 꽃잎처럼 다섯 장
            return <button key={o} className={'tr-fancard' + (put[open] === o ? ' on' : '')} style={{ left: cx + 84 * Math.cos(ang), top: cy + 6 + 78 * Math.sin(ang), animationDelay: (k * .05) + 's' }}
              onClick={e => { e.stopPropagation(); setTv(v => ({ ...v, g: { ...v.g, put: { ...(v.g.put || {}), [open]: o }, open: undefined } })); }}>{o}</button>; })}</div> : null}</div>
        <div className="tr-mut" style={{ textAlign: 'center' }}>{filled} / {ph.slots.length}면 · 모서리를 누르면 단서가 펼쳐진다</div>
        <button className="tr-tbtn gold" disabled={filled < ph.slots.length || g.win} onClick={() => { if (ph.slots.every((sl, i) => put[i] === sl.answer)) { setTv(v => ({ ...v, g: { ...v.g, win: true } })); setTimeout(() => trialRight('진상 결정', 1300), 700); } else trialWrong(); }}>진상을 굳힌다</button></div>;
    } else if (ph.type === 'vote') {
      body = <div className="tr-debate">
        <div className="tr-mut" style={{ textAlign: 'center' }}>투표 · {ph.question}</div>
        <div className="tr-votes">{ph.options.map(id => { const n = tv.votes ? tv.votes.slice(0, tv.vn).filter(x => x.pick === id).length : 0;
          return <button key={id} className={'tr-vote' + (tv.vote === id ? ' on' : '')} onClick={() => !tv.voted && setTv(v => ({ ...v, vote: id }))}>{trPortrait(id, 54, 66)}<b>{trNpc(id).name}{tv.votes ? ' · ' + n + '표' : ''}</b>
          {tv.votes ? <span className="tr-bar"><i style={{ width: (n / tv.votes.length * 100) + '%' }} /></span> : null}</button>; })}</div>
        {tv.votes ? <div className="tr-voters">{tv.votes.map((x, i) => <span key={x.id} className={'tr-voter' + (i < tv.vn ? ' in' : '')}><b>{x.id === 'me' ? '나' : trNpc(x.id).name}</b>{i < tv.vn ? '→' + trNpc(x.pick).name : '…'}</span>)}</div> : null}
        <button className="tr-tbtn gold" disabled={!tv.vote || tv.voted} onClick={() => castVote(ph)}>투표한다</button></div>;
    }
    const maxHp = TR.hp || 5, ch = speakerId && speakerId !== 'host' && speakerId !== 'me' ? (TR_A.chars || {})[speakerId] : null;
    const crack = ['모순!'].includes(tv.fx);
    return <div className="tr-out" ref={outRef} style={{ height: TR_H * scale }}><style>{TN_CSS}</style>
      <div className="tr-card tr-court" style={{ transform: `scale(${scale})` }}>
        <div style={{ display: 'none' }}>{TN_WORLD.npcs.map(n => { const P = (((TR_A.chars || {})[n.id] || {}).poses || {}).default; return P ? [P.src, P.atlas ? P.atlas.src : ((P.faces || {})[P.def || '기본'] || {}).src].filter(Boolean).map(u => <img key={u} src={trUrl(u)} alt="" />) : null; })}</div>
        {/* 무대: 말하는 사람의 모습(표정 조각)과 재판 참가자 자리 */}
        <div key={T.phase + '-' + speakerId + '-' + (stageFx || (cur && cur.cut) ? tv.idx : '') + (tv.reply ? 'r' : '')} className={'tr-stage' + (mini ? ' mini' : '') + (split ? ' split' : '') + (stageFx ? ' fx-' + stageFx : '')}>
          {trBgOf(TR.stage || '재판장') ? <img src={trUrl(trBgOf(TR.stage || '재판장'))} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: .6 }} /> : <div className="tr-spot-light" />}
          {!mini && speakerId && speakerId !== 'host' && speakerId !== 'me' && trNpcRaw(speakerId) ? <div className="tr-actor"><div className="tr-actor-in">{trActor(speakerId, cur ? cur.face : nsMissL ? nsMissL.face : nsL ? nsL.face || '' : '', cur ? cur.pose || '' : nsMissL ? nsMissL.pose || '' : nsL ? nsL.pose || '' : '', u => setBadImg(v => ({ ...v, [u]: true })), badImg)}</div></div> : null}
          {!mini && speakerId === 'host' ? <div className={'tr-actor host' + (T.phase === 0 && tv.idx === 0 ? ' enter' : '')}><div className="tr-hspot" /><div className="tr-hspot-floor" />{trHostSil()}</div> : null}
          {split ? <div className="tr-objc"><div className="tr-objc-dim" /><div className="tr-objc-cut">{state.player.look && TR_A.parts ? trCutinImg(state.player.look, { left: 0, top: 0 }) : <div className="tr-objc-band"><div className="tr-objc-face">{trMeSil()}</div></div>}</div><b className="tr-objc-word">반론!</b><span className="tr-objc-name">{state.player.look ? state.player.look.name : '나'}</span></div> : null}
          {stageFx === 'flash' ? <div className="tr-flash" /> : null}
          {cur && cur.news ? <div key={'news-' + cur.news.kind} className="tr-newswrap">{trNews(cur.news)}</div> : null}
          {cur && cur.cam ? <div key={cur.cam.pip ? 'pip' : 'cam' + T.phase} className={'tr-camwrap' + (cur.cam.pip ? ' pip' : '')}>{trLocateCam(cur.cam.pip ? { ...cur.cam, w: 140, h: 100, still: 1 } : { ...cur.cam, w: 344, h: 230 })}</div> : null}
          {cur && cur.cut ? <div className="tr-cutin"><div className="tr-cutband">{trPortrait(cur.who, 70, 84)}<b>{cur.cut}!</b></div></div> : null}
          {stageFx === 'crack' ? trShards() : null}
        </div>
        <div className={'tr-thead' + (tv.fx === 'hit' ? ' shake' : '')}><div><b>{TR.title}</b><div className="tr-mut">재판 · {T.phase + 1}/{TR.phases.length}</div></div>
          <div className="tr-hp">{Array.from({ length: maxHp }, (_, i) => <i key={i} className={(i < T.hp ? 'on' : '') + (tv.fx === 'hit' && i === T.hp ? ' brk' : '')}>{tv.fx === 'hit' && i === T.hp ? <><u /><u /><u /><u /></> : null}</i>)}</div>
          {debug ? <button className="tr-hbtn" onClick={() => setState(v => TroemereiNPC.trialStep(TN_WORLD, v, 'QUIT'))}>중단</button> : null}</div>
        {/* 쟁점 진행: 풀린 쟁점은 답이 붙고, 지금 쟁점은 빛난다 */}
        <div className="tr-issues">{issues.map((x, i) => { const held = ((T.hold || 0) & (1 << i)) && !(x.confirmAt != null && T.phase > x.confirmAt), sv = T.phase > solvedUntil(x.id) && !held; return <div key={x.id} className={'tr-issue' + (sv ? ' done' : '') + (held ? ' hold' : '') + (tv.fly && tv.fly.k === i ? ' pop' : '') + (x.id === issueOf && !sv ? ' now' : '')}><i>{i + 1}</i>{held ? '보류 · ' + x.q : sv ? x.a : x.id === issueOf ? x.q : '? ? ?'}</div>; })}</div>
        <div className={'tr-tbody' + (tv.fx === 'hit' ? ' shake' : '')}>{body}</div>
        {tv.fx && !['hit', 'rewind', 'fail'].includes(tv.fx) ? <>{crack ? trShards() : null}<div className={'tr-stamp' + (crack ? ' big' : '')}>{tv.fx === 'ok' ? '반론 성공' : tv.fx}</div></> : null}
        {tv.fx === 'hit' ? <><div className="tr-hurt" /><div className="tr-stamp bad">빗나갔다</div></> : null}
        {tv.fly ? <div className="tr-fly" style={{ '--tx': ((tv.fly.k + .5) / Math.max(1, issues.length) * 100) + '%' }}><i>{tv.fly.k + 1}</i><b>{tv.fly.text}</b></div> : null}
        {ph.type === 'vote' && tv.rl ? trReel(ph, tv) : null}
        {tv.fx === 'rewind' ? <div className="tr-rewind" onClick={() => setTv(v => ({ ...v, fx: '' }))}><div className="tr-ripple"><i /><i /><i /></div><div className="tr-clock"><b /></div>
          <div className="tr-whisper">뭐, 이런 전개도 가능하겠지만…… 그럴 리는 없지. 피곤한가?</div><span className="tr-mut tr-later">눌러서 계속</span></div> : null}
        {tv.fx === 'fail' || T.failed ? <div className="tr-rewind fail"><b>되돌릴 수 없다</b><span className="tr-mut">재판 실패</span>{debug ? <button className="tr-tbtn" onClick={() => setState(v => TroemereiNPC.trialStep(TN_WORLD, v, 'QUIT'))}>나가기 (시험)</button> : <button className="tr-tbtn" onClick={() => setState(TroemereiNPC.createWorld(TN_WORLD))}>처음부터</button>}</div> : null}
        {manual ? <div className="tr-box" style={{ bottom: 5 }}><div className="tr-mut">아래 내용을 복사해 채팅 입력창에 보내 주세요.</div><textarea className="tr-ta" readOnly rows={5} value={manual} /><button style={{ height: 28 }} onClick={() => setManual('')}>닫기</button></div> : null}
      </div></div>;
  }
  // 먼저 말을 걸어온 인물에게 응답: 대화 화면을 열고 바로 인계(AI가 그 인물의 첫마디를 쓴다)
  function answerCall(id) {
    const asleep = wokeBy === id; setWokeBy('');
    setTalk({ npc: id, idx: 0, shown: 0, cut: false, fresh: true });
    send('T', { npc: id, text: asleep ? '(눈을 뜨고 돌아본다)' : '(돌아본다)', situation: '상황: ' + trJosa(trNpc(id).name, '이', '가') + ' 먼저 다가와 말을 걸었다' + (asleep ? ' · 플레이어는 쉬다가 깜빡 잠들어 있었다' : '') });
  }
  function menuDo(kind) {
    const m = menu; setMenu(null);
    if (m.kind === 'lm') { const lm = TN_WORLD.map.landmarks.find(l => l.id === m.id); if (kind === 'LOOK') setToast(lm.name + '을(를) 살펴봤다 (0초)'); if (kind === 'GO') act({ type: 'MOVE_TO', x: lm.x, y: lm.y }); if (kind === 'SEARCH') { if (busy) return; const next = TroemereiNPC.dispatch(TN_WORLD, state, { type: 'SEARCH', landmark: lm.id }); const got = (TN_WORLD.items || []).filter(it => next.player.items[it.id] !== undefined && (state.player.items || {})[it.id] === undefined); setState(next); setToast((next.logs[next.logs.length - 1] || {}).text || ''); if (got.length) setFound(got); } return; }
    const n = state.npcs.find(v => v.id === m.id);
    if (kind === 'TALK') { setTalk({ npc: m.id, idx: 0, shown: 0, cut: false, fresh: true }); setText(''); return; }
    if (kind === 'LOOK') { setToast(trNpc(m.id).name + ' · ' + TR_IMP[n.mode] + ' (0초)'); return; }
    act({ type: kind, npcId: m.id });
  }

  // ---------- 1:1 대화 화면 ----------
  if (talk) {
    const n = talk.npc ? state.npcs.find(v => v.id === talk.npc) : null;
    const def = n ? trNpc(talk.npc) : { name: '상황', color: '#6b7a8c', symbol: '…' };
    const sp = line && !line.narration ? (TN_WORLD.npcs.find(x => trNameIs(x, line.speaker)) || null) : null;
    // 지금 보일 인물: 이 줄까지 마지막으로 말한 사람(서술 줄은 직전 화자 유지). 없으면 대화 상대.
    let who = n ? { npc: trNpc(talk.npc), id: talk.npc, expr: '' } : null;
    if (line) for (let i = talk.idx; i >= 0; i--) { const L = tlines[i]; if (!L.narration) { const m = TN_WORLD.npcs.find(x => trNameIs(x, L.speaker)); who = { npc: m ? trNpc(m.id) : { name: L.speaker, color: '#6b7a8c', symbol: '?' }, id: m ? m.id : '', expr: L.expression, pose: L.pose || '' }; break; } }
    const ch = who && who.id && (TR_A.chars || {})[who.id];
    const face = ch ? trFace(ch, who.expr) : '';
    const bg = trUrl(trBgOf(trArea(state.player.x, state.player.y)));
    const boxBottom = canInput ? 92 : 5;
    return <div className="tr-out" ref={outRef} style={{ height: TR_H * scale }}><style>{TN_CSS}</style>
      <div className="tr-card" style={{ transform: `scale(${scale})`, background: TR_BG[Math.max(0, area)] }}>
        <div className="tr-talk">
          {bg && !badImg[bg] ? <img src={bg} alt="" onError={() => setBadImg(v => ({ ...v, [bg]: true }))} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
          <div key={'fx' + talk.idx + (talk.local ? 'L' : '')} className={'tr-tfx' + (line && line.fx ? ' ' + line.fx : '')}>
          {who && who.id ? trActor(who.id, who.expr, who.pose, u => setBadImg(v => ({ ...v, [u]: true })), badImg) : who ?
            <svg viewBox="0 0 360 540" style={{ position: 'absolute', inset: 0 }} aria-hidden="true"><ellipse cx="180" cy="520" rx="150" ry="230" fill={who.npc.color} opacity=".55" /><circle cx="180" cy="190" r="78" fill={who.npc.color} opacity=".9" /><text x="180" y="212" textAnchor="middle" fontSize="64" fontWeight="700" fill="#14212c">{who.npc.symbol}</text></svg> : null}
          </div>
          {line && line.fx === 'flash' ? <div key={'fl' + talk.idx} className="tr-flash" /> : null}
          {line && line.fx === 'crack' ? <div key={'cr' + talk.idx}>{trShards()}</div> : null}
          {talk.news ? <div className="tr-newswrap">{trNews(talk.news)}</div> : null}
          {debug && talk.npc && !sent ? <div className="tr-dbgrow">{talk.local ? <button onClick={() => setTalk(v => ({ ...v, local: null, fresh: true, idx: 0, shown: 0 }))}>■ 시험 끝</button> : null}
            {trDebugTalk(state, talk.npc).map((b, i) => <button key={i} onClick={() => setTalk(v => ({ ...v, local: TroemereiTalk.paginate(b.lines), idx: 0, shown: 0, fresh: false, done: false }))}>{b.label}</button>)}</div> : null}
          <div className="tr-hud"><span className="tr-pill">{def.name} · {trArea(n ? n.x : state.player.x, n ? n.y : state.player.y)}</span><span style={{ flex: 1 }} /><span className="tr-pill tr-time">{TroemereiNPC.clock(state.clock)}</span></div>
          <div className="tr-toast" style={{ right: 'auto' }}>{closed ? '조사 시간이 끝났다 · 대화를 마치면 재판으로' : toast || (n ? TR_IMP[n.mode] : '행동의 결과')}</div>
          {line ? <div className="tr-box" data-adv="1" style={{ bottom: boxBottom }} onClick={() => { if (talk.cut) return; if (!full) setTalk(v => ({ ...v, shown: chars.length })); else if (!lastLine) setTalk(v => ({ ...v, idx: v.idx + 1, shown: 0 })); else if (talk.fetch) return; else if (talk.block) { setToast(talk.block); setTalk(null); } }}>
            <div className="tr-name"><b style={{ color: sp ? sp.color : '#b9c9d6' }}>{line.narration ? '서술' : line.speaker}{line.expression ? ' · ' + line.expression : ''}</b><span>{talk.local && !talk.block ? '시험 · ' : ''}{talk.idx + 1}/{tlines.length}{talk.cut ? ' · 멈춤' : full ? ' ▼' : ''}</span></div>
            <div className={'tr-line' + (line.narration ? ' narr' : '')}>{trTyped(segsL, talk.shown)}</div>
            <div className="tr-ctl" onClick={e => e.stopPropagation()}>
              <button disabled={talk.idx < 1 || talk.cut} onClick={() => setTalk(v => ({ ...v, idx: v.idx - 1, shown: 0 }))}>‹</button>
              <button disabled={lastLine || talk.cut} onClick={() => setTalk(v => ({ ...v, idx: v.idx + 1, shown: 0 }))}>›</button>
              <button disabled={talk.cut} onClick={() => setTalk(v => ({ ...v, shown: 0 }))}>↺</button>
              <span style={{ flex: 1 }} />
              {!(lastLine && full) && !talk.cut && !talk.block ? <button disabled={busy} onClick={() => { setTalk(v => ({ ...v, cut: true })); setText(''); }}>끼어들기</button> : null}
              {talk.cut ? <button onClick={() => setTalk(v => ({ ...v, cut: false }))}>끼어들기 취소</button> : null}
              {talk.fetch && lastLine && full ? <>
                <button className="gold" onClick={() => { setState(v => TroemereiNPC.dispatch(TN_WORLD, v, { type: 'FETCH_REPLY', npcId: talk.fetch, go: true })); setToast(trNpc(talk.fetch).name + '이(가) 곁에서 함께 간다 — 재판장으로 직접 걸어가자'); setTalk(null); }}>같이 가자</button>
                <button onClick={() => { setState(v => TroemereiNPC.dispatch(TN_WORLD, v, { type: 'FETCH_REPLY', npcId: talk.fetch, go: false })); setToast(trNpc(talk.fetch).name + '이(가) 먼저 내려갔다'); setTalk(null); }}>조금만 있다 갈게</button></>
                : <button disabled={busy || talk.cut} onClick={endTalk}>{lastLine && full ? '대화 끝' : '넘기고 닫기'}</button>}
            </div></div> : null}
          {canInput ? <div className="tr-in">
            {drop && n ? <div className="tr-drop">
              {n.mode === 'accompany' ? <button onClick={() => talkAction('RELEASE')}>동행 종료</button> : <button disabled={n.mode === 'busy' || (n.intent && !n.intent.interruptible)} onClick={() => talkAction('ACCOMPANY')}>동행 요청</button>}
              <button onClick={() => talkAction('LOOK')}>관찰 (0초)</button>
              {(TN_WORLD.items || []).filter(it => (state.player.items || {})[it.id] !== undefined).map(it => <button key={it.id} className={pres === it.id ? 'on' : ''} onClick={() => { setPres(v => v === it.id ? '' : it.id); setDrop(false); }}>제시: {it.name}</button>)}
              {!(TN_WORLD.items || []).some(it => (state.player.items || {})[it.id] !== undefined) ? <button disabled>제시할 증거 없음</button> : null}
            </div> : null}
            <div className="tr-in-top">{n ? <button onClick={() => setDrop(v => !v)}>행동 ▾</button> : null}<button onClick={() => setText(v => v + '**')}>*</button><button onClick={() => setText(v => v + '""')}>"</button>
              {pres ? <button className="tr-pres" onClick={() => setPres('')}>제시: {((TN_WORLD.items || []).find(x => x.id === pres) || {}).name} ✕</button> : null}
              <span style={{ flex: 1 }} />{talk.cut ? <span className="tr-mut">끊은 뒤 대사는 무효</span> : !line ? <button onClick={endTalk}>대화 끝</button> : null}</div>
            <div style={{ display: 'flex', gap: 4 }}><textarea className="tr-ta" rows={2} value={text} placeholder={n ? def.name + '에게 할 말이나 행동' : '이어서 할 행동'} onChange={e => setText(e.target.value.slice(0, 500))} />
              <button className="tr-send" disabled={!text.trim() && !pres} onClick={() => send(talk.cut ? 'I' : 'T')}>보내기</button></div>
          </div> : null}
          {sent ? <div className="tr-box" style={{ bottom: 5 }}><div className="tr-line" style={{ height: 'auto' }}>전달했습니다. AI 응답의 새 화면에서 이어집니다.</div></div> : null}
          {manual ? <div className="tr-box" style={{ bottom: 5 }}><div className="tr-mut">자동 전송을 쓸 수 없는 환경입니다. 아래 내용을 복사해 채팅 입력창에 보내 주세요.</div>
            <textarea className="tr-ta" readOnly rows={5} value={manual} onFocus={e => e.target.select()} /><button style={{ height: 28 }} onClick={() => setManual('')}>닫기</button></div> : null}
        </div></div></div>;
  }

  // ---------- 재판 화면 ----------
  if (ckShow) return trCheckin();
  const investigating = TroemereiNPC.inInvestigation(TN_WORLD, state);
  if (state.trial && !talk && !investigating) return trTrialScreen();

  // ---------- 탐색 화면 ----------
  const vis = state.npcs.filter(n => debug || trVisible(state, n));
  const mn = menu && menu.kind === 'npc' ? state.npcs.find(v => v.id === menu.id) : null;
  const ml = menu && menu.kind === 'lm' ? TN_WORLD.map.landmarks.find(l => l.id === menu.id) : null;
  const dist = mn ? Math.abs(p.x - mn.x) + Math.abs(p.y - mn.y) : 0;
  const talkOk = !!mn && dist <= (TN_WORLD.talkRange || 2) && trVisible(state, mn);
  const near = dist <= 1, canAcc = near && mn && mn.mode !== 'busy' && mn.mode !== 'accompany' && (!mn.intent || mn.intent.interruptible);
  const caller = TroemereiNPC.caller(TN_WORLD, state);
  const recent = state.logs.filter(e => e.visible && e.type === 'world' && state.clock - e.time < 600).slice(-1)[0];
  const nextNote = trNotices(state.clock, state.clock + 86400)[0];
  return <div className="tr-out" ref={outRef} style={{ height: TR_H * scale }}><style>{TN_CSS}</style>
    <div className="tr-card" style={{ transform: `scale(${scale})` }}>
      <div ref={svgRef} className="tr-map" onClick={tapMap}>
        <div className="tr-world" style={{ width: TN_WORLD.map.width * TR_CELL, height: TN_WORLD.map.height * TR_CELL, transform: `translate(${-camX}px,${-camY}px)`, transition: roomChanged ? 'none' : undefined,
          clipPath: 'none' }}>
          {(TR_A.mapOverlays || []).filter(o => !(o.unless && state.flags[o.unless]) && !(o.if && !state.flags[o.if])).map(o => <img key={o.src} className="tr-px" src={trUrl(o.src)} alt="" style={{ position: 'absolute', left: o.x * TR_CELL, top: o.y * TR_CELL, width: o.w * TR_CELL, height: o.h * TR_CELL, zIndex: 1, pointerEvents: 'none' }} />)}
          {TR_A.map && !badImg[trUrl(TR_A.map.src)] ? <img className="tr-px" src={trUrl(TR_A.map.src)} alt="" onError={() => setBadImg(v => ({ ...v, [trUrl(TR_A.map.src)]: true }))} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} />
            : <svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%">{trStaticLayer()}</svg>}
          {TN_WORLD.map.areas.map((a, i) => i === room ? null : <div key={'f' + i} className="tr-fog" style={{ left: a.x0 * TR_CELL, top: a.y0 * TR_CELL - 18, width: (a.x1 - a.x0 + 1) * TR_CELL, height: (a.y1 - a.y0 + 1) * TR_CELL + 18, opacity: debug ? .3 : .74 }} />)}
          <svg style={{ position: 'absolute', inset: 0, overflow: 'visible' }} width="100%" height="100%" pointerEvents="none">
            {(preview ? preview.path : p.route).map((q, i) => <circle key={i} cx={(q.x + .5) * TR_CELL} cy={(q.y + .5) * TR_CELL} r={i === (preview ? preview.path : p.route).length - 1 ? 7 : 3.5} fill={preview ? '#f6e3b4' : '#f2c46d'} opacity={preview ? .9 : .75} stroke="#3a2a14" strokeWidth="1" />)}
            {ml ? [[ml.x, ml.y], ...(ml.hit || [])].map(([hx, hy], i) => <rect key={i} x={hx * TR_CELL + 2} y={hy * TR_CELL + 2} width={TR_CELL - 4} height={TR_CELL - 4} rx="6" fill="none" stroke="#f6d48a" strokeWidth="2" strokeDasharray={i ? '4 3' : ''} />) : null}
          </svg>
          {(TN_WORLD.map.guards || []).filter(G => !state.flags[G.open] && G.stand && trArea(p.x, p.y) === G.area).map(G => <div key={'g' + G.id} className="tr-ch" style={{ transform: `translate(${G.stand[0] * TR_CELL}px,${G.stand[1] * TR_CELL}px)` }}><div className="tr-shadow" /><div className="tr-hosttok">{trHostSil()}</div><div className="tr-tag" style={{ borderColor: '#e9c98c' }}>{G.who}</div></div>)}
          {[...vis.map(n => ({ id: n.id, x: n.x, y: n.y, n })), { id: 'player', x: p.x, y: p.y, n: null }].sort((a, b) => a.y - b.y).map(c => trCharSprite(c, animRef, movedRef, menu && menu.id === c.id, badImg, state.player.look))}
        </div>
        <div key={'fade' + room} className="tr-fade" />
      </div>
      {(() => { const b = TroemereiNPC.battery(TN_WORLD, state); return b && b.dead ? <div className="tr-over"><div><b>팔찌의 전지가 다 되었다</b><div className="tr-mut" style={{ margin: '8px 0 12px' }}>전지가 빠진 채로 1분이 지났다. ……의식이 멀어진다.</div>
        <button onClick={() => { setState(TroemereiNPC.createWorld(TN_WORLD)); }}>처음부터</button></div></div> : null; })()}
      {guardMsg ? <div className="tr-over" {...(guardMsg.over ? {} : { 'data-adv': '1' })} onClick={() => { if (!guardMsg.over) setGuardMsg(null); }}><div className="tr-guard"><div className="tr-guard-sil">{trHostSil()}</div><b>{guardMsg.who}</b><p>{guardMsg.text}</p>
        {guardMsg.over ? <><div className="tr-mut" style={{ marginBottom: 10 }}>게임 오버 — 규칙을 어겼다.</div><button onClick={() => { setGuardMsg(null); setState(TroemereiNPC.createWorld(TN_WORLD)); }}>처음부터</button></> : <div className="tr-mut">눌러서 닫기</div>}</div></div> : null}
      <div className="tr-batrow">{trBatPill(state, () => setSheet('dev'))}</div>
      {(() => { const b = TroemereiNPC.battery(TN_WORLD, state); if (!b || b.dead || b.left > 60) return null;
        return <button className="tr-batwarn" onClick={() => setSheet('dev')}>{b.left > 0 ? '⚠ 팔찌 전지가 1분도 남지 않았다 (' + b.left + '초) — 눌러서 교체' : '⚠ 전지가 다 됐다! ' + Math.max(0, 60 + b.left) + '초 안에 갈아 끼우지 않으면 위험하다 — 눌러서 교체'}</button>; })()}
      <div className="tr-hud"><span className="tr-pill tr-area"><i />{RM.name}</span><span className="tr-pill tr-time">{state.day}일 {TroemereiNPC.clock(state.clock)}</span><span style={{ flex: 1 }} />
        <button className="tr-hbtn" disabled={busy} title="10초 진행" onClick={() => { setPreview(null); setState(v => TroemereiNPC.dispatch(TN_WORLD, v, { type: 'WAIT', seconds: 10 })); }}>+10초</button><button className="tr-hbtn" onClick={() => setSheet('rest')}>휴식</button><button className="tr-hbtn" onClick={() => setSheet('note')}>노트</button><button className="tr-hbtn" aria-label="메뉴" onClick={() => setSheet('home')}>≡</button></div>
      {investigating ? (() => { const ph = TN_WORLD.trials[state.trial.i].phases[state.trial.phase]; return <div className="tr-inv"><b>조사 중</b><span>마감 {trHM(state.trial.sub)}</span>
        {ph.declare ? <button disabled={busy} onClick={() => trialNext()}>조사 끝 · 재판으로</button> : <span className="tr-mut">마감이 되면 재판이 열린다</span>}</div>; })()
        : (TN_WORLD.cases || []).filter(c => ((state.cases || {})[c.id] || [])[0] === 1).map(c => { const l = TN_WORLD.map.landmarks.find(x => x.id === c.spot); const here = state.npcs.filter(n => TroemereiNPC.areaOf(TN_WORLD, n.x, n.y) === TroemereiNPC.areaOf(TN_WORLD, l.x, l.y)).length, inRoom = TroemereiNPC.areaOf(TN_WORLD, state.player.x, state.player.y) === TroemereiNPC.areaOf(TN_WORLD, l.x, l.y);
          return <div key={c.id} className="tr-inv"><b>사건 발생</b><span>{inRoom ? '모이는 중 ' + here + '/' + state.npcs.length + ' · 최대 ' + trHM(state.cases[c.id][1] + (c.wait || 600)) + '까지 기다림' : trArea(l.x, l.y) + '(으)로 모인다'}</span></div>; })}
      <div className="tr-offnote">입력창에 직접 치면 마지막 전송 시점으로 돌아갑니다</div>
      <div className="tr-toast">{toast || (recent ? trHM(recent.time) + ' ' + recent.text : nextNote ? '다음 공지 ' + trHM(nextNote.t) + ' ' + nextNote.n.text + (nextNote.n.place ? ' · ' + nextNote.n.place : '') : '인물·물건을 누르면 행동을 고를 수 있다')}</div>
      {caller && !found && !menu && !preview ? <div className="tr-call"><div><b>{trJosa(trNpc(caller.id).name, '이', '가')}</b> 다가와 말을 걸었다{wokeBy === caller.id ? ' · 깜빡 잠들어 있었다' : ''}</div>
        <div style={{ display: 'flex', gap: 5, marginTop: 5 }}><button className="tr-callyes" disabled={busy} onClick={() => answerCall(caller.id)}>돌아본다</button><button disabled={busy} onClick={() => { act({ type: 'DISMISS_CALL', npcId: caller.id }); setWokeBy(''); }}>나중에</button></div></div> : null}
      {found ? <div className="tr-found" onClick={() => setFound(null)}><div className="tr-found-h">증거 획득</div>{found.map(it => <div key={it.id}><b>{it.name}</b><div className="tr-mut">{it.desc}</div></div>)}<div className="tr-mut" style={{ textAlign: 'right' }}>눌러서 닫기 · 노트 › 증거</div></div> : null}
      <div className="tr-padbase" />
      {[[0, -1, 38, 425, 0], [-1, 0, 4, 459, 270], [1, 0, 72, 459, 90], [0, 1, 38, 493, 180]].map(([dx, dy, x, y, r]) => <button key={r} className="tr-pad" style={{ left: x, top: y }} disabled={busy} onPointerDown={e => { e.preventDefault(); padDown(dx, dy); }} onPointerUp={padUp} onPointerLeave={padUp} onPointerCancel={padUp}>
        <svg width="14" height="14" viewBox="0 0 14 14" style={{ transform: `rotate(${r}deg)` }}><path d="M7 2 L12.5 11 L1.5 11 Z" fill="currentColor" /></svg></button>)}
      {preview && !menu ? <div className="tr-preview" onClick={() => setPreview(null)}>{preview.path.length}칸 · {preview.sec}초 걸림 — 같은 칸을 한 번 더 누르면 출발</div> : null}
      {mn ? <div className="tr-menu"><div className="tr-menu-h"><b>{trNpc(mn.id).name}</b><span>{dist}칸 · {TR_IMP[mn.mode]}</span></div>
        <div className="tr-menu-g">
          <button disabled={!talkOk || busy} onClick={() => menuDo('TALK')}>대화</button>
          <button disabled={!canAcc || busy} onClick={() => menuDo('ACCOMPANY')}>동행 요청</button>
          <button disabled={mn.mode !== 'accompany' || busy} onClick={() => menuDo('RELEASE')}>동행 종료</button>
          <button disabled={busy} onClick={() => menuDo('LOOK')}>관찰 0초</button></div>
        {!near ? <div className="tr-menu-why">{talkOk ? '동행은 바로 옆 칸에서 할 수 있다' : '대화는 ' + (TN_WORLD.talkRange || 2) + '칸 안(사이가 막히지 않을 때), 동행은 바로 옆 칸에서 할 수 있다'}</div> : mn.mode === 'busy' ? <div className="tr-menu-why">지금은 하던 일에 집중하고 있다</div> : null}</div> : null}
      {ml ? <div className="tr-menu"><div className="tr-menu-h"><b>{ml.name}</b><span>{Math.abs(p.x - ml.x) + Math.abs(p.y - ml.y)}칸</span></div>
        <div className="tr-menu-g"><button onClick={() => menuDo('LOOK')}>관찰 0초</button><button onClick={() => menuDo('SEARCH')}>조사</button><button onClick={() => menuDo('GO')}>여기로 이동</button><button onClick={() => setMenu(null)}>닫기</button></div></div> : null}
      {sent ? <div className="tr-preview" style={{ left: 112 }}>전달했습니다. 새 화면에서 이어집니다.</div> : null}
      {gal ? trGallery(gal, setGal, badImg, setBadImg) : null}
      {sheet ? trSheet({ onDev: d => { setState(v => { let x = TroemereiNPC.dispatch(TN_WORLD, v, { type: 'DEVICE', ...d }); if (d.op === 'swap') x = TroemereiNPC.advance(TN_WORLD, x, 60); return x; }); }, onDbg: (fn, msg) => { setState(v => { const x = TroemereiNPC.clone(v); fn(x); return x; }); if (msg) setToast(msg); }, onGal: () => { setGal({ id: TN_WORLD.npcs[0].id, pose: 'default', face: '기본' }); setSheet(''); }, onLook: () => { setCk(state.player.look || AV_DEFAULT); setSheet(''); }, onRel: (id, sc, d2) => setState(v => { const x = TroemereiNPC.clone(v); TroemereiNPC.relAdd(TN_WORLD, x, id, { [sc]: d2 }); return x; }), onPers: (id, d2) => setState(v => { const x = TroemereiNPC.clone(v); TroemereiNPC.persAdd(TN_WORLD, x, { [id]: d2 }); return x; }), dbgCol, setDbgCol, ev: boot.ev, heard: heardRef.current || (k ? { raw: String(k), accepted: [], rejected: [], wait: true } : null), free, tab: sheet, setTab: setSheet, state, debug, setDebug, busy, rest: { h: restH, setH: setRestH, mi: restM, setMi: setRestM }, onSkip: skipTo, onTrial: code => { setState(TroemereiNPC.startTrial(TN_WORLD, state, code)); setSheet(''); setTv({ reply: false, idx: 0, shown: 0, stmt: 0, drawer: false, vote: '', ev: '', fx: '', voted: false, g: {} }); }, onTrialAt: (code, n) => { let x = TroemereiNPC.startTrial(TN_WORLD, state, code); for (let i = 0; i < n; i++) x = TroemereiNPC.trialStep(TN_WORLD, x, 'NEXT'); setState(x); setSheet(''); setTv({ reply: false, idx: 0, shown: 0, stmt: 0, drawer: false, vote: '', ev: '', fx: '', voted: false, g: {} }); }, onUnstuck: () => { const n = TroemereiNPC.dispatch(TN_WORLD, state, { type: 'UNSTUCK' }); setState(n); setSheet(''); setToast((n.logs[n.logs.length - 1] || {}).text || ''); }, pick, setPick,
        onWait: sec => { act({ type: 'WAIT', seconds: sec }); setSheet(''); }, codeText, setCodeText,
        onRestore: () => { try { const v = TroemereiCodec.unpack(TN_WORLD, codeText.trim()); setState(TroemereiNPC.applyTalk(TN_WORLD, v, 0)); setSheet(''); setToast('상태 코드를 복원했습니다'); } catch (e) { setToast('복원 실패: ' + e.message); } },
        onFree: () => { setSheet('free'); setText(''); }, text, setText, send, sent }) : null}
    </div></div>;
}

// 움직이지 않는 지도 층: 한 번만 만들고 다시 그리지 않는다.
// 움직이지 않는 지도 층(함수 호출로 사용: 대문자 이름은 UUMMAI가 별도 컴포넌트로 인식하므로 피한다).
// 지형 색(map.terrain): ~ 바다 · % 수영장 물 · ^ 바위 · = 건물 지붕. 없으면 벽색.
const TR_TERRAIN = { '~': '#173a57', '%': '#2a7a92', '^': '#4a443c', '|': '#6a5e4e', '=': '#5a4636' };
const trTerrain = (x, y) => { const T = TN_WORLD.map.terrain; return T ? TR_TERRAIN[(T[y] || '')[x]] : null; };
const trStaticLayer = (() => {
  let cache = null;
  return () => {
    if (cache) return cache;
    const out = [];
    TN_WORLD.map.rows.forEach((row, y) => row.split('').forEach((c, x) => { const i = TroemereiNPC.areaOf(TN_WORLD, x, y); out.push(<rect key={x + '-' + y} x={x * TR_CELL} y={y * TR_CELL} width={TR_CELL} height={TR_CELL} fill={c === '#' ? trTerrain(x, y) || '#0f1a27' : ((TN_WORLD.map.areas[i] || {}).color || TR_BG[Math.max(0, i) % TR_BG.length])} stroke="#5f7585" strokeOpacity=".09" />); }));
    // 계단·정문 등 연결 칸 표시(양 끝 모두)
    (TN_WORLD.map.links || []).forEach((L, i) => [L.a, L.b].forEach((p, j) => out.push(<g key={'k' + i + '-' + j}><rect x={p[0] * TR_CELL + 3} y={p[1] * TR_CELL + 3} width={TR_CELL - 6} height={TR_CELL - 6} rx="5" fill="#f2c46d" opacity=".28" stroke="#f2c46d" strokeOpacity=".7" /><text x={(p[0] + .5) * TR_CELL} y={(p[1] + .5) * TR_CELL + 5} fontSize="13" textAnchor="middle" fill="#f6e3b4">{/계단/.test(L.name) ? '⇅' : '⇳'}</text></g>)));
    TN_WORLD.map.landmarks.forEach(l => out.push(<g key={'l' + l.id}><rect x={l.x * TR_CELL + 6} y={l.y * TR_CELL + 6} width={TR_CELL - 12} height={TR_CELL - 12} rx="4" fill="#e0bc78" opacity=".22" /><text x={(l.x + .5) * TR_CELL} y={(l.y + .5) * TR_CELL + 6} fontSize="16" textAnchor="middle" fill="#eddbaf">{l.icon}</text></g>));
    cache = <g pointerEvents="none">{out}</g>;
    return cache;
  };
})();

// 디버그 도구: 증거·앨범·기억 즉시 획득, 깃발 켜고 끄기, 방 이동, 사건 즉시 발생, 표정·자세 갤러리
function trDebugBox(state, onDbg, onGal) {
  const W = TN_WORLD, flags = [...new Set([...(W.debugFlags || []), ...(W.cases || []).map(c => c.flag), ...W.npcs.map(n => n.alias && n.alias.until).filter(Boolean)])];
  const tp = a => onDbg(x => { const cx = (a.x0 + a.x1) >> 1, cy = (a.y0 + a.y1) >> 1, occ = new Set(x.npcs.map(n => n.x + ',' + n.y)); let best = null;
    for (let y = a.y0; y <= a.y1; y++) for (let xx = a.x0; xx <= a.x1; xx++) if (TroemereiNPC.walkable(W, xx, y) && !occ.has(xx + ',' + y)) { const d = Math.abs(xx - cx) + Math.abs(y - cy); if (!best || d < best[0]) best = [d, xx, y]; }
    if (best) { x.player.x = best[1]; x.player.y = best[2]; x.player.route = []; } }, a.name + '(으)로 이동');
  return <div className="tr-dbgbox">
    <div className="tr-mut">디버그 도구</div>
    <div className="tr-dbgrw">
      <button onClick={() => onDbg(x => { for (const it of W.items || []) if (x.player.items[it.id] === undefined) x.player.items[it.id] = x.clock; }, '증거 전부 획득')}>증거 전부</button>
      <button onClick={() => onDbg(x => { for (const sc of W.scenes || []) if (x.player.scenes[sc.id] === undefined) x.player.scenes[sc.id] = x.clock; }, '앨범 전부 획득')}>앨범 전부</button>
      <button onClick={() => onDbg(x => { const have = new Set(x.player.mem.map(m => m[0])); for (const f of W.facts || []) if (!have.has(f.id) && (f.player || f.seen)) x.player.mem.push([f.id, 0, x.clock]); }, '기억 전부 획득(플레이어가 알 수 있는 것만)')}>기억 전부</button>
      <button onClick={() => onDbg(x => { x.player.items = {}; x.player.given = {}; x.player.scenes = {}; }, '증거·앨범 비움')}>비우기</button>
      <button onClick={() => onDbg(x => { const P = x.player; P.talked = P.talked || {}; P.seen = P.seen || {}; P.scenes = P.scenes || {}; const have = new Set((P.mem || []).map(m => m[0]));
        for (const n of W.npcs) { if (P.talked[n.id] === undefined) P.talked[n.id] = x.clock; if (!P.seen[n.id]) P.seen[n.id] = [0, x.clock];
          for (const nt of n.notes || []) { const u = nt.unlock || {}; if (u.fact && !have.has(u.fact)) { P.mem.push([u.fact, 0, x.clock]); have.add(u.fact); } if (u.scene && P.scenes[u.scene] === undefined) P.scenes[u.scene] = x.clock; if (u.flag) x.flags[u.flag] = true; } } }, '수첩 전부 채움')}>수첩 전부</button>
      <button onClick={onGal}>표정·자세 갤러리</button>
      {TN_WORLD.device ? <button onClick={() => onDbg(x => { x.player.batAt = x.clock; x.player.batUsed = 0; }, '팔찌 전지 완충')}>전지 완충</button> : null}
      {TN_WORLD.device ? <button onClick={() => onDbg(x => { x.player.cells = (TN_WORLD.device.cells || 8) - 1; }, '예비 전지 채움')}>예비 전지 채움</button> : null}
      {TN_WORLD.device ? <button onClick={() => onDbg(x => { const b = TroemereiNPC.battery(TN_WORLD, x); x.player.batUsed = (x.player.batUsed || 0) + b.left - 50; }, '전지 50초 남김(시험)')}>전지 50초 남김</button> : null}
    </div>
    <div className="tr-mut">증거 하나씩</div>
    <div className="tr-dbgrw">{(W.items || []).map(it => <button key={it.id} className={state.player.items[it.id] !== undefined ? 'on' : ''} onClick={() => onDbg(x => { if (x.player.items[it.id] === undefined) x.player.items[it.id] = x.clock; else delete x.player.items[it.id]; })}>{it.name}</button>)}</div>
    {flags.length ? <><div className="tr-mut">깃발</div><div className="tr-dbgrw">{flags.map(f => <button key={f} className={state.flags[f] ? 'on' : ''} onClick={() => onDbg(x => { x.flags[f] = !x.flags[f]; })}>{f}</button>)}</div></> : null}
    <div className="tr-mut">방 이동</div>
    <div className="tr-dbgrw">{W.map.areas.map((a, i) => <button key={i} onClick={() => tp(a)}>{a.name}</button>)}</div>
    {(W.cases || []).length ? <><div className="tr-mut">사건 즉시 발생(발견 처리)</div><div className="tr-dbgrw">{W.cases.map(c => <button key={c.id} onClick={() => onDbg(x => { x.flags[c.flag] = true; x.cases = x.cases || {}; x.cases[c.id] = [1, x.clock - (c.wait || 600), 0]; }, c.id + ' 발견')}>{c.id}</button>)}</div></> : null}
  </div>;
}
function trGallery(g, setG, badImg, setBadImg) {
  const W = TN_WORLD, c = (TR_A.chars || {})[g.id], P = trPoses(c), poses = ['default', 'think', 'point', 'crossed'];
  const has = (pose, f) => trHasFace(P[pose], f);
  const BGS = { ...(TR_A.bgExtra || {}), ...(TR_A.bg || {}) }, bgKeys = Object.keys(BGS), gbg = g.bg && BGS[g.bg] ? trUrl(BGS[g.bg]) : '';
  return <div className="tr-gal"><div className="tr-gal-stage">{gbg ? <img src={gbg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : null}<div className="tr-actor-in" style={{ transform: 'none' }}>{trActor(g.id, g.face, g.pose, u => setBadImg(v => ({ ...v, [u]: true })), badImg)}</div>
    <div className="tr-gal-cap">{trNpc(g.id).name} · {TR_POSE_NAME[g.pose]} · {g.face}{has(g.pose, g.face) ? '' : ' (없음→대체)'}</div></div>
    <div className="tr-dbgrw">{[...W.npcs.map(n => n.id), ...Object.keys(TR_A.chars || {}).filter(k => !W.npcs.some(n => n.id === k))].map(k => <button key={k} className={k === g.id ? 'on' : ''} onClick={() => setG({ ...g, id: k })}>{trNpc(k).name}</button>)}</div>
    <div className="tr-dbgrw">{poses.map(p => <button key={p} className={p === g.pose ? 'on' : ''} onClick={() => setG({ ...g, pose: p })}>{TR_POSE_NAME[p]}{P[p] ? '' : '·'}</button>)}</div>
    <div className="tr-dbgrw">{TR_FACES_ALL.map(f => <button key={f} className={(f === g.face ? 'on' : '') + (has(g.pose, f) ? '' : ' dim')} onClick={() => setG({ ...g, face: f })}>{f}</button>)}</div>
    {(() => { const spr = [TR_A.sprites, ...(TR_A.spritesExtra || [])].filter(Boolean).flatMap(s => (s.ids || []).filter(k => k.startsWith(g.id + '@')).map(k => k.split('@')[1]));
      const names = [...new Set(['casual', ...poses.flatMap(p => Object.keys((P[p] || {}).outfits || {})), ...spr])]; if (names.length < 2) return null;
      const cur = TR_WEAR[g.id] || (c && c.wear) || 'casual', KO = { '-': '맨몸', casual: '평상복', light: '가벼운 차림', swim: '수영복', under: '속옷' };
      return <div className="tr-dbgrw">{['-', ...names].map(o => <button key={o} className={o === cur ? 'on' : ''} onClick={() => { TR_WEAR[g.id] = o; setG({ ...g, w: o }); }}>{KO[o] || o}</button>)}</div>; })()}
    {bgKeys.length ? <div className="tr-dbgrw"><span className="tr-mut" style={{ alignSelf: 'center' }}>배경</span>{['', ...bgKeys].map(k => <button key={k || '-'} className={(g.bg || '') === k ? 'on' : ''} onClick={() => setG({ ...g, bg: k })}>{k || '없음'}</button>)}
      <button onClick={() => { const i = (['', ...bgKeys].indexOf(g.bg || '') + 1) % (bgKeys.length + 1); setG({ ...g, bg: ['', ...bgKeys][i] }); }}>다음 ›</button></div> : null}
    <div className="tr-dbgrw"><button onClick={() => setG(null)}>닫기</button></div>
  </div>;
}
// ---------- 팔찌 ----------
const trDur = sec => { const m = Math.max(0, Math.floor(sec / 60)), h = Math.floor(m / 60); return h ? h + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '') : (m % 60) + '분'; };
function trBatPill(state, onClick) {
  const b = TroemereiNPC.battery(TN_WORLD, state); if (!b) return null;
  const low = b.left < 3600, pct = Math.max(0, Math.min(1, b.left / b.cap));
  return <button className={'tr-pill tr-bat' + (low ? ' low' : '')} onClick={onClick} title="팔찌 전지">
    <span className="tr-batbar"><i style={{ width: (pct * 100).toFixed(0) + '%' }} /></span>{b.left > 0 ? Math.floor(b.left / 3600) + ':' + String(Math.floor(b.left % 3600 / 60)).padStart(2, '0') : '0:00'}<small>×{b.cells}</small></button>;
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
      {o.kind === 'me' ? <div className="tr-news-frame me"><div className="tr-news-me">{o.look ? (TR_A.parts ? trAvatarImg(o.look, .47, { left: -15, top: -23 }) : trAvatar(o.look, { position: 'absolute', left: -10, top: -3, width: 110, height: 165 })) : null}</div></div>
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
  const tabs = [...(TN_WORLD.device ? [['dev', '팔찌']] : []), ...((TN_WORLD.map.levels || []).length > 1 ? [['map', '지도']] : []), ['note', '수첩'], ['scene', '목격'], ['item', '증거'], ['clue', '단서'], ['rest', '휴식'], ['set', '설정']];
  const mem = (state.player.mem || []).slice().reverse();
  // 메뉴 = 손목 단말(스마트폰 같은 화면). 홈에는 앱 아이콘, 앱 안에서는 ‹ 로 홈.
  const APP = { dev: ['🔋', '#2f8f5b'], map: ['🗺', '#2f6fb3'], note: ['📒', '#c08a2e'], scene: ['👁', '#7a4fb0'], item: ['🧾', '#b0563c'], clue: ['💬', '#2f9aa0'], rest: ['🌙', '#4a5590'], set: ['⚙', '#5b6470'] };
  const bt = TroemereiNPC.battery(TN_WORLD, state), cur = tabs.find(([k]) => k === tab);
  return <div className="tr-sheet tr-phone">
    <div className="tr-ph-status"><b>{trHM(state.clock)}</b><span>{state.day}일차</span>{bt ? <i>{bt.left > 0 ? '▮ ' + Math.floor(bt.left / 3600) + ':' + String(Math.floor(bt.left % 3600 / 60)).padStart(2, '0') : '▯ 0:00'}</i> : null}</div>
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
        {debug ? <>{(TN_WORLD.trials || []).map(t => <div key={t.code} style={{ display: 'grid', gap: 4 }}><button style={{ height: 32 }} disabled={busy || !!state.trial} onClick={() => onTrial(t.code)}>재판 시제품 시작 · {t.title} (시험)</button>
          <div className="tr-mut">단계 바로가기(시험용)</div>
          <div className="tr-grid h">{t.phases.map((ph, i) => <button key={i} disabled={busy || !!state.trial} title={ph.title || ph.type} onClick={() => onTrialAt(t.code, i)}>{i + 1}</button>)}</div>
          <div className="tr-mut">{t.phases.map((ph, i) => (i + 1) + '.' + ({ talk: '대사', debate: '증거 제시', pairs: '엇갈린 증언', combine: '구절 짝짓기', rebut: 'AI 반론', develop: '기억 현상', route: '동선 재현', strings: '실 엮기', dream: '꿈 조각', crystal: '진상 결정', vote: '투표', choice: '고르기', logs: '기록 대조', table: '표 채우기', nonstop: '엇갈린 증언', trans: '전환', investigate: '조사' }[ph.type] || ph.type)).join(' · ')}</div></div>)}</> : null}
        <button onClick={onLook}>외형 다시 고르기(체크인 카드)</button>
        {debug ? <><div className="tr-mut">관계 조절(시험용 · ±10점, 20점마다 한 단계)</div>
        {TN_WORLD.npcs.map(n => <div key={n.id} className="tr-relbox"><b>{trNpc(n.id).name}</b>{trRelBars(state, n.id, onRel)}</div>)}
        {TR_PERS.length ? <><div className="tr-mut">성향 조절(시험용 · ±10점, 10·30점에서 단계)</div>{trPersBars(state, onPers)}</> : null}
        <label className="tr-mut"><input type="checkbox" checked={!!dbgCol} onChange={e => setDbgCol(e.target.checked)} /> 대사 분기 색 표시(시험용): <span className="dbg-lo">관계 낮음</span> · <span className="dbg-hi">관계 높음</span> · <span className="dbg-y">성향 왼쪽 극</span> · <span className="dbg-g">오른쪽 극</span></label></> : null}
        <div className="tr-mut">최근 기록</div>
        <div style={{ maxHeight: 130, overflowY: 'auto' }}>{state.logs.filter(e => debug || e.visible).slice(-20).reverse().map((e, i) => <div className="tr-row" key={i} style={{ fontSize: 12 }}><time>{trHM(e.time)}</time>{e.text}</div>)}</div>
        <label className="tr-mut"><input type="checkbox" checked={debug} onChange={e => setDebug(e.target.checked)} /> 디버그 (숨은 인물·기록 표시)</label>
        {debug ? trDebugBox(state, onDbg, onGal) : null}
        <div className="tr-mut">상태 코드</div><div className="tr-mono">{TroemereiCodec.pack(TN_WORLD, state)}</div>
        <textarea className="tr-ta" rows={2} value={codeText} onChange={e => setCodeText(e.target.value)} placeholder="복원할 상태 코드" />
        <button style={{ height: 30 }} disabled={busy} onClick={onRestore}>이 코드로 복원</button>
        {free ? <div className="tr-mut">이 화면: 화면 밖 대화의 응답(시간 변화 없음)</div> : null}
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
    {pick ? <div className="tr-prev"><b>{label(pick)}</b> · {dur(pick)}{notes.length ? notes.map((x, i) => <div key={i} className="tr-mut">{trHM(x.t)} 공지 · {x.n.text}{x.n.place ? ' (' + x.n.place + ')' : ''} — 지나감(멈추지 않음)</div>) : <div className="tr-mut">그 사이 공지 없음</div>}</div> : null}
    <button className="tr-big" disabled={busy || !pick} onClick={() => onSkip(pick, true)} style={pick && Math.floor(pick / D) > Math.floor(now / D) ? { borderColor: '#d07070' } : null}>{!pick ? '시각을 고르세요' : Math.floor(pick / D) > Math.floor(now / D) ? '이미 지난 시각 → 내일 ' + trHM(pick) + '까지 건너뛰기' : trHM(pick) + '까지 건너뛰기'}</button>
  </div>;
}

// ---------- 인물 수첩 · 목격 장면 (글 기록을 쌓지 않고, 정해 둔 메모·장면만 해금) ----------
function trNoteOpen(st, id, u) {
  u = u || {}; const p = st.player;
  if (u.talked) return (p.talked || {})[id] !== undefined;
  if (u.seen) return !!(p.seen || {})[id];
  if (u.fact) return (p.mem || []).some(m => m[0] === u.fact);
  if (u.scene) return (p.scenes || {})[u.scene] !== undefined;
  if (u.flag) return !!st.flags[u.flag];
  return true;
}
// 인물 그림: 대화용 몸 그림이 있으면 윗부분, 없으면 탐색 스프라이트(정면)를 크게.
// 표정 조각 그리기: 표정 모음판(atlas)이 있으면 그 한 장에서 칸을 잘라 보이고(요청 1번), 없으면 낱장 그림.
// 배경 위치는 비율로 계산해 표시 크기와 상관없이 같은 칸이 보인다: p = 칸 위치 / (판 크기 − 칸 크기).
function trFaceImg(P, F, style, onErr) {
  const A = P.atlas;
  if (A && F.i != null) { const c = F.i % A.cols, r = Math.floor(F.i / A.cols);
    return <div style={{ ...style, backgroundImage: `url(${trUrl(A.src)})`, backgroundRepeat: 'no-repeat', backgroundSize: `${A.w / A.tw * 100}% ${A.h / A.th * 100}%`,
      backgroundPosition: `${A.w > A.tw ? c * (A.tw + A.pad) / (A.w - A.tw) * 100 : 0}% ${A.h > A.th ? r * (A.th + A.pad) / (A.h - A.th) * 100 : 0}%` }} />; }
  return <img src={trUrl(F.src)} alt="" onError={onErr} style={style} />;
}
function trPortrait(id, w, h) {
  const c = (TR_A.chars || {})[id], { sp, row } = trSprite(id), df = trNpc(id);
  const P = c && c.poses && c.poses.default;
  if (P && P.src && P.eye) { const k = w * .3 / (P.ed || P.w * .12); // 자세 그림: 눈을 기준으로 얼굴·상반신을 잘라 보인다
    const F = (P.faces || {})[P.def || '기본'], L0 = w / 2 - P.eye[0] * k, T0 = h * .36 - P.eye[1] * k;   // 빈 얼굴 방식이면 기본 표정 조각을 덮는다
    return <div style={{ width: w, height: h, overflow: 'hidden', position: 'relative', background: '#e9dcc0' }}><img src={trUrl(P.src)} alt="" style={{ position: 'absolute', left: L0, top: T0, width: P.w * k, height: P.h * k, maxWidth: 'none' }} />
      {F ? trFaceImg(P, F, { position: 'absolute', left: L0 + F.x * k, top: T0 + F.y * k, width: F.w * k, height: F.h * k, maxWidth: 'none' }) : null}</div>; }
  if (c && c.src) return <div style={{ width: w, height: h, overflow: 'hidden', position: 'relative', background: '#e9dcc0' }}><img src={trUrl(c.src)} alt="" style={{ position: 'absolute', left: '50%', top: 0, width: w * 1.6, transform: 'translateX(-50%)' }} /></div>;
  if (sp && row >= 0) { const k = Math.max(1, Math.floor(Math.min(w / sp.cw, h / sp.ch))), col = (sp.dirs && sp.dirs.down) ? sp.dirs.down.idle : 0;
    return <div style={{ width: w, height: h, display: 'grid', placeItems: 'center', background: '#e9dcc0' }}><div className="tr-px" style={{ width: sp.cw * k, height: sp.ch * k, backgroundImage: `url(${trUrl(sp.src)})`, backgroundSize: `${sp.w * k}px ${sp.h * k}px`, backgroundPosition: `${-col * sp.cw * k}px ${-row * sp.ch * k}px` }} /></div>; }
  return <div style={{ width: w, height: h, display: 'grid', placeItems: 'center', background: df.color, fontSize: 28, fontWeight: 700, color: '#14212c' }}>{df.symbol}</div>;
}
function trNotebook(st, pick, setPick, onRel) {
  const met = n => !!(st.player.seen || {})[n.id] || (st.player.talked || {})[n.id] !== undefined;
  if (pick && pick.note) {
    const n = TN_WORLD.npcs.find(x => x.id === pick.note), known = met(n);
    return <div className="tr-nb-detail">
      <button className="tr-back" onClick={() => setPick(null)}>‹ 수첩</button>
      <div style={{ display: 'flex', gap: 8 }}><div style={{ filter: known ? 'none' : 'brightness(0) opacity(.55)' }}>{trPortrait(n.id, 120, 170)}</div>
        <div className="tr-slip" style={{ flex: 1 }}><b style={{ color: '#8a3b2b' }}>{known ? trNpc(n.id).name : '???'}</b><div>{known ? n.profile : '아직 만나지 못했다'}</div>{known ? trRelBars(st, n.id, onRel) : null}</div></div>
      <div className="tr-slips">{(n.notes || []).map((x, i) => trNoteOpen(st, n.id, x.unlock) ? <div key={i} className="tr-slip">· {x.text}</div> : <div key={i} className="tr-slip lock"><b>? ? ?</b></div>)}</div>
    </div>;
  }
  return <div className="tr-cards">{TR_PERS.length && st.player.look && !trRelHidden(st) ? <div className="tr-me"><b>{st.player.look.name} · 성향</b>{trPersBars(st)}</div> : null}{TN_WORLD.npcs.map(n => { const open = (n.notes || []).filter(x => trNoteOpen(st, n.id, x.unlock)).length, known = met(n);
    return <button key={n.id} className="tr-card2" onClick={() => setPick({ note: n.id })}><div style={{ filter: known ? 'none' : 'brightness(0) opacity(.55)' }}>{trPortrait(n.id, 70, 92)}</div>
      <div style={{ flex: 1, minWidth: 0 }}><b>{known ? trNpc(n.id).name : '???'}</b><div className="tr-mut2">{known ? n.profile : '아직 만나지 못했다'}</div><div className="tr-mut2">메모 {open} / {(n.notes || []).length}</div>{known ? trRelBars(st, n.id) : null}</div></button>; })}</div>;
}
function trScenes(st, pick, setPick) {
  const got = st.player.scenes || {}, list = TN_WORLD.scenes || [];
  const who = sc => sc.npc ? [sc.npc] : Object.keys(((TN_WORLD.facts || []).find(f => f.id === sc.fact) || {}).self || {});
  const img = sc => sc.img || (TR_A.scenes || {})[sc.id], art = (sc, w, h) => img(sc) ? <img src={trUrl(img(sc))} alt="" style={{ width: w, height: h, objectFit: 'cover' }} /> :
    <div style={{ width: w, height: h, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 2, background: 'linear-gradient(#3b4a5e,#1c2533)' }}>{who(sc).map(id => <div key={id}>{trPortrait(id, Math.round(w / 2.6), Math.round(h * .8))}</div>)}</div>;
  if (pick && pick.scene) { const sc = list.find(x => x.id === pick.scene), t = got[sc.id];
    return <div className="tr-nb-detail"><button className="tr-back" onClick={() => setPick(null)}>‹ 목격</button>{art(sc, 336, 190)}
      <div className="tr-slip"><b>{sc.title}</b><div>{sc.caption}</div><div className="tr-mut2">{Math.floor(t / 86400) + 1}일 {trHM(t)}에 봤다</div></div></div>; }
  return <div><div className="tr-mut" style={{ margin: '2px 0 6px' }}>직접 본 장면만 남는다 · {Object.keys(got).length} / {list.length}</div>
    <div className="tr-grid2">{list.map(sc => got[sc.id] !== undefined ? <button key={sc.id} className="tr-scene" onClick={() => setPick({ scene: sc.id })}>{art(sc, 164, 96)}<span>{sc.title}</span></button>
      : <div key={sc.id} className="tr-scene lock"><b>? ? ?</b></div>)}</div></div>;
}
