//@조각 20_map_debug — 모듈 — 칸 지도 trStaticLayer, 디버그 상자 trDebugBox, 갤러리 trGallery (원래 component.jsx 1407~1473줄. build.mjs가 src/ui/*.jsx를 이름순으로 이어 붙이고 이 첫 줄은 뺀다)
// 움직이지 않는 지도 층: 한 번만 만들고 다시 그리지 않는다.
// 움직이지 않는 지도 층(함수 호출로 사용: 대문자 이름은 UUMMAI가 별도 컴포넌트로 인식하므로 피한다).
// 지형 색(map.terrain): ~ 바다 · % 수영장 물 · ^ 바위 · = 건물 지붕. 없으면 벽색.
const TR_TERRAIN = { '~': '#173a57', '%': '#2a7a92', '^': '#4a443c', '|': '#6a5e4e', '=': '#5a4636' };
const trTerrain = (x, y) => { const T = TN_WORLD.map.terrain; return T ? TR_TERRAIN[(T[y] || '')[x]] : null; };
const trStaticLayer = (() => {
  let cache = null;
  return () => {
    if (cache) return cache;
    const out = [];
    TN_WORLD.map.rows.forEach((row, y) => row.split('').forEach((c, x) => { const i = TroemereiNPC.areaOf(TN_WORLD, x, y); out.push(<rect key={x + '-' + y} x={x * TR_CELL} y={y * TR_CELL} width={TR_CELL} height={TR_CELL} fill={c === '#' ? trTerrain(x, y) || '#0f1a27' : ((TN_WORLD.map.areas[i] || {}).color || TR_BG[Math.max(0, i) % TR_BG.length])} stroke="#5f7585" strokeOpacity=".09" />); }));
    // 계단·정문 등 연결 칸 표시(양 끝 모두)
    (TN_WORLD.map.links || []).forEach((L, i) => [L.a, L.b].forEach((p, j) => out.push(<g key={'k' + i + '-' + j}><rect x={p[0] * TR_CELL + 3} y={p[1] * TR_CELL + 3} width={TR_CELL - 6} height={TR_CELL - 6} rx="5" fill="#f2c46d" opacity=".28" stroke="#f2c46d" strokeOpacity=".7" /><text x={(p[0] + .5) * TR_CELL} y={(p[1] + .5) * TR_CELL + 5} fontSize="13" textAnchor="middle" fill="#f6e3b4">{/계단/.test(L.name) ? '⇅' : '⇳'}</text></g>)));
    TN_WORLD.map.landmarks.forEach(l => out.push(<g key={'l' + l.id}><rect x={l.x * TR_CELL + 6} y={l.y * TR_CELL + 6} width={TR_CELL - 12} height={TR_CELL - 12} rx="4" fill="#e0bc78" opacity=".22" /><text x={(l.x + .5) * TR_CELL} y={(l.y + .5) * TR_CELL + 6} fontSize="16" textAnchor="middle" fill="#eddbaf">{l.icon}</text></g>));
    cache = <g pointerEvents="none">{out}</g>;
    return cache;
  };
})();

// 디버그 도구: 증거·앨범·기억 즉시 획득, 깃발 켜고 끄기, 방 이동, 사건 즉시 발생, 표정·자세 갤러리
function trDebugBox(state, onDbg, onGal, onSplit) {
  const W = TN_WORLD, flags = [...new Set([...(W.debugFlags || []), ...(W.cases || []).map(c => c.flag), ...W.npcs.map(n => n.alias && n.alias.until).filter(Boolean)])];
  const tp = a => onDbg(x => { const cx = (a.x0 + a.x1) >> 1, cy = (a.y0 + a.y1) >> 1, occ = new Set(x.npcs.map(n => n.x + ',' + n.y)); let best = null;
    for (let y = a.y0; y <= a.y1; y++) for (let xx = a.x0; xx <= a.x1; xx++) if (TroemereiNPC.walkable(W, xx, y) && !occ.has(xx + ',' + y)) { const d = Math.abs(xx - cx) + Math.abs(y - cy); if (!best || d < best[0]) best = [d, xx, y]; }
    if (best) { x.player.x = best[1]; x.player.y = best[2]; x.player.route = []; } }, a.name + '(으)로 이동');
  return <div className="tr-dbgbox">
    <div className="tr-mut">디버그 도구</div>
    <div className="tr-dbgrw">
      <button onClick={() => onDbg(x => { for (const it of W.items || []) if (x.player.items[it.id] === undefined) x.player.items[it.id] = x.clock; }, '증거 전부 획득')}>증거 전부</button>
      <button onClick={() => onDbg(x => { for (const sc of W.scenes || []) if (x.player.scenes[sc.id] === undefined) x.player.scenes[sc.id] = x.clock; }, '앨범 전부 획득')}>앨범 전부</button>
      <button onClick={() => onDbg(x => { const have = new Set(x.player.mem.map(m => m[0])); for (const f of W.facts || []) if (!have.has(f.id) && (f.player || f.seen)) x.player.mem.push([f.id, 0, x.clock]); }, '기억 전부 획득(플레이어가 알 수 있는 것만)')}>기억 전부</button>
      <button onClick={() => onDbg(x => { x.player.items = {}; x.player.given = {}; x.player.scenes = {}; }, '증거·앨범 비움')}>비우기</button>
      <button onClick={() => onDbg(x => { const P = x.player; P.talked = P.talked || {}; P.seen = P.seen || {}; P.scenes = P.scenes || {}; const have = new Set((P.mem || []).map(m => m[0]));
        for (const n of W.npcs) { if (P.talked[n.id] === undefined) P.talked[n.id] = x.clock; if (!P.seen[n.id]) P.seen[n.id] = [0, x.clock];
          for (const nt of n.notes || []) { const u = nt.unlock || {}; if (u.fact && !have.has(u.fact)) { P.mem.push([u.fact, 0, x.clock]); have.add(u.fact); } if (u.scene && P.scenes[u.scene] === undefined) P.scenes[u.scene] = x.clock; if (u.flag) x.flags[u.flag] = true; } } }, '수첩 전부 채움')}>수첩 전부</button>
      <button onClick={onGal}>표정·자세 갤러리</button>
      {onSplit ? <button onClick={onSplit}>옛 반론 연출(화면 가르기)</button> : null}
      {TN_WORLD.device ? <button onClick={() => onDbg(x => { x.player.batAt = x.clock; x.player.batUsed = 0; }, '팔찌 전지 완충')}>전지 완충</button> : null}
      {TN_WORLD.device ? <button onClick={() => onDbg(x => { x.player.cells = (TN_WORLD.device.cells || 8) - 1; }, '예비 전지 채움')}>예비 전지 채움</button> : null}
      {TN_WORLD.device ? <button onClick={() => onDbg(x => { const b = TroemereiNPC.battery(TN_WORLD, x); x.player.batUsed = (x.player.batUsed || 0) + b.left - 50; }, '전지 50초 남김(시험)')}>전지 50초 남김</button> : null}
    </div>
    <div className="tr-mut">증거 하나씩</div>
    <div className="tr-dbgrw">{(W.items || []).map(it => <button key={it.id} className={state.player.items[it.id] !== undefined ? 'on' : ''} onClick={() => onDbg(x => { if (x.player.items[it.id] === undefined) x.player.items[it.id] = x.clock; else delete x.player.items[it.id]; })}>{it.name}</button>)}</div>
    {flags.length ? <><div className="tr-mut">깃발</div><div className="tr-dbgrw">{flags.map(f => <button key={f} className={state.flags[f] ? 'on' : ''} onClick={() => onDbg(x => { x.flags[f] = !x.flags[f]; })}>{f}</button>)}</div></> : null}
    <div className="tr-mut">방 이동</div>
    <div className="tr-dbgrw">{W.map.areas.map((a, i) => <button key={i} onClick={() => tp(a)}>{a.name}</button>)}</div>
    {(W.cases || []).length ? <><div className="tr-mut">사건 즉시 발생(발견 처리)</div><div className="tr-dbgrw">{W.cases.map(c => <button key={c.id} onClick={() => onDbg(x => { x.flags[c.flag] = true; x.cases = x.cases || {}; x.cases[c.id] = [1, x.clock - (c.wait || 600), 0]; }, c.id + ' 발견')}>{c.id}</button>)}</div></> : null}
  </div>;
}
function trGallery(g, setG, badImg, setBadImg) {
  const W = TN_WORLD, c = (TR_A.chars || {})[g.id], P = trPoses(c), poses = ['default', 'think', 'point', 'crossed'];
  const has = (pose, f) => trHasFace(P[pose], f);
  const BGS = { ...(TR_A.bgExtra || {}), ...(TR_A.bg || {}) }, bgKeys = Object.keys(BGS), gbg = g.bg && BGS[g.bg] ? trUrl(BGS[g.bg]) : '';
  return <div className="tr-gal"><div className="tr-gal-stage">{gbg ? <img src={gbg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : null}<div className="tr-actor-in" style={{ transform: 'none' }}>{trActor(g.id, g.face, g.pose, u => setBadImg(v => ({ ...v, [u]: true })), badImg)}</div>
    <div className="tr-gal-cap">{trNpc(g.id).name} · {TR_POSE_NAME[g.pose]} · {g.face}{has(g.pose, g.face) ? '' : ' (없음→대체)'}</div></div>
    <div className="tr-dbgrw">{[...W.npcs.map(n => n.id), ...Object.keys(TR_A.chars || {}).filter(k => !W.npcs.some(n => n.id === k))].map(k => <button key={k} className={k === g.id ? 'on' : ''} onClick={() => setG({ ...g, id: k })}>{trNpc(k).name}</button>)}</div>
    <div className="tr-dbgrw">{poses.map(p => <button key={p} className={p === g.pose ? 'on' : ''} onClick={() => setG({ ...g, pose: p })}>{TR_POSE_NAME[p]}{P[p] ? '' : '·'}</button>)}</div>
    <div className="tr-dbgrw">{TR_FACES_ALL.map(f => <button key={f} className={(f === g.face ? 'on' : '') + (has(g.pose, f) ? '' : ' dim')} onClick={() => setG({ ...g, face: f })}>{f}</button>)}</div>
    {(() => { const spr = [TR_A.sprites, ...(TR_A.spritesExtra || [])].filter(Boolean).flatMap(s => (s.ids || []).filter(k => k.startsWith(g.id + '@')).map(k => k.split('@')[1]));
      const names = [...new Set(['casual', ...poses.flatMap(p => Object.keys((P[p] || {}).outfits || {})), ...spr])]; if (names.length < 2) return null;
      const cur = TR_WEAR[g.id] || (c && c.wear) || 'casual', KO = { '-': '맨몸', casual: '평상복', light: '가벼운 차림', swim: '수영복', under: '속옷' };
      return <div className="tr-dbgrw">{['-', ...names].map(o => <button key={o} className={o === cur ? 'on' : ''} onClick={() => { TR_WEAR[g.id] = o; setG({ ...g, w: o }); }}>{KO[o] || o}</button>)}</div>; })()}
    {bgKeys.length ? <div className="tr-dbgrw"><span className="tr-mut" style={{ alignSelf: 'center' }}>배경</span>{['', ...bgKeys].map(k => <button key={k || '-'} className={(g.bg || '') === k ? 'on' : ''} onClick={() => setG({ ...g, bg: k })}>{k || '없음'}</button>)}
      <button onClick={() => { const i = (['', ...bgKeys].indexOf(g.bg || '') + 1) % (bgKeys.length + 1); setG({ ...g, bg: ['', ...bgKeys][i] }); }}>다음 ›</button></div> : null}
    <div className="tr-dbgrw"><button onClick={() => setG(null)}>닫기</button></div>
  </div>;
}
