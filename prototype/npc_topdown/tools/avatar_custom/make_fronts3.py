"""주인공 맞춤 앞머리 3차(12-05 저녁): 눈·눈썹을 칠하지 않고 face_8 위에서 다시 뽑은 front2/F01.png~F12.png.

  python -I tools/avatar_custom/make_fronts3.py [폴더]   (기본: 비공개 저장소 player/custom/female)

- 얼굴이 face_8과 거의 같게 남았으므로(눈 자리 평균 차이 약 3) 눈을 위한 특별 처리는 하지 않는다:
  앞머리 = face_8 ↔ 그림의 차이(extract_hair.layer, 얼굴 살과 이어진 살색만 뺌) — 앞머리가 속눈썹에 걸친 자리는 그대로 앞머리.
- 얼굴 가운데(코·입)는 face_8 우선: 그 구역의 차이는 앞머리에 넣지 않는다.
- 결과: <폴더>/parts3/front_Fxx.png(회색조). 미리보기: extract_test/결과16_앞머리3차_색입히기.png
  — 줄마다 칠하는 방식 비교: 지금 게임 방식(윤곽선도 머리색) / 윤곽선을 검게 남기는 방식(제안).
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__))
R = sys.argv[1] if len(sys.argv) > 1 else 'C:/Work/Troemerei/troemerei-private/player/custom/female'
src = open(os.path.join(HERE, 'extract_hair.py'), encoding='utf-8').read().split('names = sys.argv')[0]
src = src.replace("R = 'C:/Work/Troemerei/troemerei-private/player/custom/female'", 'R = %r' % R)
src = src.replace("B = np.array(Image.open(R + '/base.png')).astype(float) / 255", "B = np.array(Image.open(R + '/eyes/face_8.png').convert('RGBA')).astype(float) / 255")
exec(src)
PICK = ['F%02d' % k for k in range(1, 13)]
PD = R + '/parts3'; os.makedirs(PD, exist_ok=True)
nose_mouth = np.zeros((1024, 1024), bool); nose_mouth[252:320, 470:560] = True
seed = np.zeros((1024, 1024), bool); seed[268:300, 450:575] = True; seed &= ~nose_mouth
SKIN_SEED = seed

# (12-05) 귀도 face_8 우선: 앞머리 인페인트 때 귀가 다시 그려져 머리 층에 들어가 머리색으로 물들던 문제.
#  바탕(base.png)의 귀(머리 양옆, 눈~턱 높이의 살)를 3칸 넓힌 자리에서는 귀를 덮는 흰 머리카락만 남긴다.
BASE0 = np.array(Image.open(R + '/base.png').convert('RGBA')).astype(float) / 255
ear_box = np.zeros((1024, 1024), bool); ear_box[200:280, 375:420] = True; ear_box[200:280, 600:645] = True
ear_zone = ndi.binary_dilation(ear_box & (BASE0[:, :, 3] > 0.5) & (sat(BASE0) > 0.06), iterations=4)
def lum(a): return a[:, :, :3].mean(2)

def grey(L, min_px=60):
    y = 0.299 * L[:, :, 0] + 0.587 * L[:, :, 1] + 0.114 * L[:, :, 2]; a = L[:, :, 3].copy()
    lab_, n_ = ndi.label(a > 0.05)
    if n_:
        s_ = ndi.sum(np.ones_like(a), lab_, range(1, n_ + 1)); a[np.isin(lab_, 1 + np.nonzero(s_ < min_px)[0])] = 0
    return np.dstack([y, y, y, a])

parts = {}
for n_ in PICK:
    H = np.array(Image.open(R + '/front2/' + n_ + '.png').convert('RGBA')).astype(float) / 255
    L = layer(H); L[:, :, 3][nose_mouth] = 0
    hairish = (lum(H) > 0.72) & (sat(H) < 0.08)
    L[:, :, 3][ear_zone & ~hairish] = 0
    G = grey(L); save(G, PD + '/front_' + n_ + '.png'); parts[n_] = G
    err = np.abs(pm(over(L, B)) - pm(H)).max(2)
    print('%s 머리 칸 %6d · 다시 겹쳤을 때 원본과 크게 다른 칸 %d' % (n_, (G[:, :, 3] > 0.5).sum(), (err > 0.1).sum()))

def hexc(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def shade(c, k): return np.clip(c * k, 0, 1)
def mix(a, b, t): return a * (1 - t) + b * t
def table(L, stops):   # 지금 게임과 같은 표(feComponentTransfer table): 밝기 0~1을 stops 사이 직선으로
    y = L[:, :, 0]; n = len(stops) - 1; t = np.clip(y, 0, 1) * n; i = np.minimum(t.astype(int), n - 1); f = (t - i)[..., None]
    S = np.array(stops); return np.dstack([S[i] * (1 - f) + S[i + 1] * f, L[:, :, 3]])
def game(hc):     # 지금 게임(trTintDefs trt-h, 어두운 머리색)
    c = hexc(hc); return [shade(c, .25), shade(c, .5), shade(c, .78), c, mix(c, np.ones(3), .4)]
def dark_line(hc):  # 제안: 맨 아래를 거의 검정으로 — 윤곽선이 NPC처럼 검게 남는다
    c = hexc(hc); return [np.array([.06, .05, .06]), shade(c, .45), shade(c, .72), c, mix(c, np.ones(3), .45)]
COLS = ['#6b4630', '#25222b', '#eea0b8']   # 갈·흑·분홍(게임 AV.hc 값)
def crop(x): return x[0:470, 312:712]
rows = []
for hc in COLS:
    for fn in (game, dark_line):
        rows.append(np.concatenate([crop(over(table(parts[n_], fn(hc)), B)) for n_ in PICK[:6]], 1))
        rows.append(np.concatenate([crop(over(table(parts[n_], fn(hc)), B)) for n_ in PICK[6:]], 1))
save(np.concatenate(rows, 0), R + '/extract_test/결과16_앞머리3차_색입히기.png')
