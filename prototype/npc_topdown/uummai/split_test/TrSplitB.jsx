// 장별 분리 시험 B (12-06) — UUMMAI에 컴포넌트로 등록: 이름 TrSplitB (2장 역할)
// import·fetch·브라우저 저장소 없음. useState/sendMessage는 호스트 제공(본편 Troemerei와 같은 조건).
// AI 출력 형식: <TrSplitB s='상태코드' d='한 줄' />  — 상태코드가 1장(ch=1)이면 AI는 <TrSplitA …/>를 대신 출력해야 한다.
// A와 일부러 같은 이름의 함수·상수(TS_KEY·tsSum·tsPack·tsUnpack·TS_WHO)를 쓴다 — 등록·표시가 되고 이름표가 B로 보이면 충돌 없음.
const TS_KEY = 'TRMT';
function tsSum(str) { let h = 7; for (const ch of str) h = (h * 31 + ch.codePointAt(0)) % 46649; return h.toString(36).padStart(3, '0'); }
function tsPack(st) { const body = 'ch' + st.ch + '.n' + st.n + '.v' + st.v; return body + '.' + tsSum(body); }
function tsUnpack(code) {
  const m = /^ch(\d)\.n(\d+)\.v(\d+)\.([0-9a-z]{3})$/.exec(String(code || '').trim());
  if (!m) return { ok: !code, why: code ? '형식이 다름' : '', st: { ch: 2, n: 0, v: 0 } };
  const body = 'ch' + m[1] + '.n' + m[2] + '.v' + m[3];
  return { ok: tsSum(body) === m[4], why: tsSum(body) === m[4] ? '' : '검사값이 다름(코드가 바뀜)', st: { ch: +m[1], n: +m[2], v: +m[3] } };
}
const TS_WHO = 'B';

function TrSplitB({ s = '', d = '' }) {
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
  const box = { fontFamily: 'system-ui, sans-serif', border: '2px solid #b04a4a', borderRadius: 10, padding: 12, background: '#fbf0ef', color: '#40201d', maxWidth: 360 };
  const btn = { margin: '6px 6px 0 0', padding: '6px 10px', borderRadius: 6, border: '1px solid #b04a4a', background: '#fff', cursor: 'pointer' };
  return <div style={box}>
    <div style={{ fontWeight: 700 }}>장별 분리 시험 · 2장 화면 (TrSplitB · 이름표 {TS_WHO})</div>
    <div style={{ fontSize: 13, marginTop: 4 }}>받은 상태 코드: <code>{s || '(없음)'}</code> {s ? (got.ok ? '✔ 정상' : '✘ ' + got.why) : '✘ 2장은 1장에서 넘어온 코드가 있어야 함'}</div>
    <div style={{ fontSize: 13 }}>장 {st.ch} · 누른 횟수 {st.n} · 오간 횟수 {st.v}{st.ch !== 2 ? ' — ✘ 1장 코드인데 2장 화면이 떴음(AI가 태그를 잘못 고름)' : ''}</div>
    {d ? <div style={{ marginTop: 6, fontSize: 13, color: '#433' }}>AI 한 줄: {d}</div> : null}
    <div>
      <button style={btn} onClick={() => send({ ...st, n: st.n + 1 }, '2장에서 버튼을 눌렀다')}>+1 누르기(2장에 머묾)</button>
      <button style={btn} onClick={() => send({ ...st, ch: 1, v: st.v + 1 }, '1장으로 돌아간다')}>◀ 1장으로 돌아가기</button>
    </div>
    {sent ? <div style={{ fontSize: 12, marginTop: 6, color: '#555' }}>보낸 메시지: {sent}</div> : null}
  </div>;
}
