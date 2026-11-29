// JSX 지도 보조: 원본(src/)의 함수·구역 머리 주석을 줄 번호와 함께 찍고, 세계 데이터 요약을 낸다.
// 쓰는 법: node tools/jsx_index.cjs            (전체)
//          node tools/jsx_index.cjs component   (파일 이름 일부로 거르기)
//          node tools/jsx_index.cjs --world ch1 (세계 데이터 요약만)
// 줄 번호는 수정할 때마다 바뀌므로 docs/JSX_MAP.md에는 이름만 적고, 위치는 이 도구로 그때그때 찾는다.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const args = process.argv.slice(2);
if (args[0] === '--world') {
  const W = JSON.parse(fs.readFileSync(path.join(root, 'src', 'world' + (args[1] ? '_' + args[1] : '') + '.json'), 'utf8'));
  const sz = o => JSON.stringify(o).length;
  console.log('세계:', W.title, '· startTime', W.startTime, '· dataVersion', W.dataVersion);
  for (const k of Object.keys(W)) console.log('  ' + k.padEnd(14), String(sz(W[k])).padStart(6) + '자', Array.isArray(W[k]) ? '(' + W[k].length + '개)' : '');
  console.log('인물:', W.npcs.map(n => n.id + '(일정 ' + (n.agenda || []).length + ')').join(' '));
  for (const t of W.trials || []) console.log('재판', t.code, t.title, '·', t.phases.length + '단계:', t.phases.map((p, i) => i + ':' + p.type).join(' '));
  console.log('사건:', (W.cases || []).map(c => c.id + '→' + c.trial + (c.gather ? '(소집 ' + c.gather.trial + ')' : '')).join(' '));
  process.exit(0);
}
const files = ['engine.js', 'codec.js', 'dialogue.js', 'component.jsx'].filter(f => !args[0] || f.includes(args[0]));
// 함수는 들여쓰기 2칸까지(컴포넌트 안 함수 포함), 상수는 맨 앞 줄만, 구역 머리 주석은 '// ---------- 이름 ----------'
const pat = /^(?:\s{0,2}function\s+([A-Za-z_$][\w$]*)|const\s+([A-Za-z_$][\w$]*)\s*=|\s{0,2}\/\/\s*-{6,}\s*(.+?)\s*-*$)/;
for (const f of files) {
  const lines = fs.readFileSync(path.join(root, 'src', f), 'utf8').split('\n');
  console.log('\n== src/' + f + ' (' + lines.length + '줄)');
  lines.forEach((l, i) => { const m = pat.exec(l); if (!m) return; console.log(String(i + 1).padStart(5) + '  ' + (m[3] ? '── ' + m[3] : (m[1] || m[2]))); });
}
