// 공개 그림(그림 브랜치 assets/pub/)을 Cloudflare R2 버킷에 같은 경로로 올린다. 안내: docs/systems/R2_SETUP.md
//
// 쓰는 법(prototype/npc_topdown에서):
//   node tools/r2_upload.mjs --self-test     서명 계산이 AWS 공식 예시와 같은지만 확인(열쇠·인터넷 필요 없음)
//   node tools/r2_upload.mjs --dry-run       올릴 파일 목록만(열쇠 필요 없음)
//   node tools/r2_upload.mjs                 실제로 올림 — 이미 같은 크기로 있는 파일은 건너뜀(이름 = 내용 해시)
// 환경 변수(선택):
//   PUB_DIR         올릴 폴더(기본 ../../../troemerei-pub/assets/pub — PC 배치 기준)
//   R2_SECRET_FILE  열쇠 파일(기본 C:/Work/Troemerei/r2-secret.txt) — 저장소 밖. 줄마다 Account ID / Access Key ID / Secret Access Key
//                   (「Account ID: 값」처럼 앞에 이름이 붙어 있어도 됨 — 줄의 마지막 낱말만 씀)
//   R2_BUCKET       버킷 이름(기본 troemerei-assets)
// 열쇠 값은 화면·로그·파일 어디에도 찍지 않는다. 다 올린 뒤 토큰은 사용자가 Cloudflare에서 삭제한다(쓰고 나면 폐기 — STATUS 2절 8).
// 외부 패키지 없이 Node 내장 crypto로 S3 서명(SigV4)을 만든다.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const sha256 = d => crypto.createHash('sha256').update(d).digest('hex');
const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
const uriPath = p => p.split('/').map(s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join('/');

// SigV4 Authorization 머리말. headers는 소문자 이름 → 값(host·x-amz-date·x-amz-content-sha256 포함).
function sign({ method, pathname, query = '', headers, region, service = 's3', keyId, secret }) {
  const amzDate = headers['x-amz-date'], day = amzDate.slice(0, 8);
  const names = Object.keys(headers).map(h => h.toLowerCase()).sort();
  const canonical = [method, uriPath(pathname), query, names.map(n => n + ':' + String(headers[n]).trim()).join('\n') + '\n', names.join(';'), headers['x-amz-content-sha256']].join('\n');
  const scope = `${day}/${region}/${service}/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonical)].join('\n');
  let k = hmac('AWS4' + secret, day); k = hmac(k, region); k = hmac(k, service); k = hmac(k, 'aws4_request');
  const sig = crypto.createHmac('sha256', k).update(toSign).digest('hex');
  return { auth: `AWS4-HMAC-SHA256 Credential=${keyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${sig}`, sig };
}

function selfTest() {
  // AWS S3 문서 「Signature Version 4 — header 방식」의 GET Object 예시(공개 예시 열쇠)
  const { sig } = sign({ method: 'GET', pathname: '/test.txt', region: 'us-east-1', keyId: 'AKIAIOSFODNN7EXAMPLE', secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    headers: { host: 'examplebucket.s3.amazonaws.com', range: 'bytes=0-9', 'x-amz-content-sha256': sha256(''), 'x-amz-date': '20130524T000000Z' } });
  const want = 'f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41';
  console.log(sig === want ? '서명 자체 시험 통과 (AWS 공식 예시와 같음)' : '서명 자체 시험 실패: ' + sig);
  return sig === want;
}

const listFiles = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? listFiles(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) process.exit(selfTest() ? 0 : 1);
  const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  const dir = process.env.PUB_DIR || path.join(here, '..', '..', '..', '..', 'troemerei-pub', 'assets', 'pub');
  if (!fs.existsSync(dir)) { console.error('올릴 폴더가 없음: ' + dir + ' (PUB_DIR로 지정)'); process.exit(2); }
  const files = listFiles(dir).map(f => ({ f, key: path.relative(dir, f).split(path.sep).join('/'), size: fs.statSync(f).size }));
  const total = files.reduce((a, x) => a + x.size, 0);
  console.log(`올릴 후보 ${files.length}개 · ${(total / 1048576).toFixed(1)}MB · 폴더 ${dir}`);
  if (args.includes('--dry-run')) { files.forEach(x => console.log('  ' + x.key + '  ' + x.size)); return; }
  if (!selfTest()) process.exit(1);

  const secretFile = process.env.R2_SECRET_FILE || 'C:/Work/Troemerei/r2-secret.txt';
  if (!fs.existsSync(secretFile)) { console.error('열쇠 파일이 없음: ' + secretFile); process.exit(2); }
  const [account, keyId, secret] = fs.readFileSync(secretFile, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => l.split(/\s+/).pop());
  if (!/^[0-9a-f]{32}$/.test(account || '') || !keyId || !secret) { console.error('열쇠 파일 형식이 다름(줄마다 Account ID / Access Key ID / Secret Access Key, Account ID는 32자리 16진수)'); process.exit(2); }
  const bucket = process.env.R2_BUCKET || 'troemerei-assets', host = `${account}.r2.cloudflarestorage.com`;

  const call = async (method, key, body) => {
    const pathname = `/${bucket}/${key}`, payload = body ? sha256(body) : sha256('');
    const headers = { host, 'x-amz-date': new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), 'x-amz-content-sha256': payload };
    if (body) { headers['content-type'] = TYPES[path.extname(key).toLowerCase()] || 'application/octet-stream'; headers['cache-control'] = 'public, max-age=31536000, immutable'; }
    const { auth } = sign({ method, pathname, headers, region: 'auto', keyId, secret });
    const { host: _h, ...send } = headers;
    return fetch(`https://${host}${uriPath(pathname)}`, { method, headers: { ...send, authorization: auth }, body });
  };

  let put = 0, skip = 0, fail = 0;
  for (const x of files) {
    const head = await call('HEAD', x.key);
    if (head.status === 200 && Number(head.headers.get('content-length')) === x.size) { skip++; continue; }
    const r = await call('PUT', x.key, fs.readFileSync(x.f));
    if (r.ok) { put++; console.log('올림 ' + x.key); }
    else { fail++; console.log(`실패 ${x.key} — HTTP ${r.status} ${(await r.text()).replace(/\s+/g, ' ').slice(0, 200)}`); if (r.status === 401 || r.status === 403) break; }
  }
  console.log(`끝: 올림 ${put} · 이미 있음 ${skip} · 실패 ${fail}`);
  process.exit(fail ? 1 : 0);
}
main();
