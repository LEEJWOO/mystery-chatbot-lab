"""주인공 맞춤 초상 — 초록 바탕 방식(12-05). 부품을 「자기 윤곽선대로」 떼어 내기 위한 도구.

  python3 -I tools/avatar_custom/chroma.py base  [폴더]   초록 바탕 green_base.png 만들기
  python3 -I tools/avatar_custom/chroma.py key   <그림.png> <출력.png> [폴더]   초록 빼기 → 회색조 부품
  python3 -I tools/avatar_custom/chroma.py selftest [폴더]   빼기 계산 자체 시험(결과 그림은 결과표/)
  python3 -I tools/avatar_custom/chroma.py eyes  [폴더]   빈 얼굴(base.png)과 face_8_*.png 차이로 눈만(살 없음) 떼기

왜 초록인가: 흰 머리는 밝은 살과 색이 가까워 경계를 못 찾는다(머리 가장자리 반투명·들쭉날쭉, 얼굴 모양 구멍).
  초록은 흰색·회색 머리와 가장 멀다 — 머리는 회색이라 초록 기운(G - max(R,B))이 0, 바탕은 크다.
  그래서 칸마다 「초록 기운 / 주변 바탕의 초록 기운」으로 투명도를 바로 구한다(얼굴 구역·네모 구역 같은 예외 처리 없음).
기본 폴더: 비공개 저장소 player/custom/female
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

DEF = 'C:/Work/Troemerei/troemerei-private/player/custom/female'
GREEN = np.array([0, 255, 0]) / 255.      # 살·바탕
LINE = np.array([0, 90, 0]) / 255.        # 윤곽선(머리 모양을 알아볼 수 있게 어두운 초록)


def load(p): return np.array(Image.open(p).convert('RGBA')).astype(float) / 255
def save(x, p): Image.fromarray((np.clip(x, 0, 1) * 255).round().astype(np.uint8)).save(p)
def lum(a): return 0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]


def features(R, brow=True):
    """face_8의 눈·(눈썹)·코·입(살 없음) — eyes()가 만든 얼굴_부품 부품을 합친 것."""
    P = load(R + '/얼굴_부품/eye_face_8.png')
    for n in (('brow_face_8',) if brow else ()) + ('face_nm',):
        Q = load(R + '/얼굴_부품/' + n + '.png'); P = over(Q, P)
    return P


def feat_mask(R): return ndi.binary_dilation(features(R)[:, :, 3] > 0.02, iterations=2)


def make_base(R):
    """살·귀·목·바탕 = 밝은 초록, 윤곽선 = 어두운 초록, 눈·코·입은 face_8 그대로(눈썹 없음)(앞머리가 눈을 덮어 버리지 않게)."""
    B = load(R + '/base.png')
    # 윤곽선 정도: 어두울수록 1(살 0.8 이상 → 0, 0.25 이하 → 1)
    ln = np.clip((0.8 - lum(B)) / 0.55, 0, 1) * B[:, :, 3]
    out = GREEN * (1 - ln[..., None]) + LINE * ln[..., None]
    # (12-05 2판) 눈썹은 넣지 않는다 — 1판(green_base_v1.png)에서 앞머리 밑으로 눈썹이 비쳐 머리 부품에 검은 호가 남았다.
    #  눈썹은 따로 부품(brow_*)으로 앞머리 밑에 깐다.
    G = over(features(R, brow=False), np.dstack([out, np.ones(B.shape[:2])]))
    save(G, R + '/green_base.png')
    print('green_base.png', G.shape)


def key(H, min_px=60, base=None, feat=None):
    """초록 바탕 위 그림 → (회색조 부품 RGBA). 머리는 무채색이라고 본다.
    base·feat: 초록 바탕과 그 위 눈·코·입 자리 — 그 자리에서 바탕과 그대로인 칸(칠하지 않은 눈 등)은 부품이 아니다."""
    rgb = H[:, :, :3]
    g = rgb[:, :, 1] - np.maximum(rgb[:, :, 0], rgb[:, :, 2])          # 초록 기운
    pure = g > 0.25                                                      # 확실한 바탕(밝은 초록·어두운 초록 윤곽선 모두)
    # 칸마다 주변 바탕의 초록 기운(바탕이 고르지 않거나 윤곽선 근처여도 맞게): 가까운 확실한 바탕 칸 값을 끌어온다
    idx = ndi.distance_transform_edt(~pure, return_distances=False, return_indices=True)
    gk = np.maximum(g[idx[0], idx[1]], 0.25)
    bk = rgb[idx[0], idx[1]]                                             # 그 바탕 색
    a = np.clip(1 - g / gk, 0, 1)
    a[pure & (g > 0.6 * gk)] = 0
    # 부품 색: H = a·F + (1-a)·바탕 → F (무채색이라 R·B 채널로 충분, 초록 번짐도 같이 사라짐)
    F = (rgb - (1 - a[..., None]) * bk) / np.maximum(a[..., None], 1e-3)
    y = np.clip(0.5 * (F[:, :, 0] + F[:, :, 2]), 0, 1)
    if base is not None:
        # 눈·눈썹·코·입 자리: NovelAI는 칠하지 않은 곳도 살짝 다시 그려서(실측 평균 차이 0.11) 「바탕과 같다」로는 못 가른다.
        #  그래서 그 자리에서는 「밖의 머리에서 이어져 들어온 밝은 머리 칸」(+그 가장자리 2칸의 선)만 머리로 남긴다
        #  — 눈 위로 내려온 앞머리는 남고, 다시 그려진 눈 선은 빠진다.
        db = np.abs(ndi.gaussian_filter(rgb, (2, 2, 0)) - ndi.gaussian_filter(base[:, :, :3], (2, 2, 0))).max(2)
        hairy = (~feat & (a > 0.5)) | (feat & (y > 0.6) & (a > 0.5) & (db > 0.12))
        keep = ndi.binary_propagation(~feat & (a > 0.5), mask=hairy)
        keep = keep | (ndi.binary_dilation(keep, iterations=2) & feat)
        a[feat & ~keep] = 0
    lab, n = ndi.label(a > 0.05)
    if n:
        idxs = range(1, n + 1)
        s = ndi.sum(np.ones_like(a), lab, idxs); m = ndi.mean(y, lab, idxs)
        # 작은 조각, 그리고 어두운 선뿐인 조각(머리 밖 이마에 그려진 눈썹·주름 선 등)은 버린다 — 머리 조각은 밝다
        a[np.isin(lab, 1 + np.nonzero((s < min_px) | ((m < 0.35) & (s < 3000)))[0])] = 0
    y = np.where(a > 1e-3, y, 0)
    return np.dstack([y, y, y, a])


def over(L, Bg):
    a = L[:, :, 3:4]; c = L[:, :, :3] * a + Bg[:, :, :3] * Bg[:, :, 3:4] * (1 - a); A = a + Bg[:, :, 3:4] * (1 - a)
    return np.dstack([np.where(A > 1e-3, c / np.maximum(A, 1e-3), 0), A])


def selftest(R):
    """계산 시험: 알고 있는 회색 부품(지금 앞머리 F05)을 초록 바탕에 얹었다 빼서 원래대로 돌아오는지."""
    G = load(R + '/green_base.png')
    P = load(R + '/앞머리_범위본/front_F05.png')
    H = over(P, G); H[:, :, :3] += np.random.default_rng(1).normal(0, 0.01, H[:, :, :3].shape)   # 저장 잡음 흉내
    K = key(np.clip(H, 0, 1), base=G, feat=feat_mask(R))
    da = np.abs(K[:, :, 3] - P[:, :, 3]); dy = np.abs(K[:, :, 0] - P[:, :, 0])[P[:, :, 3] > 0.5]
    print('투명도 차이 평균 %.4f · 0.1 넘는 칸 %d / 머리 칸 밝기 차이 평균 %.4f' % (da.mean(), (da > 0.1).sum(), dy.mean()))
    dark = np.zeros_like(P); dark[:, :, 0] = .15; dark[:, :, 2] = .25; dark[:, :, 3] = 1
    crop = lambda x: x[0:470, 312:712]
    save(np.concatenate([crop(H), crop(over(K, dark)), crop(over(P, dark))], 1), R + '/결과표/결과22_초록바탕_계산시험.png')


def eyes(R):
    """빈 얼굴과 눈 그림의 차이 → 눈·눈썹만(살 없음). 코·입은 따로 face_nm.png."""
    B = load(R + '/base.png')
    os.makedirs(R + '/얼굴_부품', exist_ok=True)
    names = ['face_8', 'face_8_tsuri1', 'face_8_tsuri2', 'face_8_tare1', 'face_8_tare2']
    tiles = []
    for n in names:
        H = load(R + '/눈_원본/' + n + '.png')
        d = np.abs(H[:, :, :3] - B[:, :, :3]).max(2)
        ch = ndi.binary_opening(d > 0.06, iterations=1)
        lab, k = ndi.label(ch); s = ndi.sum(ch, lab, range(1, k + 1))
        # 30칸 이하 조각은 잡음으로 버리되, 얼굴 가운데 아래(코·입 자리)는 남긴다 — 12-06 입(24칸 가는 선)이 버려져 초상에 입이 없던 문제
        cy_ = ndi.center_of_mass(ch, lab, range(1, k + 1))
        small_ok = np.array([(y > 240 and 470 < x < 555 and s[i] >= 8) for i, (y, x) in enumerate(cy_)], bool)
        ch = np.isin(lab, 1 + np.nonzero((s > 30) | small_ok)[0])
        solid = ndi.binary_fill_holes(ndi.binary_closing(ch, iterations=2))     # 눈 윤곽 안(흰자)은 꽉 채움
        # 가장자리 반투명: 살과의 차이 비율(살 → 0, 확실히 다름 → 1)
        a = np.where(solid, 1.0, np.clip((d - 0.03) / 0.12, 0, 1))
        a = np.where(ndi.binary_dilation(solid, iterations=2), a, 0)
        L = (H[:, :, :3] - (1 - a[..., None]) * B[:, :, :3]) / np.maximum(a[..., None], 1e-3)
        P = np.dstack([np.clip(L, 0, 1), a])
        lab2, k2 = ndi.label(a > 0.05); cy = ndi.center_of_mass(a > 0.05, lab2, range(1, k2 + 1))
        nm = np.zeros_like(a, bool); bw = np.zeros_like(a, bool)
        sz = ndi.sum(np.ones_like(a), lab2, range(1, k2 + 1))
        big = 1 + np.argsort(sz)[-2:]                                    # 가장 큰 두 덩어리 = 두 눈
        eye_top = min(np.nonzero(np.isin(lab2, big))[0].min(), 999)
        for i, (y, x) in enumerate(cy):
            if i + 1 in big: continue
            if y > 240 and 450 < x < 575: nm |= lab2 == i + 1           # 코·입(얼굴 가운데 아래)
            elif y < eye_top + 4: bw |= lab2 == i + 1                   # 눈썹(눈보다 위) — 따로 부품: 머리·표정에 따라 끌 수 있게
        E = P.copy(); E[:, :, 3][nm | bw] = 0
        W = P.copy(); W[:, :, 3][~bw] = 0
        save(E, R + '/얼굴_부품/eye_' + n + '.png'); save(W, R + '/얼굴_부품/brow_' + n + '.png')
        if n == 'face_8':
            M = P.copy(); M[:, :, 3][~nm] = 0; save(M, R + '/얼굴_부품/face_nm.png')
        dark = np.zeros_like(P); dark[:, :, 0] = .15; dark[:, :, 2] = .25; dark[:, :, 3] = 1
        tiles.append(np.concatenate([over(over(W, E), dark)[105:300, 380:644], over(E, B)[105:300, 380:644]], 0))   # 위: 눈+눈썹, 아래: 눈만(눈썹 끈 모습)
        print(n, '눈 칸', int((E[:, :, 3] > 0.5).sum()))
    save(np.concatenate(tiles, 1), R + '/결과표/결과23_눈만_살없음.png')


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'key':
        R = sys.argv[4] if len(sys.argv) > 4 else DEF
        save(key(load(sys.argv[2]), base=load(R + '/green_base.png'), feat=feat_mask(R)), sys.argv[3])
    else:
        R = sys.argv[2] if len(sys.argv) > 2 else DEF
        {'base': make_base, 'selftest': selftest, 'eyes': eyes}[cmd](R)
