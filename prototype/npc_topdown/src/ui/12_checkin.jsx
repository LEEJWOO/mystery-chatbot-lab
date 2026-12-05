//@조각 12_checkin — 본체 안 — 체크인 4쪽 trCheckin (원래 component.jsx 824~898줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
  function trCheckin() {
    const L = ck || state.player.look || AV_DEFAULT, set = (k, v) => setCk({ ...L, [k]: v });
    const A = TR_A.avatar, wk = A ? A.dirs.down.walk : [], col = A ? (ckTick % 8 < 4 ? wk[ckTick % wk.length] : A.dirs[['left', 'up', 'right', 'down'][Math.floor(ckTick / 8) % 4]].idle) : 0;
    // 맞춤 초상(12-05 시험판): 여성이면 앞머리·뒷머리 선택지를 맞춤 부품 목록으로
    const opts = k => (k === 'hf' || k === 'hb' || (k === 'eye' && TR_A.custom && TR_A.custom.labels.eye)) && avCustom(L) ? TR_A.custom.labels[k] : AV[k];
    const chips = (k, label, en) => <div className="ck-row"><label><i>{en}</i>{label}</label><div>{opts(k).map((o, i) => Array.isArray(o)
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
          <div className="ck-frame"><div className="ck-frame-in">{TR_A.parts ? trAvatarImg(L, .64, { left: -21, top: -32 }) : null}</div>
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
