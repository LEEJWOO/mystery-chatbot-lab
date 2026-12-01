//@조각 00_names_faces — 모듈 도우미 — 이름·조사·장소·기억 코드·전지, 그림 고르기(표정 TR_FACES·대체 TR_FB·유의어·자세 자동) (원래 component.jsx 1~77줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
// 360×540(2:3) 기준 화면. 폭이 다르면 비율을 유지한 채 통째로 확대·축소한다.
const TR_W = 360, TR_H = 540, TR_CELL = 36;
const TR_IMP = { idle: '한가해 보인다', moving: '어딘가 바빠 보인다', busy: '무언가에 집중하고 있다', paused: '이야기를 들어 주고 있다', accompany: '곁에서 함께 걷고 있다' };
const TR_BG = ['#25344a', '#2d3a30', '#283a4a', '#2c3550'];
// 화면 이름: 가명(alias)이 있으면 그 플래그가 켜지기 전까지 가명으로 보인다. TR_FLAGS는 그릴 때마다 상태의 플래그로 갱신.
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
const TR_FB = { 진지: '기본', 멍함: '놀람', 폭소: '웃음', '수줍은 미소': '부끄러움', 의기양양: '미소', 장난: '웃음', 냉소: '하라구로',
  안도: '미소', 감동: '미소', 노려봄: '의심', 짜증: '불만', 질림: '불만', 혐오: '불만', 충격: '놀람', 당황: '곤란', '눈물 참기': '슬픔', 오열: '슬픔',
  고통: '곤란', 공포: '패닉', 절망: '슬픔', 붕괴: '패닉', 결의: '기본', 피곤: '곤란' };
// 상태 얼굴(12-01 사용자): 눈 감음은 감정이 아니라 상태 — AI가 고르는 감정 목록에서 빼고, 대본이 「표정+눈 감음」으로만 지정한다.
// 그 인물에게 그 그림이 없으면 + 앞의 표정으로 보인다(trPick). AI가 '눈 감음'이라고 쓰면 기본 표정.
const TR_FACE_STATES = ['기본+눈 감음'];
const TR_FACES_ALL = [...TR_FACES, ...Object.keys(TR_FB), ...TR_FACE_STATES];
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
  const ps = trPoses(c), e0 = trFaceWord(expr), f0 = e0.includes('+') && !Object.values(ps).some(P => trHasFace(P, e0)) ? trFaceWord(e0.split('+')[0]) : e0, f = TR_FB[f0] && Object.values(ps).some(P => trHasFace(P, f0)) ? f0 : (TR_FB[f0] || f0), want = pose && ps[pose] ? pose : (TR_AUTO_POSE[f] && ps[TR_AUTO_POSE[f]] && trHasFace(ps[TR_AUTO_POSE[f]], f) ? TR_AUTO_POSE[f] : 'default');
  const k = trHasFace(ps[want], f) ? want : (ps.default ? 'default' : want);
  const P = ps[k] || ps.default; return { pose: k, P, face: trHasFace(P, f) ? f : (P && P.def) || '기본' };
}
function trFace(c, expr) { return trPick(c, expr, '').face; }

const TR_STEP_MS = 180, TR_FRAME_MS = 90;
// 탐색 화면 인물: 스프라이트 묶음에서 방향(하·상·좌·우)과 걷기 단계에 맞는 칸을 고른다.
// 칸 번호는 주소 표의 sprites.dirs = {down:{idle, walk:[…]}, …}를 따른다(걷기 장수 자유). 우가 없으면 좌를 뒤집는다.
