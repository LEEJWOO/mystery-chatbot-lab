// 장별 분리 시험 A (12-06) — UUMMAI에 컴포넌트로 등록: 이름 TrSplitA (1장 역할)
// import·fetch·브라우저 저장소 없음. useState/sendMessage는 호스트 제공(본편 Troemerei와 같은 조건).
// AI 출력 형식: <TrSplitA s='상태코드' d='한 줄' />  — 상태코드가 2장(ch=2)이면 AI는 <TrSplitB …/>를 대신 출력해야 한다.
// 확인하려는 것: ① 컴포넌트 두 개를 같이 등록할 수 있는가 ② AI가 상태에 맞는 태그로 바꿔 내는가 ③ 상태 코드가 다른 컴포넌트로 그대로 넘어가는가
//               ④ 두 컴포넌트가 같은 이름의 함수·상수(tsPack 등)를 써도 충돌하지 않는가(본편을 장별로 나누면 공통 코드가 겹친다)
const TS_KEY = 'TRMT';   // 시험 메시지 머리말(본편 TRM1과 섞이지 않게)
function tsSum(str) { let h = 7; for (const ch of str) h = (h * 31 + ch.codePointAt(0)) % 46649; return h.toString(36).padStart(3, '0'); }
function tsPack(st) { const body = 'ch' + st.ch + '.n' + st.n + '.v' + st.v; return body + '.' + tsSum(body); }
function tsUnpack(code) {
  const m = /^ch(\d)\.n(\d+)\.v(\d+)\.([0-9a-z]{3})$/.exec(String(code || '').trim());
  if (!m) return { ok: !code, why: code ? '형식이 다름' : '', st: { ch: 1, n: 0, v: 0 } };
  const body = 'ch' + m[1] + '.n' + m[2] + '.v' + m[3];
  return { ok: tsSum(body) === m[4], why: tsSum(body) === m[4] ? '' : '검사값이 다름(코드가 바뀜)', st: { ch: +m[1], n: +m[2], v: +m[3] } };
}
const TS_WHO = 'A';   // 같은 이름 상수를 B도 가진다 — 화면에 보이는 값이 각자 자기 것이면 충돌 없음

function TrSplitA({ s = '', d = '' }) {
  const got = tsUnpack(s);
  const st = got.st;   // 받은 s로만 그린다(지역 상태로 값을 바꾸지 않음)
  const [sent, setSent] = useState('');
  function send(next, note) {
    const code = tsPack(next);
    const msg = TS_KEY + ' ch=' + next.ch + ' s=' + code + ' | ' + note;
    if (typeof sendMessage !== 'function') { setSent('(전송 함수 없음) 이 문장을 보내 주세요: ' + msg); return; }
    // 12-06 고침: 보낸 뒤 이 상자의 값은 바꾸지 않는다(예전 상자가 스스로 「장 불일치」 경고를 띄우던 문제 — 값은 늘 받은 s로만 그린다)
    try { sendMessage(msg); setSent(msg); } catch (e) { setSent('전송 실패: ' + (e && e.message)); }
  }
  const box = { fontFamily: 'system-ui, sans-serif', border: '2px solid #4a78c8', borderRadius: 10, padding: 12, background: '#eef3fb', color: '#1d2a40', maxWidth: 360 };
  const btn = { margin: '6px 6px 0 0', padding: '6px 10px', borderRadius: 6, border: '1px solid #4a78c8', background: '#fff', cursor: 'pointer' };
  return <div style={box}>
    <div style={{ fontWeight: 700 }}>장별 분리 시험 · 1장 화면 (TrSplitA · 이름표 {TS_WHO})</div>
    <div style={{ fontSize: 13, marginTop: 4 }}>받은 상태 코드: <code>{s || '(없음 — 첫 화면)'}</code> {s ? (got.ok ? '✔ 정상' : '✘ ' + got.why) : ''}</div>
    <div style={{ fontSize: 13 }}>장 {st.ch} · 누른 횟수 {st.n} · 오간 횟수 {st.v}{st.ch !== 1 ? ' — ✘ 2장 코드인데 1장 화면이 떴음(AI가 태그를 잘못 고름)' : ''}</div>
    {d ? <div style={{ marginTop: 6, fontSize: 13, color: '#334' }}>AI 한 줄: {d}</div> : null}
    <div>
      <button style={btn} onClick={() => send({ ...st, n: st.n + 1 }, '1장에서 버튼을 눌렀다')}>+1 누르기(1장에 머묾)</button>
      <button style={btn} onClick={() => send({ ...st, ch: 2, v: st.v + 1 }, '2장으로 넘어간다')}>2장으로 넘기기 ▶</button>
    </div>
    {sent ? <div style={{ fontSize: 12, marginTop: 6, color: '#555' }}>보낸 메시지: {sent}</div> : null}
  </div>;
}
