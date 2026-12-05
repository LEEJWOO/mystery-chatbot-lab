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
BACKS = {'pony1': ('short_swept1', 'short_swept1_pony1'), 'pony2': ('short_swept1', 'short_swept1_pony2'), 'pony3': ('short_swept1', 'short_swept1_pony3')}
PD = R + '/parts'; os.makedirs(PD, exist_ok=True)
def load(n): return np.array(Image.open(R + '/hair/' + n + '.png')).astype(float) / 255
def grey(L):
    y = (0.299 * L[:, :, 0] + 0.587 * L[:, :, 1] + 0.114 * L[:, :, 2])
    return np.dstack([y, y, y, L[:, :, 3]])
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
print('부품', len(parts), '개 →', PD)
# 미리보기: 앞머리 6종 × 색 3가지(뒷머리 없음) + 포니테일 3종 × 앞머리 bob1
COLS = [((0.18, 0.10, 0.06), (0.78, 0.58, 0.40)), ((0.04, 0.04, 0.06), (0.42, 0.42, 0.48)), ((0.45, 0.16, 0.28), (1.0, 0.80, 0.86))]
def crop(x): return x[0:560, 300:724]
rows = []
for dc, lc in COLS:
    rows.append(np.concatenate([crop(over(gmap(parts['front_' + n], dc, lc), B)) for n in FRONTS], 1))
dc, lc = COLS[0]
rows.append(np.concatenate([crop(over(gmap(parts['front_bob1'], dc, lc), over(gmap(parts['back_' + k], dc, lc), B))) for k in BACKS] +
                           [np.zeros((560, 424, 4))] * (len(FRONTS) - len(BACKS)), 1))
save(np.concatenate(rows, 0), R + '/extract_test/결과5_부품_색입히기.png')
