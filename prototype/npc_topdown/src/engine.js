/* Troemerei NPC simulation core v0.5 — 결정적 NPC 일정·경로·기억. DOM/네트워크/LLM 의존 없음. */
const TroemereiNPC = (() => {
  const abs = Math.abs;
  const posKey = (x,y) => x+','+y;
  const manhattan = (a,b) => abs(a.x-b.x)+abs(a.y-b.y);
  const clone = obj => JSON.parse(JSON.stringify(obj));
  const clock = n => String(Math.floor(n/3600)%24).padStart(2,'0')+':'+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  const secs = time => { const [h,m] = time.split(':').map(Number); return h*3600+m*60; };
  const random = s => {let x=s.rng|0; x^=x<<13; x^=x>>>17; x^=x<<5; s.rng=x>>>0;return (s.rng>>>0)/4294967296;};
  const inBounds = (w,x,y) => x>=0 && y>=0 && x<w.map.width && y<w.map.height;
  // 숨은 공간: map.secrets의 칸은 벽('#')이지만, 그 플래그가 켜진 뒤에는(상태 s를 넘긴 경우) 지나갈 수 있다.
  const secretAt = (w,x,y) => (w.map.secrets||[]).find(q=>q.x===x&&q.y===y);
  // 막는 칸(map.guards): 열림 플래그가 꺼져 있으면 지나갈 수 없다(예: 공지 전 재판장 문 — 지배인이 막는다).
  // 칸 색인(12-02 성능): 길찾기가 칸마다 부르는 검사를 위해 지도마다 한 번 숫자 열쇠(y*너비+x) 표를 만든다. 결과는 예전과 같다.
  const cellIdx = new WeakMap();
  const idxOf = w => { let c = cellIdx.get(w); if (c) return c; const W_ = w.map.width, g = new Map(), l = new Map();
    for (const G of w.map.guards||[]) for (const q of G.cells) { const k = q[1]*W_+q[0]; if (!g.has(k)) g.set(k, G); }
    for (const L of w.map.links||[]) for (const q of [L.a, L.b]) { const k = q[1]*W_+q[0]; if (!l.has(k)) l.set(k, []); l.get(k).push(L); }
    c = { W: W_, g, l }; cellIdx.set(w, c); return c; };
  const guardAt = (w,x,y) => { const c=idxOf(w); return c.g.get(y*c.W+x); };
  const guarded = (w,x,y,s) => { const G=guardAt(w,x,y); return !!G&&!(s&&s.flags&&s.flags[G.open]); };
  // 물때 칸(map.tide = {cells, low:['2일 02:00~04:40', …]}): 상태를 넘긴 경우, 썰물 시간대에만 걸을 수 있다.
  const tideCache=new WeakMap();
  const tideOf = w => { if(!w.map.tide)return null; let t=tideCache.get(w); if(t)return t;
    const win=(w.map.tide.low||[]).map(v=>{const [a,b]=String(v).split('~').map(x=>x.trim()),d=(/^(\d+)일/.exec(a)||[])[1];const A=absTime(a),B=absTime(/일/.test(b)?b:(d?d+'일 ':'')+b);return [A,B];});
    t={cells:new Set(w.map.tide.cells.map(c=>c[1]*w.map.width+c[0])),win}; tideCache.set(w,t); return t; };
  const tideLow = (w,s) => { const t=tideOf(w); return !t||t.win.some(([a,b])=>s.clock>=a&&s.clock<=b); };
  const tideShut = (w,x,y,s) => { const t=s&&tideOf(w); return !!t&&t.cells.has(y*w.map.width+x)&&!tideLow(w,s); };
  const walkable = (w,x,y,s) => { if(!inBounds(w,x,y))return false; if(guarded(w,x,y,s))return false; if(tideShut(w,x,y,s))return false; if(w.map.rows[y][x]!=='#')return true; const q=s&&secretAt(w,x,y); return !!(q&&s.flags&&s.flags[q.flag]); };
  // 계단 등 연결 칸: map.links [{a:[x,y], b:[x,y], name}]. 한 칸에서 다른 칸으로 한 걸음에 이어진다(층 사이 이동).
  // off: 그 플래그가 켜지면 끊김(예: 사다리를 걷음) · on: 그 플래그가 켜져야 이어짐. 상태를 안 넘기면 늘 이어진 것으로 본다.
  const linkOf = (w,x,y,s) => { const c_=idxOf(w),here=c_.l.get(y*c_.W+x); if(!here)return null; for(const L of here){ if(s&&s.flags&&((L.off&&s.flags[L.off])||(L.on&&!s.flags[L.on])))continue; if(L.a[0]===x&&L.a[1]===y){const o=L.bOut||L.b;return {x:o[0],y:o[1],L};} if(L.b[0]===x&&L.b[1]===y){const o=L.aOut||L.a;return {x:o[0],y:o[1],L};} } return null; }; // aOut·bOut: 넓은 계단의 도착 칸(계단 바로 앞, 12-01)
  const linked = (w,p,q) => { const o=linkOf(w,p.x,p.y); return !!o&&o.x===q.x&&o.y===q.y; };
  const node = (s,id) => s.npcs.find(n=>n.id===id);
  const landmark = (w,id) => w.map.landmarks.find(x=>x.id===id);
  const DAY=86400;
  const josa=(w,a,b)=>{const c=String(w).charCodeAt(String(w).length-1)-0xac00;return w+(c>=0&&c<11172&&c%28?a:b);};
  // 방 번호(-1은 통로). 같은 방이고 6칸 이내면 서로 보인다(통로끼리는 3칸).
  function areaOf(w,x,y){return w.map.areas.findIndex(a=>x>=a.x0&&x<=a.x1&&y>=a.y0&&y<=a.y1);}
  // 시선을 막는 칸: 벽과 키 큰 가구('#'). 낮은 가구(low: 책상·벤치·상자·분수 등)는 막지 않는다.
  const blockCache=new WeakMap();
  function blockers(w){
    let b=blockCache.get(w);if(b)return b;
    const low=new Set();for(const p of w.map.props||[])if(p.low)for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++)low.add(posKey(x,y));
    const T=w.map.terrain,see=w.map.seeThrough||'';b=new Set();w.map.rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(c==='#'&&!low.has(posKey(x,y))&&!(T&&see.includes(T[y][x])))b.add(posKey(x,y));}));
    blockCache.set(w,b);return b;
  }
  // 두 칸 사이 직선(브레젠험)이 막힌 칸을 지나지 않으면 보인다.
  // 대칭 판정: A→B와 B→A 직선이 둘 다 막히지 않아야 보인다(방향에 따라 결과가 달라지지 않게)
  function lineOfSight(w,a,b){return losOne(w,a,b)&&losOne(w,b,a);}
  function losOne(w,a,b){
    const B=blockers(w);let x=a.x,y=a.y;const dx=abs(b.x-a.x),dy=-abs(b.y-a.y),sx=a.x<b.x?1:-1,sy=a.y<b.y?1:-1;let err=dx+dy;
    while(!(x===b.x&&y===b.y)){const e2=2*err;if(e2>=dy){err+=dy;x+=sx;}if(e2<=dx){err+=dx;y+=sy;}if(x===b.x&&y===b.y)break;if(B.has(posKey(x,y)))return false;}
    return true;
  }
  // 시야: 같은 방 안 w.sightRange 칸(기본 6). 문 칸(어느 방에도 속하지 않음)은 맞닿은 방들에 함께 속한 것으로 본다.
  function areasNear(w,x,y){const r=areaOf(w,x,y);if(r>=0)return [r];const o=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=areaOf(w,x+dx,y+dy);if(k>=0&&!o.includes(k))o.push(k);}return o;}
  function sees(w,a,b){const A=areasNear(w,a.x,a.y),B=areasNear(w,b.x,b.y);if(!A.some(k=>B.includes(k)))return false;
    const both=areaOf(w,a.x,a.y)<0&&areaOf(w,b.x,b.y)<0;return manhattan(a,b)<=(both?3:(w.sightRange||6))&&lineOfSight(w,a,b);}
  // 기억: [사실ID, 역할, 시각]. 역할 0 직접 · 1 목격 · 2+i 인물 i에게 들음(증언). 인물당 최근 12개.
  function learn(target,factId,role,time){
    if(!target.mem)target.mem=[];
    if(target.mem.some(m=>m[0]===factId&&m[1]===role))return;
    target.mem.push([factId,role,time]);if(target.mem.length>12)target.mem.shift();
  }
  function witness(w,s,actor,factId,direct){
    for(const id of direct){const m=node(s,id);if(m)learn(m,factId,0,s.clock);}
    for(const o of s.npcs)if(!direct.includes(o.id)&&sees(w,o,actor))learn(o,factId,1,s.clock);
    if(sees(w,s.player,actor)){learn(s.player,factId,1,s.clock);checkScenes(w,s);}
  }
  function updateSeen(w,s){
    for(const n of s.npcs)if(sees(w,s.player,n))s.player.seen[n.id]=[areaOf(w,n.x,n.y),s.clock];
    checkScenes(w,s);checkCases(w,s);
  }
  // ---------- 사건: 실제로 일어난 일(플래그) → 발견(시선) → 방송·집합 → 현장 방에 들어가면 사건 대본(집합·조사) → 갈래별 재판 ----------
  // w.cases=[{id, flag, from(이 시각 이후 발견), spot(랜드마크), watchers:[NPC id], task(모두 현장으로 가는 일정), trial(집합·조사 대본 코드), notice}]
  // s.cases[id] = [단계(1 발견·2 시작), 발견 시각, 발견자(0 플레이어, i+1 NPC)]
  function checkCases(w,s){
    if(!w.cases)return;if(!s.cases)s.cases={};
    for(const c of w.cases){
      const st=s.cases[c.id];
      // 12-03: 1일 18:30 연회장 소집처럼 시각으로 여는 모임 · 12-07: onFlag(이 깃발이 서면 — 시각이 있으면 둘 다 맞아야) 예: 전지 찾기가 끝나면 분배 장면
      if((c.at!=null||c.onFlag)&&c.gather){if(!st&&(c.at==null||s.clock>=c.at)&&(!c.onFlag||s.flags[c.onFlag]))startGatherOf(w,s,c);else if(st&&st[0]===3)gatherStep(w,s,c,st);continue;}
      const l=landmark(w,c.spot);if(!l)continue;
      if(!st){
        if(!s.flags[c.flag]||(c.from&&s.clock%DAY<secs(c.from)))continue;
        let by=-1;if(sees(w,s.player,l))by=0;
        else for(const id of c.watchers||[]){const i=s.npcs.findIndex(n=>n.id===id);if(i>=0&&sees(w,s.npcs[i],l)){by=i+1;break;}}
        if(by<0)continue;
        s.cases[c.id]=[1,s.clock,by];
        addLog(w,s,(c.notice||'사건이 발견되었습니다.')+' (발견: '+(by===0?'당신':nm(w,s,w.npcs[by-1].id))+')','world');
        for(const n of s.npcs){ // 모두 현장으로
          if(n.mode==='accompany')continue;
          n.queued=n.queued.filter(t=>t.id!==c.task.id);n.queued.unshift(clone(c.task));
          if(n.mode!=='busy'&&n.mode!=='paused'){n.intent=null;n.mode='idle';n.route=[];n.nextMoveAt=s.clock+2;}
        }
      }else if(st[0]===3&&c.gather){gatherStep(w,s,c,st);
      }else if(st[0]===1&&!s.trial&&areaOf(w,s.player.x,s.player.y)===areaOf(w,l.x,l.y)){
        const room=areaOf(w,l.x,l.y),all=s.npcs.every(n=>n.mode==='accompany'||areaOf(w,n.x,n.y)===room);
        if(all||s.clock-st[1]>=(c.wait||600)){st[0]=2;openTrial(w,s,c.trial,false);}
      }
    }
  }
  // ---------- 재판장 소집: 모두 재판장으로 → 플레이어가 들어가야 재판. 안 오면 마중(친한 사람) → 지배인 지목 공지 → 강제로 모셔 감 ----------
  // c.gather = {area, trial, victim, flag, task(모이는 일정), fetchTask(마중), fetchAfter, fetchGap, fetchMax, calls:[초…], callFlags, forceAfter, forceFlag, penalty, weights}
  function startGather(w,s,tr){const c=(w.cases||[]).find(c=>c.trial===tr.code&&c.gather);if(c)startGatherOf(w,s,c);}
  function startGatherOf(w,s,c){
    const G=c.gather;if(!s.cases)s.cases={};
    s.cases[c.id]=[3,s.clock,((s.cases[c.id])||[0,0,0])[2]];s.flags[G.flag]=true;
    for(const n of s.npcs){if(n.id===G.victim||n.mode==='accompany')continue;
      n.queued=n.queued.filter(t=>t.id!==G.task.id);n.queued.unshift(clone(G.task));
      if(n.mode!=='busy'&&n.mode!=='paused'){n.intent=null;n.mode='idle';n.route=[];n.nextMoveAt=s.clock+2;}}
    addLog(w,s,'지배인이 손님들을 '+G.area+'으로 불렀다.','world');
  }
  function fetchScore(w,s,G,id){const r=((s.player.rel||{})[id])||{};return (G.weights[id]||0)+(r.affection||0)+0.6*(r.trust||0);}
  function gatherStep(w,s,c,st){
    const G=c.gather,A=w.map.areas.findIndex(a=>a.name===G.area);if(A<0)return;
    if(s.trial)return;
    if(areaOf(w,s.player.x,s.player.y)===A){ // 플레이어가 들어왔다 → 아직 못 온 사람은 자리로, 재판 시작
      st[0]=4;s.block=null;
      s.npcs.forEach((n,i)=>{if(n.id===G.victim)return;if(n.mode==='accompany'){n.mode='idle';}
        if(areaOf(w,n.x,n.y)!==A){const p=areaCell(w,G.area,i+1);if(p){n.x=p.x;n.y=p.y;}}n.route=[];n.intent=null;n.mode='busy';n.busyUntil=s.clock+3600;n.nextMoveAt=n.busyUntil;});
      const forced=!!s.flags[G.forceFlag];openTrial(w,s,G.trial,false);
      if(forced&&s.trial&&(G.penalty==null||G.penalty>0)){s.trial.hp=Math.max(1,s.trial.hp-(G.penalty||1));addLog(w,s,'늦게 도착한 탓에 재판 체력이 '+(G.penalty||1)+' 줄었다.','player');}
      return;
    }
    const el=s.clock-st[1];
    (G.calls||[]).forEach((t,i)=>{const f=G.callFlags[i];if(el>=t&&!s.flags[f]){s.flags[f]=true;addLog(w,s,'지배인이 당신을 지목해 '+G.area+'으로 오라고 알렸다('+(i+1)+'번째).','world');}});
    const lastCall=(G.calls||[0]).slice(-1)[0];
    if(G.forceFlag&&el>=lastCall+(G.forceAfter||120)&&!s.flags[G.forceFlag]){ // 마지막 공지 뒤에도 안 오면 지배인이 모셔 간다
      s.flags[G.forceFlag]=true;const p=areaCell(w,G.area,0);if(p){s.player.x=p.x;s.player.y=p.y;s.player.route=[];s.player.nextMoveAt=0;}s.block=null;
      for(const n of s.npcs)if(n.intent&&n.intent.fetch){finishCall(s,n);}
      addLog(w,s,'지배인이 당신을 '+G.area+'으로 모셔 갔다.','world');return;
    }
    // 마중: 동행 중이거나 이미 누가 오는 중이면 기다린다
    if(!G.fetchTask||s.block||s.npcs.some(n=>n.mode==='accompany'||(n.intent&&n.intent.fetch)))return;   // fetchTask 없으면 마중 없이 공지만
    const fid=G.fetchTask.id;let cnt=0,last=st[1];
    for(const n of s.npcs){cnt+=((n.asks||{})[fid])||0;const lc=(n.lastCompleted||{})[fid];if(lc!=null&&n.completed.includes(fid))last=Math.max(last,lc);}
    if(cnt>=(G.fetchMax||3)||s.clock-last<(cnt===0?(G.fetchAfter||180):(G.fetchGap||120)))return;
    let best=null,bs=-1;for(const n of s.npcs){const sp=w.npcs.find(x=>x.id===n.id);if(n.id===G.victim||!sp||sp.hidden||n.mode==='paused')continue;const v=fetchScore(w,s,G,n.id);if(v>bs){bs=v;best=n;}}
    if(!best)return;
    if(best.intent&&best.intent.id===G.task.id){best.queued=best.queued.filter(t=>t.id!==G.task.id);best.queued.unshift(clone(G.task));}
    best.intent=clone(G.fetchTask);best.mode='moving';best.route=[];best.busyUntil=0;best.nextMoveAt=s.clock+1;
    addLog(w,s,nm(w,s,best.id)+'이(가) 당신을 데리러 오는 듯하다.','npc',best);
  }
  function branchLetter(w,s){const b=(w.branches||[]).find(b=>!b.slot&&s.flags[b.flag]);return b?b.letter:'A';}
  // 목격 장면(앨범): 정해 둔 장면만 해금한다(목격 기록을 글로 쌓지 않는다).
  //  fact: 플레이어가 그 사실을 직접 보거나 겪었을 때(증언으로 들은 건 제외)
  //  npc+area(+from/to): 그 인물이 그 방에 있는 걸 그 시간대에 봤을 때
  function checkScenes(w,s){
    if(!w.scenes)return;const p=s.player;if(!p.scenes)p.scenes={};
    for(const sc of w.scenes){
      if(p.scenes[sc.id]!==undefined)continue;
      let ok=false;
      if(sc.fact)ok=(p.mem||[]).some(m=>m[0]===sc.fact&&m[1]<=1);
      else if(sc.npc){const n=node(s,sc.npc),tod=s.clock%DAY,lm=sc.near&&landmark(w,sc.near);
        // near: 그 인물이 그 자리(랜드마크) 반경 radius칸 안에 있을 때만 — '그 방에 있었다'가 아니라 '그 근처에 있었다'
        ok=!!n&&sees(w,p,n)&&(!sc.area||(w.map.areas[areaOf(w,n.x,n.y)]||{}).name===sc.area)&&(!lm||manhattan(n,lm)<=(sc.radius||1))&&(!sc.from||tod>=absTime(sc.from))&&(!sc.to||tod<absTime(sc.to));}
      if(ok)p.scenes[sc.id]=s.clock;
    }
  }
  // 로그 공개는 시야 판정(sees)과 같은 기준을 쓴다.
  function addLog(w,s,text,type='world',at=null) {
    const visible=type==='player'||!at||sees(w,s.player,at);
    s.logs.push({time:s.clock,text,type,visible});
    if(s.logs.length>100)s.logs.shift();
  }
  function createWorld(w,seed=246813579){
    const t0=w.startTime?secs(w.startTime):9*3600; // 시작 시각(세계 데이터 startTime, 없으면 09:00)
    const s={schema:'TROEMEREI_NPC_V1',version:1,worldId:w.map.id,day:1,clock:t0,
      rng:seed>>>0 || 1, player:{x:w.player.x,y:w.player.y,route:[],nextMoveAt:0,mem:[],seen:{},items:{},talked:{},scenes:{}},
      npcs:w.npcs.map((n,i)=>({id:n.id,x:n.x,y:n.y,mode:'idle',intent:null,route:[],
        nextMoveAt:t0+10+i*4,busyUntil:0,blockedSince:null,completed:[],
        excluded:[],lastTask:'',lastCompleted:{},queued:[],meetings:[],followOffset:0,mem:(n.knows||[]).map(f=>[f,0,t0])})),
      flags:Object.fromEntries((w.flagNames||[]).map(f=>[f,false])),
      logs:[],revision:0,pend:null,pk:'',pc:0};
    relInit(w,s.player);persInit(w,s.player);
    s.player.look=null; // 체크인 전(첫 화면에서 외형을 고른다)
    if(w.device){s.player.batAt=s.clock;s.player.batUsed=0;s.player.cells=(w.device.cells||8)-1;} // 팔찌: 끼운 시각·기능 소모(초)·남은 예비 전지
    addLog(w,s,'시뮬레이션이 시작되었다. NPC들은 각자의 일정에 따라 행동한다.','player');
    // Decisions exist from the first frame; the player can cancel a planned visit before movement.
    for(const n of s.npcs)decide(w,s,n);
    updateSeen(w,s);
    return s;
  }
  function route(w,s,from,to,{ignorePlayer=false,ignoreNpc=null,passMoving=false}={}){
    if (!walkable(w,to.x,to.y,s))return [];
    // 인물별로 피해 가는 방(avoid: ['이끼 비탈'] — 예: 자국을 남기지 않으려는 사람). 목적지가 그 방이면 상관없음.
    const spec=from.id&&w.npcs.find(x=>x.id===from.id),av=spec&&spec.avoid?new Set(spec.avoid.map(nm=>w.map.areas.findIndex(a=>a.name===nm))):null;
    if(av&&av.has(areaOf(w,to.x,to.y)))av.clear();
    // 12-02 성능: 칸 열쇠를 숫자(y*너비+x)로, 방문 기록을 배열로. 이웃 순서(오른쪽·아래·왼쪽·위·계단)와 먼저 찾은 길을 고르는 규칙은 예전과 같다.
    const Wd=w.map.width, key=(x,y)=>y*Wd+x;
    const occupied=new Set(s.npcs.filter(n=>n.id!==ignoreNpc && !(n.id===from.id) && !(passMoving&&n.mode==='moving')).map(n=>key(n.x,n.y))); // passMoving: 걸어가는 중인 사람은 곧 비키므로 장애물로 안 침
    if(!ignorePlayer)occupied.add(key(s.player.x,s.player.y));
    const prev=new Int32Array(Wd*w.map.height).fill(-2), start=key(from.x,from.y), q=[start]; prev[start]=-1;
    for(let i=0;i<q.length;i++){
      const k=q[i], px=k%Wd, py=(k-px)/Wd;
      if(px===to.x&&py===to.y){const out=[];let curr=k;while(prev[curr]!==-1){const cx=curr%Wd;out.push({x:cx,y:(curr-cx)/Wd});curr=prev[curr];}return out.reverse();}
      const lk=linkOf(w,px,py,s), nb=[[px+1,py],[px,py+1],[px-1,py],[px,py-1]]; if(lk)nb.push([lk.x,lk.y]);
      for(const [nx,ny] of nb){
        if(!walkable(w,nx,ny,s))continue;
        const nk=key(nx,ny);
        if(prev[nk]===-2&&(!occupied.has(nk)||(nx===from.x&&ny===from.y))&&!(av&&av.size&&av.has(areaOf(w,nx,ny)))){
          prev[nk]=k;q.push(nk);
        }
      }
    }
    return [];
  }
  // route()와 같은 규칙으로 출발점에서 닿는 칸 전부를 한 번에 탐색하고, 칸 → 길 함수를 돌려준다(목적지를 피하는 규칙 없이 여러 후보를 볼 때).
  function routeTree(w,s,from,{ignorePlayer=false,ignoreNpc=null,passMoving=false}={}){
    const spec=from.id&&w.npcs.find(x=>x.id===from.id),av=spec&&spec.avoid?new Set(spec.avoid.map(nm=>w.map.areas.findIndex(a=>a.name===nm))):null;
    const Wd=w.map.width, key=(x,y)=>y*Wd+x;
    const occupied=new Set(s.npcs.filter(n=>n.id!==ignoreNpc && !(n.id===from.id) && !(passMoving&&n.mode==='moving')).map(n=>key(n.x,n.y)));
    if(!ignorePlayer)occupied.add(key(s.player.x,s.player.y));
    const prev=new Int32Array(Wd*w.map.height).fill(-2), start=key(from.x,from.y), q=[start]; prev[start]=-1;
    for(let i=0;i<q.length;i++){
      const k=q[i], px=k%Wd, py=(k-px)/Wd;
      const lk=linkOf(w,px,py,s), nb=[[px+1,py],[px,py+1],[px-1,py],[px,py-1]]; if(lk)nb.push([lk.x,lk.y]);
      for(const [nx,ny] of nb){ if(!walkable(w,nx,ny,s))continue; const nk=key(nx,ny);
        if(prev[nk]===-2&&(!occupied.has(nk)||(nx===from.x&&ny===from.y))&&!(av&&av.size&&av.has(areaOf(w,nx,ny)))){prev[nk]=k;q.push(nk);} }
    }
    return to=>{ if(!walkable(w,to.x,to.y,s))return []; let curr=key(to.x,to.y); if(prev[curr]===-2)return []; const out=[];
      while(prev[curr]!==-1){const cx=curr%Wd;out.push({x:cx,y:(curr-cx)/Wd});curr=prev[curr];} return out.reverse(); };
  }
  function goalOf(w,s,task,n){
    if(task.targetPlayer)return {target:s.player,goal:{x:s.player.x,y:s.player.y}}; // 플레이어를 찾아가 먼저 말 걸기
    if(task.targetNpc){const n=node(s,task.targetNpc);return n?{target:n,goal:{x:n.x,y:n.y}}:null;}
    // area: 그 방의 빈칸(spot번째로 가운데에 가까운 칸). spread(여럿이 함께 받는 모이기 일정): spot 대신 인물 번호 → 사람마다 다른 칸(12-02 몰림 수정 — 전엔 모두 같은 한 칸으로 가서 맴돎)
    if(task.area){const k=task.spot!=null?task.spot:(task.spread&&n?Math.max(0,w.npcs.findIndex(x=>x.id===n.id)):0);let c=areaCell(w,task.area,k);
      // 모이기: 내 자리를 남이 차지했으면 가장 가까운 빈 머무는 칸으로(12-02 — 전엔 방 첫 칸(입구)에서 바로 일을 시작해 뒤 사람을 막고, 맞바꾸기로 방 밖에 밀려났다)
      if(c&&task.spread&&n&&s&&s.npcs.some(o=>o!==n&&o.x===c.x&&o.y===c.y)){const occ=new Set();for(const o of s.npcs)if(o!==n)occ.add(o.x*1000+o.y);
        let b=null,bd=1e9;for(const q of areaCells(w,task.area)){if(occ.has(q.x*1000+q.y))continue;const d=Math.abs(q.x-n.x)+Math.abs(q.y-n.y);if(d<bd){bd=d;b=q;}}if(b)c={x:b.x,y:b.y};}
      return c?{target:null,goal:c}:null;}
    const p=landmark(w,task.landmark);return p?{target:null,goal:{x:p.x,y:p.y}}:null;
  }
  const cellCache=new WeakMap();
  function areaCell(w,name,k){let m=cellCache.get(w);if(!m){m={};cellCache.set(w,m);}
    if(!m[name]){const ai=w.map.areas.findIndex(a=>a.name===name),a=w.map.areas[ai];if(!a)return null;const cx=(a.x0+a.x1)/2,cy=(a.y0+a.y1)/2,o=[];
      // 문 칸 = 이 방의 걷는 칸 중 다른 구역(복도·옆방)의 걷는 칸과 맞닿은 칸. 문 주변(2칸 이내)은 머무는 자리로 주지 않는다 — 통로를 막지 않게(2026-11-29 사용자 지시).
      // 방이 작아 남는 칸이 없으면 1칸 이내만, 그다음 통로 허용, 그래도 없으면 예전처럼 전부.
      const doors=[];for(let y=a.y0-1;y<=a.y1+1;y++)for(let x=a.x0-1;x<=a.x1+1;x++){if(!walkable(w,x,y)||areaOf(w,x,y)!==ai)continue;
        if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>walkable(w,x+dx,y+dy)&&areaOf(w,x+dx,y+dy)!==ai))doors.push([x,y]);}
      const dd=(x,y)=>doors.reduce((b,[u,v])=>Math.min(b,Math.abs(u-x)+Math.abs(v-y)),99);
      // 통로 = 문과 문 사이 최단 길(방 안에서, 문 짝마다 한 줄). 이 칸들도 머무는 자리로 주지 않는다 — 지나다니는 길을 비워 둔다.
      const inA=(x,y)=>walkable(w,x,y)&&areaOf(w,x,y)===ai,lane=new Set();
      for(let i=0;i<doors.length;i++)for(let j=i+1;j<doors.length;j++){const [sx,sy]=doors[i],[tx,ty]=doors[j],pv=new Map([[sx+','+sy,null]]),Q=[[sx,sy]];
        for(let h=0;h<Q.length;h++){const [x,y]=Q[h];if(x===tx&&y===ty){for(let k=x+','+y;k;k=pv.get(k))lane.add(k);break;}
          for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const nx=x+dx,ny=y+dy,nk=nx+','+ny;if(!pv.has(nk)&&inA(nx,ny)){pv.set(nk,x+','+y);Q.push([nx,ny]);}}}}
      for(let y=a.y0;y<=a.y1;y++)for(let x=a.x0;x<=a.x1;x++)if(walkable(w,x,y)&&!linkOf(w,x,y)&&!w.map.landmarks.some(l=>l.x===x&&l.y===y))o.push({x,y,d:Math.abs(x-cx)+Math.abs(y-cy),dd:dd(x,y)});
      const pick=[[2,1],[1,1],[1,0],[-1,0]].map(([r,ln])=>o.filter(c=>c.dd>r&&!(ln&&lane.has(c.x+','+c.y)))).find(l=>l.length);
      m[name]=pick.sort((p,q)=>p.d-q.d||p.y-q.y||p.x-q.x);
      // 앉는 자리(map.seats: 연회장 의자 등)가 있는 방은 그 칸들을 머무는 자리로 준다 — 모임·식사 때 의자에 앉은 모습(12-01)
      const st=((w.map.seats||{})[name]||[]).filter(([x,y])=>walkable(w,x,y)).map(([x,y])=>({x,y,d:Math.abs(x-cx)+Math.abs(y-cy)}));
      if(st.length)m[name]=st.sort((p,q)=>p.d-q.d||p.y-q.y||p.x-q.x);}
    const o=m[name];return o.length?{x:o[k%o.length].x,y:o[k%o.length].y}:null;}
  function areaCells(w,name){areaCell(w,name,0);return (cellCache.get(w)||{})[name]||[];}   // 그 방의 머무는 칸 목록(문·통로 칸 제외)
  const restSet=new WeakMap();
  function isRest(w,name,x,y){let m=restSet.get(w);if(!m){m={};restSet.set(w,m);}if(!m[name])m[name]=new Set(areaCells(w,name).map(q=>q.x*1000+q.y));return m[name].has(x*1000+y);}
  // 일하던 사람이 맞바꾸기로 일하던 방 밖에 밀려나면 다시 걸어 들어간다(12-02 — 전엔 밖에서 계속 '일하는 중')
  function pushedOut(w,s,o){if(o&&o.mode==='busy'&&o.intent&&o.intent.area&&areaOf(w,o.x,o.y)!==w.map.areas.findIndex(a=>a.name===o.intent.area)){o.mode='moving';o.route=[];o.nextMoveAt=s.clock+2;}}
  function routeFor(w,s,n,task,o={}){
    const g=goalOf(w,s,task,n);if(!g)return null;
    if(g.target){
      const endpoints=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>({x:g.goal.x+dx,y:g.goal.y+dy})).filter(p=>walkable(w,p.x,p.y));
      let best=null;
      for(const p of endpoints){const r=route(w,s,n,p,{ignoreNpc:n.id,passMoving:!!o.passMoving});
        if((r.length||manhattan(n,p)===0) && (!best||r.length<best.length)) best=r;
      }
      return best;
    }
    const direct=route(w,s,n,g.goal,{ignoreNpc:n.id,passMoving:!!o.passMoving});
    if(direct.length || manhattan(n,g.goal)===0)return direct;
    // A point of interest can be occupied by another NPC; approach its free side.
    const occupied=s.npcs.some(other=>other.id!==n.id&&other.x===g.goal.x&&other.y===g.goal.y)||(s.player.x===g.goal.x&&s.player.y===g.goal.y); // 플레이어가 서 있어도 옆으로
    if(occupied){
      let best=null;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const p={x:g.goal.x+dx,y:g.goal.y+dy};if(!walkable(w,p.x,p.y))continue;
        const r=route(w,s,n,p,{ignoreNpc:n.id,passMoving:!!o.passMoving});
        if((r.length||manhattan(n,p)===0)&&(!best||r.length<best.length))best=r;
      }
      if(best)return best;
    }
    // 목표 칸에 닿을 수 없으면(좁은 길을 먼저 간 사람이 막는 등) 같은 방에서 닿을 수 있는 가장 가까운 칸으로 간다(12-01).
    // 전에는 빈 경로를 받아 제자리에서 2초마다 다시 시도만 했다(2일 20:20 전망 바위 모이기 때 7명이 바위 해안에 멈춘 원인).
    const A=areaOf(w,g.goal.x,g.goal.y);
    if(A>=0){const a=w.map.areas[A],cand=[];
      for(let y=a.y0;y<=a.y1;y++)for(let x=a.x0;x<=a.x1;x++)if((x!==g.goal.x||y!==g.goal.y)&&walkable(w,x,y))cand.push({x,y,d:manhattan({x,y},g.goal)});
      cand.sort((p,q)=>p.d-q.d||p.y-q.y||p.x-q.x);
      // 후보 24칸마다 길찾기를 따로 하던 것을 한 번의 너비 우선 탐색으로(같은 출발·같은 이웃 순서라 각 칸까지의 길은 예전과 같다, 12-02 성능)
      const tree=routeTree(w,s,n,{ignoreNpc:n.id,passMoving:!!o.passMoving});
      const spec_=w.npcs.find(x=>x.id===n.id),avoid_=spec_&&spec_.avoid?new Set(spec_.avoid.map(nm=>w.map.areas.findIndex(a=>a.name===nm))):null;
      for(const p of cand.slice(0,24)){if(manhattan(n,p)===0)return [];
        // 피하는 방 안의 후보는 route()가 피하기를 풀고 찾으므로 그대로 route()로(드묾)
        const r=avoid_&&avoid_.has(areaOf(w,p.x,p.y))?route(w,s,n,p,{ignoreNpc:n.id,passMoving:!!o.passMoving}):tree(p);if(r.length)return r;}
    }
    return direct;
  }
  function weightedPick(s,entries){
    const total=entries.reduce((acc,x)=>acc+x.score,0);let v=random(s)*total;
    for(const x of entries){v-=x.score;if(v<0)return x.task;}return entries[entries.length-1].task;
  }
  function isAvailable(s,n,t){
    if(n.excluded.includes(t.id)||n.completed.includes(t.id)&&t.once)return false;
    // ifFlag: 그 플래그(배열이면 그중 하나)가 켜졌을 때만 / unlessFlag: 켜져 있으면 안 함
    if(t.ifFlag&&![].concat(t.ifFlag).some(f=>s.flags[f]))return false;
    if(t.unlessFlag&&[].concat(t.unlessFlag).some(f=>s.flags[f]))return false;
    if(t.day&&![].concat(t.day).includes(1+Math.floor(s.clock/DAY)))return false; // day: 그날(1일·2일…)에만
    const tod=s.clock%DAY; // 일정 시각은 '그날 기준'으로 비교한다(자정이 지나도 다음 날 다시 선택).
    if(tod<secs(t.from||'00:00') ||tod>=secs(t.until||'23:59'))return false;
    if(n.lastCompleted[t.id] && s.clock-n.lastCompleted[t.id]<(t.cooldownSeconds||0))return false;
    return true;
  }
  function decide(w,s,n){
    const spec=w.npcs.find(x=>x.id===n.id);
    const queue=n.queued.filter(t=>!n.completed.includes(t.id));
    const candidates=queue.length?queue:spec.agenda.filter(t=>isAvailable(s,n,t));
    if(!candidates.length){n.nextMoveAt=s.clock+25;return;}
    const maxP=Math.max(...candidates.map(t=>t.priority||0));
    const choices=candidates.filter(t=>(t.priority||0)===maxP).map(t=>({task:t,
      score:Math.max(0.05,(t.weight||1)*(t.id===n.lastTask?0.2:1))}));
    const task=clone(weightedPick(s,choices));
    const way=routeFor(w,s,n,task);
    // 모이기 일정을 이미 그 방 머무는 칸에서 받았는데 내 자리가 사람에 둘러싸여 길이 없으면 지금 칸에서 시작(12-02 — 전엔 20초마다 다시 고르며 대기)
    const hereOK=task.spread&&task.area&&areaOf(w,n.x,n.y)===w.map.areas.findIndex(a=>a.name===task.area)&&isRest(w,task.area,n.x,n.y);
    if(!hereOK&&(way===null ||(!way.length&&!hasReached(w,s,n,task)))){
      n.nextMoveAt=s.clock+20;return;
    }
    if(hereOK&&!(way&&way.length)){n.intent=task;n.route=[];arrive(w,s,n,true);return;}
    n.intent=task;n.mode='moving';n.route=way;n.nextMoveAt=s.clock+(spec.stepSeconds||7);n.blockedSince=null;
    addLog(w,s,nm(w,s,spec.id)+'이(가) 새로운 목적지를 향해 움직이기 시작했다.','npc',n);
    if(!way.length)arrive(w,s,n);
  }
  function hasReached(w,s,n,task){
    const g=goalOf(w,s,task,n);
    if(!g)return false;
    if(g.target)return manhattan(n,g.target)===1;
    if(manhattan(n,g.goal)===0)return true;
    const occupied=s.npcs.some(other=>other.id!==n.id&&other.x===g.goal.x&&other.y===g.goal.y);
    if(occupied&&manhattan(n,g.goal)===1)return true;
    // 모이기 일정: 자기 칸이 막혀 있어도 그 방 안에 들어왔으면 도착으로 친다(12-02 — 빈칸을 찾아 맴돌지 않게)
    return !!(task.spread&&task.area&&occupied&&areaOf(w,n.x,n.y)===w.map.areas.findIndex(a=>a.name===task.area)&&isRest(w,task.area,n.x,n.y));   // 입구·통로 칸은 도착 아님
  }
  function arrive(w,s,n,here){   // here: 방 안 지금 칸에서 일을 시작(자리가 막혔을 때, 12-02)
    const spec=w.npcs.find(x=>x.id===n.id),task=n.intent;
    if(!task){n.mode='idle';return;}
    if(!here&&!hasReached(w,s,n,task)){
      const r=routeFor(w,s,n,task);n.route=r||[];n.nextMoveAt=s.clock+6;return;
    }
    if(task.targetNpc){
      // 만남: 상대가 동행 중이거나 다른 일에 묶여 있으면 시작하지 않고 잠시 뒤 다시 본다.
      const m=node(s,task.targetNpc);
      if(!m||m.mode==='accompany'||m.mode==='busy'){n.route=[];n.nextMoveAt=s.clock+20;return;}
      // 상대도 만남이 끝날 때까지 붙잡아 둔다(멈춤). 일정은 유지되므로 끝나면 하던 일을 계속한다.
      m.mode='paused';m.busyUntil=Math.max(m.busyUntil||0,s.clock+(task.durationSeconds||30));m.nextMoveAt=m.busyUntil;m.route=[];
    }
    // 머무는 시간은 그 일의 끝 시각(until)을 넘기지 않는다 — 다음 일정(식사·면담 등)에 늦지 않게
    const day0=Math.floor(s.clock/DAY)*DAY,uAbs=task.until?day0+secs(task.until):0;
    n.mode='busy';n.route=[];n.busyUntil=s.clock+(task.durationSeconds||30);if(uAbs>s.clock&&!task.targetNpc&&!task.targetPlayer)n.busyUntil=Math.min(n.busyUntil,uAbs);n.nextMoveAt=n.busyUntil;
    if(task.targetPlayer&&task.fetch){if(!n.asks)n.asks={};const k=(n.asks[task.id]||0)+1;n.asks[task.id]=k;const c=(w.cases||[]).find(c=>c.gather&&c.gather.fetchTask&&c.gather.fetchTask.id===task.id);
      s.block={npc:n.id,task:task.id,n:k,max:c?c.gather.fetchMax||3:3,kind:'fetch',at:s.clock,reason:(c&&c.gather.fetchReason)||'재판장에 같이 가자고 한다'};addLog(w,s,nm(w,s,spec.id)+'이(가) 다가와 '+((c&&c.gather.area)||'재판장')+'에 같이 가자고 했다.','call',n);return;}
    if(task.targetPlayer){addLog(w,s,nm(w,s,spec.id)+'이(가) 다가와 말을 걸었다.','call',n);return;}
    addLog(w,s,nm(w,s,spec.id)+'이(가) '+(task.kind==='meet'?'다른 인물과 대화를 시작했다.':'목적지에서 행동을 시작했다.'),'npc',n);
  }
  function complete(w,s,n){
    const task=n.intent;if(!task){n.mode='idle';return;}
    const spec=w.npcs.find(x=>x.id===n.id);
    if(task.targetPlayer){finishCall(s,n);addLog(w,s,nm(w,s,spec.id)+'이(가) 대답을 기다리다 돌아갔다.','npc',n);return;}
    if(task.targetNpc){
      // 끝나는 순간에도 상대가 곁에 있어야 만남이 성립한다(도중에 데려가면 무산 → 다시 찾아간다).
      const m=node(s,task.targetNpc);
      if(!m||m.mode==='accompany'||manhattan(n,m)!==1){
        n.mode='moving';n.route=[];n.busyUntil=0;n.nextMoveAt=s.clock+5;
        addLog(w,s,nm(w,s,spec.id)+'의 만남이 중간에 끊겼다.','npc',n);return;
      }
    }
    n.completed.push(task.id);n.lastCompleted[task.id]=s.clock;n.lastTask=task.id;
    n.queued=n.queued.filter(t=>t.id!==task.id);
    addLog(w,s,nm(w,s,spec.id)+'이(가) '+(task.kind==='meet'?'만남':'활동')+'을 마쳤다.','npc',n);
    for(const r of w.onComplete||[]){
      if(r.when.npc===n.id&&r.when.task===task.id&&(!r.when.targetNpc||r.when.targetNpc===task.targetNpc)){
        if(r.setFlag)s.flags[r.setFlag]=true;
        if(r.queueTask)n.queued.push(clone(r.queueTask));
        if(r.publicLog)addLog(w,s,r.publicLog,'world',n);
        if(r.fact)witness(w,s,n,r.fact,[n.id,r.when.targetNpc].filter(Boolean));
      }
    }
    if(task.onCompleteFlag)for(const f of [].concat(task.onCompleteFlag))s.flags[f]=true;
    if(task.onCompleteWarp){const l=landmark(w,task.onCompleteWarp);if(l){n.x=l.x;n.y=l.y;n.route=[];}} // 길로는 못 가는 이동(맨손으로 오르기·추락)
    if(task.onCompleteFact)witness(w,s,n,task.onCompleteFact,[n.id,...(task.factWith||[])]); // factWith: 함께 직접 겪은 사람(예: 면담 상대)
    n.mode='idle';n.intent=null;n.route=[];n.nextMoveAt=s.clock+5;n.busyUntil=0;
  }
  function npcStep(w,s,n){
    if(n.mode==='accompany')return;
    if(n.mode==='busy'){
      if(s.clock>=n.busyUntil)complete(w,s,n);return;
    }
    if(n.mode==='paused'){
      if(s.clock>=n.busyUntil){n.mode=n.intent?'moving':'idle';n.nextMoveAt=s.clock+4;}
      return;
    }
    if(n.mode==='idle'){decide(w,s,n);return;}
    if(n.mode!=='moving')return;
    if(!n.intent){n.mode='idle';n.nextMoveAt=s.clock+5;return;}
    if(playerBlocks(w,s,n.intent,n)){if(manhattan(n,s.player)===1){askMove(w,s,n,n.intent);return;}}
    else if(s.block&&s.block.npc===n.id)s.block=null;
    if(hasReached(w,s,n,n.intent)){arrive(w,s,n);return;}
    if(!n.route.length || !isStepNext(w,n,n.route[0])){
      let r=routeFor(w,s,n,n.intent);
      // 길이 안 나오면(붐비는 문간 등) 걸어가는 중인 사람은 곧 비킬 테니 장애물에서 빼고 다시 찾는다(2026-11-29)
      if(!(r&&r.length))r=routeFor(w,s,n,n.intent,{passMoving:true});
      n.route=r||[];
      // 방 일정인데 이미 그 방 안이고 자리까지 길이 안 나오면(자리가 남에게 막힘) 지금 칸에서 도착으로 친다(12-02 몰림 수정 — 전엔 12초마다 길을 다시 찾으며 맴돎)
      if(!n.route.length&&n.intent.area&&areaOf(w,n.x,n.y)===w.map.areas.findIndex(a=>a.name===n.intent.area)&&(!n.intent.spread||isRest(w,n.intent.area,n.x,n.y))){arrive(w,s,n,true);return;}
      if(!n.route.length){n.nextMoveAt=s.clock+12;return;}
    }
    const next=n.route[0];const blocker=posKey(next.x,next.y);
    const blockedByPlayer=blocker===posKey(s.player.x,s.player.y);
    const blockedByNpc=s.npcs.some(other=>other.id!==n.id&&blocker===posKey(other.x,other.y));
    if(blockedByNpc){
      // 마주 걸어오다 서로 막힘(상대의 다음 칸이 내 자리): 같은 쪽으로 동시에 비켜서 '와리가리'가 나지 않게, 목록 뒤쪽 인물만 옆으로 비킨다.
      const other=s.npcs.find(o=>o.id!==n.id&&posKey(o.x,o.y)===blocker);
      if(other&&other.mode==='moving'&&other.route.length&&other.route[0].x===n.x&&other.route[0].y===n.y){
        if(s.npcs.indexOf(n)<s.npcs.indexOf(other)){n.nextMoveAt=s.clock+3;return;}   // 앞쪽 인물은 그대로 기다린다
        const occ=new Set([...s.npcs.map(o=>posKey(o.x,o.y)),posKey(s.player.x,s.player.y)]);
        const dx=Math.sign(next.x-n.x),dy=Math.sign(next.y-n.y);
        const side=[[dy,dx],[-dy,-dx],[-dx,-dy]].map(([ax,ay])=>({x:n.x+ax,y:n.y+ay})).find(p=>walkable(w,p.x,p.y)&&!occ.has(posKey(p.x,p.y)));
        if(side){n.x=side.x;n.y=side.y;n.route=[];n.blockedSince=null;n.nextMoveAt=s.clock+(w.npcs.find(x=>x.id===n.id).stepSeconds||7);
          addLog(w,s,nm(w,s,n.id)+'이(가) '+nm(w,s,other.id)+'에게 길을 비켜 주었다.','npc',n);return;}
        // 비킬 옆칸이 없는 좁은 문·통로: 서로 어깨를 비켜 자리를 맞바꾼다(둘 다 멈춰 서는 교착 방지)
        const ox=other.x,oy=other.y;other.x=n.x;other.y=n.y;other.route.shift();n.x=ox;n.y=oy;n.route.shift();n.blockedSince=null;other.blockedSince=null;pushedOut(w,s,other);
        const st=id=>w.npcs.find(x=>x.id===id).stepSeconds||7;n.nextMoveAt=s.clock+st(n.id);other.nextMoveAt=Math.max(other.nextMoveAt,s.clock+st(other.id));
        if(hasReached(w,s,n,n.intent))arrive(w,s,n);if(hasReached(w,s,other,other.intent))arrive(w,s,other);
        return;
      }
    }
    if(blockedByNpc&&!blockedByPlayer&&n.blockedSince===null){
      // 서 있는 사람(일하는 중·쉬는 중)에게 막히면 기다리지 않고 바로 돌아갈 길을 찾는다 — 붐빌 때 멈춰 서는 시간을 줄인다(2026-11-29)
      const o=s.npcs.find(q=>q.id!==n.id&&posKey(q.x,q.y)===blocker);
      if(o&&o.mode!=='moving'){const alt=routeFor(w,s,n,n.intent);
        if(alt&&alt.length&&posKey(alt[0].x,alt[0].y)!==blocker&&alt.length<=n.route.length+6){n.route=alt;n.nextMoveAt=s.clock+1;return;}}
    }
    if(blockedByPlayer||blockedByNpc){
      if(n.blockedSince===null)n.blockedSince=s.clock;
      // 다른 인물이 막은 채 6초(일하는 중이면 12초) 넘게 비켜 주지 않으면: 어깨를 비켜 자리를 맞바꾼다(문간 교착 방지)
      if(blockedByNpc&&!blockedByPlayer){const o=s.npcs.find(q=>q.id!==n.id&&posKey(q.x,q.y)===blocker);
        if(o&&o.mode!=='accompany'&&s.clock-n.blockedSince>=(o.mode==='busy'?12:6)){
          o.x=n.x;o.y=n.y;o.route=[];n.x=next.x;n.y=next.y;n.route.shift();n.blockedSince=null;pushedOut(w,s,o);
          n.nextMoveAt=s.clock+(w.npcs.find(x=>x.id===n.id).stepSeconds||7);if(hasReached(w,s,n,n.intent))arrive(w,s,n);return;}}
      if(s.clock-n.blockedSince>=8){
        const alternate=routeFor(w,s,n,n.intent);
        if(alternate&&alternate.length&&posKey(alternate[0].x,alternate[0].y)!==blocker){
          n.route=alternate;n.blockedSince=null;
          addLog(w,s,nm(w,s,n.id)+'이(가) 막힌 통로를 피해 우회했다.','npc',n);
        }else if(s.clock-n.blockedSince>=35){
          n.intent=null;n.mode='idle';n.route=[];n.nextMoveAt=s.clock+30;n.blockedSince=null;
          addLog(w,s,nm(w,s,n.id)+'이(가) 이동 계획을 잠시 보류했다.','npc',n);
        }
      }
      n.nextMoveAt=s.clock+4;return;
    }
    n.x=next.x;n.y=next.y;n.route.shift();n.blockedSince=null;
    n.nextMoveAt=s.clock+(w.npcs.find(x=>x.id===n.id).stepSeconds||7);
    if(hasReached(w,s,n,n.intent))arrive(w,s,n);
  }
  // ---------- 비켜 달라는 말: 플레이어가 인물이 가려던 자리에 서 있으면, 다가와 말을 건다(AI 없이 대본 대사) ----------
  // task.block = {tries(몇 번까지 부탁하나, 기본 w.blockTalk.tries 또는 1), wait(대답 기다리는 초, 기본 40), urgent, reason}
  // 부탁 횟수를 넘기면 단념: 한 번뿐인 일(once)은 그날 다시 하지 않는다(→ 사건을 막는 길), 반복하는 일은 쉬었다가 다시 고른다.
  function playerBlocks(w,s,task,n){if(!task||task.targetPlayer||task.targetNpc)return false;const g=goalOf(w,s,task,n);return !!g&&s.player.x===g.goal.x&&s.player.y===g.goal.y;}
  function askMove(w,s,n,task){
    const b=task.block||{},bt=w.blockTalk||{},max=b.tries||bt.tries||1;if(!n.asks)n.asks={};
    const k=(n.asks[task.id]||0)+1;
    if(k>max){
      delete n.asks[task.id];if(task.once)n.excluded.push(task.id);else n.lastCompleted[task.id]=s.clock;
      n.intent=null;n.mode='idle';n.route=[];n.nextMoveAt=s.clock+20;if(s.block&&s.block.npc===n.id)s.block=null;
      addLog(w,s,nm(w,s,n.id)+'이(가) 단념하고 다른 일을 하러 갔다.','npc',n);return;
    }
    n.asks[task.id]=k;n.mode='paused';n.route=[];n.busyUntil=s.clock+(b.wait||bt.wait||40);n.nextMoveAt=n.busyUntil;
    s.block={npc:n.id,task:task.id,n:k,max,urgent:!!b.urgent,at:s.clock,reason:b.reason||bt.reason||'당신이 서 있는 자리에 볼일이 있어 비켜 주었으면 하는 듯하다'};
    addLog(w,s,nm(w,s,n.id)+'이(가) 다가와 비켜 달라고 말을 걸었다.','call',n);
  }
  // 먼저 말 걸기 일정 끝내기(대화를 받았거나, 거절했거나, 기다리다 지침)
  function finishCall(s,n){if(s.block&&s.block.npc===n.id&&s.block.kind==='fetch')s.block=null;const t=n.intent;if(t){n.completed.push(t.id);n.lastCompleted[t.id]=s.clock;n.lastTask=t.id;}n.mode='idle';n.intent=null;n.route=[];n.busyUntil=0;n.nextMoveAt=s.clock+5;}
  function caller(w,s){return s.npcs.find(n=>n.mode==='busy'&&n.intent&&n.intent.targetPlayer&&!n.intent.fetch&&manhattan(n,s.player)===1)||null;} // 마중은 대본 대화(s.block)로 따로
  const isStepNext=(w,n,to)=>manhattan(n,to)===1||linked(w,n,to);
  function stepPlayer(w,s){
    if(!s.player.route.length)return;
    let next=s.player.route[0];
    const occupied=s.npcs.some(n=>n.x===next.x&&n.y===next.y);
    if(!isStepNext(w,s.player,next)||occupied){
      const dest=s.player.route[s.player.route.length-1];
      const reroute=route(w,s,s.player,dest,{ignorePlayer:true});
      s.player.route=reroute;
      if(!reroute.length){s.player.nextMoveAt=0;return;}
      next=reroute[0];
    }
    const old={x:s.player.x,y:s.player.y};
    s.player.x=next.x;s.player.y=next.y;s.player.route.shift();
    s.player.nextMoveAt=s.player.route.length?s.clock+(w.player.moveSeconds||4):0;
    for(const n of s.npcs.filter(n=>n.mode==='accompany')){n.x=old.x;n.y=old.y;}
  }
  // 다음 예정 행동 시각으로 바로 건너뛴다(그 사이엔 아무도 움직이지 않으므로 1초씩 도는 것과 결과가 같다).
  // 긴 대기에서도 계산량이 '행동 횟수'에만 비례해 UUMMAI의 5초 실행 제한에 걸리지 않는다.
  function nextDue(s,w){
    let t=Infinity;
    if(w&&inInvestigation(w,s))t=Math.min(t,Math.max(s.trial.sub,s.clock+1)); // 조사 마감
    if(w)for(const c of w.cases||[]){const v=(s.cases||{})[c.id];if(v&&v[0]===1){const at=v[1]+(c.wait||600);if(at>s.clock)t=Math.min(t,at);}}
    if(w)for(const c of w.cases||[])if(c.at!=null&&!(s.cases||{})[c.id]&&c.at>s.clock)t=Math.min(t,c.at);   // 시각으로 여는 모임
    if(w)for(const c of w.cases||[])if(c.from&&s.flags[c.flag]&&!(s.cases||{})[c.id]){const at=Math.floor(s.clock/DAY)*DAY+secs(c.from);if(at>s.clock)t=Math.min(t,at);} // 발견 가능 시각
    if(s.player.route.length)t=Math.min(t,Math.max(s.player.nextMoveAt,s.clock+1));
    for(const n of s.npcs)if(n.mode!=='accompany')t=Math.min(t,Math.max(n.nextMoveAt,s.clock+1));
    return t;
  }
  function advance(w,state,seconds){
    const s=clone(state),end=s.clock+Math.max(0,Math.min(7200,Math.floor(seconds)));
    while(s.clock<end){
      if(s.trial&&!inInvestigation(w,s))break; // 재판 중에는 시간이 흐르지 않는다
      const t=nextDue(s,w);
      if(t>end){s.clock=end;updateSeen(w,s);break;}
      if(t-1>s.clock){s.clock=t-1;updateSeen(w,s);if(s.trial&&!inInvestigation(w,s))break;} // 직전 초까지 보이던 인물의 '마지막으로 본 시각'
      s.clock=t;
      if(s.player.route.length&&s.player.nextMoveAt<=s.clock)stepPlayer(w,s);
      for(const n of s.npcs){if(n.mode!=='accompany'&&n.nextMoveAt<=s.clock)npcStep(w,s,n);}
      updateSeen(w,s);checkDeadline(w,s);
      if(s.trial&&!inInvestigation(w,s))break; // 재판이 열리면 시간 정지(마감·집합 시작 순간에서 멈춤)
    }
    s.day=1+Math.floor(s.clock/DAY);
    s.revision++;
    return s;
  }
  // 시간 건너뛰기: 최대 2일. stop(s)가 참이 되는 순간(사건 단위) 멈춘다 → {state, stopped}.
  function advanceUntil(w,state,seconds,stop){
    const s=clone(state),end=s.clock+Math.max(0,Math.min(2*DAY,Math.floor(seconds)));let stopped=false;
    while(s.clock<end){
      if(s.trial&&!inInvestigation(w,s))break; // 재판 중에는 시간이 흐르지 않는다
      const t=nextDue(s,w);
      if(t>end){s.clock=end;updateSeen(w,s);break;}
      if(t-1>s.clock){s.clock=t-1;updateSeen(w,s);if(s.trial&&!inInvestigation(w,s))break;}
      s.clock=t;
      if(s.player.route.length&&s.player.nextMoveAt<=s.clock)stepPlayer(w,s);
      for(const n of s.npcs){if(n.mode!=='accompany'&&n.nextMoveAt<=s.clock)npcStep(w,s,n);}
      updateSeen(w,s);checkDeadline(w,s);
      if(s.trial&&!inInvestigation(w,s))break; // 재판이 열리면 시간 정지(마감·집합 시작 순간에서 멈춤)
      if(stop&&stop(s)){stopped=true;break;}
    }
    s.day=1+Math.floor(s.clock/DAY);s.revision++;
    return {state:s,stopped};
  }
  // 절대 시각(초) ← '2일 06:00' 또는 '06:00'(1일)
  function absTime(v){if(typeof v==='number')return v;const m=/^(?:(\d+)일\s*)?(\d{1,2}):(\d{2})$/.exec(String(v||'').trim());return m?((+(m[1]||1))-1)*DAY+(+m[2])*3600+(+m[3])*60:0;}
  // 물건: 등장 조건(시각 from·플래그 flag)이 맞고 아직 아무도 가져가지 않았을 때만 그 자리에 있다.
  function itemsAt(w,s,lmId){
    return (w.items||[]).filter(it=>it.at===lmId&&!(s.player.items||{})[it.id]&&(!it.from||s.clock>=absTime(it.from))&&(!it.flag||s.flags[it.flag]));
  }
  // 시간대(아침·오후·저녁·밤)와 날짜. 첫 시간대 이전(새벽)은 전날 밤으로 본다.
  function slotOf(w,s){
    const slots=w.slots||[];if(!slots.length)return null;
    const tod=s.clock%DAY;let day=1+Math.floor(s.clock/DAY),i=-1;
    slots.forEach((sl,k)=>{if(tod>=absTime(sl.from))i=k;});
    if(i<0){i=slots.length-1;day--;}
    return {day,index:i,name:slots[i].name,start:(day-1)*DAY+absTime(slots[i].from)};
  }
  // 이전 방식(1초씩). 테스트에서 결과 동일성 비교용.
  function advanceSlow(w,state,seconds){
    const s=clone(state),end=s.clock+Math.max(0,Math.min(7200,Math.floor(seconds)));
    for(;s.clock<end;){
      if(s.trial&&!inInvestigation(w,s))break; // 재판 중에는 시간이 흐르지 않는다
      s.clock++;
      if(s.player.route.length&&s.player.nextMoveAt<=s.clock)stepPlayer(w,s);
      for(const n of s.npcs){if(n.mode!=='accompany'&&n.nextMoveAt<=s.clock)npcStep(w,s,n);}
      updateSeen(w,s);checkDeadline(w,s);
      if(s.trial&&!inInvestigation(w,s))break; // 재판이 열리면 시간 정지(마감·집합 시작 순간에서 멈춤)
    }
    s.day=1+Math.floor(s.clock/DAY);
    s.revision++;
    return s;
  }
  // AI가 붙인 사건 코드(e)는 조건을 검사한 뒤에만 인정한다. 대화가 반영되기 전(pend가 남아 있을 때) 호출.
  function applyEvent(w,state,e){
    const code=String(e||'').trim().toUpperCase();
    if(!code)return {state,accepted:false,reason:''};
    const rule=(w.events||{})[code];
    if(!rule)return {state,accepted:false,reason:'알 수 없는 사건 코드'};
    const kinds=rule.kinds||(rule.kind?[rule.kind]:null);
    if(kinds&&!kinds.includes(state.pk))return {state,accepted:false,reason:'대화 종류가 맞지 않음'};
    if(rule.npcs&&!rule.npcs.includes(state.pend))return {state,accepted:false,reason:'이 인물에게는 인정되지 않음'};
    if(rule.present&&state.pv!==rule.present)return {state,accepted:false,reason:'그 증거를 제시하지 않음'};
    if(rule.flag&&state.flags[rule.flag])return {state,accepted:false,reason:'이미 기록됨'};
    if(rule.trial){const T=state.trial,tr=T&&(w.trials||[])[T.i];
      if(!tr||tr.code!==rule.trial||T.phase!==rule.phase)return {state,accepted:false,reason:'지금 재판 단계와 맞지 않음'};}
    const s=clone(state);
    relApplyMap(w,s,rule.rel);
    if(rule.trial){
      if(rule.hold){const tr=w.trials[s.trial.i],ph=tr.phases[s.trial.phase],k=(tr.issues||[]).findIndex(x=>x.id===(ph&&ph.issue));if(k>=0)s.trial.hold=(s.trial.hold||0)|(1<<k);}
      trialNext(w,s);return {state:s,accepted:true,reason:'',hold:!!rule.hold};}
    if(rule.flag)s.flags[rule.flag]=true;
    for(const f of rule.setFlags||[])s.flags[f]=true; // 함께 켜는 깃발(예: 재판 전에 이미 밝혀졌다는 표시)
    addLog(w,s,rule.log||('사건 '+code+' 기록'),'world');
    return {state:s,accepted:true,reason:''};
  }
  // 증언(k): AI가 '대상이 대사로 말한 기억'의 코드를 적으면, 대상이 정말 그 기억을 가졌을 때만
  // 플레이어 단서에 '○○에게 들음'으로 기록한다. 사실이 참이라고 확정하지는 않는다(주장으로만 보관).
  // 기억 코드는 사실마다 고정(code). 배열 순서가 바뀌어도 같은 코드 = 같은 사실.
  function factCode(w,id){const f=(w.facts||[]).find(f=>f.id===id);return f&&f.code?'기억'+f.code:'';}
  // k 문자열 → [{code, line}] ('기억K3R8@3' = 원본 3번째 줄에서 말함. 줄 번호가 없으면 마지막 줄로 본다)
  function parseK(k){return [...String(k||'').matchAll(/(?:기억)?([A-Z0-9]{4})(?:@(\d{1,2}))?/g)].map(m=>({code:m[1],line:m[2]?+m[2]:0}));}
  function hearFacts(w,state,k){
    const out={state,accepted:[],rejected:[]};
    const codes=[...new Set((Array.isArray(k)?k:parseK(k)).map(x=>x.code))];
    if(!codes.length)return out;
    const n=state.pend&&node(state,state.pend);
    if(!n){out.rejected=codes.map(c=>[c,'대화 상대가 없음']);return out;}
    const s=clone(state),m=node(s,n.id),idx=w.npcs.findIndex(x=>x.id===n.id);
    for(const c of codes){
      const f=(w.facts||[]).find(x=>x.code===c);
      if(!f){out.rejected.push([c,'없는 기억 번호']);continue;}
      if(!(m.mem||[]).some(x=>x[0]===f.id)){out.rejected.push([c,'이 인물은 모르는 일']);continue;}
      learn(s.player,f.id,2+idx,s.clock);out.accepted.push(c);
    }
    out.state=s;return out;
  }
  // ---------- 관계: 인물이 플레이어를 어떻게 여기는지(척도별 0~100 → 단계 1~N) ----------
  // w.rel.scales=[{id,key,name,levels:[단계 이름…]}], 인물별 시작값은 npc.rel={trust:50,…}(없는 척도는 그 인물에게 없음)
  function relScales(w){return (w.rel&&w.rel.scales)||[];}
  function relInit(w,player){player.rel={};for(const n of w.npcs){const o={};for(const sc of relScales(w))if(n.rel&&n.rel[sc.id]!==undefined)o[sc.id]=n.rel[sc.id];player.rel[n.id]=o;}}
  // 척도에 opposite:true면 플레이어(체크인 성별, 없으면 player.sex)와 성별이 다른 인물에게만 있다
  function relOn(w,s,id,sc){const S=relScales(w).find(x=>x.id===sc);if(!S||!S.opposite)return true;const n=w.npcs.find(x=>x.id===id),L=(s.player||{}).look,ps=L?(L.g===1?'f':'m'):(w.player.sex||'m');return !!n&&n.sex!==ps;}
  // 화면에 보이는 이름: 가명(alias)은 그 깃발이 설 때까지
  function nm(w,s,id){const n=w.npcs.find(x=>x.id===id);if(!n)return id;return n.alias&&!((s&&s.flags)||{})[n.alias.until]?n.alias.name:n.name;}
  function relLevel(w,s,id,sc){const v=(((s.player||{}).rel||{})[id]||{})[sc];if(v===undefined||!relOn(w,s,id,sc))return 0;const S=relScales(w).find(x=>x.id===sc),N=((S&&S.levels)||[0,0,0,0,0]).length;return Math.min(N,Math.floor(v/(100/N))+1);}
  function relAdd(w,s,id,d){if(!d||!id)return;const all=s.player.rel||(s.player.rel={}),r=all[id]||(all[id]={});for(const k in d)if(r[k]!==undefined&&relOn(w,s,id,k))r[k]=Math.max(0,Math.min(100,r[k]+(d[k]|0)));}
  // AI의 r='t+1a-1': 대화 상대의 마음 변화. 척도마다 한 번에 ±1단계(=aiStep점)까지만.
  function applyRel(w,state,id,code){
    const out={state,changed:{}};if(!code||!id)return out;
    const s=clone(state),step=(w.rel&&w.rel.aiStep)||4,d={},re=/([A-Za-z가-힣]+)\s*([+-])\s*(\d)/g;let m;
    while((m=re.exec(String(code)))){const sc=relScales(w).find(x=>x.key===m[1]||x.id===m[1]||x.name===m[1]);if(!sc||!+m[3])continue;d[sc.id]=(m[2]==='-'?-1:1)*step;}
    const before=JSON.stringify((s.player.rel||{})[id]||{});relAdd(w,s,id,d);
    if(JSON.stringify((s.player.rel||{})[id]||{})!==before)out.changed=d;out.state=s;return out;
  }
  function relApplyMap(w,s,map){if(map)for(const id in map)relAdd(w,s,id,map[id]);}
  // ---------- 플레이어 성향(인격): 축마다 왼쪽 극(+) ~ 오른쪽 극(−), 0 = 치우치지 않음 ----------
  // w.pers={axes:[{id,l,r}], max:50, tiers:[10,30], aiStep:3}. 값의 크기가 아니라 '어느 쪽으로 얼마나 기울었나'(단계 −2~+2)를 본다.
  function persAxes(w){return (w.pers&&w.pers.axes)||[];}
  function persInit(w,player){player.pers={};for(const a of persAxes(w))player.pers[a.id]=0;player.persUsed={};player.persFree={};}
  function persAxis(w,key){const k=String(key);return persAxes(w).find(a=>a.id===k||a.l===k||a.r===k);}
  // d: {축 id 또는 극 이름: 점수} — 극 이름이면 그 극 쪽으로(오른쪽 극 이름은 −)
  function persAdd(w,s,d){if(!d)return;const P=s.player.pers||(s.player.pers={}),M=(w.pers&&w.pers.max)||50;
    for(const k in d){const a=persAxis(w,k);if(!a)continue;const sg=k===a.r?-1:1;P[a.id]=Math.max(-M,Math.min(M,(P[a.id]|0)+sg*(d[k]|0)));}}
  function persLevel(w,s,id){const v=(((s.player||{}).pers||{})[id])|0,T=(w.pers&&w.pers.tiers)||[10,30],a=Math.abs(v),lv=a>=T[1]?2:a>=T[0]?1:0;return v<0?-lv:lv;}
  // 성향 사건(w.pers.events): 지금 열려 있고 아직 안 쓴 것 — 화면이 메시지에 「성향+코드」로 넣는다(12-02)
  function persOpen(w,s){const U=(s.player||{}).persUsed||{};return ((w.pers&&w.pers.events)||[]).filter(e=>!U[e.code]&&s.clock>=e.from&&s.clock<e.until);}
  // AI의 p: ① 사건 코드 'K1P2:대담' — 열린 사건만, 사건마다 한 번, 점수는 세계 데이터(w) / ② 자유 판정 '감정+2'(극 이름+부호+무게 1~aiMax) — 축마다 freeGap초에 한 번(12-02 사용자: 2시간).
  // 한 응답에 축마다 한 번(사건 코드가 먼저).
  function applyPers(w,state,code){
    const out={state,changed:{},events:[]};if(!code||!persAxes(w).length)return out;
    const s=clone(state),P=w.pers||{},cap=P.aiMax||5,gap=P.freeGap||0,d={},U=s.player.persUsed||(s.player.persUsed={}),F=s.player.persFree||(s.player.persFree={});
    let str=String(code);const er=/([A-Z][A-Z0-9]{3})\s*[:：]\s*([가-힣]+)/g;let m;
    while((m=er.exec(str))){const e=persOpen(w,s).find(x=>x.code===m[1]),a=e&&persAxes(w).find(x=>x.id===e.axis);
      if(!a||(m[2]!==a.l&&m[2]!==a.r)||d[a.id]!==undefined)continue;d[a.id]=(m[2]===a.l?1:-1)*(e.w||3);U[e.code]=1;out.events.push(e.code);}
    str=str.replace(er,' ');const re=/([A-Za-z가-힣]+)\s*([+-])\s*(\d?)/g;
    while((m=re.exec(str))){const a=persAxis(w,m[1]);if(!a||d[a.id]!==undefined)continue;if(gap&&F[a.id]!==undefined&&s.clock-F[a.id]<gap)continue;
      const toR=m[1]===a.r,n=Math.max(1,Math.min(cap,+m[3]||1));d[a.id]=((m[2]==='+')!==toR?1:-1)*n;F[a.id]=s.clock;}
    const before=JSON.stringify(s.player.pers||{});persAdd(w,s,d);
    if(JSON.stringify(s.player.pers||{})!==before)out.changed=d;out.state=s;return out;
  }
  // ---------- 재판(시제품) ----------
  // s.trial = {i: 재판 번호, phase: 단계, hp: 재판 전용 체력, sub: 단계 안 진행도}. 재판 중에는 시간이 흐르지 않는다.
  // 설정 메뉴의 시험 시작: 재판 자료를 모두 지급. 사건 연쇄로 열릴 때는 실제로 모은 것만(부족한 필수 자료는 지배인이 건넨다고 알림).
  function startTrial(w,state,code){const s=clone(state);openTrial(w,s,code,true);return s;}
  function openTrial(w,s,code,grantAll){
    const i=(w.trials||[]).findIndex(t=>t.code===code);if(i<0)return;
    const tr=w.trials[i];s.trial={i,phase:0,hp:tr.hp||5,sub:0,failed:0,hold:0};
    if(!s.player.items)s.player.items={};
    const miss=(tr.evidence||[]).filter(id=>s.player.items[id]===undefined);
    if(!s.player.given)s.player.given={};
    for(const id of miss){s.player.items[id]=s.clock;s.player.given[id]=1;}
    if(miss.length&&!grantAll)addLog(w,s,'지배인이 미처 챙기지 못한 자료를 건넸다: '+miss.map(id=>((w.items||[]).find(x=>x.id===id)||{}).name).join(', '),'world');
    s.player.route=[];addLog(w,s,(tr.kind==='case'?'사건: ':'재판이 열렸다: ')+tr.title,'player');enterPhase(w,s);
  }
  // 조사 단계에 들어가면: 마감 시각을 sub에 적고, 자료를 지급하고, 모인 사람들을 풀어 준다(각자 일정으로).
  function enterPhase(w,s){
    const T=s.trial;if(!T)return;const ph=w.trials[T.i].phases[T.phase];if(!ph)return;
    for(const f of ph.setFlags||[])s.flags[f]=true; // 이 단계에 들어서면 서는 깃발(예: 가명이 본명으로 바뀜)
    if(ph.at!=null&&s.clock<ph.at)s.clock=ph.at;   // 12-03: 장면 안에서 시각을 넘김(예: 1일 19:00 저녁 식사)
    if(ph.type!=='investigate')return;
    const cs=(w.cases||[]).find(c=>c.trial===w.trials[T.i].code),found=cs&&(s.cases||{})[cs.id]?s.cases[cs.id][1]:null;
    T.sub=ph.until?Math.floor(s.clock/DAY)*DAY+secs(ph.until):(ph.afterFound!=null&&found!=null)?found+ph.afterFound*60:s.clock+(ph.minutes||30)*60;
    T.sub=Math.max(T.sub,s.clock+300); // 최소 5분
    if(!s.player.given)s.player.given={};
    for(const id of ph.grant||[])if(s.player.items[id]===undefined){s.player.items[id]=s.clock;s.player.given[id]=1;}
    for(const n of s.npcs){const g=n.queued.find(t=>/^gather_/.test(t.id));if(g){n.queued=n.queued.filter(t=>t!==g);}
      if((n.intent&&/^gather_/.test(n.intent.id))||(w.trials[T.i].scene&&n.mode==='busy'&&!n.intent)){n.intent=null;n.mode='idle';n.route=[];n.busyUntil=0;n.nextMoveAt=s.clock+3;}}   // 12-07 장면 속 수색: 자리에 앉아 있던 사람도 풀어 줌
    addLog(w,s,'조사 시간이 시작되었다. 마감 '+clock(T.sub).slice(0,5),'world');
  }
  function trialNext(w,s){
    const tr=w.trials[s.trial.i],cur=tr.phases[s.trial.phase];if(cur)relApplyMap(w,s,cur.rel);s.trial.phase++;s.trial.sub=0;
    if(s.trial.phase>=tr.phases.length){
      if(tr.flag)s.flags[tr.flag]=true;s.trial=null;
      if(tr.endAt!=null||tr.scene){if(tr.endAt!=null&&s.clock<tr.endAt)s.clock=tr.endAt;   // 12-03: 장면이 끝나면 정해 둔 시각으로(1일 20:30), 모였던 사람은 각자 일정으로
        for(const n of s.npcs){n.queued=n.queued.filter(t=>!/^gather_/.test(t.id));if(n.mode==='busy'||(n.intent&&/^gather_/.test(n.intent.id))){n.intent=null;n.mode='idle';n.route=[];n.busyUntil=0;n.nextMoveAt=s.clock+2;}}}
      // 연쇄: 집합·조사 대본이 끝나면 갈래에 맞는 재판으로(then: [{if:플래그, code}, …], 처음 맞는 것)
      const nx=(tr.then||[]).find(t=>!t.if||s.flags[t.if]);
      if(nx){if(nx.defer){startGather(w,s,tr);return;}openTrial(w,s,nx.code,false);return;}
      addLog(w,s,(tr.kind==='case'?'사건 정리가 끝났다: ':'재판이 끝났다: ')+tr.title,'player');return;
    }
    enterPhase(w,s);
  }
  function inInvestigation(w,s){const T=s.trial;return !!(T&&(w.trials[T.i].phases[T.phase]||{}).type==='investigate');}
  // 시간이 흐를 때: 조사 마감이 되면 개정
  // 12-07 장면 속 수색(ph.find): 마감까지 플레이어가 못 찾으면 ph.timeout(깃발·공지)으로 다른 사람이 찾은 것으로 하고 끝낸다
  function checkDeadline(w,s){if(inInvestigation(w,s)&&s.clock>=s.trial.sub){const ph=w.trials[s.trial.i].phases[s.trial.phase],to=ph.timeout;
    if(to){if(to.flag)s.flags[to.flag]=true;addLog(w,s,to.log||'수색 시간이 끝났다.','world');}else addLog(w,s,'조사 시간이 끝났다. 재판장으로 모인다.','world');trialNext(w,s);}}
  // 수색 단계에서 찾을 곳(ph.find.landmark)을 조사하면: 깃발·공지 → 다음 단계(장면이 끝나면 각자 일정으로, 이어지는 모임은 cases.onFlag)
  function findHit(w,s,lmId){if(!inInvestigation(w,s))return false;const ph=w.trials[s.trial.i].phases[s.trial.phase],f=ph.find;if(!f||f.landmark!==lmId)return false;
    if(f.flag)s.flags[f.flag]=true;addLog(w,s,f.log||'찾았다.','player');trialNext(w,s);return true;}
  // 틀림: 체력 -1. 0이 되면 꿈(노멀)에서는 그 단계로 되감기고, 현실(진엔딩)에서는 실패로 끝난다.
  function applySpeak(w,state,l){
    const s=clone(state),T=s.trial,ph=T&&(w.trials[T.i].phases[T.phase]||{});
    if(!T||ph.type!=='speak')return {state:s,ok:false,reason:'자유 발언 단계가 아님'};
    const m=/^\s*(\d|\?)\s*$/.exec(String(l==null?'':l));if(!m)return {state:s,ok:false,reason:'판정(l)이 없거나 형식이 다름'};
    s.player.lies=Math.min(99,(s.player.lies|0)+(m[1]==='?'?0:+m[1]));trialNext(w,s);return {state:s,ok:true,n:m[1]};
  }
  function trialHit(w,state){
    const s=clone(state),T=s.trial;if(!T)return {state:s,result:''};
    T.hp--;if(T.hp>0)return {state:s,result:'hit'};
    if(s.flags[w.realityFlag||'true_route']){T.failed=1;return {state:s,result:'fail'};}
    T.hp=(w.trials[T.i].hp||5);T.sub=0;addLog(w,s,'……정신을 차리니, 조금 전 그 순간이었다.','player');return {state:s,result:'rewind'};
  }
  function trialStep(w,state,action){
    const s=clone(state);if(!s.trial)return s;
    if(action==='NEXT')trialNext(w,s);else if(action==='SUB')s.trial.sub++;else if(action==='QUIT'){s.trial=null;addLog(w,s,'(시험) 재판을 중단했다.','player');}
    return s;
  }
  // 로어북을 켜는 표식. 화면이 매 메시지 머리말에 붙인다(검색 범위 '현재 유저 입력만' 항목용).
  function markers(w,s){
    const out=['#장'+(w.chapter||1)];
    if(s.trial&&w.trials&&w.trials[s.trial.i])out.push(inInvestigation(w,s)?'#조사'+w.trials[s.trial.i].code+branchLetter(w,s):'#재판'+w.trials[s.trial.i].code);
    // 시간대 갈래 표식: #1일저녁A. A는 인라인(메인), 조건이 맞으면 B·C…(어느 갈래인지는 화면이 판정)
    const sl=slotOf(w,s);
    if(sl){const b=(w.branches||[]).find(b=>(!b.flag||s.flags[b.flag])&&(!b.slot||b.slot===sl.day+'일'+sl.name));out.push('#'+sl.day+'일'+sl.name+(b?b.letter:'A'));}
    for(const m of w.markers||[])if(s.flags[m.flag])out.push(m.token);
    // 비밀 해금 표식(12-06, docs/systems/SECRET_UNLOCK_CH1.md): w.unlocks[].when이 맞으면 표식. when이 목록이면 하나라도 맞으면(또는), 객체면 모두 맞아야(그리고).
    for(const u of w.unlocks||[])if([].concat(u.when).some(c=>unlockOk(w,s,c)))out.push(u.token);
    return out;
  }
  function unlockOk(w,s,c){
    if(!c)return false;
    if(c.after&&s.clock<absTime(c.after))return false;
    if(c.rel&&relLevel(w,s,c.rel.npc,c.rel.scale)<c.rel.min)return false;
    if(c.flag&&!s.flags[c.flag])return false;
    if(c.notFlag&&s.flags[c.notFlag])return false;
    if(c.trialAfterMark){const T=s.trial,tr=T&&(w.trials||[])[T.i];if(!tr||tr.code!==c.trialAfterMark.code)return false;
      const k=(tr.phases||[]).findIndex(p=>p.mark===c.trialAfterMark.mark);if(k<0||T.phase<=k)return false;}
    return true;
  }
  // ── 팔찌 전지 ── 남은 양 = 전지 1개 용량 − (지금 − 끼운 시각) − 기능으로 쓴 양. 0이 된 뒤 graceSeconds(1분)가 지나면 착용자 사망.
  function devCfg(w){return w.device||null;}
  function battery(w,s){const D=devCfg(w);if(!D||s.player.batAt===undefined)return null;
    const cap=D.cellSeconds||43200,left=cap-(s.clock-s.player.batAt)-(s.player.batUsed||0);
    return {left,cap,cells:s.player.cells|0,dead:left<=-(D.graceSeconds||60),empty:left<=0};}
  function batUse(w,s,sec){if(devCfg(w)&&s.player.batAt!==undefined)s.player.batUsed=(s.player.batUsed||0)+Math.max(0,sec|0);}
  function dispatch(w,state,action){
    let s=clone(state);const player=s.player;
    if(action.type==='DEVICE'){ // 팔찌 기능: photo / call(minutes) / locate(npcId) / swap
      const D=devCfg(w),b=battery(w,s);if(!D||!b){addLog(w,s,'팔찌가 없다.','player');return s;}
      if(b.dead){addLog(w,s,'팔찌가 멈췄다.','player');return s;}
      const C=D.cost||{};
      if(action.op==='swap'){if(s.player.cells<=0){addLog(w,s,'예비 전지가 없다.','player');return s;}
        s.player.cells--;s.player.batAt=s.clock+60;s.player.batUsed=0;addLog(w,s,'팔찌 전지를 갈아 끼웠다(1분).','player');return s;} // 교체 1분은 화면이 WAIT 60으로 흘린다
      if(b.empty){addLog(w,s,'전지가 다 됐다. 전지부터 갈아야 한다.','player');return s;}
      const cost=action.op==='photo'?(C.photo||300):action.op==='call'?(C.callMin||600)*Math.max(1,action.minutes|0):action.op==='locate'?(C.locate||10800):0;
      if(cost>b.left){s.devShort={op:action.op,need:cost,left:b.left,at:s.clock};addLog(w,s,'전지가 모자라다(남은 '+Math.floor(b.left/60)+'분, 필요 '+Math.floor(cost/60)+'분). 먼저 새 전지로 갈아 끼워야 한다.','player');return s;} // 남은 양보다 큰 기능은 쓰지 못한다(쓰다 꺼지지 않게)
      batUse(w,s,cost);
      if(action.op==='locate'){const n=node(s,action.npcId),sp=n&&w.npcs.find(x=>x.id===n.id),ba=sp&&sp.band&&s.flags[sp.band.flag]&&landmark(w,sp.band.at); // 팔찌를 풀어 둔 뒤에는 팔찌 자리가 나온다
        s.player.lastLocate=n?{id:n.id,x:ba?ba.x:n.x,y:ba?ba.y:n.y,at:s.clock}:null;addLog(w,s,(n?nm(w,s,n.id):'?')+'의 위치를 조회했다.','player');}
      else addLog(w,s,action.op==='photo'?'사진을 찍었다.':'통화를 했다.','player');
      return s;
    }
    if(action.type==='MOVE_TO'||action.type==='MOVE_ONE'){
      const target=action.type==='MOVE_ONE'?{x:player.x+action.dx,y:player.y+action.dy}:{x:action.x,y:action.y};
      // 숨은 공간: 정해진 칸(from)에서 그 벽 쪽으로 한 번 더 움직이면 열린다.
      const sq=action.type==='MOVE_ONE'&&secretAt(w,target.x,target.y);
      if(sq&&!s.flags[sq.flag]&&sq.from&&sq.from[0]===player.x&&sq.from[1]===player.y){s.flags[sq.flag]=true;addLog(w,s,sq.text||'벽 틈으로 들어갈 수 있을 것 같다.','player');}
      // 막는 칸에 들어가려 하면 경고가 쌓이고, 경고 수를 넘기면 over 플래그(게임 오버).
      const gd=action.type==='MOVE_ONE'&&guardAt(w,target.x,target.y);
      if(gd&&!s.flags[gd.open]){const n=gd.warn.filter(f=>s.flags[f]).length;
        if(n>=gd.warn.length)s.flags[gd.over]=true;else s.flags[gd.warn[n]]=true;
        s.guardHit={id:gd.id,n:n+1,at:s.clock};addLog(w,s,(gd.who||'누군가')+'이(가) 앞을 막아섰다.','player');return s;}
      if(!walkable(w,target.x,target.y,s)){addLog(w,s,'그곳으로는 이동할 수 없다.','player');return s;}
      const p=route(w,s,player,target,{ignorePlayer:true});
      if(!p.length&&manhattan(player,target)>0){addLog(w,s,'갈 수 있는 경로가 없다.','player');return s;}
      // 계단 칸으로 한 걸음 들어가면 그대로 연결된 반대쪽(다른 층)까지 이어서 간다.
      const lt=action.type==='MOVE_ONE'&&p.length===1&&linkOf(w,target.x,target.y,s); if(lt&&walkable(w,lt.x,lt.y,s))p.push({x:lt.x,y:lt.y});
      player.route=p;player.nextMoveAt=s.clock+(w.player.moveSeconds||4);
      addLog(w,s,p.length?'목적지로 이동을 시작했다.':'이미 그곳에 있다.','player');
    }else if(action.type==='ACCOMPANY'){
      const n=node(s,action.npcId);
      if(!n||manhattan(player,n)>1){addLog(w,s,'동행하려면 해당 인물 가까이 있어야 한다.','player');return s;}
      if(n.mode==='busy'||n.mode==='accompany'||(n.intent&&!n.intent.interruptible)){
        addLog(w,s,'지금은 동행할 수 없다.','player');return s;
      }
      if(n.intent){
        // onAccompany: 'cancel'(기본, 이번 일정은 다시 고르지 않음) / 'postpone'(동행이 끝나면 다시 고를 수 있음)
        if(n.intent.onAccompany!=='postpone')n.excluded.push(n.intent.id);
        if(n.intent.onInterrupt)s.flags[n.intent.onInterrupt]=true;
        if(n.intent.onInterruptFact)learn(n,n.intent.onInterruptFact,0,s.clock);
      }
      n.mode='accompany';n.intent=null;n.route=[];n.nextMoveAt=0;n.busyUntil=0;n.blockedSince=null;
      addLog(w,s,nm(w,s,n.id)+'이(가) 동행을 수락했다. 기존 방문 일정은 취소됐다.','player');
    }else if(action.type==='RELEASE'){
      const n=node(s,action.npcId);
      if(n&&n.mode==='accompany'){n.mode='idle';n.nextMoveAt=s.clock+5; n.route=[];
        addLog(w,s,nm(w,s,n.id)+'이(가) 다시 독립 행동을 시작했다.','player');}
    }else if(action.type==='TALK_REQUEST'){
      // 대화는 AI가 응답한 뒤 applyTalk()로 시간을 반영한다. 여기서는 대상만 잠근다.
      const n=node(s,action.npcId);
      // 2칸 이내 + 시야가 트여 있으면 상대가 바빠도 말은 걸 수 있다(들어줄지는 AI가 상태를 보고 정한다)
      if(!n||manhattan(player,n)>(w.talkRange||2)||!lineOfSight(w,player,n)){addLog(w,s,'대화하려면 인물에게 더 다가가야 한다.','player');return s;}
      if(n.mode==='busy'&&n.intent&&n.intent.targetPlayer)finishCall(s,n);
      if(!player.talked)player.talked={};if(player.talked[n.id]===undefined)relAdd(w,s,n.id,(w.rel||{}).firstTalk);player.talked[n.id]=s.clock;
      s.pend=n.id;s.pk=action.kind||'T';s.pc=Math.max(0,Math.min(2000,action.chars|0));player.route=[];player.nextMoveAt=0;
    }else if(action.type==='WAIT')return advance(w,s,action.seconds||60);
    else if(action.type==='SEARCH'){
      // 조사: 랜드마크 자리나 그 가구 칸 바로 옆에서. 시간이 든다. 있으면 소지품으로.
      const l=landmark(w,action.landmark);
      if(!l)return s;
      const spots=[{x:l.x,y:l.y},...(l.hit||[]).map(h=>({x:h[0],y:h[1]}))];
      if(!spots.some(p=>manhattan(player,p)<=1)){addLog(w,s,'조사하려면 '+l.name+' 가까이 가야 한다.','player');return s;}
      const wasInv=inInvestigation(w,s);
      const t=advance(w,s,w.searchSeconds||20);s=t;
      if(wasInv&&!inInvestigation(w,s)){addLog(w,s,'조사하던 도중 마감이 되었다. 아무것도 챙기지 못했다.','player');return s;}
      if(findHit(w,s,l.id))return s;
      const found=itemsAt(w,s,l.id);
      if(!s.player.items)s.player.items={};
      for(const it of found)s.player.items[it.id]=s.clock;
      addLog(w,s,found.length?l.name+'에서 '+josa(found.map(i=>i.name).join(', '),'을','를')+' 찾았다.':l.name+' 주변을 뒤졌지만 아무것도 없었다.','player');
      return s;
    }else if(action.type==='FETCH_REPLY'){
      // 마중 대답: go면 그 인물이 곁에서 함께 다닌다(플레이어가 직접 걸어가야 함), 아니면 먼저 가고 나중에 다시 온다.
      const n=node(s,action.npcId);if(!n||!n.intent||!n.intent.fetch)return s;
      if(action.go){n.completed.push(n.intent.id);n.lastCompleted[n.intent.id]=s.clock;n.mode='accompany';n.intent=null;n.route=[];n.busyUntil=0;n.nextMoveAt=0;s.block=null;addLog(w,s,nm(w,s,n.id)+'이(가) 곁에서 함께 가기로 했다.','player');}
      else{finishCall(s,n);addLog(w,s,nm(w,s,n.id)+'이(가) 먼저 재판장 쪽으로 향했다.','player');}
    }else if(action.type==='DISMISS_CALL'){
      const n=node(s,action.npcId);
      if(n&&n.mode==='busy'&&n.intent&&n.intent.targetPlayer){finishCall(s,n);addLog(w,s,nm(w,s,n.id)+'이(가) 아쉬운 얼굴로 돌아갔다.','player');}
    }else if(action.type==='UNSTUCK'){
      // 끼임 탈출: 지금 칸에서 한 칸도 못 움직일 때만, 가장 가까운 '빠져나갈 수 있는 빈칸'으로 옮긴다(시간 0).
      const occ=new Set(s.npcs.filter(n=>n.mode!=='accompany').map(n=>posKey(n.x,n.y)));
      const free=(x,y)=>walkable(w,x,y)&&!occ.has(posKey(x,y));
      const D4=[[1,0],[-1,0],[0,1],[0,-1]];
      const canMove=(x,y)=>D4.some(([dx,dy])=>free(x+dx,y+dy));
      if(walkable(w,player.x,player.y)&&canMove(player.x,player.y)){addLog(w,s,'막혀 있지 않다.','player');return s;}
      const q=[[player.x,player.y]],seen=new Set([posKey(player.x,player.y)]);let to=null;
      for(let i=0;i<q.length&&!to;i++){const [x,y]=q[i];
        for(const [dx,dy] of D4){const nx=x+dx,ny=y+dy,k=posKey(nx,ny);if(!inBounds(w,nx,ny)||seen.has(k))continue;seen.add(k);
          if(free(nx,ny)&&canMove(nx,ny)){to={x:nx,y:ny};break;}q.push([nx,ny]);}}
      if(!to){addLog(w,s,'빠져나갈 곳이 없다.','player');return s;}
      player.x=to.x;player.y=to.y;player.route=[];player.nextMoveAt=0;addLog(w,s,'끼인 곳에서 빠져나왔다.','player');
    }
    else if(action.type==='CLEAR_ROUTE'){s.player.route=[];s.player.nextMoveAt=0;addLog(w,s,'이동을 멈췄다.','player');}
    s.revision++;return s;
  }
  // AI 응답의 경과 시간(초)을 반영한다. 같은 체크포인트에서 다시 마운트해도 결과가 같다.
  function applyTalk(w,state,seconds){
    const sec=Math.max(0,Math.min(900,Math.floor(Number(seconds)||0)));
    let s=clone(state);
    if(s.pend===undefined)s.pend=null;
    const n=s.pend?node(s,s.pend):null;
    // 하던 일이 있으면(일하는 중·만남 대기) 그 일이 대화한 만큼 늦어진다. 아니면 그 자리에 멈춰 대화.
    if(n&&(n.mode==='busy'||n.mode==='paused')){n.busyUntil=Math.max(n.busyUntil||s.clock,s.clock)+sec;n.nextMoveAt=Math.max(n.nextMoveAt,n.busyUntil);}
    else if(n&&n.mode!=='accompany'){n.mode='paused';n.busyUntil=s.clock+sec;n.nextMoveAt=n.busyUntil;}
    s.player.route=[];s.player.nextMoveAt=0;s.pend=null;s.pk='';s.pc=0;
    if(sec>0){addLog(w,s,(n?nm(w,s,n.id)+'와(과) ':'')+'대화하며 '+sec+'초가 지났다.','player');s=advance(w,s,sec);}
    else s.revision++;
    return s;
  }
  // 대화 시간은 AI가 정하지 않고 글자 수로 계산한다(초당 약 6자 + 기본 4초).
  function talkSeconds(userChars,replyChars){return Math.max(5,Math.min(600,Math.ceil(((userChars|0)+(replyChars|0))/6)+4));}
  // NPC가 스스로 아는 현재 행동을 짧은 말로.
  // AI에게 보내는 인물 상태 한 문장(대화 인계의 "○○ 상태: …"). 화면에만 쓰고 일정·이동·상태 코드에는 관여하지 않는다.
  // 장소: 일정의 지점(landmark) 이름 → 없으면 방(area) 이름. 머무는 일은 '일하는 중'이 아니라 '머무는 중'(식사·잠·대기 모두 포함).
  function describe(w,s,n){
    const name=id=>nm(w,s,id), where=t=>!t?'어딘가':t.landmark?((landmark(w,t.landmark)||{}).name||'어딘가'):(t.area||'어딘가');
    if(n.mode==='accompany')return '플레이어와 동행 중';
    if(s.block&&s.block.npc===n.id)return s.block.kind==='fetch'?'플레이어를 데리러 와서 같이 가자고 말을 건 참('+s.block.n+'번째)':where(n.intent)+'에 볼일이 있는데 플레이어가 그 자리에 서 있어, 비켜 달라고 말을 건 참('+s.block.n+'번째 부탁'+(s.block.urgent?', 급한 일':'')+')';
    const t=n.intent;
    if(n.mode==='busy'&&t)return t.targetNpc?name(t.targetNpc)+'와 이야기하는 중':t.targetPlayer?'플레이어에게 다가와 말을 거는 중':where(t)+'에 머무는 중';
    if(t)return t.targetNpc?name(t.targetNpc)+'에게 가는 중':t.targetPlayer?'플레이어에게 가는 중':where(t)+' 쪽으로 가는 중';
    return '한가함';
  }
  function diagnostics(w,s){
    return s.npcs.map(n=>({id:n.id,name:nm(w,s,n.id),mode:n.mode,
      pos:`(${n.x},${n.y})`,plan:n.intent?.id||null,nextMoveAt:n.nextMoveAt,remaining:n.route.length,
      completed:n.completed.join(',')||'—',excluded:n.excluded.join(',')||'—'}));
  }
  function validate(w,s){
    if(s.schema!=='TROEMEREI_NPC_V1'||s.worldId!==w.map.id)throw Error('Invalid checkpoint schema/world');
    for(const x of [s.player,...s.npcs])if(!walkable(w,x.x,x.y,s))throw Error('Invalid position '+x.x+','+x.y);
    return true;
  }
  return {tideLow, battery, createWorld, nm, inInvestigation, branchLetter, relScales, relLevel, relAdd, applyRel, persAxes, persLevel, persAdd, applyPers, persOpen, applySpeak, startTrial, trialHit, trialStep, caller, parseK, lineOfSight, advance, advanceUntil, absTime, itemsAt, slotOf, advanceSlow, applyEvent, hearFacts, factCode, markers, dispatch, applyTalk, talkSeconds, describe, areaOf, sees, route, walkable, clock, diagnostics, validate, clone};
})();
if(typeof module!=='undefined')module.exports=TroemereiNPC;
