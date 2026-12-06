// 장 전환 시험용 화면 (12-07) — UUMMAI 컴포넌트 이름 TrBridge. **2장 본편이 아니다**(2장은 아직 없음) — 1장 본편(Troemerei)을 그대로 둔 채,
// 「다른 장 컴포넌트로 넘어갔다 돌아오기」를 시험하려고 만든 별도 화면이다. 1장 상태 코드(s)를 풀지 않고 그대로 보관했다가 1장으로 돌려준다.
// import·fetch·브라우저 저장소 없음. useState/sendMessage는 호스트 제공. AI 출력: <TrBridge s='상태코드' d='서술' />
function tbSum(str) { let h = 5381; for (const ch of String(str)) h = (h * 33 + ch.codePointAt(0)) % 1000003; return h.toString(36); }
function TrBridge({ s = '', d = '' }) {
  const [sent, setSent] = useState('');
  const [txt, setTxt] = useState('');
  const code = String(s || '').trim();
  function back() {
    // 1장 본편이 받는 TRM1 형식(P 자유 행동)으로 돌려보낸다 — 상태 코드는 받은 그대로(관계·기억·시각·전지·위치가 그대로 이어짐)
    const msg = 'TRM1 P | 장 전환 시험에서 돌아옴\n' + (txt.trim() ? txt.trim() + '\n' : '') + '(장 전환 시험) 1장 화면으로 돌아간다.\ns=' + code;
    if (typeof sendMessage !== 'function') { setSent('(전송 함수 없음) 이 문장을 보내 주세요: ' + msg); return; }
    try { sendMessage(msg); setSent('1장으로 돌려보냈습니다'); } catch (e) { setSent('전송 실패: ' + (e && e.message)); }
  }
  const box = { fontFamily: 'system-ui, sans-serif', border: '2px solid #7a5a2a', borderRadius: 12, padding: 12, background: '#f3ead8', color: '#2d2418', maxWidth: 380, fontSize: 13 };
  return <div style={box}>
    <div style={{ fontWeight: 700, fontSize: 14 }}>장 전환 시험 화면 (TrBridge)</div>
    <div style={{ fontSize: 12, color: '#7a6a50' }}>2장 본편이 아닙니다 — 1장 상태를 보관했다가 돌려주는 시험용 화면입니다.</div>
    <div style={{ marginTop: 6 }}>보관한 1장 상태 코드: {code ? <><code>{code.slice(0, 10)}…{code.slice(-6)}</code> · {code.length}자 · 검사 {tbSum(code)}</> : <b style={{ color: '#a33' }}>없음 — 1장에서 넘어온 코드가 있어야 함</b>}</div>
    {d ? <div style={{ marginTop: 8, whiteSpace: 'pre-wrap', color: '#3a2e1e' }}>{d.split('|').join('\n')}</div> : null}
    <textarea value={txt} onChange={e => setTxt(e.target.value)} rows={2} placeholder="(선택) 돌아가며 할 말·행동" style={{ width: '100%', boxSizing: 'border-box', marginTop: 8, borderRadius: 8, border: '1px solid #b8a27a', padding: 6, fontSize: 12 }} />
    <button disabled={!code} onClick={back} style={{ marginTop: 6, padding: '7px 12px', borderRadius: 8, border: '1px solid #7a5a2a', background: '#fff8e8', cursor: 'pointer' }}>◀ 1장 화면으로 돌아가기</button>
    <div style={{ fontSize: 11, color: '#7a6a50', marginTop: 6 }}>이 화면에 있는 동안 UUMMAI 입력창으로 자유롭게 대화해도 됩니다(응답은 이 화면으로 옴). 검사값은 1장으로 돌아간 뒤 같은 코드가 쓰였는지 맞춰 볼 때 씁니다.</div>
    {sent ? <div style={{ fontSize: 12, marginTop: 6, color: '#555' }}>{sent}</div> : null}
  </div>;
}
