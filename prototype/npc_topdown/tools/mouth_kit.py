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

def mouth_blob(rgb, center, half, skin):
    """center 둘레 half 칸 안에서 피부색과 다른 덩어리 중 center에 가장 가까운 것(입)의 중심 — 턱선·코 그림자 같은 떨어진 선은 무시."""
    from scipy import ndimage as nd
    cx, cy = center; x0, y0, x1, y1 = int(cx - half[0]), int(cy - half[1]), int(cx + half[0]), int(cy + half[1])
    r = rgb[y0:y1, x0:x1].astype(int); d = (np.abs(r[..., :3] - skin).sum(-1) > 70) & (r[..., 3] > 200)
    lab, n = nd.label(nd.binary_dilation(d, iterations=2))
    best = None
    for i in range(1, n + 1):
        ys, xs = np.nonzero((lab == i) & d)
        if len(xs) < 6: continue
        c = ((xs.min() + xs.max()) / 2 + x0, (ys.min() + ys.max()) / 2 + y0); dist = abs(c[0] - cx) + abs(c[1] - cy) * .7
        score = dist - (xs.max() - xs.min()) * 1.5          # 가까우면서 가로로 넓은 것(입) — 코처럼 작은 점보다 입 선이 넓다
        if best is None or score < best[0]: best = (score, c)
    return best[1] if best else None

def face_canvas(P, F, files, face):
    """표정 조각을 캔버스 크기에 놓는다(전신 원본 대신 — 바룬 외 인물은 표정 조각에서 입을 딴다)."""
    im = np.array(Image.open(files[face]).convert('RGBA')); fx, fy = F[face]['x'], F[face]['y']
    cv = np.zeros((P['h'], P['w'], 4), 'uint8'); cv[fy:fy + im.shape[0], fx:fx + im.shape[1]] = im; return cv

t = json.load(open(TABLE, encoding='utf-8'))
DEF = CONF.get('_faces', {})
for cid, C in CONF.items():
    if cid.startswith('_'): continue
    P = t['chars'][cid]['poses']['default']; F = P['faces']
    files = {re.match(r'\d+-(.+)\.png$', os.path.basename(f)).group(1): f for f in glob.glob(os.path.join(CHARS, cid, 'poses', 'default', 'faces', '[0-9]*.png')) if re.match(r'\d+-(.+)\.png$', os.path.basename(f))}
    keys = list(C['cells'])
    cells = {k: (face_canvas(P, F, files, v[5:]) if v.startswith('face:') else np.array(Image.open(os.path.join(CHARS, cid, v)).convert('RGBA'))) for k, v in C['cells'].items()}
    faces = C.get('faces') or {k: v for k, v in DEF.items() if k in F}
    if C.get('box') == 'auto':
        # 자동: 입 조각 크기는 눈 사이(ed) 비례, 각 입 조각은 그 입의 중심에 맞춰 자른다 → 표정의 원래 입 중심에 붙는다
        ed, (ex, ey) = P['ed'], P['eye']; tw, th = int(round(ed * C.get('bw', .6))), int(round(ed * C.get('bh', .27)))
        # 입 자리 찾기: 다문 입(기본)과 작은 입(절망) 그림이 가장 많이 다른 곳 = 입(눈 아래 .35ed~1.0ed, 가운데 ±.3ed)
        A0, A1 = cells[keys[0]].astype(int), cells[keys[1]].astype(int)
        rx0, rx1, ry0, ry1 = int(ex - ed * .3), int(ex + ed * .3), int(ey + ed * .35), int(ey + ed * 1.0)
        dm = np.abs(A0[ry0:ry1, rx0:rx1, :3] - A1[ry0:ry1, rx0:rx1, :3]).sum(-1) > 90
        from scipy import ndimage as nd
        lab, n = nd.label(nd.binary_dilation(dm, iterations=2)); sz = nd.sum(dm, lab, range(1, n + 1)); k = int(np.argmax(sz)) + 1
        ys, xs = np.nonzero((lab == k) & dm); guess = ((xs.min() + xs.max()) / 2 + rx0, (ys.min() + ys.max()) / 2 + ry0); half = (ed * .18, ed * .1)
        base = cells[keys[0]]; c0 = mouth_blob(base, guess, half, base[int(guess[1] - ed * .14), int(guess[0]), :3].astype(int))
        bx0, by0 = int(round(c0[0] - tw / 2)), int(round(c0[1] - th / 2)); bx1, by1 = bx0 + tw, by0 + th
        ring = np.concatenate([base[by0, bx0:bx1, :3], base[by1 - 1, bx0:bx1, :3], base[by0:by1, bx0, :3], base[by0:by1, bx1 - 1, :3]]).astype(int)
        skin = np.median(ring, 0).astype(int)
        centers = {k: mouth_blob(cells[k], c0, half, skin) for k in keys}
        boxes = {k: (int(round(centers[k][0] - tw / 2)), int(round(centers[k][1] - th / 2))) for k in keys}
        boxes = {k: (x, y, x + tw, y + th) for k, (x, y) in boxes.items()}
        ref = (bx0 + tw / 2, by0 + th / 2); own_of = lambda cv: mouth_blob(cv, c0, half, skin)
    else:
        bx0, by0, bx1, by1 = C['box']; tw, th = bx1 - bx0, by1 - by0
        skin = cells[keys[0]][by0 + 4, bx0 + 4, :3].astype(int)
        inner = (bx0 + 6, by0 + 2, bx1 - 6, by1 + 4)      # 입을 찾는 칸(가장자리 제외, 아래로 조금 더 — 턱선은 이보다 아래)
        ref = mouth_center(cells[keys[0]], inner, skin); boxes = {k: C['box'] for k in keys}; own_of = lambda cv: mouth_center(cv, inner, skin)
    mask = Image.new('L', (tw, th), 0); fe = C.get('feather', 4)
    ImageDraw.Draw(mask).rounded_rectangle((fe, fe, tw - 1 - fe, th - 1 - fe), fe * 2, fill=255); mask = mask.filter(ImageFilter.GaussianBlur(fe * .7))
    W = len(keys) * (tw + PAD) - PAD
    S = Image.new('RGBA', (W, th), (0, 0, 0, 0))
    for i, k in enumerate(keys):
        c = Image.fromarray(cells[k]).crop(boxes[k]); a = np.minimum(np.array(c)[..., 3], np.array(mask)); c.putalpha(Image.fromarray(a.astype('uint8')))
        S.paste(c, (i * (tw + PAD), 0))
    b = io.BytesIO(); S.save(b, 'WEBP', quality=92, method=6); data = b.getvalue()
    name = 'chars/%s/%s.webp' % (cid, hashlib.sha1(data).hexdigest()[:12])
    os.makedirs(os.path.join(PUB, os.path.dirname(name)), exist_ok=True); open(os.path.join(PUB, name), 'wb').write(data)
    P['mouth'] = {'src': name, 'w': W, 'h': th, 'tw': tw, 'th': th, 'pad': PAD, 'cols': len(keys), 'x': bx0, 'y': by0, 'keys': keys}
    # 표정별 보정: 표정 조각(캔버스의 F.x, F.y 자리)의 원래 입 중심
    for f in F.values(): f.pop('m', None)
    for face, pair in faces.items():
        if face not in F: sys.exit('%s: 표정 %s 이 주소표에 없다' % (cid, face))
        own = own_of(face_canvas(P, F, files, face))
        d = [int(round(own[0] - ref[0])), int(round(own[1] - ref[1]))] if own else [0, 0]
        F[face]['m'] = {'t': pair, 'd': d}
        print('%s %s: 입 %s, 보정 %s' % (cid, face, pair, d))
    print('%s: 입 판 %s (%d칸 %dx%d, %dB)' % (cid, name, len(keys), W, th, len(data)))
    if SHEET:   # 확인용: 표정마다 원래 입 / 입 1 / 입 2
        rows = list(faces.items()); fw, fh = F[rows[0][0]]['w'], F[rows[0][0]]['h']
        out = Image.new('RGBA', (fw * 3, fh * len(rows)), 'white')
        for r, (face, pair) in enumerate(rows):
            base = Image.open(files[face]).convert('RGBA'); dx, dy = F[face]['m']['d']
            for j, k in enumerate(['own'] + [p for p in pair if p != 'own'][:2]):
                im = base.copy()
                if k != 'own':
                    i = keys.index(k); cell = S.crop((i * (tw + PAD), 0, i * (tw + PAD) + tw, th))
                    im.alpha_composite(cell, (bx0 + dx - F[face]['x'], by0 + dy - F[face]['y']))
                bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); out.paste(bg, (j * fw, r * fh))
        out.convert('RGB').save(SHEET.replace('.png', '_%s.png' % cid))
json.dump(t, open(TABLE, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
