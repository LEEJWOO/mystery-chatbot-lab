"""주인공 맞춤 보행 도트(GPT 납품, 12-06 1단계) — 게임용 모음판으로 줄이고 주소표(src/assets.web.json 'customPx')에 적는다.

  python3 -I tools/avatar_custom/pack_custom_px.py <그림 브랜치 assets/pub 폴더> [납품 폴더]
    납품 폴더 기본: 비공개 저장소 player/troimerei-female-player-stage1 (몸.png·앞머리_Fxx.png·뒷머리_Bxx.png·의상_Oxx.png, 4320×540, 10배)

- 1/10 최근접 축소 → 칸 36×54 × 12칸(아래·왼쪽·오른쪽·위 × [걷기1, 정지, 걷기2]).
- 머리(앞·뒤)는 분홍 원본을 초상과 같은 방법(recolor.py, NPC 머리 색 곡선)으로 6색으로 바꿔 줄마다 담는다. 몸·의상은 그대로.
- 의상을 입으면 몸의 목 아래(docs/anchors.json neckRows, 칸마다 y=26/27부터)는 숨긴다 — 화면에서 몸 층 높이를 그 줄까지로 자른다.
- 위(뒷모습) 방향만 겹치는 순서가 몸 → 의상 → 뒷머리 → 앞머리(뒷머리가 셔츠에 가려지지 않게, 납품 README 4절).
- 눈동자는 눈동자 색마다 몸 줄(body_e번호)을 따로 만든다(회색은 body 그대로).
- 아직 납품되지 않은 부품(앞머리 9·뒷머리 7·의상 5)은 화면이 있는 것으로 대신 그린다(1단계 확인용).
"""
import hashlib, io, json, os, re, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import recolor as Rc   # noqa: E402

PUB = sys.argv[1]
D = sys.argv[2] if len(sys.argv) > 2 else 'C:/Work/Troemerei/troemerei-private/player/troimerei-female-player-stage1'
TABLE = os.path.join(HERE, '..', '..', 'src', 'assets.web.json')
HAIR = ['black', 'brown', 'blonde', 'grey', 'pink', 'purple']   # pack_custom2.py와 같은 순서(머리색 번호)
FR = ['F01', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F10', 'F11', 'F12']
BK = ['B01', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08', 'B09']      # 뒷머리 번호 1~8
OF = ['O01', 'O02', 'O03', 'O05', 'O06', 'O07']


def small(p):
    im = Image.open(p).convert('RGBA'); assert im.size == (4320, 540), (p, im.size)
    return np.array(im.resize((432, 54), Image.NEAREST)).astype(float) / 255


rows = []; keys = {}
def add(key, A):
    keys[key] = len(rows); rows.append((np.clip(A, 0, 1) * 255).round().astype(np.uint8))

BODY = small(D + '/몸.png'); add('body', BODY)
# 눈동자 색(12-06): 몸 시트의 눈동자는 순수한 회색 2단계(#727272 어두움·#b0b0b0 밝음)뿐이고 눈 자리에만 있다 → 그 두 색만 바꾼 몸 줄을 눈동자 색마다 만든다.
#  색은 초상과 같은 7가지(pack_custom2.py EC, 순서 = 눈동자 번호). 회색은 그대로.
EC = ['#6b4630', '#2a2230', '#4a78c8', '#3f9a6a', None, '#b04a4a', '#d0a040']
px = (BODY[:, :, :3] * 255).round().astype(int)
dark_i = (px == [0x72, 0x72, 0x72]).all(2) & (BODY[:, :, 3] > 0); lite_i = (px == [0xb0, 0xb0, 0xb0]).all(2) & (BODY[:, :, 3] > 0)
for ci, hx in enumerate(EC):
    if hx is None: continue
    c = np.array([int(hx[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    X = BODY.copy(); X[:, :, :3][dark_i] = c * 0.62; X[:, :, :3][lite_i] = np.clip(c * 0.75 + 0.25, 0, 1)
    add('body_e%d' % ci, X)
for i, o in enumerate(OF):
    if os.path.exists(D + '/의상_%s.png' % o): add('o%d' % i, small(D + '/의상_%s.png' % o))
for i, f in enumerate(FR):
    p = D + '/앞머리_%s.png' % f
    if not os.path.exists(p): continue
    S = small(p)
    for ci, c in enumerate(HAIR): X = Rc.recolor(S, c); X[:, :, 3] = S[:, :, 3]; add('f%d_%d' % (i, ci), X)
for i, b in enumerate(BK):
    p = D + '/뒷머리_%s.png' % b
    if not os.path.exists(p): continue
    S = small(p)
    for ci, c in enumerate(HAIR): X = Rc.recolor(S, c); X[:, :, 3] = S[:, :, 3]; add('b%d_%d' % (i + 1, ci), X)
sheet = np.concatenate(rows, 0)
buf = io.BytesIO(); Image.fromarray(sheet).save(buf, 'WEBP', lossless=True); data = buf.getvalue()
name = hashlib.sha1(data).hexdigest()[:12] + '.webp'; open(os.path.join(PUB, name), 'wb').write(data)
neck = json.load(open(D + '/docs/anchors.json', encoding='utf-8'))['neckRows']
A = json.load(open(TABLE, encoding='utf-8'))
A['customPx'] = {'src': name, 'w': 432, 'h': sheet.shape[0], 'cw': 36, 'ch': 54, 'neck': neck, 'rows': keys,
                 'dirs': {'down': 0, 'left': 3, 'right': 6, 'up': 9}, 'seq': [0, 1, 2, 1], 'idle': 1,
                 'note': '12-06 GPT 보행 도트 1단계(몸·F01·B05·O01) — 없는 부품은 있는 것으로 대신'}
open(TABLE, 'w', encoding='utf-8', newline='\n').write(json.dumps(A, ensure_ascii=False, indent=1) + '\n')
print('보행 도트 모음판', name, sheet.shape, len(data) // 1024, 'KB · 줄', len(rows))
