"""주인공 맞춤 의상 — 의상 층 만들기 (12-06 사용자 결정: 「칠한 범위 안 그림 전체」 방식).

  python3 -I tools/avatar_custom/make_outfits.py [폴더]
    입력: <폴더>/의상_원본/Oxx_b_N.png (기본 얼굴 face_8 위에 NovelAI가 인페인트한 원본, 투명 배경)
    출력: <폴더>/의상_부품/Oxx_b_N.png (의상 층), <폴더>/칠할범위/의상_바탕숨김.png (바탕 몸을 숨길 정도, 회색조)

왜 이렇게 하나:
- 옷만 떼어 바탕 몸 위에 얹으면, NovelAI가 몸을 바탕보다 가늘게 다시 그린 곳(어깨·팔·허벅지)에서 바탕 몸이 옷 밖으로 삐져나왔다(12-06, 결과51).
- 그래서 칠한 범위 안의 그림 전체(옷 + 다시 그려진 팔·다리 살)를 의상 층으로 쓰고, 화면에서는 같은 범위의 바탕 몸을 숨긴다.
- 목 경계는 부드럽게(범위를 6칸 줄이고 4칸 흐림) 이어 붙인다. 그림 아래 끝은 줄이지 않는다(가장자리가 흐려지던 문제).
- 1~4번은 손을 뺀 1판 범위, 5번부터는 손까지 덮는 2판 범위로 뽑았다.
"""
import os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import chroma as Ch   # noqa: E402

R = sys.argv[1] if len(sys.argv) > 1 else Ch.DEF


def soft_of(mask_png):
    M = np.array(Image.open(mask_png)) > 0
    Mp = np.pad(M, ((0, 12), (0, 0)), mode='edge')               # 아래 끝은 줄이지 않게 바깥으로 이어 붙인 뒤
    E = ndi.binary_erosion(Mp, iterations=6)[:1024]
    return np.clip(ndi.gaussian_filter(E.astype(float), 4), 0, 1)


SOFT = {1: soft_of(R + '/칠할범위/outfit_female_손제외_1판.png'), 2: soft_of(R + '/칠할범위/outfit_female.png')}
os.makedirs(R + '/의상_부품', exist_ok=True)
Image.fromarray((SOFT[2] * 255).round().astype(np.uint8)).save(R + '/칠할범위/의상_바탕숨김.png')
n = 0
for f in sorted(os.listdir(R + '/의상_원본')):
    m = re.match(r'(O\d\d)_b_(\d+)\.png$', f)
    if not m: continue
    H = Ch.load(R + '/의상_원본/' + f); s = SOFT[1 if int(m.group(2)) <= 4 else 2]
    L = H.copy(); L[:, :, 3] *= s
    Ch.save(L, R + '/의상_부품/' + f); n += 1
print('의상 층', n, '장 → 의상_부품/, 바탕 숨김 → 칠할범위/의상_바탕숨김.png')
