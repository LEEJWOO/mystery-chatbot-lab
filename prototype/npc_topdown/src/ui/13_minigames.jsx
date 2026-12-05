//@조각 13_minigames — 본체 안 — 재판 미니게임(논스톱·고르기·기록 대조·면담표·꿈 조각·반론) (원래 component.jsx 899~1128줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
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
        if (ok) { setG({ broke: l + '.' + x }); if (sel.k === 'ev') setTv(v => ({ ...v, ev: sel.id })); if (onOk) onOk(sel); else trialRight('모순!', 1500, true); }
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
      // 12-02: 고른 보기를 다시 누르면 선택 해제(성향·관계 되돌림), 다른 보기를 누르면 바꿔 고름. 최종 제출은 「계속」.
      const cp = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
      const choose = (o, i) => {
        const base = g.reply !== undefined ? g.base : { pers: cp(state.player.pers), rel: cp(state.player.rel) };
        const restore = x => { if (base.pers === undefined) delete x.player.pers; else x.player.pers = cp(base.pers); if (base.rel === undefined) delete x.player.rel; else x.player.rel = cp(base.rel); };
        if (g.reply !== undefined && g.sel === i) { setState(v => { const x = TroemereiNPC.clone(v); restore(x); return x; }); setTv(v => ({ ...v, g: { ...v.g, sel: undefined, reply: undefined, base: undefined } })); setToast('선택 해제'); return; }
        setState(v => { const x = TroemereiNPC.clone(v); restore(x); TroemereiNPC.persAdd(TN_WORLD, x, o.pers); TroemereiNPC.relAdd(TN_WORLD, x, o.relWho, o.rel); return x; }); setTv(v => ({ ...v, g: { ...v.g, sel: i, reply: 1, base } }));
        const pw = Object.entries(o.pers || {}).map(([k, d2]) => { const a = TR_PERS.find(x => x.id === k || x.l === k || x.r === k); if (!a) return ''; const left = (k === a.r ? -1 : 1) * d2 > 0; return (left ? a.l : a.r) + ' 쪽으로'; }).filter(Boolean); if (pw.length && !trRelHidden(state)) setToast('성향 · ' + pw.join(' · ')); };
      return <div className="tr-debate tr-chs">
        <div className="tr-dv-head"><b>{ph.title || '선택'}</b><span>{ph.guide || '어느 쪽을 골라도 이야기는 이어진다'}</span></div>
        {(ph.show || []).length ? <div className="tr-chs-show">{ph.show.map((L, i) => <div key={i}>{say(trLineOf(state, L))}</div>)}</div> : null}
        <div className="tr-chs-q">{ph.question}</div>
        <div className="tr-chs-opts">{ph.options.map((o, i) => <button key={i} className={'tr-tbtn' + (g.sel === i ? ' gold' : '')} onClick={() => choose(o, i)}>{o.t}</button>)}</div>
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
  // 결합형(form:'mix', 2026-11-29 사용자 확정): 두 장면 그림 + 「?」 칸마다 ‹ › 돌리기(v1.9 방식) + 칸 값을 누르면 보기 목록에서 바로 고르기 + 아래에 완성 문장이 실시간으로(조사 자동). 전/후 탭 없이 한 화면.
  function trDreamMix(ph, R, ri, pick, ask, OPT, NAME, label, cyc) {
    const g = tv.g || {}, open = g.ml && ask.includes(g.ml) ? g.ml : '';
    const put = (k, x) => setTv(v => ({ ...v, g: { ...v.g, bad: 0, ml: '', r: { ...(v.g.r || {}), [ri]: { ...pick, [k]: x } } } }));
    const line = side => (R['s' + side] || TR_DREAM_DEF[side]).filter(([f]) => ask.includes(side + '.' + f) || (R[side][f] !== undefined && R[side][f] !== '')).map(([f, p], i) => {
      const k = side + '.' + f, q = ask.includes(k), x = q ? pick[k] : R[side][f], word = x === undefined ? '?' : label(f, x);
      const hand = f === 'at' && x === '손' && p === '의', josa = hand ? '에 든' : x === '' ? '' : p ? trJ(x === undefined ? undefined : word, p) : '';
      return <React.Fragment key={k}>{i ? ' ' : ''}<span className={q ? (x === undefined ? 'tr-dmx-q' : 'tr-dmx-v') : ''}>{word}</span>{josa}</React.Fragment>; });
    const f = open ? open.split('.')[1] : '';
    return <div className="tr-dmx">
      <div className="tr-dr-ctl">{R.ask.map(([side, f2]) => { const k = side + '.' + f2; return <div key={k} className={'tr-dr-row' + (pick[k] === undefined ? ' empty' : '') + (open === k ? ' open' : '')}>
        <span>{side === 'a' ? '전' : '후'} · {NAME[f2]}</span><button onClick={() => cyc(side, f2, -1)}>‹</button><b onClick={() => setTv(v => ({ ...v, g: { ...v.g, ml: v.g.ml === k ? '' : k } }))}>{label(f2, pick[k])}</b><button onClick={() => cyc(side, f2, 1)}>›</button></div>; })}</div>
      {open ? <div className="tr-dsn-opts"><span>{NAME[f]}</span>{OPT[f].map(o => <button key={String(o)} className={pick[open] === o ? 'on' : ''} onClick={() => put(open, o)}>{label(f, o)}</button>)}</div> : null}
      <div className="tr-dmx-lines"><div><i>전</i>{line('a')}.</div><div><i>후</i>{line('b')}.</div></div>
    </div>;
  }
  function trDreamSentence(ph, R, ri, pick, ask, OPT, NAME, label, dtab) {
    const g = tv.g || {}, DEF = TR_DREAM_DEF;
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
    const MX = ph.form === 'mix', SF = ph.form === 'sentence' || MX, times = ph.times || [...new Set(ph.rounds.flatMap(r => [r.a.time, r.b.time]).filter(Boolean))].sort();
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
      return <div className={'tr-dr-pane ' + (L ? 'a' : 'b') + (SF && !MX && dtab === side ? ' on' : '')} onClick={SF && !MX ? () => setTv(v => ({ ...v, g: { ...v.g, dt: side, dti: ri, ds: '' } })) : undefined}>
        <div className="tr-dr-bg" style={bg === undefined ? { background: '#120f1c' } : room(bg)} />
        {kind ? <i className={'tr-dr-prop ' + kind} style={{ left: ip[0] + '%' }} /> : null}{at && !['손', '바닥', '선반', '탁자', '순서표'].includes(at) ? <span className="tr-dr-atl" style={{ left: ip[0] + '%', top: (ip[1] + 9) + '%' }}>{at}</span> : null}
        {who === undefined ? <div className="tr-dr-ghost" style={{ left: cx + '%' }}>?</div>
          : ch ? <div className={'tr-dr-who' + (run ? ' run' : '') + (give ? ' give' : '')} style={{ left: cx + '%' }}>{ch.src ? <>{<img src={trUrl(ch.src)} alt="" style={ch.crop} />}{ch.face ? trFaceImg(ch.face.P, ch.face.F, ch.face.style) : null}</> : <i className="tr-dr-dot" style={{ background: ch.hair }} />}{run ? <i className="tr-dr-speed" /> : null}</div> : null}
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
      {MX ? trDreamMix(ph, R, ri, pick, ask, OPT, NAME, label, cyc) : SF ? trDreamSentence(ph, R, ri, pick, ask, OPT, NAME, label, dtab) : <div className="tr-dr-ctl">{R.ask.map(([side, f]) => { const k = side + '.' + f; return <div key={k} className={'tr-dr-row' + (pick[k] === undefined ? ' empty' : '')}>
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
