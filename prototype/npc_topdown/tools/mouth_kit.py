"""입 모션 조각: 인물별 공용 입(닫힘·작게·크게 …)을 작은 판 한 장에 모으고, 표정마다 붙일 자리 보정값을 주소표에 적는다(12-01 사용자·동업자).

사용: python3 -I tools/mouth_kit.py <공개 그림 폴더(assets/pub)> <비공개 저장소>/characters [--sheet 미리보기.png]
- 설정은 tools/mouths.json. 원본 입 그림은 전신(832×1216) 그대로 받아 box 칸만 잘라 가장자리를 흐린다(피부색이 같아 경계가 안 보임 — 바룬 표정 21장 입 주변 피부 ±3).
- 표정별 보정 d: 그 표정 조각(비공개 faces/NN-표정.png)의 원래 입 중심 − 조각 판의 기준 입 중심. 새 입은 원래 입 자리에 붙는다.
- 주소표: poses.default.mouth = {src, w, h, tw, th, pad, cols, x, y, keys}, faces.<표정>.m = {t: [입, 입], d: [dx, dy]}.
- 화면(03_script.jsx trActor): 말하는 동안(글자가 찍히는 동안)만 t의 두 입을 번갈아 보이고, 끝나면 원래 입.
"""
import glob, hashlib, io, json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
TABLE = os.path.join(HERE, '..', 'src', 'assets.web.json')
CONF = json.load(open(os.path.join(HERE, 'mouths.json'), encoding='utf-8'))
PUB, CHARS = sys.argv[1], sys.argv[2]
SHEET = sys.argv[sys.argv.index('--sheet') + 1] if '--sheet' in sys.argv else None
PAD = 4

def mouth_center(rgb, region, skin):
    """region 안에서 피부색과 크게 다른 픽셀(입 선·입속)의 중심. 턱선은 region 밖에 두어야 한다."""
    x0, y0, x1, y1 = region
    r = rgb[y0:y1, x0:x1, :3].astype(int); d = np.abs(r - skin).sum(-1) > 70
    ys, xs = np.nonzero(d)
    if len(xs) < 4: return None
    return ((xs.min() + xs.max()) / 2 + x0, (ys.min() + ys.max()) / 2 + y0)

t = json.load(open(TABLE, encoding='utf-8'))
for cid, C in CONF.items():
    if cid.startswith('_'): continue
    P = t['chars'][cid]['poses']['default']; F = P['faces']
    bx0, by0, bx1, by1 = C['box']; tw, th = bx1 - bx0, by1 - by0
    keys = list(C['cells'])
    cells = {k: np.array(Image.open(os.path.join(CHARS, cid, v)).convert('RGBA')) for k, v in C['cells'].items()}
    skin = cells[keys[0]][by0 + 4, bx0 + 4, :3].astype(int)
    inner = (bx0 + 6, by0 + 2, bx1 - 6, by1 + 4)      # 입을 찾는 칸(가장자리 제외, 아래로 조금 더 — 턱선은 이보다 아래)
    ref = mouth_center(cells[keys[0]], inner, skin)
    mask = Image.new('L', (tw, th), 0); fe = C.get('feather', 4)
    ImageDraw.Draw(mask).rounded_rectangle((fe, fe, tw - 1 - fe, th - 1 - fe), fe * 2, fill=255); mask = mask.filter(ImageFilter.GaussianBlur(fe * .7))
    W = len(keys) * (tw + PAD) - PAD
    S = Image.new('RGBA', (W, th), (0, 0, 0, 0))
    for i, k in enumerate(keys):
        c = Image.fromarray(cells[k]).crop(C['box']); a = np.minimum(np.array(c)[..., 3], np.array(mask)); c.putalpha(Image.fromarray(a.astype('uint8')))
        S.paste(c, (i * (tw + PAD), 0))
    b = io.BytesIO(); S.save(b, 'WEBP', quality=92, method=6); data = b.getvalue()
    name = 'chars/%s/%s.webp' % (cid, hashlib.sha1(data).hexdigest()[:12])
    os.makedirs(os.path.join(PUB, os.path.dirname(name)), exist_ok=True); open(os.path.join(PUB, name), 'wb').write(data)
    P['mouth'] = {'src': name, 'w': W, 'h': th, 'tw': tw, 'th': th, 'pad': PAD, 'cols': len(keys), 'x': bx0, 'y': by0, 'keys': keys}
    # 표정별 보정: 표정 조각(캔버스의 F.x, F.y 자리)의 원래 입 중심
    files = {re.match(r'\d+-(.+)\.png$', os.path.basename(f)).group(1): f for f in glob.glob(os.path.join(CHARS, cid, 'poses', 'default', 'faces', '[0-9]*.png')) if re.match(r'\d+-(.+)\.png$', os.path.basename(f))}
    for f in F.values(): f.pop('m', None)
    for face, pair in C['faces'].items():
        if face not in F: sys.exit('%s: 표정 %s 이 주소표에 없다' % (cid, face))
        fx, fy = F[face]['x'], F[face]['y']
        im = np.array(Image.open(files[face]).convert('RGBA'))
        canvas = np.zeros((P['h'], P['w'], 4), 'uint8'); canvas[fy:fy + im.shape[0], fx:fx + im.shape[1]] = im
        own = mouth_center(canvas, inner, skin)
        d = [int(round(own[0] - ref[0])), int(round(own[1] - ref[1]))] if own else [0, 0]
        F[face]['m'] = {'t': pair, 'd': d}
        print('%s %s: 입 %s, 보정 %s' % (cid, face, pair, d))
    print('%s: 입 판 %s (%d칸 %dx%d, %dB)' % (cid, name, len(keys), W, th, len(data)))
    if SHEET:   # 확인용: 표정마다 원래 입 / 입 1 / 입 2
        rows = list(C['faces'].items()); fw, fh = F[rows[0][0]]['w'], F[rows[0][0]]['h']
        out = Image.new('RGBA', (fw * 3, fh * len(rows)), 'white')
        for r, (face, pair) in enumerate(rows):
            base = Image.open(files[face]).convert('RGBA'); dx, dy = F[face]['m']['d']
            for j, k in enumerate(['own'] + [p for p in pair if p != 'own'][:2]):
                im = base.copy()
                if k != 'own':
                    i = keys.index(k); cell = S.crop((i * (tw + PAD), 0, i * (tw + PAD) + tw, th))
                    im.alpha_composite(cell, (bx0 + dx - F[face]['x'], by0 + dy - F[face]['y']))
                bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); out.paste(bg, (j * fw, r * fh))
        out.convert('RGB').save(SHEET)
json.dump(t, open(TABLE, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
