"""주인공 맞춤 초상(여성 시험판, 12-05) 부품을 모음판 한 장으로 묶고 주소표(src/assets.web.json 'custom')에 적는다.

  python -I tools/avatar_custom/pack_custom.py <그림 브랜치 assets/pub 폴더> [부품 폴더]
  (부품 폴더 기본: 비공개 저장소 C:/Work/Troemerei/troemerei-private/player/custom/female)

- 초상 좌표는 기존 파츠와 같은 240×280. 원본 1024 캔버스에서 CROP(가로 480 × 세로 560)을 잘라 SCALE 0.5로 그 좌표에 맞춘다.
  모음판에는 잘라 낸 원본 해상도(480×560 기준) 그대로 담아, 화면이 확대해 보여도 선명하게 한다.
- 층(12-05 초록 바탕 방식): base(빈 얼굴 base.png — 몸·얼굴, 이목구비 없음), nm(코·입), e0~(눈 — 살 없음, parts4), w(눈썹, 회색조),
  앞머리(parts5/front_*.png — 초록 바탕에서 뗀 회색조), 뒷머리(parts/back_*.png, 회색조). 머리·눈썹은 화면에서 SVG 그라데이션 맵으로 칠한다.
- 결과 그림은 그림 브랜치 pub 맨 위에 sha1 12자 이름으로 쓰고, 그다음 pub_layout.py가 avatar/ 아래로 옮긴다.
"""
import hashlib, io, json, os, sys
from PIL import Image
PUB = sys.argv[1]
R = sys.argv[2] if len(sys.argv) > 2 else 'C:/Work/Troemerei/troemerei-private/player/custom/female'
HERE = os.path.dirname(os.path.abspath(__file__))
TABLE = os.path.join(HERE, '..', '..', 'src', 'assets.web.json')
CROP = (272, 0, 752, 560); SCALE = 0.5
# 앞머리: 초록 바탕 1판 시험본(12-05, front3 → chroma.py → parts5) 중 눈썹이 비치지 않은 5종. F01·F12는 눈썹이 비쳐 뺌.
FRONTS = [('F04', '넘긴 숏컷'), ('F06', '눈 사이'), ('F08', '웨이브'), ('F10', '바보털'), ('F11', '이마')]
EYES = [('face_8', '기본'), ('face_8_tsuri1', '올라간 눈1'), ('face_8_tsuri2', '올라간 눈2'), ('face_8_tare1', '처진 눈1'), ('face_8_tare2', '처진 눈2')]   # chroma.py eyes
BACKS = [(None, '짧게'), ('pony2', '포니테일'), ('hightwin1', '높은 양갈래'), ('highthintwin1', '가는 양갈래'), ('lowtwin2', '낮은 양갈래'),
         ('shoulder1', '어깨 길이'), ('straight1', '긴 생머리')]
# 뒷머리는 20종 중 종류마다 한 장만 시험에 넣는다(사용자가 고르기 전 임시 — 나머지는 비공개 저장소 parts/에 있음)

def piece(path, grey=False):
    im = Image.open(path).convert('RGBA')
    if grey: a = im.getchannel('A'); im = im.convert('L').convert('RGBA'); im.putalpha(a)
    im = im.crop(CROP); bb = im.getbbox(); return im.crop(bb), bb[0], bb[1]
items = [('base', piece(R + '/base.png')), ('nm', piece(R + '/parts4/face_nm.png')), ('w', piece(R + '/parts4/brow_face_8.png', True))]
items += [('f%d' % i, piece(R + '/parts5/front_%s.png' % k)) for i, (k, _) in enumerate(FRONTS)]
items += [('e%d' % i, piece(R + '/parts4/eye_%s.png' % k)) for i, (k, _) in enumerate(EYES)]
items += [('b%d' % i, piece(R + '/parts/back_%s.png' % k)) for i, (k, _) in enumerate(BACKS) if k]
# 선반 쌓기: 높이순으로 한 줄씩(가로 2048 이내)
items.sort(key=lambda t: -t[1][0].height)
W = 2048; x = y = rowh = 0; place = {}
for key, (im, ox, oy) in items:
    if x + im.width > W: x = 0; y += rowh + 2; rowh = 0
    place[key] = (x, y, im.width, im.height, ox, oy); x += im.width + 2; rowh = max(rowh, im.height)
H = y + rowh
sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for key, (im, ox, oy) in items: sheet.paste(im, place[key][:2])
buf = io.BytesIO(); sheet.save(buf, 'WEBP', quality=90, method=6); data = buf.getvalue()
name = hashlib.sha1(data).hexdigest()[:12] + '.webp'
open(os.path.join(PUB, name), 'wb').write(data)
A = json.load(open(TABLE, encoding='utf-8'))
A['custom'] = {'src': name, 'w': W, 'h': H, 'scale': SCALE, 'crop': list(CROP[:2]), 'canvas': [1024, 1024], 'map': place,
               'labels': {'hf': [t for _, t in FRONTS], 'hb': [t for _, t in BACKS], 'eye': [t for _, t in EYES]}, 'note': '12-05 여성 맞춤 초상 시험판 3판(초록 바탕 방식, 승인 전)'}
open(TABLE, 'w', encoding='utf-8', newline='\n').write(json.dumps(A, ensure_ascii=False, indent=1) + '\n')
print('모음판', name, W, 'x', H, '·', len(data) // 1024, 'KB · 층', len(place))
