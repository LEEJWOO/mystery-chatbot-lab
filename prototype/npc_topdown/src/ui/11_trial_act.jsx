//@조각 11_trial_act — 본체 안 — 재판 처리(trialRight/Wrong·쟁점 카드·castVote·trReel·sendRebut) (원래 component.jsx 774~823줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
  // ---------- 재판 ----------
  const resetTv = { idx: 0, shown: 0, stmt: 0, drawer: false, vote: '', ev: '', voted: false, g: {}, votes: null, vn: 0, rl: 0, objc: 0, ij: false };
  const trKey = st => st && st.trial ? st.trial.i + ':' + st.trial.phase : '';
  const trAt = key => key && trKey(stRef.current) === key; // 타이머가 돌 때 아직 그 재판·그 단계인가
  const trNextIf = key => setState(v => trKey(v) === key ? TroemereiNPC.trialStep(TN_WORLD, v, 'NEXT') : v);
  function trialWrong(key) { if (key && !trAt(key)) return; const cur = stRef.current || state; if (!cur.trial || trLock.current === trKey(cur)) return; const h = TroemereiNPC.trialHit(TN_WORLD, cur); setState(h.state); trLock.current = ''; setTv(v => ({ ...v, drawer: false, fx: h.result })); if (h.result === 'hit') setTimeout(() => setTv(v => ({ ...v, fx: v.fx === 'hit' ? '' : v.fx })), 800); }
  // 정답: 도장(+모순이면 화면 깨짐) → 다음 단계
  // 지금 끝내는 단계가 어떤 쟁점의 마지막 단계면, 그 쟁점의 답 카드가 표시줄로 날아간다
  function flyFor(st, at) { const T = st.trial; if (!T) return null; const TR = TN_WORLD.trials[T.i], ph = TR.phases[at]; if (!ph || !ph.issue) return null;
    let last = -1; TR.phases.forEach((p, i) => { if (p.issue === ph.issue) last = i; }); const k = (TR.issues || []).findIndex(x => x.id === ph.issue);
    return last === at && k >= 0 ? { k, text: TR.issues[k].a } : null; }
  function flyGo(fl) { if (fl) setTimeout(() => setTv(v => ({ ...v, fly: v.fly === fl ? null : v.fly })), 1500); return fl; }
  function trialRight(label, wait, cut) {   // cut: 맞힌 뒤 플레이어 「반론!」 컷인(12-06 — 논스톱에서 탄환으로 틈을 찔렀을 때)
    const key = trKey(state); if (!key || trLock.current === key) return; trLock.current = key; // 연출 대기 중 중복 입력 잠금
    const fl = flyFor(state, state.trial.phase); setTv(v => ({ ...v, drawer: false, fx: label || 'ok' }));
    if (cut) setTimeout(() => { if (trAt(key)) setTv(v => ({ ...v, fx: '', objc: 1 })); }, wait || 1100);
    setTimeout(() => { if (!trAt(key)) return; trNextIf(key); setTv(v => ({ ...v, ...resetTv, fx: '', fly: flyGo(fl) })); }, (wait || 1100) + (cut ? 1150 : 0));
  }
  function trialNext() { const key = trKey(state); if (!key || trLock.current === key) return; trLock.current = key; const fl = flyFor(state, state.trial.phase); trNextIf(key); setTv(v => ({ ...v, ...resetTv, fly: flyGo(fl) })); }
  // 투표: 나 → 다른 참가자들이 한 명씩. 각자 자기 판단(ph.beliefs, 없으면 정답)대로 찍되, 나를 깊이 믿는 사람(신뢰 ph.follow단계 이상)은 내 표를 따른다.
  // 최다 득표가 하나면 그 사람으로 결정(동률이면 표가 갈림 = 실패). 결정이 정답이면 다음, 아니면 체력 -1.
  function castVote(ph) {
    const me = tv.vote, voters = (ph.voters || TN_WORLD.npcs.map(n => n.id)).filter(id => id !== 'me');
    const votes = [{ id: 'me', pick: me }, ...voters.map(id => ({ id, pick: TroemereiNPC.relLevel(TN_WORLD, state, id, 'trust') >= (ph.follow || 4) ? me : ((ph.beliefs || {})[id] || ph.answer) }))];
    const cnt = {}; votes.forEach(x => { cnt[x.pick] = (cnt[x.pick] || 0) + 1; }); const top = Math.max(...Object.values(cnt)), tops = Object.keys(cnt).filter(k2 => cnt[k2] === top);
    const result = tops.length === 1 ? tops[0] : '', gap = 520, t0 = votes.length * gap + 500, key = trKey(state); if (tv.voted || trLock.current === key) return;
    setTv(v => ({ ...v, voted: true, votes, vn: 1, result }));
    votes.forEach((_, i) => i && setTimeout(() => setTv(v => ({ ...v, vn: i + 1 })), i * gap));
    setTimeout(() => setTv(v => ({ ...v, rl: 1 })), t0);
    setTimeout(() => setTv(v => ({ ...v, rl: 2 })), t0 + 60);
    setTimeout(() => setTv(v => ({ ...v, rl: 3 })), t0 + (result ? 2700 : 1400));
    setTimeout(() => { if (!trAt(key)) return; (me === ph.answer && result === ph.answer) ? trialRight('결정', 900) : (setTv(v => ({ ...v, ...resetTv })), trialWrong(key)); }, t0 + (result ? 3900 : 2600));
  }
  function trReel(ph, tv) {
    const opts = ph.options, H = 120, idx = Math.max(0, opts.indexOf(tv.result)), strip = Array.from({ length: 7 }, () => opts).flat();
    const y = tv.rl >= 2 && tv.result ? -(6 * opts.length + idx) * H : 0;
    return <div className="tr-reelwrap"><div className="tr-reel-t">투표 결과</div>
      {tv.result ? <div className="tr-reel"><div className="tr-reel-strip" style={{ transform: `translateY(${y}px)`, transition: tv.rl >= 2 ? 'transform 2.5s cubic-bezier(.12,.7,.18,1)' : 'none' }}>
        {strip.map((id, i) => <div key={i} className="tr-reel-cell">{trPortrait(id, 96, 116)}</div>)}</div></div> : <div className="tr-reel split">표가 갈렸다</div>}
      <div className={'tr-reel-name' + (tv.rl >= 3 ? ' on' : '')}>{tv.result ? trNpc(tv.result).name : '결정 없음'}</div></div>;
  }
  // 장면 속 자유 발언(S, 12-03): 플레이어가 쓴 말을 그대로 보내고, 응답(몇 명의 반응 + 거짓말 판정 l)을 받으면 다음 고정 단계로
  function sendSpeak(ph) {
    const msg = trText.trim(); if (!msg || busy) return;
    const TR = TN_WORLD.trials[state.trial.i], next = { ...TroemereiNPC.clone(state), pend: ph.npc || null, pk: 'S', pc: Array.from(msg).length };
    const here = state.npcs.filter(n => trHere(state, n.id)).map(n => trNpc(n.id).name);
    const ctx = [meLine(next), ...(ph.ctx || []), '함께 있는 사람: ' + here.join(', '), '응답: 이 자리의 몇 명이 자연스럽게 반응(2~5줄). 태그 끝에 l=\'의도적 거짓말 횟수(0~9, 판정이 어려우면 ?)\'. 판정 값·이유는 대사에 쓰지 않는다.'].filter(Boolean);
    const message = TroemereiTalk.handoff({ kind: 'S', target: ph.npc ? trNpc(ph.npc).name : '', where: TR.stage || trArea(state.player.x, state.player.y), time: next.day + '일 ' + trHM(next.clock), marks: TroemereiNPC.markers(TN_WORLD, next), ctx, text: msg, code: TroemereiCodec.pack(TN_WORLD, next) });
    if (typeof sendMessage !== 'function') { setManual(message); return; }
    try { const r = sendMessage(message); setSent(message); setTrText(''); if (r && typeof r.then === 'function') r.then(v => { if (v === false) setSent(''); }, () => { setSent(''); setToast('전송 실패 · 다시 보내 주세요'); }); }
    catch (err) { setToast('전송 실패: ' + err.message); }
  }
  // 장면 속 끼어들기(J, 12-07): 고정 장면 대사 도중 플레이어가 끼어든다. 지금 줄 번호를 trial.sub에 남겨, 반응을 본 뒤 그 줄부터 원래 장면으로 돌아온다.
  // AI에는 직전 대사와 아직 나오지 않은 대사를 함께 준다(먼저 말하거나 결과를 바꾸지 않게). 거짓말 판정·관계 변화는 없다(성향 p만).
  function sendInterject(all, idx) {
    const msg = trText.trim(); if (!msg || busy) return;
    const TR = TN_WORLD.trials[state.trial.i], next = { ...TroemereiNPC.clone(state), pend: null, pk: 'J', pc: Array.from(msg).length };
    next.trial = { ...next.trial, sub: idx };
    const say = L => (L.who === 'host' ? TR_HOST.name : L.who === 'me' ? '나' : L.who ? (L.name || trNpc(L.who).name) : '서술') + ': ' + trUserName(state, String(L.text)).replace(/\[\[|\]\]|<<|>>|\(\(|\)\)/g, '');
    const here = state.npcs.filter(n => trHere(state, n.id)).map(n => trNpc(n.id).name);
    const ctx = [meLine(next), '장면: ' + TR.title + ' · ' + (TR.stage || '') + ' · 진행 중인 고정 장면에 플레이어가 끼어들었다', '함께 있는 사람: ' + here.join(', ') + ', 지배인',
      '지금까지(마지막 줄까지 들었다): ' + all.slice(Math.max(0, idx - 4), idx + 1).map(say).join(' / '),
      idx + 1 < all.length ? '이어질 내용(아직 나오지 않음 — 먼저 말하지 말 것): ' + all.slice(idx + 1, idx + 7).map(say).join(' / ') : '',
      '응답: 이 자리의 몇 명이 1~4줄로 반응하고, 원래 이야기로 돌아갈 여지를 남긴다. 장면의 결론·결정을 바꾸지 않는다. 흐름을 크게 벗어나는 행동은 그 자리 인물이나 지배인이 말리거나 넘긴다.'].filter(Boolean);
    const message = TroemereiTalk.handoff({ kind: 'J', target: '', where: TR.stage || trArea(state.player.x, state.player.y), time: next.day + '일 ' + trHM(next.clock), marks: TroemereiNPC.markers(TN_WORLD, next), ctx, text: msg, code: TroemereiCodec.pack(TN_WORLD, next) });
    if (typeof sendMessage !== 'function') { setManual(message); return; }
    try { const r = sendMessage(message); setSent(message); setTrText(''); if (r && typeof r.then === 'function') r.then(v => { if (v === false) setSent(''); }, () => { setSent(''); setToast('전송 실패 · 다시 보내 주세요'); }); }
    catch (err) { setToast('전송 실패: ' + err.message); }
  }
  function sendRebut(ph) {
    const msg = trText.trim(); if (!msg || busy) return;
    const it = (TN_WORLD.items || []).find(x => x.id === tv.ev), npc = trNpc(ph.npc), TR = TN_WORLD.trials[state.trial.i];
    const next = { ...TroemereiNPC.clone(state), pend: ph.npc, pk: 'R', pc: Array.from(msg).length };
    const ctx = [meLine(next), '재판: ' + TR.title + ' · 반론 상대 ' + npc.name, trRelLine(next, ph.npc) ? npc.name + ' → 플레이어: ' + trRelLine(next, ph.npc) : '', npc.name + '의 주장: ' + (ph.claim || (ph.lines || []).map(L => String(L.text).replace(/[{}]/g, '')).join(' ')), ph.goal ? '판정 기준(플레이어에게 비공개): ' + ph.goal : '', '제시한 증거: ' + (it ? it.name + '(' + it.desc + ')' : '없음'), settledLine(next), clueLine(next), evidLine(next)];
    const message = TroemereiTalk.handoff({ kind: 'R', target: npc.name, where: '재판장', time: next.day + '일 ' + trHM(next.clock), marks: TroemereiNPC.markers(TN_WORLD, next), ctx, text: msg, code: TroemereiCodec.pack(TN_WORLD, next) });
    if (typeof sendMessage !== 'function') { setManual(message); return; }
    try { const r = sendMessage(message); setSent(message); setTrText(''); if (r && typeof r.then === 'function') r.then(v => { if (v === false) setSent(''); }, () => { setSent(''); setToast('전송 실패 · 다시 보내 주세요'); }); }
    catch (err) { setToast('전송 실패: ' + err.message); }
  }
