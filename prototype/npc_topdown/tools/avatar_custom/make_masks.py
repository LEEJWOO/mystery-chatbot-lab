"""주인공 맞춤 앞머리 — 머리 모양마다 「칠할 범위」(인페인트 마스크)를 만든다 (12-05, NovelAI 한 장씩 도우미용).

  python3 -I tools/avatar_custom/make_masks.py [폴더]
    입력: <폴더>/parts3/front_F01~F12.png(이전에 뗀 앞머리 — 머리 모양의 본), parts4/eye·brow·face_nm(얼굴 부품)
    출력: <폴더>/masks/front_Fxx.png(흰색 = 칠함, 8칸 단위), 미리보기 extract_test/결과28_머리별_칠할범위.png

규칙(12-05 사용자): 「최대한 덜 칠해야 이마가 훤히 비지 않고 적당히 길이가 있는 앞머리가 나온다」.
- 범위 = 그 머리 모양의 실루엣 + 바깥 14칸 여유(결이 삐져나올 자리). 얼굴 전체를 칠하면 얼굴이 새로 그려지고 색도 흔들렸다(재현 시험 1).
- 원래 머리가 덮지 않던 눈·눈썹·코·입은 칠하지 않는다. 한쪽 눈 가림(F05)처럼 원래 덮던 곳은 칠한다.
- 웹처럼 8칸 단위로 맞추고, 안의 작은 구멍은 메우고 떨어진 작은 조각은 버린다.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

D = (sys.argv[1] if len(sys.argv) > 1 else 'C:/Work/Troemerei/troemerei-private/player/custom/female') + '/'


def A(p): return np.array(Image.open(D + p).convert('RGBA'))[:, :, 3] / 255


feat = (A('parts4/eye_face_8.png') > 0.05) | (A('parts4/face_nm.png') > 0.05) | (A('parts4/brow_face_8.png') > 0.05)
featd = ndi.binary_dilation(feat, iterations=6)
G = np.array(Image.open(D + 'green_base.png').convert('RGB')).astype(float)
os.makedirs(D + 'masks', exist_ok=True)
tiles = []
for k in range(1, 13):
    name = 'F%02d' % k
    h = ndi.binary_closing(A('parts3/front_%s.png' % name) > 0.3, iterations=4)
    m = ndi.binary_dilation(h, iterations=14)
    m &= ~(featd & ~h)
    blk = m.reshape(128, 8, 128, 8).mean((1, 3)) > 0.35
    lab, nl = ndi.label(~blk); sz = ndi.sum(np.ones_like(blk), lab, range(1, nl + 1))
    blk |= np.isin(lab, 1 + np.nonzero(sz < 8)[0])
    lab, nl = ndi.label(blk); sz = ndi.sum(np.ones_like(blk), lab, range(1, nl + 1))
    blk &= np.isin(lab, 1 + np.nonzero(sz >= 8)[0])
    M = np.kron(blk, np.ones((8, 8), bool))
    Image.fromarray((M * 255).astype(np.uint8)).save(D + 'masks/front_%s.png' % name)
    ov = G.copy(); ov[M] = ov[M] * 0.45 + np.array([255, 0, 255]) * 0.55
    tiles.append(Image.fromarray(ov.astype(np.uint8)).crop((262, 0, 762, 520)).resize((250, 260)))
    print(name, '칠할 8칸 덩어리', int(blk.sum()))
W = Image.new('RGB', (250 * 6, 260 * 2))
for i, t in enumerate(tiles): W.paste(t, ((i % 6) * 250, (i // 6) * 260))
W.save(D + 'extract_test/결과28_머리별_칠할범위.png')
