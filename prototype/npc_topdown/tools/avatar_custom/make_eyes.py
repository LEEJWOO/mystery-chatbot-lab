"""주인공 맞춤 눈 모양 부품(12-05 시험): face_8 위에서 눈만 다시 그린 eyes/face_8_<모양>.png → 눈 구역 덮개.

  python -I tools/avatar_custom/make_eyes.py [폴더]   (기본: 비공개 저장소 player/custom/female)

- 덮개 = 그 그림의 눈 구역(face_8과 다른 칸을 눈 높이 띠 안에서 찾아 6칸 넓히고 안쪽을 채움) — 살까지 통째로 덮어
  원래 눈이 비치지 않게 한다. 가장자리는 부드럽게(가우스 2칸). 눈썹은 덮지 않는다(face_8 눈썹을 그대로 씀).
- 결과: <폴더>/parts3/eye_<모양>.png(색 있는 그대로 — 눈동자 색 입히기는 아직 안 함)
"""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
R = sys.argv[1] if len(sys.argv) > 1 else 'C:/Work/Troemerei/troemerei-private/player/custom/female'
F8 = np.array(Image.open(R + '/eyes/face_8.png').convert('RGBA')).astype(float) / 255
band = np.zeros((1024, 1024), bool); band[172:262, 395:630] = True    # 눈 높이 띠(눈썹은 y148~162라 밖)
out = R + '/parts3'; os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(R + '/eyes/face_8_*.png')):
    n = os.path.basename(f)[len('face_8_'):-4]
    X = np.array(Image.open(f).convert('RGBA')).astype(float) / 255
    d = np.abs(X[:, :, :3] - F8[:, :, :3]).max(2) > 0.08
    m = band & d
    lab, k = ndi.label(ndi.binary_closing(m, iterations=3)); sz = ndi.sum(m, lab, range(1, k + 1))
    m = np.isin(lab, 1 + np.nonzero(sz > 200)[0])                            # 큰 덩어리(두 눈)만
    m = ndi.binary_fill_holes(ndi.binary_dilation(m, iterations=6)) & band
    a = np.clip(ndi.gaussian_filter(m.astype(float), 2) * 1.5, 0, 1) * band
    L = np.dstack([X[:, :, :3], a])
    Image.fromarray((L * 255).round().astype(np.uint8)).save(out + '/eye_' + n + '.png')
    print('%-7s 덮개 칸 %d' % (n, int((a > 0.5).sum())))
