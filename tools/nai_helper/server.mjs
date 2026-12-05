// NovelAI 인페인트 「한 장씩 누르는」 도우미 (12-05). 의존성 없음(Node 18+).
//
//   node tools/nai_helper/server.mjs <대기열.json>      → 브라우저에서 http://127.0.0.1:8790
//
// - NovelAI 약관(9.1.6)·API 안내: 생성 하나하나를 사람이 시작해야 한다. 이 도우미는 화면의 「생성」 버튼을 누를 때만
//   한 장을 요청한다. 반복·자동 재시도·일괄 생성 기능은 일부러 없다. Claude·GPT는 대기열(프롬프트)만 고치고 생성 주소를 부르지 않는다.
// - 토큰: 저장소 밖 파일(기본 C:\Work\nai-secret.txt, 환경 변수 NAI_TOKEN_FILE로 바꿈)에서 요청 때마다 읽는다. 화면·기록에 내보내지 않는다.
// - 127.0.0.1에서만 연다. 그림 파일은 대기열에 적힌 폴더 안의 것만 보여 준다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const QUEUE = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(QUEUE)) { console.error('사용: node tools/nai_helper/server.mjs <대기열.json>'); process.exit(2); }
const PORT = +(process.env.NAI_HELPER_PORT || 8790);
const TOKEN_FILE = process.env.NAI_TOKEN_FILE || 'C:/Work/nai-secret.txt';
const NONCE = crypto.randomBytes(16).toString('hex');   // 이 화면에서 누른 요청만 받는다
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
let busy = false;

const readQueue = () => JSON.parse(fs.readFileSync(QUEUE, 'utf8'));
const writeQueue = q => fs.writeFileSync(QUEUE, JSON.stringify(q, null, 1) + '\n');
const qdir = p => path.resolve(path.dirname(QUEUE), p);
const token = () => { if (!fs.existsSync(TOKEN_FILE)) throw new Error('토큰 파일이 없습니다: ' + TOKEN_FILE); return fs.readFileSync(TOKEN_FILE, 'utf8').trim(); };
const pick = (j, d, k) => (j[k] ?? d[k]);

// PNG tEXt 「Comment」(NovelAI가 남긴 생성 설정 JSON) 읽기 — 사용자가 웹에서 만든 그림 하나를 설정 견본으로 쓴다
function pngComment(file) {
  const b = fs.readFileSync(file); let o = 8;
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8), data = b.subarray(o + 8, o + 8 + len);
    if (type === 'tEXt') { const z = data.indexOf(0); if (data.toString('latin1', 0, z) === 'Comment') return JSON.parse(data.subarray(z + 1).toString('utf8')); }
    if (type === 'iTXt') { const z = data.indexOf(0); if (data.toString('latin1', 0, z) === 'Comment') { let p = z + 3; p = data.indexOf(0, p) + 1; p = data.indexOf(0, p) + 1; return JSON.parse(data.subarray(p).toString('utf8')); } }
    o += 12 + len;
  }
  throw new Error('견본 PNG에 생성 설정(Comment)이 없습니다: ' + file);
}
// 공식 API 요청 항목(image.RequestParameters) 중 견본에서 그대로 옮길 것
const KEEP = ['add_original_image', 'cfg_rescale', 'controlnet_strength', 'deliberate_euler_ancestral_bug', 'dynamic_thresholding', 'height', 'width',
  'legacy', 'legacy_v3_extend', 'noise_schedule', 'params_version', 'prefer_brownian', 'sampler', 'scale', 'skip_cfg_above_sigma', 'sm', 'sm_dyn',
  'steps', 'straight_alpha', 'strength', 'noise', 'tag_hint_qt', 'tag_hint_transparent_background', 'tag_hint_uc_preset', 'v4_prompt', 'v4_negative_prompt'];

function buildRequest(q, job, n = 1) {   // n = 이번이 이 작업의 몇 번째 장인지(고정 시드 목록용)
  const d = q.defaults || {}, tpl = pngComment(qdir(pick(job, d, 'template')));
  const prompt = job.prompt, uc = pick(job, d, 'negative') ?? tpl.uc ?? '';
  const P = {};
  for (const k of KEEP) if (tpl[k] !== undefined && tpl[k] !== null) P[k] = JSON.parse(JSON.stringify(tpl[k]));
  if (P.v4_prompt) P.v4_prompt.caption.base_caption = prompt;
  if (P.v4_negative_prompt) P.v4_negative_prompt.caption.base_caption = uc;
  Object.assign(P, { prompt, negative_prompt: uc, n_samples: 1, qualityToggle: false, image_format: 'png',
    seed: job.seed ?? (Array.isArray(job.seeds) && job.seeds.length ? job.seeds[(n - 1) % job.seeds.length] : Math.floor(Math.random() * 4294967295)),
    image: fs.readFileSync(qdir(pick(job, d, 'base'))).toString('base64'),
    mask: fs.readFileSync(qdir(pick(job, d, 'mask'))).toString('base64') }, d.parameters || {}, job.parameters || {});
  return { input: prompt, model: pick(job, d, 'model'), action: 'infill', parameters: P };
}

// NovelAI가 돌려주는 ZIP에서 첫 PNG 꺼내기(중앙 디렉터리 기준, 저장·deflate)
function firstPngFromZip(buf) {
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('ZIP이 아닙니다');
  let p = buf.readUInt32LE(e + 16); const n = buf.readUInt16LE(e + 10);
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl); p += 46 + nl + xl + cl;
    if (!/\.png$/i.test(name)) continue;
    const ds = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), data = buf.subarray(ds, ds + csize);
    return method === 0 ? data : zlib.inflateRawSync(data);
  }
  throw new Error('ZIP 안에 PNG가 없습니다');
}

async function anlas() {
  const r = await fetch('https://api.novelai.net/user/subscription', { headers: { Authorization: 'Bearer ' + token() } });
  if (!r.ok) throw new Error('구독 정보 ' + r.status);
  const j = await r.json(), t = j.trainingStepsLeft || {};
  return (t.fixedTrainingStepsLeft || 0) + (t.purchasedTrainingSteps || 0);
}

function outFiles(q, job) {
  const dir = qdir(pick(job, q.defaults || {}, 'out_dir')); if (!fs.existsSync(dir)) return [];
  const re = new RegExp('^' + job.out.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_(\\d+)\\.png$');
  return fs.readdirSync(dir).filter(f => re.test(f)).sort((a, b) => +a.match(re)[1] - +b.match(re)[1]).map(f => path.join(dir, f));
}

async function generate(id) {
  const q = readQueue(), job = q.jobs.find(j => j.id === id); if (!job) throw new Error('없는 작업: ' + id);
  const body = buildRequest(q, job, outFiles(q, job).length + 1), anlasErr = [], before = await anlas().catch(e => (anlasErr.push(String(e.message || e)), null));
  const r = await fetch('https://image.novelai.net/ai/generate-image', { method: 'POST',
    headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json', Accept: 'application/zip' }, body: JSON.stringify(body) });
  const buf = Buffer.from(await r.arrayBuffer());
  if (!r.ok) throw new Error('NovelAI ' + r.status + ': ' + buf.toString('utf8').slice(0, 500));
  const png = firstPngFromZip(buf), dir = qdir(pick(job, q.defaults || {}, 'out_dir')); fs.mkdirSync(dir, { recursive: true });
  const n = outFiles(q, job).length + 1, file = path.join(dir, `${job.out}_${n}.png`); fs.writeFileSync(file, png);
  const after = await anlas().catch(e => (anlasErr.push(String(e.message || e)), null));
  const rec = { time: new Date().toISOString(), id, file, seed: body.parameters.seed, model: body.model, anlas_before: before, anlas_after: after, ...(anlasErr.length ? { anlas_error: anlasErr[0] } : {}) };
  fs.appendFileSync(path.join(dir, 'nai_helper_log.jsonl'), JSON.stringify(rec) + '\n');
  return rec;
}

function allowedFile(p) {
  const q = readQueue(), d = q.defaults || {}, roots = new Set();
  for (const j of [d, ...q.jobs]) for (const k of ['out_dir', 'base', 'mask', 'template']) if (j[k]) roots.add(k === 'out_dir' ? qdir(j[k]) : path.dirname(qdir(j[k])));
  const r = path.resolve(p); return [...roots].some(x => r.startsWith(x + path.sep) || r === x) && /\.png$/i.test(r);
}

// 점검용: 요청 내용만 보여 주고 끝낸다(네트워크·토큰 안 씀). node server.mjs <대기열> --dry <작업 id>
if (process.argv[3] === '--dry') {
  const q = readQueue(), b = buildRequest(q, q.jobs.find(j => j.id === process.argv[4]) || q.jobs[0]);
  const P = { ...b.parameters, image: `(base64 ${b.parameters.image.length}자)`, mask: `(base64 ${b.parameters.mask.length}자)` };
  console.log(JSON.stringify({ ...b, parameters: P }, null, 1)); process.exit(0);
}

const send = (res, code, obj, type = 'application/json; charset=utf-8') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(typeof obj === 'string' || Buffer.isBuffer(obj) ? obj : JSON.stringify(obj)); };
const readBody = req => new Promise(ok => { let s = ''; req.on('data', c => s += c); req.on('end', () => ok(s ? JSON.parse(s) : {})); });

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/') return send(res, 200, fs.readFileSync(path.join(HERE, 'page.html'), 'utf8').replace('__NONCE__', NONCE), 'text/html; charset=utf-8');
    if (u.pathname === '/api/queue') { const q = readQueue(); return send(res, 200, { ...q, jobs: q.jobs.map(j => ({ ...j, results: outFiles(q, j) })), queue_file: QUEUE, token_file_exists: fs.existsSync(TOKEN_FILE) }); }
    if (u.pathname === '/api/anlas') return send(res, 200, { anlas: await anlas() });
    if (u.pathname === '/file') { const p = u.searchParams.get('p'); if (!allowedFile(p)) return send(res, 403, { error: '허용 안 된 파일' }); return send(res, 200, fs.readFileSync(p), 'image/png'); }
    if (req.method === 'POST' && u.pathname.startsWith('/api/prompt/')) {   // 화면에서 고친 프롬프트를 대기열 파일에 저장
      const id = decodeURIComponent(u.pathname.slice(12)), b = await readBody(req), q = readQueue(), j = q.jobs.find(x => x.id === id);
      if (!j) return send(res, 404, { error: '없는 작업' }); j.prompt = String(b.prompt || ''); writeQueue(q); return send(res, 200, { ok: true });
    }
    if (req.method === 'POST' && u.pathname.startsWith('/api/generate/')) {
      if (req.headers['x-helper-nonce'] !== NONCE) return send(res, 403, { error: '화면의 「생성」 버튼으로만 요청할 수 있습니다' });
      if (busy) return send(res, 409, { error: '이미 한 장을 만드는 중입니다' });
      busy = true;
      try { return send(res, 200, await generate(decodeURIComponent(u.pathname.slice(14)))); } finally { busy = false; }
    }
    send(res, 404, { error: 'not found' });
  } catch (e) { send(res, 500, { error: String(e.message || e) }); }
}).listen(PORT, '127.0.0.1', () => console.log(`NovelAI 도우미: http://127.0.0.1:${PORT}  (대기열 ${QUEUE})`));
