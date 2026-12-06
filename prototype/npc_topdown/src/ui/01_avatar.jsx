//@조각 01_avatar — 모듈 도우미 — 플레이어 외형(AV·체크인 문진 TR_CK_Q·도트·파츠 초상·반론 컷인), 탐색 인물 도트 trCharSprite (원래 component.jsx 78~217줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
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
// 맞춤 보행 도트(12-06 GPT 1단계 — TR_A.customPx: tools/avatar_custom/pack_custom_px.py): 칸 36×54, 12칸(아래·왼쪽·오른쪽·위 × [걷기1, 정지, 걷기2]).
// col은 옛 걷기 도트 번호(TR_A.avatar.dirs: 방향마다 정지 1 + 걷기 4)라, 같은 방향·같은 걸음의 새 칸으로 바꾼다. 없는 부품은 있는 것(첫 줄)으로 대신.
function trCustomPx(L, col, style) {
  const X = TR_A.customPx, O = TR_A.avatar; if (!X) return null;
  let dir = 'down', st = 'idle', wi = 0;
  if (O) for (const d in O.dirs) { const q = O.dirs[d]; if (q.idle === col) { dir = d; st = 'idle'; } const w = q.walk.indexOf(col); if (w >= 0) { dir = d; st = 'walk'; wi = w; } }
  const f = X.dirs[dir] + (st === 'idle' ? X.idle : X.seq[wi % X.seq.length]);
  const pick = (pre, n, suf) => { for (const k of [pre + n + suf, ...Object.keys(X.rows).filter(k => k.startsWith(pre) && k.endsWith(suf))]) if (k in X.rows) return k; return null; };
  const url = trUrl(X.src), lay = (k, h) => k == null ? null : <div key={k} style={{ position: 'absolute', left: 0, top: 0, width: X.cw, height: h || X.ch, backgroundImage: `url(${url})`, backgroundSize: `${X.w}px ${X.h}px`, backgroundPosition: `${-f * X.cw}px ${-X.rows[k] * X.ch}px`, imageRendering: 'pixelated' }} />;
  if (X.v === 2) {   // 2판(12-06 Codex 납품, tools/avatar_custom/pack_custom_px2.py): 얼굴 공용(눈동자 색마다 head_e줄), 의상 낱벌(없으면 O01), 앞머리 bob/swept, 뒷머리 short/long = 뒤·옆 두 층. 목 숨김 없음(움직임이 그림에 들어 있음).
    const c = avIx(L.hc, 6), fk = 'f' + (X.fmap[L.hf | 0] || 'b') + '_' + c, bt = X.bmap[L.hb | 0] || 's';
    const ok = 'o' + (L.of | 0), head = lay(('head_e' + avIx(L.ec, 7)) in X.rows ? 'head_e' + avIx(L.ec, 7) : 'head'), cloth = lay(ok in X.rows ? ok : 'outfit'), rear = lay('r' + bt + '_' + c), sides = lay('s' + bt + '_' + c), front = lay(fk);
    return <div style={{ position: 'absolute', width: X.cw, height: X.ch, ...style }}>{dir === 'up' ? <>{head}{cloth}{rear}{sides}{front}</> : <>{rear}{head}{cloth}{sides}{front}</>}</div>;
  }
  const hc = avIx(L.hc, 6), kb = L.hb > 0 ? pick('b', L.hb | 0, '_' + hc) : null, kf = pick('f', L.hf | 0, '_' + hc), ko = pick('o', L.of | 0, '');
  const kbody = ('body_e' + avIx(L.ec, 7)) in X.rows ? 'body_e' + avIx(L.ec, 7) : 'body';   // 눈동자 색마다 칠해 둔 몸 줄(회색은 body)
  const body = lay(kbody, ko ? X.neck[f] : 0), cloth = lay(ko), back = lay(kb), front = lay(kf);   // 의상을 입으면 몸은 목 아래를 잘라 낸다
  return <div style={{ position: 'absolute', width: X.cw, height: X.ch, ...style }}>{dir === 'up' ? <>{body}{cloth}{back}{front}</> : <>{back}{body}{cloth}{front}</>}</div>;
}
function trAvatarPx(L, col, style) {
  if (TR_A.customPx && avCustom(L)) return trCustomPx(L, col, style);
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
    {/* 맞춤 초상 머리(12-05): 맨 아래를 거의 검정으로 — 윤곽선이 NPC처럼 검게 남는다(옛 파츠용 trt-h는 그대로) */}
    {f('trt-hk' + L.hc, ['#0f0d0f', avShade(hc, .45), avShade(hc, .72), hc, avMix(hc, '#ffffff', lt ? .6 : .45)])}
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
// ---------- 맞춤 초상(12-06 여성 확정본 — TR_A.custom: tools/avatar_custom/pack_custom2.py) ----------
// 원본 1024 캔버스(여성 NPC와 같음). 층: 뒷머리 → 몸(옷 입은 몸 — 목 아래는 의상이 덮음) → 코·입 → 눈 → 눈썹 → 의상 → 앞머리.
// 머리·눈썹은 고른 머리색의 모음판(C.hair[hc])에 이미 칠해져 있다(분홍 원본 → NPC 머리 색 곡선). 눈동자 색도 미리 칠한 조각.
// 의상은 칠한 범위 안 그림 전체(옷 + 다시 그린 팔·다리)라, 바탕 몸은 목 아래를 미리 지운 「body」를 쓴다.
// 재판 무대에서는 NPC와 같은 방식(캔버스 × TR_U × s, 바닥선 + y)으로 세운다 — s·y는 여성 NPC 눈 사이·눈 높이에 맞춘 값(12-05).
const TR_CUSTOM_DISP = { s: 1.04, y: 180 };
const TR_CUSTOM_PORT = { s: 0.5, x: 272, y: 0 };   // 240×280 초상 칸에 넣을 때: 캔버스 배율·잘라 낼 원점
const avCustom = L => !!(TR_A.custom && L);   // 12-06: 성별 선택을 숨기고 맞춤 초상(여성)만 쓴다
const avIx = (v, n) => Math.min(Math.max(v | 0, 0), n - 1);
function trCustomParts(L, k) {   // k = 캔버스 1px의 화면 크기. 돌려주는 층의 좌표는 캔버스 원점 기준
  const C = TR_A.custom, r = C.res || 1, lb = C.labels, H = C.hair[avIx(L.hc, C.hair.length)];
  const lay = (S, key) => { const m = S.map[key]; if (!m) return null; const z = k / r;
    return <div key={key} style={{ position: 'absolute', left: m[4] * k, top: m[5] * k, width: m[2] * z, height: m[3] * z, backgroundImage: `url(${trUrl(S.src)})`, backgroundSize: `${S.w * z}px ${S.h * z}px`, backgroundPosition: `${-m[0] * z}px ${-m[1] * z}px` }} />; };
  const hf = avIx(L.hf, lb.hf.length), hb = avIx(L.hb, lb.hb.length), ey = avIx(L.eye, lb.eye.length), ec = avIx(L.ec, lb.ec.length), of = avIx(L.of, lb.of.length);
  return <>{hb > 0 ? lay(H, 'b' + hb) : null}{lay(C.shared, 'body')}{lay(C.shared, 'nm')}{lay(C.shared, 'e' + ey + '_' + ec)}{lay(H, 'w')}{lay(C.shared, 'o' + of)}{lay(H, 'f' + hf)}</>;
}
function trCustomImg(L, scale, style) {   // 240×280 초상 좌표에 맞춘 입식 초상(체크인·속보)
  const P = TR_CUSTOM_PORT;
  return <div style={{ position: 'absolute', width: 240, height: 280, overflow: 'hidden', transform: `scale(${scale})`, transformOrigin: '0 0', ...style }}>   {/* style.height로 아래를 더 보이게 할 수 있음(체크인) */}
    <div style={{ position: 'absolute', left: -P.x * P.s, top: -P.y * P.s }}>{trCustomParts(L, P.s)}</div></div>;
}
// 반론 컷인(맞춤 초상, 12-06): 예전 파츠 컷인과 같은 틀(409×238, 사선 칸)에 맞춤 초상의 얼굴·윗몸을 넣는다.
// 바탕색은 반론 자세(성향 감정↔이성 × 대담↔신중)에 따라 주황·노랑·초록·파랑(12-06 사용자 안). 두 축 모두 첫 단계(10) 미만이면 기본(어두운 붉은 빛).
const TR_OBJ_COL = { ob: '#e8742a', oc: '#e2b838', rb: '#3fa66a', rc: '#3a78c8', n: '#8a3a44' };   // o/r = 감정/이성, b/c = 대담/신중
function trObjStance(st) {
  const P = (st && st.player && st.player.pers) || {}, t = ((TN_WORLD.pers || {}).tiers || [10])[0], e = P.e || 0, b = P.b || 0;
  if (Math.abs(e) < t && Math.abs(b) < t) return 'n';
  return (e >= 0 ? 'o' : 'r') + (b >= 0 ? 'b' : 'c');   // 성향 값은 왼쪽(감정·대담)이 +
}
function trCustomCutin(L, stance, style) {
  const c = TR_OBJ_COL[stance] || TR_OBJ_COL.n, k = 0.4;
  return <div style={{ position: 'absolute', width: 409, height: 238, ...style }}>
    <div style={{ position: 'absolute', inset: 0, clipPath: 'polygon(402px 31px,405px 31px,405px 186px,36px 186px)', background: `repeating-linear-gradient(100deg, transparent 0 14px, rgba(255,255,255,.08) 14px 16px), linear-gradient(100deg, #06050a 22%, ${c} 78%)` }}>
      <div style={{ position: 'absolute', left: 250 - 512 * k, top: 110 - 230 * k }}>{trCustomParts(L, k)}</div></div></div>;
}
function trCustomActor(L) {   // 재판 무대: NPC와 같은 배율·바닥선
  const C = TR_A.custom, u = TR_U * TR_CUSTOM_DISP.s, [CW, CH] = C.canvas || [1024, 1024];
  return <div style={{ position: 'absolute', left: (TR_W - CW * u) / 2, top: TR_FLOOR + TR_CUSTOM_DISP.y * u - CH * u, width: CW * u, height: CH * u }}>{trCustomParts(L, u)}</div>;
}
// 입식 초상: 240×280 좌표의 파츠를 scale 배로. 파츠가 없으면 임시 벡터.
function trAvatarImg(L, scale, style) {
  if (avCustom(L)) return trCustomImg(L, scale, style);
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

