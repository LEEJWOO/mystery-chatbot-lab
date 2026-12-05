"""공개 그림 브랜치 정리: 주소표 기준으로 그림을 종류별 하위 폴더에 두고, 안 쓰는 그림을 지운다.

사용: python3 -I tools/pub_layout.py <그림 브랜치 assets/pub 폴더> [--prune] [--dry]
  새 그림을 만든 도구(expr_atlas·expr_faceless·avatar_sprites·bake_textmap 등)는 그림을 pub 맨 위에 평평하게 쓴다.
  그다음 이 도구를 돌리면 src/assets.web.json(1장 주소표)에 적힌 그림만 아래 자리로 옮기고 주소를 고친다.
    chars/<id>/  인물 몸·표정 모음판      sd/  SD 아이콘      bg/  배경      items/  증거·물건
    sprites/  보행 도트 시트      avatar/  플레이어 외형(도트 층·파츠)      maps/  지도·지도 덮개
  - 파일 이름(sha1 앞 12자)은 그대로 — 이름만으로 무슨 그림인지(스포일러) 알 수 없게, R2로 옮길 때도 그대로.
  - 표정 모음판(atlas)이 있는 자세는 표정 낱장 주소(faces.*.src)를 지운다(화면은 모음판만 내려받음. 좌표 x·y·w·h·i는 남김).
    무손실 원본 조각 PNG는 비공개 저장소 characters/<id>/poses/default/faces/에 있다.
  - --prune: 주소표에 없는 그림을 지운다(git 기록에는 남으니 필요하면 되살린다).
    단, 최근 KEEP_VERSIONS개 판의 주소표(git 기록)가 쓰던 그림은 남긴다 — 사용자가 아직 이전 JSX를 등록해 두었을 수 있다
    (12-01: 새 지도를 올리며 옛 지도를 바로 지워, 바로 전에 보낸 JSX의 지도가 안 나온 사고).
  - --dry: 바꾸지 않고 무엇을 할지만 보인다.
"""
import json, os, re, sys

args = [a for a in sys.argv[1:] if not a.startswith('--')]
if not args: print(__doc__); sys.exit(1)
PUB = args[0]; PRUNE = '--prune' in sys.argv; DRY = '--dry' in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__))
TABLES = [os.path.join(HERE, '..', 'src', 'assets.web.json')]
NAME = re.compile(r'(?:[a-z0-9_]+/)*([0-9a-f]{12}\.webp)$')
TOP = {'sd': 'sd', 'bg': 'bg', 'items': 'items', 'sprites': 'sprites', 'sprites_meta': 'sprites', 'avatar': 'avatar', 'parts': 'avatar',
       'map': 'maps', 'mapCh1': 'maps', 'overlaysCh1': 'maps', 'custom': 'avatar', 'customPx': 'avatar'}

def folder(path):
    if path[0] == 'chars' and len(path) > 1: return 'chars/' + path[1]
    return TOP.get(path[0])

def walk(o, path, fn):
    """문자열 값마다 fn(값, 경로) → 새 값."""
    if isinstance(o, dict): return {k: walk(v, path + [k], fn) for k, v in o.items()}
    if isinstance(o, list): return [walk(v, path, fn) for v in o]
    if isinstance(o, str): return fn(o, path)
    return o

def load(p):
    raw = open(p, encoding='utf-8').read()
    return json.loads(raw), raw

where = {}      # 파일 이름 → 하위 폴더
unknown = []
def collect(s, path):
    m = NAME.fullmatch(s) if not s.startswith('http') else None
    if m:
        d = folder(path)
        if d is None: unknown.append((s, '/'.join(path)))
        else: where.setdefault(m.group(1), d)
    return s

stripped = 0
data = {}
for p in TABLES:
    t, raw = load(p)
    if 'chars' in t:   # 표정 모음판이 있으면 낱장 주소를 뺀다
        for c in t['chars'].values():
            for P in (c.get('poses') or {}).values():
                if P.get('atlas'):
                    for F in (P.get('faces') or {}).values():
                        if 'src' in F: F.pop('src'); stripped += 1
    walk(t, [], collect)
    data[p] = (t, raw)
if unknown: print('자리를 정할 수 없는 그림(TOP 표에 종류 추가 필요):', unknown[:5]); sys.exit(1)

def rewrite(s, path):
    m = NAME.fullmatch(s) if not s.startswith('http') else None
    return where[m.group(1)] + '/' + m.group(1) if m and m.group(1) in where else s

# 지금 pub 안의 그림 위치(하위 폴더 포함)
have = {}
for dp, _, fs in os.walk(PUB):
    for f in fs:
        if NAME.fullmatch(f): have.setdefault(f, []).append(os.path.relpath(os.path.join(dp, f), PUB).replace('\\', '/'))
missing = [n for n in where if n not in have]
if missing: print('주소표에는 있는데 pub에 없는 그림:', missing[:5], len(missing)); sys.exit(1)

moves = [(have[n][0], where[n] + '/' + n) for n in where if have[n][0] != where[n] + '/' + n]
KEEP_VERSIONS = 15
recent = set()
try:
    import subprocess
    _root = os.path.join(HERE, '..')
    _revs = subprocess.run(['git', 'log', '-n', str(KEEP_VERSIONS), '--format=%H', '--', 'src/assets.web.json'], cwd=_root, capture_output=True, text=True).stdout.split()
    for _h in _revs:
        _txt = subprocess.run(['git', 'show', _h + ':./src/assets.web.json'], cwd=_root, capture_output=True).stdout.decode('utf-8', 'ignore')
        recent |= set(re.findall(r'([0-9a-f]{12}\.webp)', _txt))
except Exception as e: print('git 기록을 못 읽음(최근 판 그림 보호 없이 진행):', e)
extra = sorted(r for n, rs in have.items() for r in (rs if n not in where else rs[1:]) if not (n not in where and n in recent))
kept = sorted(n for n in have if n not in where and n in recent)
if kept: print('최근 판이 쓰던 그림이라 남김:', len(kept), kept)
print('주소표 그림 %d개(옮길 것 %d) · 표정 낱장 주소 뺌 %d · 주소표에 없는 그림 %d개%s' % (len(where), len(moves), stripped, len(extra), ' → 지움' if PRUNE else ''))
from collections import Counter
print('  자리별:', dict(sorted(Counter(where.values()).items(), key=lambda x: (not x[0].startswith('chars'), x[0]))))
if DRY: sys.exit(0)
for a, b in moves:
    os.makedirs(os.path.dirname(os.path.join(PUB, b)), exist_ok=True); os.replace(os.path.join(PUB, a), os.path.join(PUB, b))
if PRUNE:
    for r in extra: os.remove(os.path.join(PUB, r))
    for dp, dn, fs in sorted(os.walk(PUB), key=lambda x: -len(x[0])):
        if dp != PUB and not os.listdir(dp): os.rmdir(dp)
for p, (t, raw) in data.items():
    indent = 1 if raw.startswith('{\n "') else 2
    out = json.dumps(walk(t, [], rewrite), ensure_ascii=False, indent=indent) + ('\n' if raw.endswith('\n') else '')
    open(p, 'w', encoding='utf-8', newline='\n').write(out)
print('완료')
