// UI 고급화 전 시험 (12-06) — UUMMAI 컴포넌트 이름 TrFxTest. 외부 글꼴·뒤 흐림·질감 효과가 UUMMAI 화면에서 되는지 본다.
// import·fetch·브라우저 저장소 없음. useState/useEffect는 호스트 제공(본편 Troemerei와 같은 조건). AI 출력: <TrFxTest /> (속성 없음)
// 칸마다 「자동 판정」(브라우저가 알려 주는 값)과 「눈으로 볼 것」을 함께 보인다. 자동 판정이 ✔여도 화면에서 효과가 안 보이면 「이상」으로 기록.
const FX_IMG = 'https://raw.githubusercontent.com/LEEJWOO/mystery-chatbot-lab/refs/heads/troemerei/prototype-v0.2/assets/pub/';
const FX_FONTS = [
  // F1 Google Fonts 스타일시트(@import) — 무료 글꼴(SIL OFL). 고운바탕 = 명조 제목 후보, 나눔명조 = 본문 명조 후보
  { id: 'F1', name: 'Gowun Batang', css: 'https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap', how: 'Google Fonts 스타일시트(@import)' },
  { id: 'F2', name: 'Nanum Myeongjo', css: 'https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;800&display=swap', how: 'Google Fonts 스타일시트(@import)' },
  // F3 장식 영문 제목 후보(Cinzel, SIL OFL) — 호텔 간판·장 제목 같은 곳
  { id: 'F3', name: 'Cinzel', css: 'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&display=swap', how: 'Google Fonts 스타일시트(@import)' },
];
const FX_CSS = FX_FONTS.map(f => '@import url("' + f.css + '");').join('\n') + `
@keyframes fxShine { 0% { transform: translateX(-120%) skewX(-20deg); } 60%, 100% { transform: translateX(220%) skewX(-20deg); } }
@keyframes fxGlow { 0%, 100% { box-shadow: 0 0 4px #4fd1ff66, inset 0 0 6px #4fd1ff33; } 50% { box-shadow: 0 0 14px #4fd1ffcc, inset 0 0 10px #4fd1ff66; } }
.fx-cell { position: relative; margin: 8px 0; padding: 10px; border-radius: 8px; background: #f6f1e6; border: 1px solid #c9b48a; font-size: 13px; color: #2d2418; overflow: hidden; }
.fx-cell h4 { margin: 0 0 4px; font-size: 13px; }
.fx-res { font-size: 12px; margin-top: 4px; color: #5a4a30; }
`;
const FX_NOISE = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.35 0 0 0 0 0.25 0 0 0 0 0.12 0 0 0 .55 0"/></filter><rect width="120" height="120" filter="url(#n)"/></svg>') + '")';

function TrFxTest() {
  const [res, setRes] = useState({});
  useEffect(() => {
    const out = {};
    const sup = (p, v) => { try { return typeof CSS !== 'undefined' && CSS.supports(p, v); } catch (e) { return false; } };
    out.backdrop = sup('backdrop-filter', 'blur(4px)') || sup('-webkit-backdrop-filter', 'blur(4px)');
    out.mask = sup('mask-image', 'linear-gradient(#000,transparent)') || sup('-webkit-mask-image', 'linear-gradient(#000,transparent)');
    out.blend = sup('mix-blend-mode', 'overlay'); out.clip = sup('clip-path', 'polygon(0 0,100% 0,100% 100%)'); out.conic = sup('background', 'conic-gradient(red, blue)');
    setRes(r => ({ ...r, ...out }));
    // 글꼴: 3초 기다린 뒤 document.fonts로 실제로 불러왔는지 본다(불러오지 못했으면 대체 글꼴로 그려진다)
    const t = setTimeout(() => {
      const f = {};
      for (const x of FX_FONTS) { try { f[x.id] = typeof document !== 'undefined' && document.fonts ? document.fonts.check('16px "' + x.name + '"', '가나다Aa') : null; } catch (e) { f[x.id] = 'err:' + (e && e.message); } }
      setRes(r => ({ ...r, fonts: f }));
    }, 3000);
    return () => clearTimeout(t);
  }, []);
  const mark = v => v === true ? '✔' : v === false ? '✘' : v == null ? '…(판정 중·알 수 없음)' : String(v);
  const stripes = 'repeating-linear-gradient(45deg,#7a4b2a 0 10px,#e8d9b0 10px 20px)';
  return <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 400, background: '#efe6d2', padding: 10, borderRadius: 10, color: '#2d2418' }}>
    <style>{FX_CSS}</style>
    <div style={{ fontWeight: 700, fontSize: 15 }}>UI 효과 시험 (TrFxTest)</div>
    <div style={{ fontSize: 12, color: '#6a5a40' }}>칸마다 자동 판정 + 눈으로 볼 것. 3초 뒤 글꼴 판정이 채워진다.</div>
    {FX_FONTS.map(f => <div key={f.id} className="fx-cell">
      <h4>{f.id} 외부 글꼴 · {f.name} ({f.how})</h4>
      <div style={{ fontFamily: '"' + f.name + '", "Comic Sans MS", cursive', fontSize: 20 }}>호텔 레브리에 오신 것을 · Rêverie 1928</div>
      <div className="fx-res">자동: {mark(res.fonts && res.fonts[f.id])} · 눈: 위 줄이 손글씨(대체 글꼴 = Comic Sans/필기체)가 아니라 {f.id === 'F3' ? '로마 비문 같은 대문자' : '붓으로 쓴 명조'}처럼 보이면 정상</div>
    </div>)}
    <div className="fx-cell" style={{ background: stripes }}>
      <h4 style={{ color: '#fff' }}>E1 뒤 흐림(backdrop-filter)</h4>
      <div style={{ padding: 10, borderRadius: 8, background: '#ffffff40', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', border: '1px solid #ffffff80' }}>유리 판 뒤의 줄무늬가 뿌옇게 번져 보이면 정상</div>
      <div className="fx-res" style={{ color: '#fff' }}>자동: {mark(res.backdrop)}</div>
    </div>
    <div className="fx-cell" style={{ backgroundImage: FX_NOISE + ', linear-gradient(#ead8ae,#d8bf88)' }}>
      <h4>E2 SVG 잡티 질감(양피지 흉내, feTurbulence — 그림 파일 없이)</h4>
      <div>바탕에 자잘한 얼룩·결이 보이면 정상, 매끈한 단색이면 이상</div>
    </div>
    <div className="fx-cell" style={{ background: '#2a1d12', color: '#f3e2b8' }}>
      <h4 style={{ color: '#f3e2b8' }}>E3 빛이 훑고 지나감(@keyframes 애니메이션)</h4>
      <div style={{ position: 'relative', overflow: 'hidden', padding: '8px 12px', borderRadius: 6, background: 'linear-gradient(#c9a24a,#8a6420)', color: '#2a1d12', fontWeight: 700, width: 160 }}>황동 버튼
        <span style={{ position: 'absolute', top: 0, left: 0, width: '40%', height: '100%', background: 'linear-gradient(90deg,transparent,#fff8,transparent)', animation: 'fxShine 2.4s ease-in-out infinite' }} /></div>
      <div className="fx-res" style={{ color: '#d8c49a' }}>눈: 버튼 위로 흰 빛이 2.4초마다 지나가면 정상</div>
    </div>
    <div className="fx-cell" style={{ background: '#0c1218', color: '#bfe9ff' }}>
      <h4 style={{ color: '#bfe9ff' }}>E4 은은한 발광(box-shadow 애니메이션 — 팔찌 화면용)</h4>
      <div style={{ padding: '8px 12px', borderRadius: 14, border: '1px solid #4fd1ff', animation: 'fxGlow 2s ease-in-out infinite', width: 160, fontFamily: 'ui-monospace, monospace' }}>BATTERY 11:42</div>
      <div className="fx-res" style={{ color: '#8fb8cc' }}>눈: 테두리 빛이 숨 쉬듯 커졌다 작아지면 정상</div>
    </div>
    <div className="fx-cell" style={{ backgroundImage: 'url(' + FX_IMG + 'maps/d5bdfc171fcf.webp)', backgroundSize: '24px 96px' }}>
      <h4 style={{ background: '#f6f1e6' }}>E5 외부 그림 바탕(그림 브랜치 주소 — 장식 테두리·질감 그림을 쓸 길)</h4>
      <div style={{ background: '#f6f1e6' }}>바탕에 밧줄 사다리 그림이 반복되어 보이면 정상</div>
    </div>
    <div className="fx-cell" style={{ padding: 0, height: 60, background: 'linear-gradient(90deg,#7a4b2a,#c9a24a)', WebkitMaskImage: 'linear-gradient(90deg,#000 40%,transparent)', maskImage: 'linear-gradient(90deg,#000 40%,transparent)' }}>
      <div style={{ padding: 10, color: '#fff' }}>E6 가장자리 사라짐(mask-image) — 오른쪽으로 갈수록 투명해지면 정상 · 자동: {mark(res.mask)}</div>
    </div>
    <div className="fx-cell" style={{ background: 'conic-gradient(from 45deg,#c9a24a,#f3e2b8,#8a6420,#c9a24a)', clipPath: 'polygon(6% 0,94% 0,100% 50%,94% 100%,6% 100%,0 50%)', color: '#2a1d12' }}>
      <div>E7 모서리를 깎은 판(clip-path)·금속 광택(conic-gradient) — 양 끝이 뾰족하게 깎이고 금속처럼 빛 띠가 돌면 정상 · 자동: clip {mark(res.clip)} · conic {mark(res.conic)}</div>
    </div>
    <div className="fx-cell" style={{ background: stripes }}>
      <div style={{ padding: 10, background: '#c9a24a', mixBlendMode: 'overlay', color: '#000', fontWeight: 700 }}>E8 섞기(mix-blend-mode: overlay) — 이 띠 아래 줄무늬가 비쳐 보이면 정상 · 자동: {mark(res.blend)}</div>
    </div>
  </div>;
}
