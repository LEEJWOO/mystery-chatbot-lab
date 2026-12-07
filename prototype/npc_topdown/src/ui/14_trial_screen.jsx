//@조각 14_trial_screen — 본체 안 — 재판 총괄 화면 trTrialScreen (원래 component.jsx 1129~1253줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
  function trTrialScreen() {
    const T = state.trial, TR = TN_WORLD.trials[T.i], ph = trFill(state, TR.phases[T.phase] || { type: 'talk', lines: [] });
    const evid = (TR.evidence || []).filter(id => (state.player.items || {})[id] !== undefined).map(id => TN_WORLD.items.find(x => x.id === id));
    // 대사 줄: 대본(조건부 변형 alt) 또는 AI 반론 응답
    let cur = null, total = 0, onEnd = null, sceneAll = null;
    if (tv.reply && lines.length) {
      const L = lines[Math.min(tv.idx, lines.length - 1)]; total = lines.length;
      cur = { who: L.narration ? '' : trIdByName(L.speaker), name: L.speaker, face: L.expression, pose: L.pose || '', text: L.text };
      onEnd = () => { const fl = boot.tres === 'ok' ? flyFor(state, state.trial.phase - 1) : null, P0 = (TN_WORLD.trials[state.trial.i].phases || [])[state.trial.phase];
        // 반론 개편: 자유 입력이 조건을 못 맞추면(hit) 같은 입력 창으로 — 그 전에 내 독백 한 줄(겹치지 않게)
        const g2 = boot.tres === 'hit' && P0 && P0.type === 'rebut' && P0.lines && P0.lines.length ? { rb: 2, mono: trMono(state, P0, 'rb') } : {};
        // 장면 끼어들기(J) 응답이 끝나면 끼어들었던 줄부터 다시(그 줄은 처음부터 다시 흐름)
        setTv(v => ({ ...v, reply: false, ...resetTv, idx: boot.jres ? (state.trial.sub || 0) : 0, g: g2, fx: boot.tres || '', fly: flyGo(fl) })); if (boot.tres === 'hit' || boot.tres === 'ok') setTimeout(() => setTv(v => ({ ...v, fx: v.fx === boot.tres ? '' : v.fx })), 1000); };
    } else if (ph.type === 'talk') {
      const all = ph.lines.filter(x => !(x.here && x.who && !trHere(state, x.who)) && trCond(state, x.if, x.who)).map(x => trLineOf(state, x)); total = all.length; cur = all[Math.min(tv.idx, total - 1)]; onEnd = trialNext;
      if (TR.scene) sceneAll = all;   // 12-07: 장면(1일 연회장 등) 대사에는 끼어들기 버튼
    }
    const segs = cur ? trSegs(cur.text) : [], len = segs.reduce((n, g) => n + Array.from(g.t).length, 0), done = tv.shown >= len;
    typeRef.current = cur && !sent ? { len, ms: Math.round(30 / (cur.speed || 1)) } : null;
    const tapLine = () => { if (!cur) return; if (!done) { setTv(v => ({ ...v, shown: len })); return; } if (tv.idx + 1 < total) setTv(v => ({ ...v, idx: v.idx + 1, shown: 0 })); else onEnd && onEnd(); };
    const issues = TR.issues || [], solvedUntil = id => { let last = -1; TR.phases.forEach((p, i) => { if (p.issue === id) last = i; }); return last; };
    const issueOf = TR.phases.slice(0, T.phase + 1).reduce((a, p) => p.issue || a, '');
    const rb2 = ph.type === 'rebut' && !!(ph.lines && ph.lines.length), rb2Talk = rb2 && !(T.sub > 0); // 반론 개편: 먼저 반론자의 연설(논스톱) → 맞히면 입력
    const ns = !cur && !sent && (ph.type === 'nonstop' || rb2Talk), rb = !cur && !sent && ph.type === 'rebut' && !rb2Talk, rbStep = rb ? ((tv.g || {}).rb || (rb2 ? 2 : 0)) : -1;
    const split = rbStep === 1, stageFx = cur && cur.fx ? cur.fx : '', mini = !cur && ph.type !== 'trans' && !rb && !ns;
    const nsMiss = ns && (tv.g || {}).miss, nsMissL = nsMiss && nsMiss.step === 0 ? trMissLine(state, ph, nsMiss.who) : null;
    const nsL = ns && !nsMissL ? trLineOf(state, ph.lines[(tv.g || {}).li || 0]) : null; // 논스톱 지금 줄(표정·자세)
    const speakerId = cur ? cur.who : nsMissL ? nsMissL.who : nsL ? nsL.who : (ph.type === 'rebut' ? ph.npc : '');
    // 논스톱 연출(12-01): 글자가 흐르는 동안 입 모션, 줄마다 움직임(fx: shake·zoom·sink·tremble), 증언 중엔 숨쉬듯 조금씩 움직임
    const nsG = tv.g || {}, nsLi = nsG.li || 0, nsLen = nsL ? trNsParse(ph.lines[nsLi].text).reduce((n, x) => n + Array.from(x.t).length, 0) : 0;
    const nsTalk = !!nsL && !(nsG.shot || nsG.pause || nsG.miss || tv.fx) && (nsG.sh || 0) < nsLen, nsFx = nsL && nsL.fx ? nsL.fx : '';
    let body = null;
    if (sent) body = <div className="tr-tcard"><div className="tr-mut">{ph.type === 'speak' ? '말을 전했습니다.' : sceneAll ? '끼어들었습니다.' : '반론을 전달했습니다.'} {sceneAll ? '반응을 본 뒤 하던 이야기가 이어집니다.' : '상대의 대답이 새 화면에서 이어집니다.'}</div></div>;
    else if (cur && sceneAll && tv.ij) body = <div className="tr-tcard tr-speak"><b>끼어들기</b><div className="tr-mut">지금 이야기에 끼어든다 · 말이나 행동을 적는다</div>
      <div className="tr-rbin"><textarea rows={3} autoFocus value={trText} placeholder="예: (손을 들며) 잠깐만요…" onChange={e => setTrText(e.target.value.slice(0, 400))} />
        <button className="tr-rbgo" disabled={!trText.trim() || busy} onClick={() => sendInterject(sceneAll, Math.min(tv.idx, total - 1))}>보내기</button></div>
      <button className="tr-ijback" onClick={() => setTv(v => ({ ...v, ij: false }))}>그냥 듣기</button></div>;
    else if (cur) body = <div className="tr-tbox2" data-adv="1" onClick={tapLine}>
      {sceneAll ? <button className="tr-ijbtn" onClick={e => { e.stopPropagation(); setTv(v => ({ ...v, ij: true })); }}>끼어들기</button> : null}
      <div className="tr-name"><b style={{ color: cur.who && cur.who !== 'host' && cur.who !== 'me' ? trNpc(cur.who).color : '#e9c98c' }}>{cur.who === 'host' ? TR_HOST.name : cur.who === 'me' ? ((state.player.look && state.player.look.name) || '나') : cur.who ? (cur.name || trNpc(cur.who).name) : ''}</b><span>{tv.idx + 1}/{total}{done ? ' ▼' : ''}</span></div>
      <div className={'tr-ttext' + (cur.who ? '' : ' narr') + trDbgCls(cur._c)}>{trDbgChip(cur._c)}{trTyped(segs, tv.shown)}</div></div>;
    else if (ph.type === 'trans') {
      const k = issues.findIndex(x => x.id === ph.issue);
      body = <div className="tr-trans" onClick={trialNext}><div className="tr-trans-n">{ph.text}</div><div className="tr-trans-q">{(issues[k] || {}).q}</div><div className="tr-mut">눌러서 계속</div></div>;
    } else if (ns) body = trNonstop(ph, evid, rb2Talk ? sel => { const key = trKey(state); if (!key || trLock.current === key) return; trLock.current = key; setTv(v => ({ ...v, fx: '모순!' }));
      setTimeout(() => { setState(v => trKey(v) === key ? TroemereiNPC.trialStep(TN_WORLD, v, 'SUB') : v); trLock.current = ''; setTv(v => ({ ...v, fx: '', g: { rb: 1, rs: 999, ei: Math.max(0, evid.findIndex(x => sel && x.id === sel.id)) }, ev: sel && sel.k === 'ev' ? sel.id : '' })); }, 1400); } : null);   // 12-06: 연설의 틈을 찌르면 「반론!」 컷인(rb 1) → 1.15초 뒤 입력(rb 2, 10_main 타이머)
    else if (rb) body = trRebut(ph, evid, rbStep);
    else if (ph.type === 'speak') body = <div className="tr-tcard tr-speak"><b>{ph.title || '내 차례'}</b><div className="tr-mut">{ph.question || ''}</div>
      {boot.tres === 'retry' && boot.rmode ? <div className="tr-mut" style={{ color: '#e9a07a' }}>응답에 판정이 오지 않았습니다. 같은 내용을 다시 보내 주세요.</div> : null}
      <div className="tr-rbin"><textarea rows={3} value={trText} placeholder={ph.placeholder || '내 말로 이야기한다'} onChange={e => setTrText(e.target.value.slice(0, 400))} />
        <button className="tr-rbgo" disabled={!trText.trim() || busy} onClick={() => sendSpeak(ph)}>말하기</button></div></div>;
    else if (ph.type === 'route') {
      // 동선 재현: 시작·경유·도착 칸 둘레만 잘라 보여 준다(층이 큰 본편 지도에서도 칸이 커 보이게). 지도 그림이 없으면 칸 색으로 그린다.
      const g = tv.g, path = g.path || [ph.start], M = TN_WORLD.map, last = path[path.length - 1], pad = ph.pad === undefined ? 3 : ph.pad;
      const ps = [ph.start, ph.end, ...(ph.via || [])], bx0 = Math.max(0, Math.min(...ps.map(q => q[0])) - pad), by0 = Math.max(0, Math.min(...ps.map(q => q[1])) - pad);
      const bx1 = Math.min(M.width - 1, Math.max(...ps.map(q => q[0])) + pad), by1 = Math.min(M.height - 1, Math.max(...ps.map(q => q[1])) + pad), bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
      const C = Math.max(8, Math.min(30, Math.floor(Math.min(340 / bw, 300 / bh))));
      const tap = e => { if (g.ok) return; const r = e.currentTarget.getBoundingClientRect(), x = bx0 + Math.floor((e.clientX - r.left) / r.width * bw), y = by0 + Math.floor((e.clientY - r.top) / r.height * bh);
        if (path.length > 1 && x === last[0] && y === last[1]) { setTv(v => ({ ...v, g: { ...v.g, path: path.slice(0, -1) } })); return; }
        if (Math.abs(x - last[0]) + Math.abs(y - last[1]) !== 1 || !TroemereiNPC.walkable(TN_WORLD, x, y)) return; // 지난 일을 되짚는 것이라 지금 시각의 물때는 보지 않는다
        setTv(v => ({ ...v, g: { ...v.g, path: [...path, [x, y]] } })); };
      const check = () => { let k = 0; for (const p2 of path) if (k < ph.via.length && p2[0] === ph.via[k][0] && p2[1] === ph.via[k][1]) k++; const end = path[path.length - 1];
        if (!(k === ph.via.length && Math.abs(end[0] - ph.end[0]) + Math.abs(end[1] - ph.end[1]) <= 1)) return false;
        // ph.slack: 최단 경로(꼭 지날 칸을 차례로 거쳐 도착 칸 옆까지)보다 몇 칸까지 더 걸어도 되는가. 없으면 길이는 보지 않는다.
        return ph.slack === undefined || path.length - 1 <= trShortest([ph.start, ...ph.via], ph.end) + ph.slack; };
      const X = q => (q[0] - bx0 + .5) * C, Y = q => (q[1] - by0 + .5) * C, pts = path.map(p2 => X(p2) + ',' + Y(p2)).join(' '), cells = [];
      if (!TR_A.map) for (let yy = by0; yy <= by1; yy++) for (let xx = bx0; xx <= bx1; xx++) { const wall = M.rows[yy][xx] === '#', ai = TroemereiNPC.areaOf(TN_WORLD, xx, yy);
        cells.push(<rect key={xx + '-' + yy} x={(xx - bx0) * C} y={(yy - by0) * C} width={C} height={C} fill={wall ? '#0f1a27' : ((M.areas[ai] || {}).color || '#3a4656')} stroke="#5f7585" strokeOpacity=".25" />); }
      body = <div className="tr-debate"><div className="tr-mut" style={{ textAlign: 'center' }}>{ph.title} · {ph.guide}</div>
        <div className="tr-mini" style={{ width: bw * C, height: bh * C, margin: '0 auto' }} onClick={tap}>
          {TR_A.map ? <div className="tr-px" style={{ position: 'absolute', inset: 0, backgroundImage: `url(${trUrl(TR_A.map.src)})`, backgroundSize: `${M.width * C}px ${M.height * C}px`, backgroundPosition: `${-bx0 * C}px ${-by0 * C}px`, opacity: .85 }} /> : null}
          <svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%">{cells}<polyline points={pts} fill="none" stroke="#f2c46d" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" opacity={g.ok ? .35 : 1} />
            {g.ok ? <polyline className="tr-draw" points={pts} fill="none" stroke="#fff6d0" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" pathLength="1" /> : null}
            <circle cx={X(ph.start)} cy={Y(ph.start)} r="5" fill="#9ad87a" /><rect x={(ph.end[0] - bx0) * C - 2} y={(ph.end[1] - by0) * C - 2} width={C + 4} height={C + 4} fill="none" stroke="#ff9a8a" strokeWidth="2" />
            <circle cx={X(last)} cy={Y(last)} r="5" fill="#fff" stroke="#3a2a14" /></svg></div>
        <div className="tr-mut" style={{ textAlign: 'center' }}>{path.length - 1}칸 · 이웃 칸을 눌러 잇고, 끝 칸을 다시 누르면 지운다</div>
        <div style={{ display: 'flex', gap: 5 }}><button className="tr-tbtn" disabled={g.ok} onClick={() => setTv(v => ({ ...v, g: { ...v.g, path: [ph.start] } }))}>처음부터</button>
          <button className="tr-tbtn gold" style={{ flex: 2 }} disabled={path.length < 3 || g.ok} onClick={() => { if (check()) { setTv(v => ({ ...v, g: { ...v.g, ok: true } })); setTimeout(() => trialRight('동선 일치'), 1000); } else trialWrong(); }}>이 길이었다</button></div></div>;
    } else if (ph.type === 'dream') body = trDream(ph);
    else if (ph.type === 'choice') body = trChoice(ph);
    else if (ph.type === 'logs') body = trLogs(ph);
    else if (ph.type === 'table') body = trTable(ph);
    else if (ph.type === 'crystal') {
      // 진상 결정: 모서리를 누르면 그 자리 단서 다섯 장이 부채꼴로 펼쳐진다
      const g = tv.g, put = g.put || {}, open = g.open, R2 = 88, cx = 174, cy = 118;
      const pts = ph.slots.map((_, i) => { const a2 = -Math.PI / 2 + i * 2 * Math.PI / ph.slots.length; return [cx + R2 * Math.cos(a2), cy + R2 * Math.sin(a2)]; });
      const filled = Object.keys(put).length;
      body = <div className="tr-debate"><div className="tr-mut" style={{ textAlign: 'center' }}>{ph.title} · {ph.guide}</div>
        <div className={'tr-crys' + (g.win ? ' win' : '')}><svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%"><polygon points={pts.map(p2 => p2.join(',')).join(' ')} fill="#9a7ad822" stroke="#9a7ad8" strokeWidth="2" />
          {pts.map((p2, i) => put[i] ? <line key={i} x1={cx} y1={cy} x2={p2[0]} y2={p2[1]} stroke="#f2c46d" strokeWidth="2" opacity=".7" /> : null)}
          <polygon className="tr-core" points={pts.map(p2 => [cx + (p2[0] - cx) * .32, cy + (p2[1] - cy) * .32].join(',')).join(' ')} fill="#f2c46d" opacity={filled / ph.slots.length * .8 + .12} /></svg>
          {ph.slots.map((sl, i) => <button key={i} className={'tr-face' + (open === i ? ' on' : '') + (put[i] ? ' set' : '')} style={{ left: pts[i][0], top: pts[i][1] }} onClick={() => setTv(v => ({ ...v, g: { ...v.g, open: v.g.open === i ? undefined : i } }))}><small>{sl.label}</small>{put[i] || '?'}</button>)}
          {open !== undefined ? <div className="tr-fan" onClick={() => setTv(v => ({ ...v, g: { ...v.g, open: undefined } }))}>{ph.slots[open].options.map((o, k) => { const ang = -Math.PI / 2 + k * 2 * Math.PI / 5; // 가운데에서 꽃잎처럼 다섯 장
            return <button key={o} className={'tr-fancard' + (put[open] === o ? ' on' : '')} style={{ left: cx + 84 * Math.cos(ang), top: cy + 6 + 78 * Math.sin(ang), animationDelay: (k * .05) + 's' }}
              onClick={e => { e.stopPropagation(); setTv(v => ({ ...v, g: { ...v.g, put: { ...(v.g.put || {}), [open]: o }, open: undefined } })); }}>{o}</button>; })}</div> : null}</div>
        <div className="tr-mut" style={{ textAlign: 'center' }}>{filled} / {ph.slots.length}면 · 모서리를 누르면 단서가 펼쳐진다</div>
        <button className="tr-tbtn gold" disabled={filled < ph.slots.length || g.win} onClick={() => { if (ph.slots.every((sl, i) => put[i] === sl.answer)) { setTv(v => ({ ...v, g: { ...v.g, win: true } })); setTimeout(() => trialRight('진상 결정', 1300), 700); } else trialWrong(); }}>진상을 굳힌다</button></div>;
    } else if (ph.type === 'vote') {
      body = <div className="tr-debate">
        <div className="tr-mut" style={{ textAlign: 'center' }}>투표 · {ph.question}</div>
        <div className="tr-votes">{ph.options.map(id => { const n = tv.votes ? tv.votes.slice(0, tv.vn).filter(x => x.pick === id).length : 0;
          return <button key={id} className={'tr-vote' + (tv.vote === id ? ' on' : '')} onClick={() => !tv.voted && setTv(v => ({ ...v, vote: id }))}>{trPortrait(id, 54, 66)}<b>{trNpc(id).name}{tv.votes ? ' · ' + n + '표' : ''}</b>
          {tv.votes ? <span className="tr-bar"><i style={{ width: (n / tv.votes.length * 100) + '%' }} /></span> : null}</button>; })}</div>
        {tv.votes ? <div className="tr-voters">{tv.votes.map((x, i) => <span key={x.id} className={'tr-voter' + (i < tv.vn ? ' in' : '')}><b>{x.id === 'me' ? ((state.player.look && state.player.look.name) || '나') : trNpc(x.id).name}</b>{i < tv.vn ? '→' + trNpc(x.pick).name : '…'}</span>)}</div> : null}
        <button className="tr-tbtn gold" disabled={!tv.vote || tv.voted} onClick={() => castVote(ph)}>투표한다</button></div>;
    }
    const maxHp = TR.hp || 5, ch = speakerId && speakerId !== 'host' && speakerId !== 'me' ? (TR_A.chars || {})[speakerId] : null;
    const crack = ['모순!'].includes(tv.fx);
    return <div className="tr-out" ref={outRef} style={{ height: TR_H * scale }}><style>{TN_CSS}</style>
      <div className="tr-card tr-court" style={{ transform: `scale(${scale})` }}>
        <div style={{ display: 'none' }}>{TN_WORLD.npcs.map(n => { const P = (((TR_A.chars || {})[n.id] || {}).poses || {}).default; return P ? [P.src, P.atlas ? P.atlas.src : ((P.faces || {})[P.def || '기본'] || {}).src].filter(Boolean).map(u => <img key={u} src={trUrl(u)} alt="" />) : null; })}</div>
        {/* 무대: 말하는 사람의 모습(표정 조각)과 재판 참가자 자리 */}
        <div key={T.phase + '-' + speakerId + '-' + (stageFx || (cur && cur.cut) ? tv.idx : '') + (tv.reply ? 'r' : '')} className={'tr-stage' + (mini ? ' mini' : '') + (split ? ' split' : '') + (stageFx ? ' fx-' + stageFx : '')}>
          {trBgOf(TR.stage || '재판장') ? <img src={trUrl(trBgOf(TR.stage || '재판장'))} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: .6 }} /> : <div className="tr-spot-light" />}
          {!mini && speakerId && speakerId !== 'host' && speakerId !== 'me' && trNpcRaw(speakerId) ? <div className={'tr-actor' + (ns ? ' ns' : '')}><div key={ns ? 'nsfx' + nsLi : 'a'} className={'tr-actor-in' + (ns && nsFx ? ' nsfx-' + nsFx : '')}>{trActor(speakerId, cur ? cur.face : nsMissL ? nsMissL.face : nsL ? nsL.face || '' : '', cur ? cur.pose || '' : nsMissL ? nsMissL.pose || '' : nsL ? nsL.pose || '' : '', u => setBadImg(v => ({ ...v, [u]: true })), badImg, (!!cur && !done && cur.who === speakerId) || nsTalk)}</div></div> : null}
          {/* 플레이어가 말할 때(12-02 사용자): 다른 인물처럼 주인공 초상(체크인 외형 조립). 크기는 인물 그림과 비슷하게, 위치는 무대 아래쪽(상의가 겨우 보일 만큼 — 12-02 사용자: 공중부양처럼 보이지 않게), 가슴 아래는 흐리게. 표정 차분은 아직 없음 */}
          {/* 맞춤 초상(12-05 시험판, 여성): NPC와 같은 배율·바닥선으로 세운다(12-05 사용자: 예전 위치는 너무 낮아 얼굴만 보였음) */}
          {!mini && speakerId === 'me' && avCustom(state.player.look) ? <div className="tr-actor me"><div className="tr-actor-in">{trCustomActor(state.player.look)}</div></div> : null}
          {!mini && speakerId === 'me' && state.player.look && TR_A.parts && !avCustom(state.player.look) ? <div className="tr-actor me"><div className="tr-actor-in">{trAvatarImg(state.player.look, 1.25, { left: 42, top: 135, WebkitMaskImage: 'linear-gradient(#000 78%, transparent 97%)', maskImage: 'linear-gradient(#000 78%, transparent 97%)' })}</div></div> : null}
          {!mini && speakerId === 'host' ? <div className={'tr-actor host' + (T.phase === 0 && tv.idx === 0 ? ' enter' : '')}><div className="tr-hspot" /><div className="tr-hspot-floor" />{trHostSil()}</div> : null}
          {split || tv.objc ? <div className="tr-objc" style={{ '--oc': TR_OBJ_COL[trObjStance(state)] }}><div className="tr-objc-dim" /><div className="tr-objc-cut">{avCustom(state.player.look) ? trCustomCutin(state.player.look, trObjStance(state), { left: 0, top: 0 }) : state.player.look && TR_A.parts ? trCutinImg(state.player.look, { left: 0, top: 0 }) : <div className="tr-objc-band"><div className="tr-objc-face">{trMeSil()}</div></div>}</div><b className="tr-objc-word">반론!</b><span className="tr-objc-name">{state.player.look ? state.player.look.name : '나'}</span></div> : null}
          {stageFx === 'flash' ? <div className="tr-flash" /> : null}
          {cur && cur.news ? <div key={'news-' + cur.news.kind} className="tr-newswrap">{trNews(cur.news)}</div> : null}
          {cur && cur.cam ? <div key={cur.cam.pip ? 'pip' : 'cam' + T.phase} className={'tr-camwrap' + (cur.cam.pip ? ' pip' : '')}>{trLocateCam(cur.cam.pip ? { ...cur.cam, w: 140, h: 100, still: 1 } : { ...cur.cam, w: 344, h: 230 })}</div> : null}
          {cur && cur.cut ? <div className="tr-cutin"><div className="tr-cutband">{trPortrait(cur.who, 70, 84)}<b>{cur.cut}!</b></div></div> : null}
          {stageFx === 'crack' ? trShards() : null}
        </div>
        <div className={'tr-thead' + (tv.fx === 'hit' ? ' shake' : '')}><div><b>{TR.title}</b><div className="tr-mut">{TR.scene ? '장면' : '재판'} · {T.phase + 1}/{TR.phases.length}</div></div>
          <div className="tr-hp" style={TR.scene ? { visibility: 'hidden' } : undefined}>{Array.from({ length: maxHp }, (_, i) => <i key={i} className={(i < T.hp ? 'on' : '') + (tv.fx === 'hit' && i === T.hp ? ' brk' : '')}>{tv.fx === 'hit' && i === T.hp ? <><u /><u /><u /><u /></> : null}</i>)}</div>
          {debug ? <button className="tr-hbtn" onClick={() => setState(v => TroemereiNPC.trialStep(TN_WORLD, v, 'QUIT'))}>중단</button> : null}</div>
        {/* 쟁점 진행: 풀린 쟁점은 답이 붙고, 지금 쟁점은 빛난다 */}
        <div className="tr-issues">{issues.map((x, i) => { const held = ((T.hold || 0) & (1 << i)) && !(x.confirmAt != null && T.phase > x.confirmAt), sv = T.phase > solvedUntil(x.id) && !held; return <div key={x.id} className={'tr-issue' + (sv ? ' done' : '') + (held ? ' hold' : '') + (tv.fly && tv.fly.k === i ? ' pop' : '') + (x.id === issueOf && !sv ? ' now' : '')}><i>{i + 1}</i>{held ? '보류 · ' + x.q : sv ? x.a : x.id === issueOf ? x.q : '? ? ?'}</div>; })}</div>
        <div className={'tr-tbody' + (tv.fx === 'hit' ? ' shake' : '')}>{body}</div>
        {tv.fx && !['hit', 'rewind', 'fail'].includes(tv.fx) ? <>{crack ? trShards() : null}<div className={'tr-stamp' + (crack ? ' big' : '')}>{tv.fx === 'ok' ? '반론 성공' : tv.fx}</div></> : null}
        {tv.fx === 'hit' ? <><div className="tr-hurt" /><div className="tr-stamp bad">빗나갔다</div></> : null}
        {tv.fly ? <div className="tr-fly" style={{ '--tx': ((tv.fly.k + .5) / Math.max(1, issues.length) * 100) + '%' }}><i>{tv.fly.k + 1}</i><b>{tv.fly.text}</b></div> : null}
        {ph.type === 'vote' && tv.rl ? trReel(ph, tv) : null}
        {tv.fx === 'rewind' ? <div className="tr-rewind" onClick={() => setTv(v => ({ ...v, fx: '' }))}><div className="tr-ripple"><i /><i /><i /></div><div className="tr-clock"><b /></div>
          <div className="tr-whisper">뭐, 이런 전개도 가능하겠지만…… 그럴 리는 없지. 피곤한가?</div><span className="tr-mut tr-later">눌러서 계속</span></div> : null}
        {tv.fx === 'fail' || T.failed ? <div className="tr-rewind fail"><b>되돌릴 수 없다</b><span className="tr-mut">재판 실패</span>{debug ? <button className="tr-tbtn" onClick={() => setState(v => TroemereiNPC.trialStep(TN_WORLD, v, 'QUIT'))}>나가기 (시험)</button> : <button className="tr-tbtn" onClick={() => setState(TroemereiNPC.createWorld(TN_WORLD))}>처음부터</button>}</div> : null}
        {manual ? <div className="tr-box" style={{ bottom: 5 }}><div className="tr-mut">아래 내용을 복사해 채팅 입력창에 보내 주세요.</div><textarea className="tr-ta" readOnly rows={5} value={manual} /><button style={{ height: 28 }} onClick={() => setManual('')}>닫기</button></div> : null}
      </div></div>;
  }
