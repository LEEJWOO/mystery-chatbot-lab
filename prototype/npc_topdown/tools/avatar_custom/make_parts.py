"""주인공 맞춤 머리 부품 만들기(12-05, 구조: 지금 게임과 같이 — 앞머리 = 짧은 머리 한 벌 전체, 뒷머리 = 뒤에 덧붙는 부분).

  python -I tools/avatar_custom/make_parts.py [바탕·머리 폴더]
  (기본 폴더: 비공개 저장소 C:/Work/Troemerei/troemerei-private/player/custom/female)

- 앞머리 = base.png ↔ 앞머리 그림의 차이(머리 층을 알파까지 되살림: extract_hair.layer).
- 뒷머리 = 기준 앞머리 그림 ↔ 뒷머리를 덧붙인 그림의 차이가 난 자리의 머리 층.
- 회색조(밝기만)로 저장 — 색은 화면에서 입힌다. 결과: <폴더>/parts/front_*.png · back_*.png (1024×1024 투명 PNG)
- 미리보기: <폴더>/extract_test/결과5_부품_색입히기.png (갈색·검정·분홍 그라데이션 맵, 화면 방식과 비슷하게)
원본·결과 모두 비공개 저장소에만 둔다(공개 그림 브랜치에는 가공·배포본만, 공개 여부는 사용자 판단).
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__))
R = sys.argv[1] if len(sys.argv) > 1 else 'C:/Work/Troemerei/troemerei-private/player/custom/female'
src = open(os.path.join(HERE, 'extract_hair.py'), encoding='utf-8').read().split('names = sys.argv')[0]
src = src.replace("R = 'C:/Work/Troemerei/troemerei-private/player/custom/female'", 'R = %r' % R)
exec(src)   # B, pm, layer, over, save, dark

FRONTS = ['bob1', 'bob2', 'short_swept1', 'short_swept2', 'swept1', 'swept2']
REF = 'short_swept1'   # 뒷머리 기준 앞머리(사용자 12-05: 모든 뒷머리를 이 그림 위에 덧붙임)
import glob as _g
BACKS = {os.path.basename(f)[len(REF) + 1:-4]: (REF, os.path.basename(f)[:-4]) for f in sorted(_g.glob(R + '/hair/' + REF + '_*.png'))}
PD = R + '/parts'; os.makedirs(PD, exist_ok=True)
def load(n): return np.array(Image.open(R + '/hair/' + n + '.png')).astype(float) / 255
def grey(L, min_px=60):
    y = (0.299 * L[:, :, 0] + 0.587 * L[:, :, 1] + 0.114 * L[:, :, 2])
    a = L[:, :, 3].copy()
    # (12-05) 떨어진 작은 조각(관자놀이·머리선의 점·부스러기) 지우기: 알파가 있는 덩어리 중 min_px칸보다 작은 것
    lab, n = ndi.label(a > 0.05)
    if n:
        sizes = ndi.sum(np.ones_like(a), lab, range(1, n + 1)); small = np.isin(lab, 1 + np.nonzero(sizes < min_px)[0])
        a[small] = 0
    return np.dstack([y, y, y, a])
def gmap(L, dark_c, light_c):   # 그라데이션 맵: 밝기 0 → dark_c, 1 → light_c
    y = L[:, :, :1]; c = np.array(dark_c) * (1 - y) + np.array(light_c) * y
    return np.dstack([c, L[:, :, 3]])
parts = {}
for n in FRONTS:
    G = grey(layer(load(n))); save(G, PD + '/front_' + n + '.png'); parts['front_' + n] = G
for k, (ref, n) in BACKS.items():
    H0, H1 = load(ref), load(n)
    dd = (np.abs(pm(H0) - pm(H1)).max(2) + np.abs(H0[:, :, 3] - H1[:, :, 3])) > 0.035
    dm = ndi.binary_dilation(ndi.binary_opening(dd, iterations=1), iterations=2)
    G = grey(layer(H1) * dm[:, :, None]); save(G, PD + '/back_' + k + '.png'); parts['back_' + k] = G
    # 앞머리 침범 검사: 기준 앞머리가 얼굴·몸 위를 덮던 자리(앞쪽에 와야 할 머리)가 바뀌었으면 그 머리가 뒤로 깔리게 됨
    fr = parts['front_' + REF][:, :, 3] > 0.5
    inv = dd & fr & (B[:, :, 3] > 0.5)
    print('뒷머리 %-16s 바뀐 칸 %6d · 앞머리(얼굴·몸 위) 침범 %5d' % (k, dd.sum(), inv.sum()))
print('부품', len(parts), '개 →', PD)
# 미리보기: 앞머리 6종 × 색 3가지(뒷머리 없음) + 포니테일 3종 × 앞머리 bob1
COLS = [((0.18, 0.10, 0.06), (0.78, 0.58, 0.40)), ((0.04, 0.04, 0.06), (0.42, 0.42, 0.48)), ((0.45, 0.16, 0.28), (1.0, 0.80, 0.86))]
def crop(x): return x[0:560, 300:724]
rows = []
for dc, lc in COLS:
    rows.append(np.concatenate([crop(over(gmap(parts['front_' + n], dc, lc), B)) for n in FRONTS], 1))
dc, lc = COLS[0]
save(np.concatenate(rows, 0), R + '/extract_test/결과5_부품_색입히기.png')
# 뒷머리 미리보기: 줄마다 뒷머리 하나 × (기준 앞머리 · bob1 · swept2), 갈색. 키가 큰 뒷머리도 보이게 가슴 아래까지
def crop2(x): return x[0:820, 260:764]
blank = np.zeros((820, 504, 4))
ks = list(BACKS); rows2 = []
for i in range(0, len(ks), 4):
    rows2.append(np.concatenate([crop2(over(gmap(parts['front_' + f], dc, lc), over(gmap(parts['back_' + k], dc, lc), B))) for k in ks[i:i + 4] for f in ([REF] if True else [])] +
                                [blank] * (4 - len(ks[i:i + 4])), 1))
save(np.concatenate(rows2, 0), R + '/extract_test/결과6_뒷머리_전부.png')
mix = [(f, k) for k in ks for f in ('bob1', 'swept2')]
rows3 = []
for i in range(0, len(mix), 6):
    rows3.append(np.concatenate([crop2(over(gmap(parts['front_' + f], dc, lc), over(gmap(parts['back_' + k], dc, lc), B))) for f, k in mix[i:i + 6]] +
                                [blank] * (6 - len(mix[i:i + 6])), 1))
save(np.concatenate(rows3, 0), R + '/extract_test/결과7_뒷머리_다른앞머리와.png')
