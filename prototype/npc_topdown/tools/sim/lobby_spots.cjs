// 사용: node tools/sim/lobby_spots.cjs $PWD 방이름 id1,id2,…  — 엔진 areaCell과 같은 후보에서 순서대로(가운데→구석) 서로 붙지 않는 칸 번호를 고른다(2026-11-29)
// 엔진 areaCell과 같은 규칙으로 방 자리 후보를 만들고, 순서대로 서로 붙지 않게(8방향 이웃 금지) 칸 번호를 고른다
const root = process.argv[2], room = process.argv[3], order = process.argv[4].split(','), w = require(root + '/src/world_ch1.json'), N = require(root + '/src/engine.js');
const ai = w.map.areas.findIndex(a => a.name === room), a = w.map.areas[ai], cx = (a.x0 + a.x1) / 2, cy = (a.y0 + a.y1) / 2;
const isLink = (x, y) => w.map.links.some(l => (l.a[0] === x && l.a[1] === y) || (l.b[0] === x && l.b[1] === y));
const doors = []; for (let y = a.y0 - 1; y <= a.y1 + 1; y++) for (let x = a.x0 - 1; x <= a.x1 + 1; x++) { if (!N.walkable(w, x, y) || N.areaOf(w, x, y) !== ai) continue; if ([[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => N.walkable(w, x + dx, y + dy) && N.areaOf(w, x + dx, y + dy) !== ai)) doors.push([x, y]); }
const inA = (x, y) => N.walkable(w, x, y) && N.areaOf(w, x, y) === ai, lane = new Set();
for (let i = 0; i < doors.length; i++) for (let j = i + 1; j < doors.length; j++) { const [sx, sy] = doors[i], [tx, ty] = doors[j], pv = new Map([[sx + ',' + sy, null]]), Q = [[sx, sy]];
  for (let h = 0; h < Q.length; h++) { const [x, y] = Q[h]; if (x === tx && y === ty) { for (let k = x + ',' + y; k; k = pv.get(k)) lane.add(k); break; }
    for (const [dx, dy] of [[1,0],[0,1],[-1,0],[0,-1]]) { const nx = x + dx, ny = y + dy, nk = nx + ',' + ny; if (!pv.has(nk) && inA(nx, ny)) { pv.set(nk, x + ',' + y); Q.push([nx, ny]); } } } }
const dd = (x, y) => doors.reduce((b, [u, v]) => Math.min(b, Math.abs(u - x) + Math.abs(v - y)), 99);
const o = []; for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) if (N.walkable(w, x, y) && !isLink(x, y) && !w.map.landmarks.some(l => l.x === x && l.y === y)) o.push({ x, y, d: Math.abs(x - cx) + Math.abs(y - cy), dd: dd(x, y) });
const L = [[2,1],[1,1],[1,0],[-1,0]].map(([r, ln]) => o.filter(c => c.dd > r && !(ln && lane.has(c.x + ',' + c.y)))).find(l => l.length).sort((p, q) => p.d - q.d || p.y - q.y || p.x - q.x);
console.log('문 칸', JSON.stringify(doors), '후보', L.length);
// 순서대로: 앞 사람보다 뒤 번호, 이미 고른 칸과 8방향으로 붙지 않는 첫 칸. 남은 사람 수만큼 뒤쪽 여유를 남기도록 고르게 퍼뜨림
const chosen = []; let last = -1; const res = {};
order.forEach((id, r) => { const target = Math.round(r * (L.length - 1) / (order.length - 1));
  let k = Math.max(last + 1, target); const ok = i => chosen.every(c => Math.max(Math.abs(c.x - L[i].x), Math.abs(c.y - L[i].y)) > 1);
  while (k < L.length && !ok(k)) k++; if (k >= L.length) { k = last + 1; while (!ok(k)) k++; }
  chosen.push(L[k]); last = k; res[id] = k; });
console.log(JSON.stringify(res)); console.log(order.map(id => id + '@' + L[res[id]].x + ',' + L[res[id]].y + '(문까지 ' + L[res[id]].dd + ')').join(' '));
const grid = []; for (let y = a.y0 - 1; y <= a.y1 + 1; y++) { let row = ''; for (let x = a.x0 - 2; x <= a.x1 + 2; x++) { const c = order.findIndex(id => L[res[id]].x === x && L[res[id]].y === y);
  row += c >= 0 ? 'abcdefghijk'[c] : doors.some(([u, v]) => u === x && v === y) ? 'D' : N.walkable(w, x, y) ? (N.areaOf(w, x, y) === ai ? (L.some(q => q.x === x && q.y === y) ? '.' : lane.has(x + ',' + y) ? '=' : ',') : '-') : '#'; } grid.push(y + ' ' + row); }
console.log(grid.join('\n'));
