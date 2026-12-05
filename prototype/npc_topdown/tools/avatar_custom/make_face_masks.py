"""주인공 맞춤 표정 — 입·눈썹 「칠할 범위」를 만든다 (12-06, NovelAI 한 장씩 도우미용).

  python3 -I tools/avatar_custom/make_face_masks.py [폴더]
    입력: <폴더>/얼굴_부품/face_nm.png(코·입)·brow_face_8.png(눈썹)·eye_face_8.png(눈)
    출력: <폴더>/칠할범위/face_mouth.png, face_brow.png (흰색 = 칠함, 8칸 단위), 미리보기 결과표/결과53_입눈썹_칠할범위.png

- 입: face_nm 안의 입 덩어리(코보다 아래) 둘레 + 여유(가로 22·위 10·아래 16칸, 턱선은 칠하지 않게 — 크게 벌린 입이 들어갈 자리). 코는 칠하지 않는다.
- 눈썹: 눈썹 둘레 + 여유(가로 14·위 20·아래 10칸 — 치켜올림·처짐이 들어갈 자리). 눈(속눈썹 포함)과 그 둘레 4칸은 칠하지 않는다.
- 바탕은 기본 얼굴 face_8(의상과 같음). 다른 눈 모양(올라간 눈·처진 눈)에도 같은 입·눈썹 부품을 쓴다.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = __import__('os').path.dirname(__import__('os').path.abspath(__file__)); sys.path.insert(0, HERE)
import chroma as Ch   # noqa: E402

R = sys.argv[1] if len(sys.argv) > 1 else Ch.DEF


def A(p): return Ch.load(R + '/얼굴_부품/' + p)[:, :, 3] > 0.05


def box(m, l, r, t, b):
    ys, xs = np.nonzero(m); z = np.zeros_like(m)
    z[max(ys.min() - t, 0):ys.max() + b + 1, max(xs.min() - l, 0):xs.max() + r + 1] = True
    return z


def blocks(m):
    blk = m.reshape(128, 8, 128, 8).mean((1, 3)) > 0.3
    return np.kron(blk, np.ones((8, 8), bool))


nm = A('face_nm.png'); lab, n = ndi.label(ndi.binary_dilation(nm, iterations=2))
parts = sorted(range(1, n + 1), key=lambda i: ndi.center_of_mass(lab == i)[0])
nose, mouth = (lab == parts[0]) & nm, np.isin(lab, parts[1:]) & nm          # 위 = 코, 아래 = 입
eyes = ndi.binary_dilation(A('eye_face_8.png'), iterations=4)
M_mouth = blocks(box(mouth, 22, 22, 10, 16) & ~ndi.binary_dilation(nose, iterations=3))
M_brow = blocks(box(A('brow_face_8.png'), 14, 14, 20, 10)) & ~eyes
for k, M in (('face_mouth', M_mouth), ('face_brow', M_brow)):
    Image.fromarray((M * 255).astype(np.uint8)).save(R + '/칠할범위/%s.png' % k)
    print(k, '칠할 칸', int(M.sum()))
F = Ch.load(R + '/눈_원본/face_8.png'); bg = np.ones_like(F); im = Ch.over(F, bg)[:, :, :3]
for M, c in ((M_mouth, [1, 0, 1]), (M_brow, [0, .6, 1])): im[M] = im[M] * 0.45 + np.array(c) * 0.55
Image.fromarray((im[100:360, 362:662] * 255).astype(np.uint8)).resize((600, 520), Image.NEAREST).save(R + '/결과표/결과53_입눈썹_칠할범위.png')
