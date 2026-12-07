//@조각 15_screens — 본체 끝 — answerCall·menuDo, 화면 분기(1:1 대화 → 체크인 → 재판 → 탐색 화면) (원래 component.jsx 1254~1406줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
  // 먼저 말을 걸어온 인물에게 응답: 대화 화면을 열고 바로 인계(AI가 그 인물의 첫마디를 쓴다)
  function answerCall(id) {
    const asleep = wokeBy === id; setWokeBy('');
    setTalk({ npc: id, idx: 0, shown: 0, cut: false, fresh: true });
    send('T', { npc: id, text: asleep ? '(눈을 뜨고 돌아본다)' : '(돌아본다)', situation: '상황: ' + trJosa(trNpc(id).name, '이', '가') + ' 먼저 다가와 말을 걸었다' + (asleep ? ' · 플레이어는 쉬다가 깜빡 잠들어 있었다' : '') });
  }
  function menuDo(kind) {
    const m = menu; setMenu(null);
    if (m.kind === 'lm') { const lm = TN_WORLD.map.landmarks.find(l => l.id === m.id); if (kind === 'LOOK') { setToast(lm.name + '을(를) 살펴봤다 (0초)'); if (lm.read) setReadCard({ name: lm.name, text: lm.read }); } if (kind === 'GO') act({ type: 'MOVE_TO', x: lm.x, y: lm.y }); if (kind === 'SEARCH') { if (busy) return; const next = TroemereiNPC.dispatch(TN_WORLD, state, { type: 'SEARCH', landmark: lm.id }); const got = (TN_WORLD.items || []).filter(it => next.player.items[it.id] !== undefined && (state.player.items || {})[it.id] === undefined); setState(next); setToast((next.logs[next.logs.length - 1] || {}).text || ''); if (got.length) setFound(got); } return; }
    const n = state.npcs.find(v => v.id === m.id);
    if (kind === 'TALK') { setTalk({ npc: m.id, idx: 0, shown: 0, cut: false, fresh: true }); setText(''); return; }
    if (kind === 'LOOK') { setToast(trNpc(m.id).name + ' · ' + TR_IMP[n.mode] + ' (0초)'); return; }
    act({ type: kind, npcId: m.id });
  }

  // ---------- 1:1 대화 화면 ----------
  if (talk) {
    const n = talk.npc ? state.npcs.find(v => v.id === talk.npc) : null;
    const def = n ? trNpc(talk.npc) : { name: '상황', color: '#6b7a8c', symbol: '…' };
    const sp = line && !line.narration ? (TN_WORLD.npcs.find(x => trNameIs(x, line.speaker)) || null) : null;
    // 지금 보일 인물: 이 줄까지 마지막으로 말한 사람(서술 줄은 직전 화자 유지). 없으면 대화 상대.
    let who = n ? { npc: trNpc(talk.npc), id: talk.npc, expr: '' } : null;
    if (line) for (let i = talk.idx; i >= 0; i--) { const L = tlines[i]; if (!L.narration) { const m = TN_WORLD.npcs.find(x => trNameIs(x, L.speaker)); who = { npc: m ? trNpc(m.id) : { name: L.speaker, color: '#6b7a8c', symbol: '?' }, id: m ? m.id : '', expr: L.expression, pose: L.pose || '' }; break; } }
    const ch = who && who.id && (TR_A.chars || {})[who.id];
    const face = ch ? trFace(ch, who.expr) : '';
    const bg = trUrl(trBgOf(trArea(state.player.x, state.player.y)));
    const boxBottom = canInput ? 92 : 5;
    return <div className="tr-out" ref={outRef} style={{ height: TR_H * scale }}><style>{TN_CSS}</style>
      <div className="tr-card" style={{ transform: `scale(${scale})`, background: TR_BG[Math.max(0, area)] }}>
        <div className="tr-talk">
          {bg && !badImg[bg] ? <img src={bg} alt="" onError={() => setBadImg(v => ({ ...v, [bg]: true }))} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
          <div key={'fx' + talk.idx + (talk.local ? 'L' : '')} className={'tr-tfx' + (line && line.fx ? ' ' + line.fx : '')}>
          {who && who.id ? trActor(who.id, who.expr, who.pose, u => setBadImg(v => ({ ...v, [u]: true })), badImg, !!line && !line.narration && !full && !!sp && sp.id === who.id) : who ?
            <svg viewBox="0 0 360 540" style={{ position: 'absolute', inset: 0 }} aria-hidden="true"><ellipse cx="180" cy="520" rx="150" ry="230" fill={who.npc.color} opacity=".55" /><circle cx="180" cy="190" r="78" fill={who.npc.color} opacity=".9" /><text x="180" y="212" textAnchor="middle" fontSize="64" fontWeight="700" fill="#14212c">{who.npc.symbol}</text></svg> : null}
          </div>
          {line && line.fx === 'flash' ? <div key={'fl' + talk.idx} className="tr-flash" /> : null}
          {line && line.fx === 'crack' ? <div key={'cr' + talk.idx}>{trShards()}</div> : null}
          {talk.news ? <div className="tr-newswrap">{trNews(talk.news)}</div> : null}
          {debug && talk.npc && !sent ? (() => { const D = trDebugTalk(state, talk.npc), play = b => setTalk(v => ({ ...v, local: TroemereiTalk.paginate(b.lines), idx: 0, shown: 0, fresh: false, done: false }));
            const rv = sc => { const v = (((state.player.rel || {})[talk.npc]) || {})[sc]; return v === undefined ? null : v; }, relBtn = (sc, d2) => setState(v => { const x = TroemereiNPC.clone(v); TroemereiNPC.relAdd(TN_WORLD, x, talk.npc, { [sc]: d2 }); return x; });
            return <>
            {/* 왼쪽 위: 관계 인사 / 오른쪽 위(배터리 칸 자리): 세로 버튼 줄 / 왼쪽 아래: 관계 ± (2026-11-29 사용자 지정 배치) */}
            {D.greet ? <div className="tr-dbg-greet"><button onClick={() => play(D.greet)}>관계 인사</button></div> : null}
            <div className="tr-dbgcol"><button className="hd" onClick={() => setDbgOpen(v => !v)}>디버그 {dbgOpen ? '▾' : '▸'}</button>
              {dbgOpen ? <div className="ls">
                {talk.local ? <button className="end" onClick={() => setTalk(v => ({ ...v, local: null, fresh: true, idx: 0, shown: 0 }))}>■ 시험 끝</button> : null}
                <button className={dbgPlay ? 'on' : ''} onClick={() => setDbgPlay(v => !v)}>직접 재생 {dbgPlay ? '켬' : '끔'}</button>
                <button onClick={() => play(D.faces)}>{D.faces.label}</button>
                {D.tests.map((b, i) => <button key={i} onClick={() => play(b)}>{b.label}</button>)}</div> : null}</div>
            <div className="tr-dbgrel" style={{ bottom: line ? boxBottom + 116 : boxBottom + 6 }}>
              {TR_REL.map(sc => { const v = rv(sc.id), lv = TroemereiNPC.relLevel(TN_WORLD, state, talk.npc, sc.id);
                return <div key={sc.id}><span>{sc.name} {v === null ? '—' : sc.levels[lv - 1] + ' ' + v}</span><button disabled={v === null} onClick={() => relBtn(sc.id, -20)}>{sc.name} －</button><button disabled={v === null} onClick={() => relBtn(sc.id, 20)}>{sc.name} ＋</button></div>; })}</div>
            </>; })() : null}
          <div className="tr-hud"><span className="tr-pill">{def.name} · {trArea(n ? n.x : state.player.x, n ? n.y : state.player.y)}</span><span style={{ flex: 1 }} /><span className="tr-pill tr-time">{TroemereiNPC.clock(state.clock)}</span></div>
          <div className="tr-toast" style={{ right: 'auto' }}>{closed ? '조사 시간이 끝났다 · 대화를 마치면 재판으로' : toast || (n ? TR_IMP[n.mode] : '행동의 결과')}</div>
          {line ? <div className="tr-box" data-adv="1" style={{ bottom: boxBottom }} onClick={() => { if (talk.cut) return; if (!full) setTalk(v => ({ ...v, shown: chars.length })); else if (!lastLine) setTalk(v => ({ ...v, idx: v.idx + 1, shown: 0 })); else if (talk.fetch) return; else if (talk.block) { setToast(talk.block); setTalk(null); } }}>
            <div className="tr-name"><b style={{ color: sp ? sp.color : '#b9c9d6' }}>{line.narration ? '서술' : line.speaker}{line.expression ? ' · ' + line.expression : ''}</b><span>{talk.local && !talk.block ? '시험 · ' : ''}{talk.idx + 1}/{tlines.length}{talk.cut ? ' · 멈춤' : full ? ' ▼' : ''}</span></div>
            <div className={'tr-line' + (line.narration ? ' narr' : '')}>{trTyped(segsL, talk.shown)}</div>
            <div className="tr-ctl" onClick={e => e.stopPropagation()}>
              <button disabled={talk.idx < 1 || talk.cut} onClick={() => setTalk(v => ({ ...v, idx: v.idx - 1, shown: 0 }))}>‹</button>
              <button disabled={lastLine || talk.cut} onClick={() => setTalk(v => ({ ...v, idx: v.idx + 1, shown: 0 }))}>›</button>
              <button disabled={talk.cut} onClick={() => setTalk(v => ({ ...v, shown: 0 }))}>↺</button>
              <span style={{ flex: 1 }} />
              {!(lastLine && full) && !talk.cut && !talk.block ? <button disabled={busy} onClick={() => { setTalk(v => ({ ...v, cut: true })); setText(''); }}>끼어들기</button> : null}
              {talk.cut ? <button onClick={() => setTalk(v => ({ ...v, cut: false }))}>끼어들기 취소</button> : null}
              {talk.fetch && lastLine && full ? <>
                <button className="gold" onClick={() => { setState(v => TroemereiNPC.dispatch(TN_WORLD, v, { type: 'FETCH_REPLY', npcId: talk.fetch, go: true })); setToast(trNpc(talk.fetch).name + '이(가) 곁에서 함께 간다 — 재판장으로 직접 걸어가자'); setTalk(null); }}>같이 가자</button>
                <button onClick={() => { setState(v => TroemereiNPC.dispatch(TN_WORLD, v, { type: 'FETCH_REPLY', npcId: talk.fetch, go: false })); setToast(trNpc(talk.fetch).name + '이(가) 먼저 내려갔다'); setTalk(null); }}>조금만 있다 갈게</button></>
                : <button disabled={busy || talk.cut} onClick={endTalk}>{lastLine && full ? '대화 끝' : '넘기고 닫기'}</button>}
            </div></div> : null}
          {canInput ? <div className="tr-in">
            {drop && n ? <div className="tr-drop">
              {n.mode === 'accompany' ? <button onClick={() => talkAction('RELEASE')}>동행 종료</button> : <button disabled={n.mode === 'busy' || (n.intent && !n.intent.interruptible)} onClick={() => talkAction('ACCOMPANY')}>동행 요청</button>}
              <button onClick={() => talkAction('LOOK')}>관찰 (0초)</button>
              {(TN_WORLD.items || []).filter(it => (state.player.items || {})[it.id] !== undefined).map(it => <button key={it.id} className={pres === it.id ? 'on' : ''} onClick={() => { setPres(v => v === it.id ? '' : it.id); setDrop(false); }}>제시: {it.name}</button>)}
              {!(TN_WORLD.items || []).some(it => (state.player.items || {})[it.id] !== undefined) ? <button disabled>제시할 증거 없음</button> : null}
            </div> : null}
            <div className="tr-in-top">{n ? <button onClick={() => setDrop(v => !v)}>행동 ▾</button> : null}<button onClick={() => setText(v => v + '**')}>*</button><button onClick={() => setText(v => v + '""')}>"</button>
              {pres ? <button className="tr-pres" onClick={() => setPres('')}>제시: {((TN_WORLD.items || []).find(x => x.id === pres) || {}).name} ✕</button> : null}
              <span style={{ flex: 1 }} />{talk.cut ? <span className="tr-mut">끊은 뒤 대사는 무효</span> : !line ? <button onClick={endTalk}>대화 끝</button> : null}</div>
            <div style={{ display: 'flex', gap: 4 }}><textarea className="tr-ta" rows={2} value={text} placeholder={debug && dbgPlay && talk.npc && !talk.cut ? '(직접 재생) 대사나 <Troemerei d=\'…\' /> 태그 — AI 호출 없음' : n ? def.name + '에게 할 말이나 행동' : '이어서 할 행동'} onChange={e => setText(e.target.value.slice(0, 500))} />
              {debug && dbgPlay && talk.npc && !talk.cut ? <button className="tr-send" disabled={!text.trim()} onClick={() => { const r = trDebugPlay(text, talk.npc); if (!r.lines.length) return; setTalk(v => ({ ...v, local: TroemereiTalk.paginate(r.lines), idx: 0, shown: 0, fresh: false, done: false })); setText(''); if (r.skipped.length) setToast('직접 재생 · 대사(d)만 띄움 — ' + r.skipped.join('·') + ' 속성은 적용 안 함'); }}>재생</button>
                : <button className="tr-send" disabled={!text.trim() && !pres} onClick={() => send(talk.cut ? 'I' : 'T')}>보내기</button>}</div>
          </div> : null}
          {sent ? <div className="tr-box" style={{ bottom: 5 }}><div className="tr-line" style={{ height: 'auto' }}>전달했습니다. AI 응답의 새 화면에서 이어집니다.</div></div> : null}
          {manual ? <div className="tr-box" style={{ bottom: 5 }}><div className="tr-mut">자동 전송을 쓸 수 없는 환경입니다. 아래 내용을 복사해 채팅 입력창에 보내 주세요.</div>
            <textarea className="tr-ta" readOnly rows={5} value={manual} onFocus={e => e.target.select()} /><button style={{ height: 28 }} onClick={() => setManual('')}>닫기</button></div> : null}
          {syncOpen && !manual ? <div className="tr-box" style={{ bottom: 5 }}>
            <div className="tr-mut">{boot.freeInfo && boot.freeInfo.src === 'other' ? '다른 판의 화면 상태만 있어서' : '바로 앞 화면의 최신 상태를 받지 못해'} 마지막으로 채팅에 보낸 시점({trHM(boot.freeInfo ? boot.freeInfo.from : state.clock)})에서 이어졌습니다. 바로 앞 카드의 단말 → 설정 → 「상태 코드 복사」 뒤 여기에 붙이면, 그 최신 상태에서 이번 행동의 시간을 다시 계산합니다.</div>
            <textarea className="tr-ta" rows={2} value={syncText} onChange={e => setSyncText(e.target.value)} placeholder="바로 앞 카드의 상태 코드" />
            <div style={{ display: 'flex', gap: 6 }}><button style={{ height: 28, flex: 1 }} disabled={!syncText.trim()} onClick={syncApply}>최신 상태로 맞추기</button><button style={{ height: 28 }} onClick={() => setSyncOpen(false)}>그대로 두기</button></div></div> : null}
        </div></div></div>;
  }

  // ---------- 재판 화면 ----------
  if (ckShow) return trCheckin();
  const investigating = TroemereiNPC.inInvestigation(TN_WORLD, state);
  if (state.trial && !talk && !investigating) return trTrialScreen();

  // ---------- 탐색 화면 ----------
  const vis = state.npcs.filter(n => debug || trVisible(state, n));
  const mn = menu && menu.kind === 'npc' ? state.npcs.find(v => v.id === menu.id) : null;
  const ml = menu && menu.kind === 'lm' ? TN_WORLD.map.landmarks.find(l => l.id === menu.id) : null;
  const dist = mn ? Math.abs(p.x - mn.x) + Math.abs(p.y - mn.y) : 0;
  const talkOk = !!mn && dist <= (TN_WORLD.talkRange || 2) && trVisible(state, mn);
  const near = dist <= 1, canAcc = near && mn && mn.mode !== 'busy' && mn.mode !== 'accompany' && (!mn.intent || mn.intent.interruptible);
  const caller = TroemereiNPC.caller(TN_WORLD, state);
  const recent = state.logs.filter(e => e.visible && e.type === 'world' && state.clock - e.time < 600).slice(-1)[0];
  const nextNote = trNotices(state.clock, state.clock + 86400)[0];
  return <div className="tr-out" ref={outRef} style={{ height: TR_H * scale }}><style>{TN_CSS}</style>
    <div className="tr-card" style={{ transform: `scale(${scale})` }}>
      <div ref={svgRef} className="tr-map" onClick={tapMap}>
        <div className="tr-world" style={{ width: TN_WORLD.map.width * TR_CELL, height: TN_WORLD.map.height * TR_CELL, transform: `translate(${-camX}px,${-camY}px)`, transition: roomChanged ? 'none' : undefined,
          clipPath: 'none' }}>
          {(TR_A.mapOverlays || []).filter(o => !(o.unless && state.flags[o.unless]) && !(o.if && !state.flags[o.if])).map(o => <img key={o.src} className="tr-px" src={trUrl(o.src)} alt="" style={{ position: 'absolute', left: o.x * TR_CELL, top: o.y * TR_CELL, width: o.w * TR_CELL, height: o.h * TR_CELL, zIndex: 1, pointerEvents: 'none' }} />)}
          {TR_A.map && !badImg[trUrl(TR_A.map.src)] ? <img className="tr-px" src={trUrl(TR_A.map.src)} alt="" onError={() => setBadImg(v => ({ ...v, [trUrl(TR_A.map.src)]: true }))} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} />
            : <svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%">{trStaticLayer()}</svg>}
          {TN_WORLD.map.areas.map((a, i) => i === room ? null : <div key={'f' + i} className="tr-fog" style={{ left: a.x0 * TR_CELL, top: a.y0 * TR_CELL - 18, width: (a.x1 - a.x0 + 1) * TR_CELL, height: (a.y1 - a.y0 + 1) * TR_CELL + 18, opacity: debug ? .3 : .74 }} />)}
          <svg style={{ position: 'absolute', inset: 0, overflow: 'visible' }} width="100%" height="100%" pointerEvents="none">
            {(preview ? preview.path : p.route).map((q, i) => <circle key={i} cx={(q.x + .5) * TR_CELL} cy={(q.y + .5) * TR_CELL} r={i === (preview ? preview.path : p.route).length - 1 ? 7 : 3.5} fill={preview ? '#f6e3b4' : '#f2c46d'} opacity={preview ? .9 : .75} stroke="#3a2a14" strokeWidth="1" />)}
            {ml ? [[ml.x, ml.y], ...(ml.hit || [])].map(([hx, hy], i) => <rect key={i} x={hx * TR_CELL + 2} y={hy * TR_CELL + 2} width={TR_CELL - 4} height={TR_CELL - 4} rx="6" fill="none" stroke="#f6d48a" strokeWidth="2" strokeDasharray={i ? '4 3' : ''} />) : null}
          </svg>
          {(TN_WORLD.map.guards || []).filter(G => !state.flags[G.open] && G.stand && trArea(p.x, p.y) === G.area).map(G => <div key={'g' + G.id} className="tr-ch" style={{ transform: `translate(${G.stand[0] * TR_CELL}px,${G.stand[1] * TR_CELL}px)` }}><div className="tr-shadow" /><div className="tr-hosttok">{trHostSil()}</div><div className="tr-tag" style={{ borderColor: '#e9c98c' }}>{G.who}</div></div>)}
          {[...vis.map(n => ({ id: n.id, x: n.x, y: n.y, n })), { id: 'player', x: p.x, y: p.y, n: null }].sort((a, b) => a.y - b.y).map(c => trCharSprite(c, animRef, movedRef, menu && menu.id === c.id, badImg, state.player.look))}
        </div>
        <div key={'fade' + room} className="tr-fade" />
      </div>
      {(() => { const b = TroemereiNPC.battery(TN_WORLD, state); return b && b.dead ? <div className="tr-over"><div><b>팔찌의 전지가 다 되었다</b><div className="tr-mut" style={{ margin: '8px 0 12px' }}>전지가 빠진 채로 1분이 지났다. ……의식이 멀어진다.</div>
        <button onClick={() => { setState(TroemereiNPC.createWorld(TN_WORLD)); }}>처음부터</button></div></div> : null; })()}
      {guardMsg ? <div className="tr-over" {...(guardMsg.over ? {} : { 'data-adv': '1' })} onClick={() => { if (!guardMsg.over) setGuardMsg(null); }}><div className="tr-guard"><div className="tr-guard-sil">{trHostSil()}</div><b>{guardMsg.who}</b><p>{guardMsg.text}</p>
        {guardMsg.over ? <><div className="tr-mut" style={{ marginBottom: 10 }}>게임 오버 — 규칙을 어겼다.</div><button onClick={() => { setGuardMsg(null); setState(TroemereiNPC.createWorld(TN_WORLD)); }}>처음부터</button></> : <div className="tr-mut">눌러서 닫기</div>}</div></div> : null}
      <div className="tr-batrow">{trBatPill(state, () => setSheet('dev'))}</div>
      {(() => { const b = TroemereiNPC.battery(TN_WORLD, state); if (!b || b.dead || b.left > 60) return null;
        return <button className="tr-batwarn" onClick={() => setSheet('dev')}>{b.left > 0 ? '⚠ 팔찌 전지가 1분도 남지 않았다 (' + b.left + '초) — 눌러서 교체' : '⚠ 전지가 다 됐다! ' + Math.max(0, 60 + b.left) + '초 안에 갈아 끼우지 않으면 위험하다 — 눌러서 교체'}</button>; })()}
      <div className="tr-hud"><span className="tr-pill tr-area"><i />{RM.name}</span><span className="tr-pill tr-time">{state.day}일 {TroemereiNPC.clock(state.clock)}</span><span style={{ flex: 1 }} />
        <button className="tr-hbtn" disabled={busy} title="10초 진행" onClick={() => { setPreview(null); setState(v => TroemereiNPC.dispatch(TN_WORLD, v, { type: 'WAIT', seconds: 10 })); }}>+10초</button><button className="tr-hbtn" onClick={() => setSheet('rest')}>휴식</button><button className="tr-hbtn" onClick={() => setSheet('note')}>노트</button><button className="tr-hbtn" aria-label="메뉴" onClick={() => setSheet('home')}>≡</button></div>
      {investigating ? (() => { const ph = TN_WORLD.trials[state.trial.i].phases[state.trial.phase]; return <div className="tr-inv"><b>{ph.label || '조사 중'}</b><span>{ph.find ? '' : '마감 ' + trHM(state.trial.sub)}</span>
        {ph.declare ? <button disabled={busy} onClick={() => trialNext()}>조사 끝 · 재판으로</button> : ph.find ? null : <span className="tr-mut">마감이 되면 재판이 열린다</span>}</div>; })()
        : (TN_WORLD.cases || []).filter(c => ((state.cases || {})[c.id] || [])[0] === 1).map(c => { const l = TN_WORLD.map.landmarks.find(x => x.id === c.spot); const vic = (c.gather || {}).victim, who = state.npcs.filter(n => n.id !== vic && !((TN_WORLD.npcs.find(x => x.id === n.id) || {}).hidden)), here = who.filter(n => TroemereiNPC.areaOf(TN_WORLD, n.x, n.y) === TroemereiNPC.areaOf(TN_WORLD, l.x, l.y)).length, inRoom = TroemereiNPC.areaOf(TN_WORLD, state.player.x, state.player.y) === TroemereiNPC.areaOf(TN_WORLD, l.x, l.y);
          return <div key={c.id} className="tr-inv"><b>사건 발생</b><span>{inRoom ? '모이는 중 ' + here + '/' + who.length + ' · 최대 ' + trHM(state.cases[c.id][1] + (c.wait || 600)) + '까지 기다림' : trArea(l.x, l.y) + '(으)로 모인다'}</span></div>; })}
      <div className="tr-offnote">입력창에 직접 치면 마지막 전송 시점으로 돌아갑니다</div>
      <div className="tr-toast">{toast || (recent ? trHM(recent.time) + ' ' + recent.text : nextNote ? '다음 공지 ' + trHM(nextNote.t) + ' ' + nextNote.n.text + (nextNote.n.place ? ' · ' + nextNote.n.place : '') : '인물·물건을 누르면 행동을 고를 수 있다')}</div>
      {caller && !found && !menu && !preview ? <div className="tr-call"><div><b>{trJosa(trNpc(caller.id).name, '이', '가')}</b> 다가와 말을 걸었다{wokeBy === caller.id ? ' · 깜빡 잠들어 있었다' : ''}</div>
        <div style={{ display: 'flex', gap: 5, marginTop: 5 }}><button className="tr-callyes" disabled={busy} onClick={() => answerCall(caller.id)}>돌아본다</button><button disabled={busy} onClick={() => { act({ type: 'DISMISS_CALL', npcId: caller.id }); setWokeBy(''); }}>나중에</button></div></div> : null}
      {found ? <div className="tr-found" onClick={() => setFound(null)}><div className="tr-found-h">증거 획득</div>{found.map(it => <div key={it.id}><b>{it.name}</b><div className="tr-mut">{it.desc}</div></div>)}<div className="tr-mut" style={{ textAlign: 'right' }}>눌러서 닫기 · 노트 › 증거</div></div> : null}
      <div className="tr-padbase" />
      {[[0, -1, 38, 425, 0], [-1, 0, 4, 459, 270], [1, 0, 72, 459, 90], [0, 1, 38, 493, 180]].map(([dx, dy, x, y, r]) => <button key={r} className="tr-pad" style={{ left: x, top: y }} disabled={busy} onPointerDown={e => { e.preventDefault(); padDown(dx, dy); }} onPointerUp={padUp} onPointerLeave={padUp} onPointerCancel={padUp}>
        <svg width="14" height="14" viewBox="0 0 14 14" style={{ transform: `rotate(${r}deg)` }}><path d="M7 2 L12.5 11 L1.5 11 Z" fill="currentColor" /></svg></button>)}
      {preview && !menu ? <div className="tr-preview" onClick={() => setPreview(null)}>{preview.path.length}칸 · {preview.sec}초 걸림 — 같은 칸을 한 번 더 누르면 출발</div> : null}
      {mn ? <div className="tr-menu"><div className="tr-menu-h"><b>{trNpc(mn.id).name}</b><span>{dist}칸 · {TR_IMP[mn.mode]}</span></div>
        <div className="tr-menu-g">
          <button disabled={!talkOk || busy} onClick={() => menuDo('TALK')}>대화</button>
          <button disabled={!canAcc || busy} onClick={() => menuDo('ACCOMPANY')}>동행 요청</button>
          <button disabled={mn.mode !== 'accompany' || busy} onClick={() => menuDo('RELEASE')}>동행 종료</button>
          <button disabled={busy} onClick={() => menuDo('LOOK')}>관찰 0초</button></div>
        {!near ? <div className="tr-menu-why">{talkOk ? '동행은 바로 옆 칸에서 할 수 있다' : '대화는 ' + (TN_WORLD.talkRange || 2) + '칸 안(사이가 막히지 않을 때), 동행은 바로 옆 칸에서 할 수 있다'}</div> : mn.mode === 'busy' ? <div className="tr-menu-why">지금은 하던 일에 집중하고 있다</div> : null}</div> : null}
      {ml ? <div className="tr-menu"><div className="tr-menu-h"><b>{ml.name}</b><span>{Math.abs(p.x - ml.x) + Math.abs(p.y - ml.y)}칸</span></div>
        <div className="tr-menu-g"><button onClick={() => menuDo('LOOK')}>관찰 0초</button><button onClick={() => menuDo('SEARCH')}>조사</button><button onClick={() => menuDo('GO')}>여기로 이동</button><button onClick={() => setMenu(null)}>닫기</button></div></div> : null}
      {readCard && !menu ? <div className="tr-menu" onClick={() => setReadCard(null)}><div className="tr-menu-h"><b>{readCard.name}</b><span>눌러서 닫기</span></div><div className="tr-read">{readCard.text}</div></div> : null}
      {sent ? <div className="tr-preview" style={{ left: 112 }}>전달했습니다. 새 화면에서 이어집니다.</div> : null}
      {gal ? trGallery(gal, setGal, badImg, setBadImg) : null}
      {sheet ? trSheet({ onDev: d => { setState(v => { let x = TroemereiNPC.dispatch(TN_WORLD, v, { type: 'DEVICE', ...d }); if (d.op === 'swap') x = TroemereiNPC.advance(TN_WORLD, x, 60); return x; }); }, onDbg: (fn, msg, close) => { setState(v => { const x = TroemereiNPC.clone(v); fn(x); return x; }); if (msg) setToast(msg); if (close) setSheet(''); }, onGal: () => { setGal({ id: TN_WORLD.npcs[0].id, pose: 'default', face: '기본' }); setSheet(''); }, onLook: () => { setCk(state.player.look || AV_DEFAULT); setSheet(''); }, onRel: (id, sc, d2) => setState(v => { const x = TroemereiNPC.clone(v); TroemereiNPC.relAdd(TN_WORLD, x, id, { [sc]: d2 }); return x; }), onPers: (id, d2) => setState(v => { const x = TroemereiNPC.clone(v); TroemereiNPC.persAdd(TN_WORLD, x, { [id]: d2 }); return x; }), dbgCol, setDbgCol, ev: boot.ev, heard: heardRef.current || (k ? { raw: String(k), accepted: [], rejected: [], wait: true } : null), free, tab: sheet, setTab: setSheet, state, debug, setDebug, busy, rest: { h: restH, setH: setRestH, mi: restM, setMi: setRestM }, onSkip: skipTo, onTrial: code => { setState(TroemereiNPC.startTrial(TN_WORLD, state, code)); setSheet(''); setTv({ reply: false, idx: 0, shown: 0, stmt: 0, drawer: false, vote: '', ev: '', fx: '', voted: false, g: {} }); }, onTrialAt: (code, n) => { let x = TroemereiNPC.startTrial(TN_WORLD, state, code); for (let i = 0; i < n; i++) x = TroemereiNPC.trialStep(TN_WORLD, x, 'NEXT'); setState(x); setSheet(''); setTv({ reply: false, idx: 0, shown: 0, stmt: 0, drawer: false, vote: '', ev: '', fx: '', voted: false, g: {} }); }, onUnstuck: () => { const n = TroemereiNPC.dispatch(TN_WORLD, state, { type: 'UNSTUCK' }); setState(n); setSheet(''); setToast((n.logs[n.logs.length - 1] || {}).text || ''); }, pick, setPick,
        onWait: sec => { act({ type: 'WAIT', seconds: sec }); setSheet(''); }, codeText, setCodeText,
        onRestore: () => { try { const v = TroemereiNPC.applyTalk(TN_WORLD, TroemereiCodec.unpack(TN_WORLD, codeText.trim()), 0); setState(v); trLatestPut(v, true); setSheet(''); setToast('상태 코드를 복원했습니다'); } catch (e) { setToast('복원 실패: ' + e.message); } },
        onFree: () => { setSheet('free'); setText(''); }, text, setText, send, sent }) : null}
    </div></div>;
}

