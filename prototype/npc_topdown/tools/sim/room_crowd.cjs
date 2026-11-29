// 사용: node tools/sim/room_crowd.cjs $PWD [시간]  (prototype/npc_topdown에서) — 2026-11-29 로비 몰림 조사용
// 로비 몰림 조사: 1장 시작 상태에서 시간을 흘리며 로비 인원·막힘·한데 뭉침을 기록 (코드 변경 없음)
const root = process.argv[2], w = require(root + '/src/world_ch1.json'), N = require(root + '/src/engine.js');
let s = N.createWorld(w); const lobby = w.map.areas.findIndex(a => a.name === '로비');
const A = (x, y) => N.areaOf(w, x, y), name = id => (w.npcs.find(n => n.id === id) || {}).name || id;
console.log('시작', N.clock(s.clock), '플레이어', s.player.x, s.player.y, w.map.areas[A(s.player.x, s.player.y)].name);
const hours = +(process.argv[3] || 3); let maxIn = 0, rows = [], blockedLog = {}, stuckLong = {};
for (let t = 0; t < hours * 3600; t += 10) {
  s = N.advance(w, s, 10);
  const inL = s.npcs.filter(n => A(n.x, n.y) === lobby);
  for (const n of s.npcs) if (n.blockedSince !== null && n.blockedSince !== undefined) { blockedLog[n.id] = (blockedLog[n.id] || 0) + 10; if (A(n.x, n.y) === lobby) stuckLong[n.id] = (stuckLong[n.id] || 0) + 10; }
  if (t % 300 === 0) {
    // 서로 붙어 있는(상하좌우) 로비 인물 무리
    const adj = inL.filter(a => inL.some(b => b !== a && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1)).length;
    rows.push(N.clock(s.clock) + ' 로비 ' + inL.length + '명(붙어 있음 ' + adj + ') ' + inL.map(n => name(n.id).split(' ')[0] + '@' + n.x + ',' + n.y + ':' + n.mode + (n.intent ? '(' + (n.intent.id || n.intent.kind || '') + ')' : '')).join(' '));
  }
  maxIn = Math.max(maxIn, inL.length);
}
console.log(rows.join('\n')); console.log('로비 최대', maxIn);
console.log('막힘 누적(초)', JSON.stringify(Object.fromEntries(Object.entries(blockedLog).map(([k, v]) => [name(k).split(' ')[0], v]))));
console.log('로비에서 막힘(초)', JSON.stringify(Object.fromEntries(Object.entries(stuckLong).map(([k, v]) => [name(k).split(' ')[0], v]))));
const L = w.map.areas[lobby]; console.log('로비 크기', L.x0, L.y0, L.x1, L.y1, (L.x1 - L.x0 + 1) + 'x' + (L.y1 - L.y0 + 1));
