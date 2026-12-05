# (12-05 시험) 앞/뒤 나누기 실험: ㄴ 위치 규칙(귀 높이) — 섞으면 이음새가 보여 실패, ㄷ 뒷머리만 바꾼 그림과의 차이 — 덧붙는 뒷머리를 잘 잡음.
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
exec(open(os.path.join(os.path.dirname(__file__), 'extract_hair.py'), encoding='utf-8').read().split('names = sys.argv')[0])
# 바탕 머리 윤곽: 귀가 있는 높이(머리 폭이 가장 넓은 줄)를 찾는다
op = B[:, :, 3] > 0.5
w = np.array([np.ptp(np.nonzero(op[y])[0]) if op[y].any() else 0 for y in range(1024)])
top = np.nonzero(op.any(1))[0][0]
neck = top + np.argmin(w[top + 120: top + 330]) + 120          # 목이 가장 가는 줄
ear = top + np.argmax(w[top: neck - 20])                       # 머리(귀 포함) 가장 넓은 줄
print('머리 꼭대기 y', top, '· 귀(가장 넓은 줄) y', ear, '· 목(가장 가는 줄) y', neck)
def split_geo(L):
    a = L[:, :, 3]; yy = np.arange(1024)[:, None]
    front = (a > 0) & ((B[:, :, 3] > 0.5) | (yy < ear + 25))    # 몸·머리 위에 겹친 머리, 귀 높이 위쪽 = 앞
    F = L * front[:, :, None]; Bk = L * (~front)[:, :, None]; return F, Bk
L = {n: layer(np.array(Image.open(R + '/hair/' + n + '.png')).astype(float) / 255) for n in ['bob1', 'long_swept1', 'short_swept1', 'parted_asym1', 'short_swept1_pony2']}
G = {n: split_geo(v) for n, v in L.items()}
def comp(back, front):
    return over(front, over(back, B))
def crop(x): return x[0:620, 280:740]
tiles = [crop(dark(G['bob1'][0])), crop(dark(G['bob1'][1])),
         crop(comp(G['long_swept1'][1], G['bob1'][0])), crop(comp(G['bob1'][1], G['long_swept1'][0])),
         crop(comp(G['short_swept1_pony2'][1], G['parted_asym1'][0]))]
save(np.concatenate([t if t.shape[2] == 4 else t for t in tiles], 1), OUT + '/split_geo.png')
# ㄷ 포니테일 차이: short_swept1 ↔ pony2
H0 = np.array(Image.open(R + '/hair/short_swept1.png')).astype(float) / 255; H1 = np.array(Image.open(R + '/hair/short_swept1_pony2.png')).astype(float) / 255
dd = (np.abs(pm(H0) - pm(H1)).max(2) + np.abs(H0[:, :, 3] - H1[:, :, 3])) > 0.035
ys, xs = np.nonzero(dd); print('포니테일 그림과 바뀐 칸', dd.sum(), 'y', ys.min(), '~', ys.max())
vis = np.dstack([H1[:, :, :3], np.ones((1024, 1024))]); vis[dd] = vis[dd] * 0.4 + np.array([1, 0, 0, 1]) * 0.6
save(crop(over(np.dstack([H1[:, :, :3] * 0 + [1, 0.2, 0.2], dd * 0.55]), over(L['short_swept1_pony2'], B))), OUT + '/pony_diff.png')
# ㄷ 방식으로 뒷머리(덧붙는 부분) 층: 포니테일 그림 층에서 바뀐 자리만
dm = ndi.binary_dilation(dd, iterations=2)
Lp = L['short_swept1_pony2']; backP = Lp * dm[:, :, None]
save(backP, R + '/extract_test/back_pony2.png')
tiles = [crop(dark(backP)), crop(comp(backP, L['bob1'])), crop(comp(backP, L['parted_asym1'])), crop(comp(backP, L['short_swept1']))]
save(np.concatenate(tiles, 1), OUT + '/pony_combo.png')
