# (12-05 시험) 주인공 맞춤 머리 떼어 내기 실험 — 바탕(base.png)과 머리 그림의 차이로 머리 층을 알파까지 되살린다. 입력·출력은 비공개 저장소 player/custom/female/(extract_test/). 정식 도구로 다듬기 전.
import glob, os, sys
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
R = 'C:/Work/Troemerei/troemerei-private/player/custom/female'; OUT = R + '/extract_test'
B = np.array(Image.open(R + '/base.png')).astype(float) / 255
def pm(a): return a[:, :, :3] * a[:, :, 3:4]
def sat(a): mx, mn = a[:, :, :3].max(2), a[:, :, :3].min(2); return np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-3), 0)
SB = sat(B)
SKIN_SEED = None   # (선택) 얼굴 살 씨앗 자리(불리언 배열) — 주면 그 자리와 이어진 살색만 뺀다
def layer(H):
    d = np.abs(pm(H) - pm(B)).max(2) + np.abs(H[:, :, 3] - B[:, :, 3])
    ch = d > 0.035
    ch = ndi.binary_opening(ch, iterations=1)                       # 점 같은 잡음 제거
    lab, n = ndi.label(ch); sizes = ndi.sum(ch, lab, range(1, n + 1)); keep = np.isin(lab, 1 + np.nonzero(sizes > 400)[0])
    solid = ndi.binary_fill_holes(ndi.binary_closing(keep, iterations=3))   # 머리로 둘러싸인 안쪽(정수리)은 꽉 채움
    a = solid.astype(float)
    onbg = B[:, :, 3] < 0.5
    a = np.where(onbg, np.where(solid | (H[:, :, 3] > 0), H[:, :, 3], 0), a)      # 바탕이 투명한 곳: H의 알파 그대로
    # 살 위 경계(꽉 채운 영역 가장자리 3칸): 채도 비율로 투명도 — 흰 머리는 채도가 낮다
    edge = solid & ~ndi.binary_erosion(solid, iterations=3) & ~onbg
    sh = sat(H); r = np.clip(1 - sh / np.maximum(SB, 0.05), 0, 1)
    a = np.where(edge, np.maximum(r, np.clip((d - 0.035) / 0.2, 0, 1)), a)
    # (12-05) 살색 칸은 머리가 아니다: 머리로 둘러싸인 관자놀이 살이 「안쪽 채우기」로 들어가던 문제.
    #  흰 머리(그림자는 보라·파란 기)는 R>G>B·채도>0.05인 경우가 없고, 살은 전부 그렇다(bob1 시험: 머리 0%, 살 100%).
    skin = (H[:, :, 0] > H[:, :, 1]) & (H[:, :, 1] > H[:, :, 2]) & (sh > 0.05) & ((H[:, :, 0] - H[:, :, 2]) > 12 / 255) & ~onbg
    # (12-05 3차) 분홍빛이 도는 흰 머리(F01)도 R>G>B라 살로 걸렸다 — 바탕 살과 밝기까지 비슷한 칸만 살로 본다
    skin &= np.abs(H[:, :, :3].mean(2) - B[:, :, :3].mean(2)) < 0.06
    # (12-05 2차) 얼굴 살과 이어진 살색 칸만 뺀다 — 머리에 둘러싸인 따뜻한 흰색 하이라이트가 살색으로 잘못 걸려 구멍이 나던 문제
    if SKIN_SEED is not None:
        lab_s, n_s = ndi.label(skin)
        keep = np.unique(lab_s[SKIN_SEED]); keep = keep[keep > 0]
        skin = np.isin(lab_s, keep)
    a = np.where(skin, np.minimum(a, r), a)
    L = pm(H) - (1 - a[:, :, None]) * pm(B)
    rgb = np.where(a[:, :, None] > 1e-3, np.clip(L / np.maximum(a[:, :, None], 1e-3), 0, 1), 0)
    return np.dstack([rgb, a])
def over(L, Bg):
    a = L[:, :, 3:4]; c = L[:, :, :3] * a + pm(Bg) * (1 - a); A = a + Bg[:, :, 3:4] * (1 - a)
    return np.dstack([np.where(A > 1e-3, c / np.maximum(A, 1e-3), 0), A])
def save(x, p): Image.fromarray((np.clip(x, 0, 1) * 255).round().astype(np.uint8)).save(p)
def dark(L): bg = np.zeros_like(L); bg[:, :, 0] = .15; bg[:, :, 2] = .25; bg[:, :, 3] = 1; return over(L, bg)
names = sys.argv[1:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(R + '/hair/*.png'))]
tiles = []
for n in names:
    H = np.array(Image.open(R + '/hair/' + n + '.png')).astype(float) / 255
    L = layer(H); err = np.abs(pm(over(L, B)) - pm(H)).max(2)
    print('%-20s 원본과 차이 평균 %.4f · 0.05 넘는 칸 %d' % (n, err.mean(), (err > 0.05).sum()))
    save(L, OUT + '/hair2_' + n + '.png'); tiles.append(dark(L)[0:520, 300:720])
save(np.concatenate(tiles[:4], 1), OUT + '/dark4b.png')
