// 장별 분리 · 관계·기억 시험 A (12-06) — UUMMAI 컴포넌트 이름 TrMemA (1장 역할, 파란 상자)
// import·fetch·브라우저 저장소 없음. useState/sendMessage는 호스트 제공(본편 Troemerei와 같은 조건).
// AI 출력: <TrMemA s='상태코드' r='관계변화' d='대사' />  — r는 이번 응답에서만(예: r='카이+2'), 없으면 생략.
// 본편 흐름을 작게 옮김: 화면이 s(받은 상태)를 복원 → AI가 붙인 r를 「이번 메시지 번호(q)」에 한 번만 반영 → 버튼으로 다음 메시지를 보낼 때 반영된 s를 보낸다.
//  · 관계는 방향이 있다: 카이→나, 루나→나(나→인물은 기록하지 않음). 값 −9~+9.
//  · 중복 반영 방지: s의 q(메시지 번호)와 a(마지막으로 반영한 번호)가 같으면 r를 다시 반영하지 않는다(같은 메시지를 다시 그리거나 AI가 r를 되풀이해도).
//  · 사건 기억: s의 e = 일어난 사건 표(g 선물·x 말다툼·h 화해), 순서대로. 대화 회상(AI가 기억하는지)은 s와 따로 본다 — 본문 프롬프트에 사건 답을 넣지 않는다.
//  · 화면 지역 상태(누른 횟수 c)는 s에 넣지 않는다 → 컴포넌트가 바뀌거나 새로고침하면 0으로 돌아가는 것이 정상.
const TM_KEY = 'TRMM';
function tmSum(str) { let h = 11; for (const ch of str) h = (h * 33 + ch.codePointAt(0)) % 46649; return h.toString(36).padStart(3, '0'); }
function tmPack(st) { const b = 'c' + st.ch + '.q' + st.q + '.a' + st.a + '.k' + st.k + '.l' + st.l + '.e' + (st.e || '-'); return b + '.' + tmSum(b); }
function tmUnpack(code, defCh) {
  const m = /^c(\d)\.q(\d+)\.a(\d+)\.k(-?\d+)\.l(-?\d+)\.e([gxh-]+)\.([0-9a-z]{3})$/.exec(String(code || '').trim());
  const blank = { ch: defCh, q: 0, a: 0, k: 0, l: 0, e: '' };
  if (!m) return { ok: !code, why: code ? '형식이 다름' : '', st: blank };
  const b = 'c' + m[1] + '.q' + m[2] + '.a' + m[3] + '.k' + m[4] + '.l' + m[5] + '.e' + m[6];
  return { ok: tmSum(b) === m[7], why: tmSum(b) === m[7] ? '' : '검사값이 다름(코드가 바뀜)', st: { ch: +m[1], q: +m[2], a: +m[3], k: +m[4], l: +m[5], e: m[6] === '-' ? '' : m[6] } };
}
// r 반영: 'r=카이+2' 또는 '카이+2,루나-1'. 이번 메시지(q)에 아직 반영 안 했을 때만.
function tmApply(st, r) {
  if (!r) return { st, note: 'r 없음' };
  if (st.a >= st.q) return { st, note: '이미 반영한 메시지라 r 무시(중복 방지)' };
  const n = { ...st, a: st.q }; const done = [];
  for (const part of String(r).split(',')) { const m = /^(카이|루나)\s*([+-]\d)$/.exec(part.trim()); if (!m) continue;
    const key = m[1] === '카이' ? 'k' : 'l'; n[key] = Math.max(-9, Math.min(9, n[key] + +m[2])); done.push(m[1] + m[2]); }
  return { st: n, note: done.length ? '반영: ' + done.join(', ') : 'r를 읽지 못함(' + r + ')' };
}
const TM_EV = { g: '카이에게 선물', x: '루나와 말다툼', h: '루나와 화해' };
const TM_WHO = 'A';

function TrMemA({ s = '', r = '', d = '' }) {
  const got = tmUnpack(s, 1);
  const ap = tmApply(got.st, r);
  const [c, setC] = useState(0);
  const [sent, setSent] = useState('');
  function send(next, note) {
    const st = { ...next, q: next.q + 1 }; const msg = TM_KEY + ' ch=' + st.ch + ' s=' + tmPack(st) + ' | ' + note;
    setC(c + 1);
    if (typeof sendMessage !== 'function') { setSent('(전송 함수 없음) 이 문장을 보내 주세요: ' + msg); return; }
    try { sendMessage(msg); setSent(msg); } catch (e) { setSent('전송 실패: ' + (e && e.message)); }
  }
  const st = ap.st, ev = st.e.split('').map(x => TM_EV[x]).join(' → ') || '(없음)';
  const box = { fontFamily: 'system-ui, sans-serif', border: '2px solid #4a78c8', borderRadius: 10, padding: 12, background: '#eef3fb', color: '#1d2a40', maxWidth: 380, fontSize: 13 };
  const btn = { margin: '6px 6px 0 0', padding: '6px 10px', borderRadius: 6, border: '1px solid #4a78c8', background: '#fff', cursor: 'pointer', fontSize: 13 };
  return <div style={box}>
    <div style={{ fontWeight: 700, fontSize: 14 }}>관계·기억 시험 · 1장 화면 (TrMemA · 이름표 {TM_WHO})</div>
    <div style={{ marginTop: 4 }}>① 받은 s: <code>{s || '(없음 — 첫 화면)'}</code> {s ? (got.ok ? '✔' : '✘ ' + got.why) : ''}{got.st.ch !== 1 && s ? ' ✘ 2장 코드인데 1장 화면' : ''}</div>
    <div>② 이번 r: <code>{r || '(없음)'}</code> → {ap.note}</div>
    <div>③ 반영 뒤 관계: <b>카이→나 {st.k}</b> · <b>루나→나 {st.l}</b> (메시지 {st.q}, 반영 {st.a})</div>
    <div>④ 사건 기록(s): {ev}</div>
    <div>⑤ 화면 지역 상태(누른 횟수, s에 없음): {c}</div>
    {d ? <div style={{ marginTop: 6, color: '#334' }}>AI: {d}</div> : null}
    <div>
      <button style={btn} onClick={() => send({ ...st, e: st.e + 'g' }, '사건=선물 · 카이에게 직접 만든 열쇠고리를 건넨다')}>카이에게 선물</button>
      <button style={btn} onClick={() => send({ ...st, e: st.e + 'x' }, '사건=말다툼 · 루나와 저녁 메뉴로 언성을 높인다')}>루나와 말다툼</button>
      <button style={btn} onClick={() => send(st, '사건=없음 · 그냥 둘러본다')}>둘러보기</button>
      <button style={btn} onClick={() => send({ ...st, ch: 2 }, '2장으로 넘어간다')}>2장으로 ▶</button>
    </div>
    {sent ? <div style={{ fontSize: 12, marginTop: 6, color: '#555' }}>보낸 메시지: {sent}</div> : null}
  </div>;
}
