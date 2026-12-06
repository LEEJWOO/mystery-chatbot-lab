"""주인공 맞춤 초상(여성 확정본, 12-06) — 부품을 모음판으로 묶고 주소표(src/assets.web.json 'custom')에 적는다.

  python3 -I tools/avatar_custom/pack_custom2.py <그림 브랜치 assets/pub 폴더> [부품 폴더]

- 모음판: 공용 1장(몸·코입·눈 3종 × 눈동자 7색·의상 6종) + 머리색 6장(앞머리 5·뒷머리 4 + 짧게(12-06 줄임)·눈썹). 화면은 고른 머리색의 판만 받는다.
- 머리색은 분홍 원본을 NPC 머리 색 곡선으로 바꾼 것(recolor.py, 방식 ㄴ). 눈동자는 회색 눈동자만 골라 칠한 것.
- 의상은 「칠한 범위 안 그림 전체」 방식(make_outfits.py) — 옷을 입으면 목 아래 바탕 몸은 숨긴다(공용판의 body = 바탕 × (1 - 의상_바탕숨김)).
- 좌표: 원본 1024 캔버스. 모음판에는 RES배(0.6)로 줄여 담는다. map[key] = [판x, 판y, 판w, 판h, 캔버스x, 캔버스y].
- 겹치는 순서: back → body → nm → eye → brow → outfit → front.
"""
import hashlib, io, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import chroma as Ch, recolor as Rc   # noqa: E402

PUB = sys.argv[1]
R = sys.argv[2] if len(sys.argv) > 2 else Ch.DEF
TABLE = os.path.join(HERE, '..', '..', 'src', 'assets.web.json')
RES = 0.6
# 앞머리 5종(12-06 사용자 확정 — 걷는 도트 A·B·D·E·F와 같은 순서). 빠진 F01·F07·F09·F11·F12는 그림을 지우지 않고 목록에서만 뺐다.
#  이전 10종: F01 일자 단발·F04 넘긴 숏컷·F05 한쪽 눈 가림·F06 눈 사이·F07 결 숏컷·F08 웨이브·F09 히메컷·F10 바보털·F11 이마·F12 비대칭 단발
FRONTS = [('F06', 7, '눈 사이'), ('F04', 4, '넘긴 숏컷'), ('F05', 7, '한쪽 눈 가림'), ('F10', 3, '바보털'), ('F08', 3, '웨이브')]
# 뒷머리(12-06 사용자): 6종 목표 = 짧게 + B01 포니테일·B03 양갈래·B04 낮은 양갈래·B05 긴 생머리·B07 만두머리(확정). 지금은 걷는 도트가 있는 5종만(짧게 + 4) —
#  B07은 Codex 도트가 오면 여기 끝에 ('B07', 'B07_pink_2', '만두머리')를 더한다. 빠진 B06·B08·B09는 그림을 지우지 않고 목록에서만 뺐다.
BACKS = [('B01', 'B01_pink_r_2', '포니테일'), ('B03', 'B03_pink_1', '양갈래'), ('B04', 'B04_pink_2', '낮은 양갈래'), ('B05', 'B05_pink_f_3', '긴 생머리')]
HAIR = [('black', '흑'), ('brown', '갈'), ('blonde', '금'), ('grey', '은'), ('pink', '분홍'), ('purple', '보라')]
EYES = [('face_8', '기본'), ('face_8_tsuri2', '올라간 눈'), ('face_8_tare2', '처진 눈')]
EC = [('갈', '#6b4630'), ('흑', '#2a2230'), ('청', '#4a78c8'), ('녹', '#3f9a6a'), ('회', None), ('적', '#b04a4a'), ('금', '#d0a040')]   # 회 = 원래 회색 그대로
OUTFITS = [('O01', 11, '셔츠·슬랙스'), ('O02', 6, '후드·청바지'), ('O03', 12, '니트·스커트'), ('O05', 5, '블라우스·플리츠'), ('O06', 8, '카디건·반바지'), ('O07', 9, '트레이닝복')]


def iris_tint(E, hexcol):
    if hexcol is None: return E
    rgb = E[:, :, :3]; a = E[:, :, 3]; lum = rgb.mean(2); mx = rgb.max(2); mn = rgb.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3)
    grey = (a > 0.5) & (lum > 0.35) & (lum < 0.9) & (sat < 0.15); lab, n = ndi.label(grey); iris = np.zeros_like(grey)
    for side in (slice(0, 512), slice(512, 1024)):
        l2 = np.zeros_like(lab); l2[:, side] = lab[:, side]; ids, cnt = np.unique(l2[l2 > 0], return_counts=True)
        if len(ids): iris |= lab == ids[np.argmax(cnt)]
    iris = ndi.binary_fill_holes(ndi.binary_closing(iris, iterations=2))
    I = iris | (ndi.binary_dilation(iris, iterations=2) & (a > 0.5) & (lum < 0.5) & (sat < 0.3))
    c = np.array([int(hexcol[i:i + 2], 16) for i in (1, 3, 5)]) / 255; st = np.array([c * 0.18, c * 0.55, c, np.clip(c * 0.6 + 0.4, 0, 1)])
    t = np.clip((lum - 0.15) / 0.75, 0, 1) * 3; i = np.minimum(t.astype(int), 2); f = (t - i)[..., None]; new = st[i] * (1 - f) + st[i + 1] * f
    m = I & ~(lum > 0.92); E2 = E.copy(); E2[:, :, :3][m] = new[m]; return E2


def brow_color(W, c):   # 눈썹: 머리색 곡선의 어두운 쪽으로
    cv = Rc.curve(Rc.npc_hair(*Rc.REF[c])) if c != 'pink' else None
    dark = cv[2] if cv is not None else np.array([.55, .3, .38])
    X = W.copy(); lum = W[:, :, :3].mean(2, keepdims=True); X[:, :, :3] = np.clip(dark * (0.6 + 0.8 * lum), 0, 1); return X


def piece(A):   # 캔버스 RGBA → (줄인 조각, 캔버스 x, 캔버스 y)
    im = Image.fromarray((np.clip(A, 0, 1) * 255).round().astype(np.uint8)); bb = im.getbbox()
    if bb is None: return None
    x0, y0, x1, y1 = bb; im = im.crop(bb); w, h = max(1, round(im.width * RES)), max(1, round(im.height * RES))
    return im.resize((w, h), Image.LANCZOS), x0, y0


def sheet(items):
    items = [(k, p) for k, p in items if p is not None]; items.sort(key=lambda t: -t[1][0].height)
    W = 2048; x = y = rowh = 0; place = {}
    for k, (im, ox, oy) in items:
        if x + im.width > W: x = 0; y += rowh + 2; rowh = 0
        place[k] = [x, y, im.width, im.height, ox, oy]; x += im.width + 2; rowh = max(rowh, im.height)
    H = y + rowh; S = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for k, (im, _, _) in items: S.paste(im, place[k][:2])
    buf = io.BytesIO(); S.save(buf, 'WEBP', quality=88, method=6); data = buf.getvalue()
    name = hashlib.sha1(data).hexdigest()[:12] + '.webp'; open(os.path.join(PUB, name), 'wb').write(data)
    return {'src': name, 'w': W, 'h': H, 'map': place}, len(data)


base = Ch.load(R + '/base.png'); hide = np.array(Image.open(R + '/칠할범위/의상_바탕숨김.png')).astype(float) / 255
body = base.copy(); body[:, :, 3] *= (1 - hide)
shared = [('body', piece(body)), ('nm', piece(Ch.load(R + '/얼굴_부품/face_nm.png')))]
for ei, (e, _) in enumerate(EYES):
    E = Ch.load(R + '/얼굴_부품/eye_%s.png' % e)
    for ci, (_, hx) in enumerate(EC): shared.append(('e%d_%d' % (ei, ci), piece(iris_tint(E, hx))))
for oi, (o, n, _) in enumerate(OUTFITS): shared.append(('o%d' % oi, piece(Ch.load(R + '/의상_부품/%s_b_%d.png' % (o, n)))))
S0, sz0 = sheet(shared); print('공용판', S0['src'], S0['h'], sz0 // 1024, 'KB')
fr = [Ch.load(R + '/앞머리_부품/%s_v%d.png' % (h, n)) for h, n, _ in FRONTS]
bk = [Ch.load(R + '/뒷머리_부품/%s.png' % p) for _, p, _ in BACKS]
W8 = Ch.load(R + '/얼굴_부품/brow_face_8.png')
hair = []; hexes = []
for c, lab in HAIR:
    items = [('f%d' % i, piece(Rc.recolor(F, c))) for i, F in enumerate(fr)] + [('b%d' % (i + 1), piece(Rc.recolor(Bk, c))) for i, Bk in enumerate(bk)]
    items.append(('w', piece(brow_color(W8, c))))
    Sx, sz = sheet(items); hair.append(Sx); print('머리색', lab, Sx['src'], Sx['h'], sz // 1024, 'KB')
    P = Ch.load(R + '/앞머리_부품/F01_v5.png'); px = Rc.recolor(P, c); m = px[:, :, 3] > 0.9
    q = px[:, :, :3][m]; o = np.argsort(q.mean(1)); sw = q[o[int(len(o) * 0.35)]]   # 고르기 칸 색: 밝기 35% 지점(하이라이트가 끌어올리지 않게)
    hexes.append('#%02x%02x%02x' % tuple((sw * 255).astype(int)))
A = json.load(open(TABLE, encoding='utf-8'))
A['custom'] = {'res': RES, 'canvas': [1024, 1024], 'shared': S0, 'hair': hair,
               'labels': {'hf': [t for _, _, t in FRONTS], 'hb': ['짧게'] + [t for _, _, t in BACKS], 'hc': [[lab, hexes[i]] for i, (_, lab) in enumerate(HAIR)],
                          'eye': [t for _, t in EYES], 'ec': [[lab, hx or '#8a96a6'] for lab, hx in EC], 'of': [t for _, _, t in OUTFITS]},
               'note': '12-06 여성 맞춤 초상 확정본(시험판, 승인 전)'}
open(TABLE, 'w', encoding='utf-8', newline='\n').write(json.dumps(A, ensure_ascii=False, indent=1) + '\n')
print('주소표 custom 갱신')
