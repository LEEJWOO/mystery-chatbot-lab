"""주인공 맞춤 앞머리 2차(12-05): 기준 얼굴 face_8 위에서 그린 앞머리에서 앞머리 부품만 떼어 낸다.

  python -I tools/avatar_custom/make_fronts2.py [폴더]   (기본: 비공개 저장소 player/custom/female)

- 바탕 = eyes/face_8.png(눈·눈썹·코·입이 있는 기준 얼굴). 앞머리 층 = face_8 ↔ 앞머리 그림의 차이(extract_hair.layer).
- 앞머리 그림은 인페인트 때 얼굴도 조금 다시 그려졌으므로, 얼굴 안쪽은 앞머리에서 뺀다:
  · 코·입 구역(y 250~320, x 440~580)은 전부 뺌.
  · 눈 자리(face_8에서 찾은 두 눈 상자 +6칸): 기본은 뺌. 단 face_8 눈의 어두운 칸(속눈썹·눈동자)의 절반 넘게가 밝은 머리로 덮였으면
    「앞머리가 그 눈을 덮은 것」(예: 한쪽 눈 가림)으로 보고 그 눈 자리 전체를 앞머리로 둔다.
  · 눈썹 자리(+4칸)의 어두운 칸(밝기 0.45 미만)은 뺌 — 다시 그려진 눈썹 선이 머리로 들어가지 않게. 눈썹 위를 지나는 밝은 앞머리는 남김.
- 회색조·작은 조각 지우기는 make_parts와 같다. 결과: <폴더>/parts2/front_<이름>.png, 미리보기 extract_test/결과14_앞머리2차_색입히기.png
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
exec(src)   # B(=face_8), pm, sat, layer, over, save, SKIN_SEED
BASE0 = np.array(Image.open(R + '/base.png').convert('RGBA')).astype(float) / 255
PICK = ['F01_2', 'F02_4', 'F03_3', 'F04_2', 'F05_2', 'F06_5', 'F07_3', 'F08_3', 'F09_1', 'F10_2', 'F11_3', 'F12_3']   # 사용자 12-05 선택
PD = R + '/parts2'; os.makedirs(PD, exist_ok=True)

# face_8의 얼굴 부분 자리(바탕 base.png와의 차이)
feat = np.abs(B[:, :, :3] - BASE0[:, :, :3]).max(2) > 0.12; feat[:100] = 0; feat[350:] = 0
lab, n = ndi.label(ndi.binary_closing(feat, iterations=2)); objs = ndi.find_objects(lab); sz = ndi.sum(feat, lab, range(1, n + 1))
boxes = sorted([(sz[k], sl) for k, sl in enumerate(objs) if sz[k] > 30], key=lambda t: -t[0])
big = sorted(boxes, key=lambda t: -t[0])
eye_ids = [k + 1 for k in range(n) if sz[k] > 1000]          # 눈 두 덩어리(각 2천 칸 안팎)
brow_ids = [k + 1 for k in range(n) if 30 < sz[k] < 1000]    # 눈썹 두 줄(각 140칸 안팎)
eye_m = [ndi.binary_dilation(lab == i, iterations=3) for i in sorted(eye_ids, key=lambda i: objs[i - 1][1].start)]
brow_m = ndi.binary_dilation(np.isin(lab, brow_ids), iterations=3)
lum = lambda a: a[:, :, :3].mean(2)
eye_dark = [m & (lum(B) < 0.45) for m in eye_m]
nose_mouth = np.zeros((1024, 1024), bool); nose_mouth[252:310, 488:538] = True   # 코·입만 좁게(옆머리와 먼 가운데)
seed = np.zeros((1024, 1024), bool); seed[268:300, 450:575] = True; seed &= ~nose_mouth   # 볼 = 얼굴 살 씨앗
SKIN_SEED = seed

def grey(L, min_px=60):
    y = 0.299 * L[:, :, 0] + 0.587 * L[:, :, 1] + 0.114 * L[:, :, 2]; a = L[:, :, 3].copy()
    lab_, n_ = ndi.label(a > 0.05)
    if n_:
        s_ = ndi.sum(np.ones_like(a), lab_, range(1, n_ + 1)); a[np.isin(lab_, 1 + np.nonzero(s_ < min_px)[0])] = 0
    return np.dstack([y, y, y, a])

def front(H):
    L = layer(H); a = L[:, :, 3].copy(); note = []
    a[nose_mouth] = 0
    hairish = (lum(H) > 0.8) & (sat(H) < 0.08)
    # 앞머리 그림에서 다시 그려진 눈 자리(속눈썹·눈 선 = 어두운 칸, 눈 높이 띠 안)를 채워 기준 눈 자리와 합친다
    band = np.zeros((1024, 1024), bool); band[175:262, 395:625] = True
    hd = band & (lum(H) < 0.45)
    lab_h, n_h = ndi.label(ndi.binary_closing(hd, iterations=3)); sz_h = ndi.sum(hd, lab_h, range(1, n_h + 1))
    h_eyes = np.isin(lab_h, 1 + np.argsort(sz_h)[-2:]) if n_h >= 2 else np.zeros_like(hd)
    h_eyes = ndi.binary_dilation(ndi.binary_fill_holes(ndi.binary_closing(h_eyes, iterations=6)), iterations=4)
    for k, m in enumerate(eye_m):
        cov = hairish[eye_dark[k]].mean()
        if cov > 0.5: note.append('%s 눈 덮임(%.0f%%) → 앞머리' % ('왼' if k == 0 else '오른', cov * 100)); continue
        zone = ndi.binary_dilation(m, iterations=2) | (h_eyes & ndi.binary_dilation(m, iterations=8))   # 기준 눈 모양 + 바로 붙은 다시 그려진 눈(눈 사이 가닥은 남김)
        top = np.nonzero((m & (lum(B) < 0.45)).any(1))[0].min()     # 기준 눈의 윗선(속눈썹 맨 위)
        zone &= (np.arange(1024)[:, None] >= top - 1)                  # 그보다 위의 머리(앞머리 끝)는 건드리지 않음
        keep = zone & hairish & (lum(B) < 0.7) & ~h_eyes          # 기준 눈의 어두운 부분 위를 지나는 밝은 머리만 남김
        a[zone & ~keep] = 0
    # 눈썹: 살 위에 있는 다시 그려진 눈썹 선만 뺀다(주변 7칸의 머리 비율 30% 미만). 앞머리 위로 비친 눈썹 선은 머리 층에 남김
    hair_cov = ndi.uniform_filter(hairish.astype(float), 9)
    a[brow_m & (lum(H) < 0.45) & (hair_cov < 0.3)] = 0
    L[:, :, 3] = a; return L, note

rep = []; parts = {}
for n_ in PICK:
    H = np.array(Image.open(R + '/front2/' + n_ + '.png').convert('RGBA')).astype(float) / 255
    L, note = front(H); G = grey(L); save(G, PD + '/front_' + n_ + '.png'); parts[n_] = G
    err = np.abs(pm(over(L, B)) - pm(H)).max(2)
    rep.append('%-6s 머리 칸 %6d · 원본과 크게 다른 칸(얼굴 안쪽 뺀 것 포함) %5d  %s' % (n_, (G[:, :, 3] > 0.5).sum(), (err > 0.1).sum(), ' / '.join(note)))
print('\n'.join(rep))

def gmap(P, dc, lc): y = P[:, :, :1]; return np.dstack([np.array(dc) * (1 - y) + np.array(lc) * y, P[:, :, 3]])
COLS = [((0.18, 0.10, 0.06), (0.78, 0.58, 0.40)), ((0.04, 0.04, 0.06), (0.42, 0.42, 0.48)), ((0.45, 0.16, 0.28), (1.0, 0.80, 0.86))]
def crop(x): return x[0:520, 300:724]
rows = []
for i, (dc, lc) in enumerate(COLS):
    for half in (PICK[:6], PICK[6:]):
        rows.append(np.concatenate([crop(over(gmap(parts[n_], dc, lc), B)) for n_ in half], 1))
save(np.concatenate(rows, 0), R + '/extract_test/결과14_앞머리2차_색입히기.png')
