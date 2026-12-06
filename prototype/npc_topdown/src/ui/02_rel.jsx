//@조각 02_rel — 모듈 도우미 — 관계·성향 표시(막대·분기 색 trCondTag·디버그 칩), 디버그 대화 trDebugTalk·직접 재생 trDebugPlay, 비켜 달라는 말, 실루엣 (원래 component.jsx 218~287줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
// ---------- 관계 ----------
const TR_REL = (TN_WORLD.rel || {}).scales || [];
// 플레이어 성향(인격) 4축. 왼쪽 극 = +, 오른쪽 극 = −. 단계 −2~+2(크게 오른쪽 ~ 크게 왼쪽).
const TR_PERS = (TN_WORLD.pers || {}).axes || [];
let TR_DBGCOL = false; // 시험용: 관계·성향 때문에 바뀐 대사를 색으로 표시(설정 → 디버그)
const trPersWord = (a, lv) => lv === 0 ? '치우치지 않음' : (Math.abs(lv) > 1 ? '크게 ' : '') + (lv > 0 ? a.l : a.r) + ' 쪽';   // AI 「나」 줄용(바꾸지 않음)
// 화면 표시용 두 글자(12-02): 중립 / 약간 = 극 이름 / 많이 = ll·rr(격정·냉철 등)
const trPersShort = (a, lv) => lv === 0 ? '중립' : lv >= 2 ? (a.ll || a.l) : lv > 0 ? a.l : lv <= -2 ? (a.rr || a.r) : a.r;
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
      <em>{trPersShort(a, lv)}</em>{onPers ? <span className="tr-persbtn"><button onClick={() => onPers(a.id, 10)}>◀</button><button onClick={() => onPers(a.id, -10)}>▶</button></span> : null}</div>; });
}
function trRelBars(st, id, onRel) {
  if (!onRel && trRelHidden(st)) return null;
  // 12-07 사용자: 단계 칸·이름 옆에 실제 값(0~100)도 보인다 — 한 단계 안의 작은 변화(r=t-1 등)를 수첩에서 확인할 수 있게. 진엔딩 숨김(trRelHidden)은 그대로.
  return TR_REL.map(sc => { const lv = TroemereiNPC.relLevel(TN_WORLD, st, id, sc.id); if (!lv) return null;
    const v = ((((st.player || {}).rel || {})[id] || {})[sc.id]);
    return <div key={sc.id} className="tr-relrow"><span>{sc.name}</span><span className="tr-relpips">{sc.levels.map((_, i) => <i key={i} className={i < lv ? 'on ' + sc.id : ''} />)}</span><em>{sc.levels[lv - 1]}</em>{typeof v === 'number' ? <b className="tr-relnum">{Math.round(v)}</b> : null}
      {onRel ? <><button onClick={() => onRel(id, sc.id, -10)}>－</button><button onClick={() => onRel(id, sc.id, 10)}>＋</button></> : null}</div>; });
}
// 디버그: 대화 화면에서 돈 들이지 않고 확인하는 고정 대사(관계 반영 인사 + 표정·움직임·글자 연출)
function trDebugTalk(st, id) {
  // 세계 데이터 debugTalk = {greet, tests, npcs:{인물 id: {greet, tests}}} — 인물별 값이 있으면 그것을 쓰고 시험 대사는 공통+인물별
  // 돌려주는 값: {greet: 관계 인사 버튼, faces: 표정 전부 버튼, tests: 시험 대사 버튼들} (2026-11-29 화면 배치 개편)
  const D0 = TN_WORLD.debugTalk || {}, P = (D0.npcs || {})[id] || {}, D = { greet: P.greet || D0.greet, tests: [...(D0.tests || []), ...(P.tests || [])] }, name = trNpc(id).name, mk = (x, extra) => ({ speaker: name, expression: x.face || '', pose: x.pose || '', fx: x.fx || '', text: x.text, narration: false, ...extra });
  const g = D.greet ? (D.greet.alt || []).find(a => trCond(st, a.if, id)) || D.greet : null;
  const rel = trRelLine(st, id);
  // 표정 전부: 그 인물 기본 자세에 실제로 그려진 표정 칸을 차례로(없으면 공통 표정 이름표)
  const ch = (TR_A.chars || {})[id], fk = ch && ch.poses && ch.poses.default && ch.poses.default.faces ? Object.keys(ch.poses.default.faces) : TR_FACES;
  return {
    greet: g ? { label: '관계 인사', lines: [{ speaker: '', expression: '', fx: '', text: '(시험) ' + name + ' → 나: ' + (rel || '관계 없음'), narration: true }, mk(g)] } : null,
    faces: { label: '표정 전부 (' + fk.length + ')', lines: fk.map((f, i) => mk({ face: f, text: '(시험) 표정 ' + (i + 1) + '/' + fk.length + ' · ' + f })) },
    tests: (D.tests || []).map(t => ({ label: t.label, lines: [mk(t)] })),
  };
}
// 디버그 직접 재생(2026-11-29): 입력한 대사·태그를 AI 호출 없이 화면에 띄운다. 상태는 바꾸지 않는다.
//  - <Troemerei … d='…' /> 태그를 붙여 넣으면 AI 응답과 똑같이 d를 해석(그 밖의 속성 s·t·e·r 등은 적용하지 않고 이름만 알림)
//  - 태그 없이 쓰면 | 로 줄을 나누고, 이름 없는 줄은 대화 상대가 한 말로 본다. "(놀람·흔들림) 대사"처럼 괄호로 표정만 줄 수도 있다. *로 시작하면 서술.
function trDebugPlay(raw, id) {
  const name = trNpc(id).name; let src = String(raw || '').trim();
  const m = /<Troemerei\b([^>]*?)\/?>/i.exec(src);
  if (m) { const at = {}; m[1].replace(/(\w+)\s*=\s*(['"])([\s\S]*?)\2/g, (_, k, q, v) => { at[k] = v; return ''; });
    return { lines: TroemereiTalk.parse(at.d || ''), skipped: Object.keys(at).filter(k => k !== 'd') }; }
  src = src.split('|').map(x => x.trim()).filter(Boolean).map(x => x[0] === '*' || /^[^:：*|()]{1,20}(\([^()]{1,20}\))?\s*[:：]/.test(x) ? x
    : x[0] === '(' ? name + x.replace(/^(\([^()]{1,20}\))\s*/, '$1:') : name + ':' + x).join('|');
  return { lines: TroemereiTalk.parse(src), skipped: [] };
}
// 비켜 달라는 대사: 인물 데이터 block[부탁 차례] (없으면 공통 한 줄). 관계에 따라 alt.
function trBlockLines(st, b) {
  const spec = trNpcRaw(b.npc) || {}, name = trNpc(b.npc).name, me = (st.player.look && st.player.look.name) || '손님';
  const gc = b.kind === 'fetch' ? (TN_WORLD.cases || []).find(c => c.gather && c.gather.fetchTask && c.gather.fetchTask.id === b.task) : null, own = gc && (gc.gather.fetchLines || {})[b.npc];
  const set = b.kind === 'fetch' ? (own ? own.map(([t, f]) => [{ text: t, face: f }]) : spec.fetch || [[{ text: '{{user}}, 다들 재판장으로 내려갔어. 같이 가자.', face: '곤란' }]]) : (spec.block || [[{ text: '저기, 거기 잠깐만 비켜 주시겠어요?', face: '곤란' }]]);
  return set[Math.min(b.n, set.length) - 1].map(x => { const L = trLineOf(st, { who: b.npc, ...x }); return { speaker: name, expression: L.face || '', pose: L.pose || '', fx: L.fx || '', text: trUserName(st, L.text), narration: false }; });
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

