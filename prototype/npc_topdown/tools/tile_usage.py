"""타일 사용 목록 생성: maps/ch1/theme.txt(지도 그림 테마)가 실제로 쓰는 타일셋 시트·조각을 뽑아 docs/art/TILE_USAGE.md로.

사용: python3 tools/tile_usage.py [--check]
  --check   npm test용: 문서가 지금 테마와 맞는지만 보고 고치지 않는다(낡았으면 실패 — 테마를 바꾸면 이 도구를 다시 돌릴 것)
  TILESET_DIR=<비공개 저장소>/tilesets/parts 를 주면
    · 전체 시트 목록을 문서에 적어 '안 쓰는 시트'를 구분하고(시트를 넣고 빼면 다시 돌림)
    · 쓰는 조각만 모은 미리보기 그림을 <비공개 저장소>/tilesets/USED_PIECES.png 로 만든다(타일 그림은 공개 금지라 비공개 쪽)
관리 원칙(12-01 사용자): 받은 타일셋 152장 중 무엇이 실제 화면(1장 지도)에 쓰이는지 후임자가 전부 뒤지지 않아도 알 수 있게 한다.
  - 정본은 theme.txt. 이 문서는 거기서 기계적으로 만든다(손으로 고치지 않는다).
  - 시트별 내용 설명(무엇이 어디 있나)은 docs/art/TILE_CATALOG.md.
"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
THEME = os.path.join(ROOT, 'maps', 'ch1', 'theme.txt')
OUT = os.path.join(ROOT, '..', '..', 'docs', 'art', 'TILE_USAGE.md')
KIND = {'in': '자동 타일 속칸', 'auto': '자동 타일(가장자리까지)', 'a3': '지붕 자동 타일', 'face': '벽면', 'tile': '그대로', 'cliff': '벼랑'}

def pieces(spec):
    out = []
    for seg in spec.split('+'):
        t = seg.split()
        if len(t) >= 4 and t[0] in KIND:
            w, h = (int(t[4]), int(t[5])) if t[0] == 'tile' and len(t) > 5 and t[4].isdigit() and t[5].isdigit() else (1, 1)
            out.append((t[1], t[0], int(t[2]), int(t[3]), w, h))
    return out

uses = {}   # 시트 → [(종류, x, y, w, h, 쓰임)]
for line in open(THEME, encoding='utf-8'):
    line = line.strip()
    if not line or line.startswith('#') or '=' not in line: continue
    left, _, right = line.partition(' = ') if ' = ' in line else line.partition('=')
    if left.strip() == 'terrain' or left.startswith('terrain '):   # terrain = = …(건물) 같은 줄
        right = right[2:] if right.startswith('= ') else right
    for sheet, k, x, y, w, h in pieces(right):
        uses.setdefault(sheet, []).append((k, x, y, w, h, left.strip()))

tdir = os.environ.get('TILESET_DIR')
cur = open(OUT, encoding='utf-8').read() if os.path.exists(OUT) else ''
if tdir and os.path.isdir(tdir): all_sheets = sorted(f[:-4] for f in os.listdir(tdir) if f.endswith('.png'))
else:   # 비공개 저장소가 없으면 문서에 적힌 전체 목록을 그대로 쓴다(npm test·공개 환경)
    m = re.search(r'<!-- 전체 시트: (.*?) -->', cur); all_sheets = m.group(1).split(',') if m and m.group(1) else []

lines = ['# 타일 사용 목록 (자동 생성 — 손으로 고치지 않는다)', '',
         '`prototype/npc_topdown/tools/tile_usage.py`가 `maps/ch1/theme.txt`에서 만든다. 테마를 바꾸면 다시 돌린다(`npm test`가 낡았는지 검사).',
         '좌표는 48px 칸 단위(시트 왼쪽 위 0,0). 시트 내용 설명은 [TILE_CATALOG.md](TILE_CATALOG.md), 원본은 비공개 저장소 `tilesets/parts/`, 쓰는 조각 미리보기는 비공개 `tilesets/USED_PIECES.png`.', '',
         '## 지금 1장 지도가 쓰는 시트 %d장' % len(uses), '']
for sheet in sorted(uses):
    lines.append('### `%s`' % sheet)
    for k, x, y, w, h, who in sorted(set(uses[sheet]), key=lambda r: (r[2], r[1], r[5])):
        lines.append('- (%d, %d)%s %s — %s' % (x, y, ' %d×%d' % (w, h) if (w, h) != (1, 1) else '', KIND[k], who))
    lines.append('')
unused = [s for s in all_sheets if s not in uses]
missing = [s for s in uses if all_sheets and s not in all_sheets]
lines += ['## 안 쓰는 시트 %d장' % len(unused), '', ', '.join('`%s`' % s for s in unused) if unused else '(없음)', '']
if missing: lines += ['## 경고: 테마가 쓰는데 시트 목록에 없음', '', ', '.join(missing), '']
lines += ['<!-- 전체 시트: %s -->' % ','.join(all_sheets)]
text = '\n'.join(lines) + '\n'
if '--check' in sys.argv:
    if cur != text: print('TILE_USAGE.md가 낡았다 — python3 tools/tile_usage.py 로 다시 만들 것(비공개 저장소가 있으면 TILESET_DIR도)'); sys.exit(1)
    sys.exit(0)
open(OUT, 'w', encoding='utf-8', newline='\n').write(text)
print('쓰는 시트 %d장 · 안 쓰는 시트 %d장%s' % (len(uses), len(unused), (' · 경고 ' + ','.join(missing)) if missing else ''))
if tdir and os.path.isdir(tdir):
    from PIL import Image, ImageDraw
    T = 48; cells = []
    for sheet in sorted(uses):
        S = Image.open(os.path.join(tdir, sheet + '.png')).convert('RGBA')
        for k, x, y, w, h, who in sorted(set(uses[sheet])):
            box = (x * T + 24, y * T + 72, x * T + 72, y * T + 120) if k == 'in' else (x * T, y * T, (x + w) * T, (y + h) * T)
            cells.append((sheet, x, y, S.crop(box)))
    cols = 12; cw = 120; chh = 120
    out = Image.new('RGB', (cols * cw, ((len(cells) + cols - 1) // cols) * chh), (200, 200, 200)); d = ImageDraw.Draw(out)
    for i, (sheet, x, y, im) in enumerate(cells):
        im.thumbnail((cw - 8, chh - 26)); bg = Image.new('RGBA', im.size, (200, 200, 200, 255)); bg.alpha_composite(im)
        X = (i % cols) * cw; Y = (i // cols) * chh; out.paste(bg.convert('RGB'), (X + 4, Y + 2)); d.text((X + 2, Y + chh - 22), '%s\n%d,%d' % (sheet[:18], x, y), fill=(0, 0, 0))
    p = os.path.join(tdir, '..', 'USED_PIECES.png'); out.save(p); print('미리보기:', os.path.normpath(p), out.size)
