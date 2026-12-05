"""주인공 맞춤 앞머리 — 분홍으로 그린 한 장에서 다른 머리색을 만든다 (12-05 사용자 결정: 방식 ㄴ, 분홍 기반).

  python3 -I tools/avatar_custom/recolor.py <분홍 그림.png> <출력 접두사> [폴더]
    분홍 그림 = 초록 바탕(green_base) 위에서 NovelAI가 분홍 머리로 인페인트한 원본(1024×1024)
    출력 = <접두사>_<색>.png (색 6: grey brown black blonde pink purple) + <접두사>_비교.png

왜 이렇게 하나:
- 회색 그림에 색을 입히는 방식은 한 색을 어둡게·밝게만 해서 NPC와 다른 사람이 그린 느낌이 났다.
  NPC 머리는 그림자는 보라·파랑 쪽, 빛 받는 곳은 주황 쪽으로 색상 자체가 바뀐다(12-05 실측).
- 그래서 색은 NPC 머리에서 직접 뽑는다: NPC 머리 칸을 밝기 순서로 16토막 내어 토막마다 대표 색(색 곡선).
  분홍 그림의 칸도 밝기 순서로 같은 토막에 대응시켜 그 색을 쓰고, 분홍 그림 고유의 색 흔들림(광택·결)은 절반만 더한다.
- 분홍(pink)은 원본 그대로 쓴다. 초록 바탕에서 가장 깨끗하게 나온 색이라 원본으로 골랐다.
- 가장 어두운 선은 NPC처럼 검게 둔다(NPC는 굵은 검은 윤곽선).
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import chroma as Ch   # noqa: E402

CHARS = 'C:/Work/Troemerei/troemerei-private/characters'
# 색 이름 → 그 색 머리의 NPC, 머리를 뽑을 띠(머리 꼭대기에서 아래로 몇 칸 — 얼굴·모자가 섞이지 않게)
REF = {'grey': ('freddie', (8, 90)), 'brown': ('ruoxi', (8, 90)), 'black': ('seoha', (8, 90)),
       'blonde': ('mei', (8, 50)), 'purple': ('clara', (8, 90))}
NB = 16


def lum(a): return a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114


def npc_hair(n, band):
    A = Ch.load(CHARS + '/' + n + '/poses/default/full/default.png')
    rows = np.nonzero((A[:, :, 3] > 0.9).sum(1) > 40)[0]; top = rows.min()
    reg = A[top + band[0]:top + band[1]]; return reg[reg[:, :, 3] > 0.95][:, :3]


def curve(px):
    y = lum(px); q = np.quantile(y, np.linspace(0, 1, NB + 1))
    return np.array([np.median(px[(y >= q[j]) & (y <= q[j + 1])], 0) for j in range(NB)])


def ranks(P):
    Y = lum(P[:, :, :3]); m = P[:, :, 3] > 0.5; s = np.sort(Y[m])
    return np.interp(Y, s, np.linspace(0, 1, len(s)))


def apply(r, cv):
    t = np.clip(r, 0, 1) * (NB - 1); i = np.minimum(t.astype(int), NB - 2); f = (t - i)[..., None]
    return cv[i] * (1 - f) + cv[i + 1] * f


def key_color(H, base, feat, min_px=60, paint=None):
    """초록 바탕 위 색 머리 → RGBA(색 그대로). chroma.key와 같은 투명도 계산, 색은 무채색 가정 없이 되살린다.
    paint: 이 그림을 만들 때 칠한 범위(불리언). 칠한 범위 안의 눈은 다시 그려졌으므로(한쪽 눈 가림 F05)
           아래 「눈·코·입 자리」 규칙을 쓰지 않는다 — 12-06 F05에서 눈 위 머리가 구멍 나 눈이 비쳐 보이던 문제."""
    rgb = H[:, :, :3]; g = rgb[:, :, 1] - np.maximum(rgb[:, :, 0], rgb[:, :, 2]); pure = g > 0.25
    idx = ndi.distance_transform_edt(~pure, return_distances=False, return_indices=True)
    gk = np.maximum(g[idx[0], idx[1]], 0.25); bk = rgb[idx[0], idx[1]]
    a = np.clip(1 - g / gk, 0, 1); a[pure & (g > 0.6 * gk)] = 0
    if paint is not None: feat = feat & ~paint
    # 눈·코·입 자리: 밖의 머리에서 이어져 들어온, 바탕과 확실히 다른 칸만 머리(색 머리는 어두울 수 있어 밝기 조건 없음)
    db = np.abs(ndi.gaussian_filter(rgb, (2, 2, 0)) - ndi.gaussian_filter(base[:, :, :3], (2, 2, 0))).max(2)
    hairy = (~feat & (a > 0.5)) | (feat & (a > 0.5) & (db > 0.2))
    keep = ndi.binary_propagation(~feat & (a > 0.5), mask=hairy); keep |= ndi.binary_dilation(keep, iterations=2) & feat
    a[feat & ~keep] = 0
    F = np.clip((rgb - (1 - a[..., None]) * bk) / np.maximum(a[..., None], 1e-3), 0, 1)
    F[:, :, 1] = np.minimum(F[:, :, 1], np.maximum(F[:, :, 0], F[:, :, 2]) + 0.06)   # 남은 초록 번짐 억제
    lab, n = ndi.label(a > 0.05)
    if n:
        s = ndi.sum(np.ones_like(a), lab, range(1, n + 1)); a[np.isin(lab, 1 + np.nonzero(s < min_px)[0])] = 0
    return np.dstack([np.where(a[..., None] > 1e-3, F, 0), a])


def recolor(src, target):
    """분홍 부품(RGBA) → target 색 부품."""
    if target == 'pink': return src.copy()
    rs = ranks(src); cs = curve(src[:, :, :3][src[:, :, 3] > 0.5]); resid = src[:, :, :3] - apply(rs, cs)
    cv = curve(npc_hair(*REF[target]))
    rgb = np.clip(apply(rs, cv) + 0.5 * resid, 0, 1)
    d = np.clip((0.22 - lum(src[:, :, :3])) / 0.15, 0, 1)[..., None]      # 가장 어두운 선은 검게
    rgb = rgb * (1 - d) + np.array([.07, .06, .08]) * d
    return np.dstack([rgb, src[:, :, 3]])


COLORS = ['grey', 'brown', 'black', 'blonde', 'pink', 'purple']

if __name__ == '__main__':
    src_png, out = sys.argv[1], sys.argv[2]
    R = sys.argv[3] if len(sys.argv) > 3 else Ch.DEF
    # 바탕: 1판(눈썹 있음)에서 그렸으면 green_base_v1, 2판이면 green_base — 그림 메타데이터로는 못 가리므로 둘 중 더 비슷한 쪽
    H = Ch.load(src_png)
    cands = [p for p in (R + '/green_base.png', R + '/green_base_v1.png') if os.path.exists(p)]
    base = min((Ch.load(p) for p in cands), key=lambda b: np.abs(b[700:, :, :3] - H[700:, :, :3]).mean())
    S = key_color(H, base, Ch.feat_mask(R))
    face = Ch.over(Ch.features(R, brow=False), Ch.load(R + '/base.png'))
    tiles = []
    for c in COLORS:
        P = recolor(S, c); Ch.save(P, '%s_%s.png' % (out, c)); tiles.append(Ch.over(P, face)[40:440, 312:712])
    Ch.save(np.concatenate(tiles, 1), out + '_비교.png')
    print('6색 저장:', out + '_*.png')
