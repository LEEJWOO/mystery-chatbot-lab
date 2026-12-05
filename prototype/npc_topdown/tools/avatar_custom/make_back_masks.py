"""주인공 맞춤 뒷머리 — 종류마다 「칠할 범위」(인페인트 마스크)를 만든다 (12-06, NovelAI 한 장씩 도우미용).

  python3 -I tools/avatar_custom/make_back_masks.py [폴더]
    바탕: 확정 앞머리 F11-4(앞머리_부품/F11_v4.png — 다른 앞머리와 바꿔 끼울 때 빈틈이 가장 작음), 몸 base.png
    출력: <폴더>/칠할범위/back_B01~B09.png (흰색 = 칠함, 8칸 단위)

규칙:
- 몸·얼굴·앞머리는 칠하지 않는다(뒷머리는 그 뒤로 들어가 밖으로 보이는 부분만 그려진다). 경계선에 이어지게 2칸 안쪽까지는 칠한다.
- 범위는 한 덩어리로 머리에 이어져야 한다. 12-06 1차에서 긴 머리 범위가 허리 옆에 떨어져 있었더니 머리를 못 그리고 연한 초록만 칠했다.
- 양갈래·만두머리 등은 예전 뒷머리 그림(옛_뒷머리_부품/back_*)의 모양 + 여유, 긴 머리는 머리 둘레 + 몸 바깥 가장자리를 따라 내려가는 띠.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = __import__('os').path.dirname(__import__('os').path.abspath(__file__)); sys.path.insert(0, HERE)
import chroma as Ch   # noqa: E402

R = sys.argv[1] if len(sys.argv) > 1 else Ch.DEF
B = Ch.load(R + '/base.png'); FR = Ch.load(R + '/앞머리_부품/F11_v4.png')
body = B[:, :, 3] > 0.5; hair = FR[:, :, 3] > 0.5
S = ndi.binary_erosion(body | hair, iterations=2)
yy, xx = np.mgrid[0:1024, 0:1024]
top = np.nonzero((B[:, 400:624, 3] > 0.5).sum(1) > 40)[0].min()   # 머리 꼭대기


def ell(cx, cy, rx, ry): return ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1


def old(n, grow):
    a = Ch.load(R + '/옛_뒷머리_부품/back_%s.png' % n)[:, :, 3] > 0.3
    return ndi.binary_dilation(ndi.binary_closing(a, iterations=4), iterations=grow)


def frame(w_head, w_side, ybot):   # 머리 둘레 + 몸 바깥 가장자리를 따라 내려가는 띠
    z = ndi.binary_dilation((body | hair) & (yy < 330), iterations=w_head) & (yy < 420)
    side = np.zeros_like(z)
    for y in range(300, ybot):
        xs = np.nonzero(body[y])[0]
        if len(xs) == 0: continue
        l, r = xs.min(), xs.max(); side[y, max(l - w_side, 0):l + 4] = True; side[y, r - 4:min(r + w_side, 1024)] = True
    return z | side


Z = {'B01': ell(512, top - 5, 115, 55) | ell(395, 250, 48, 190),   # 얇은 높은 포니테일: 머리 위로 솟은 묶음 + 가는 꼬리
     'B02': old('hightwin1', 14), 'B03': old('highthintwin1', 10), 'B04': old('lowtwin2', 14),
     'B05': frame(70, 70, 760),                                     # 긴 생머리
     'B06': ell(655, 250, 95, 170),                                 # 짧은 사이드 포니테일(화면 오른쪽)
     'B07': ell(405, top + 55, 78, 72) | ell(619, top + 55, 78, 72),   # 머리 위 양쪽 둥근 묶음
     'B08': frame(95, 105, 780),                                    # 긴 웨이브
     'B09': frame(70, 70, 760) | ell(512, top + 20, 95, 60)}        # 반묶음 긴 머리
for k, z in Z.items():
    blk = (z & ~S).reshape(128, 8, 128, 8).mean((1, 3)) > 0.5
    lab, nl = ndi.label(blk); sz = ndi.sum(np.ones_like(blk), lab, range(1, nl + 1)); blk &= np.isin(lab, 1 + np.nonzero(sz >= 6)[0])
    Image.fromarray((np.kron(blk, np.ones((8, 8), bool)) * 255).astype(np.uint8)).save(R + '/칠할범위/back_%s.png' % k)
    print(k, '칠할 덩어리', ndi.label(blk)[1], '· 8칸', int(blk.sum()))
