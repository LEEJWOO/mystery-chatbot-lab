"""표정 모음판: 인물별 표정 조각(같은 크기)을 그림 한 장에 격자로 모은다 → 요청 수가 인물당 1번.

사용: python3 -I tools/expr_atlas.py <공개 출력 폴더> <비공개 저장소>/characters
- 원본 PNG 조각(비공개 저장소 characters/<id>/poses/default/faces/NN-표정.png)이 있으면 그것으로, 없으면 공개 webp 조각으로 만든다.
  (옛 구조 <폴더>/<한글 이름>/NN-표정.png 도 읽는다.)
- 칸 사이에 투명 여백 PAD를 두어 손실 압축의 번짐이 옆 칸으로 넘어가지 않게 한다.
- assets.web.json: poses.default.atlas = {src, cols, w, h, tw, th, pad}, 각 표정에 i(칸 번호). 낱장 src는 대체용으로 남긴다.
"""
import glob, hashlib, io, json, math, os, re, sys
from PIL import Image

PUB, SRCS = sys.argv[1], sys.argv[2:]
HERE = os.path.dirname(os.path.abspath(__file__))
TABLE = os.path.join(HERE, '..', 'src', 'assets.web.json')
NAMES = {'suzune': '스즈네', 'mei': '메이벨', 'ruoxi': '루오시', 'seoha': '윤서하', 'clara': '클라라', 'odile': '오딜',
         'varun': '바룬', 'justin': '저스틴', 'freddie': '프레디', 'killian': '킬리언', 'karim': '카림'}
NAME = {'눈감음': '눈 감음', '수줍은미소': '수줍은 미소', '눈물참기': '눈물 참기'}
COLS, PAD = 5, 4

def png_for(cid, face):
    for root in SRCS:
        for f in glob.glob(os.path.join(root, cid, 'poses', 'default', 'faces', '*.png')) + glob.glob(os.path.join(root, NAMES[cid], '*.png')):
            m = re.match(r'\d+-(.+)\.png$', os.path.basename(f))
            if m and NAME.get(m.group(1), m.group(1)) == face: return Image.open(f).convert('RGBA')
    return None

t = json.load(open(TABLE, encoding='utf-8'))
for cid, c in t['chars'].items():
    P = (c.get('poses') or {}).get('default') or {}
    F = P.get('faces') or {}
    if not F: continue
    keys = list(F); tw, th = F[keys[0]]['w'], F[keys[0]]['h']
    assert all(F[k]['w'] == tw and F[k]['h'] == th for k in keys), cid
    cols = min(COLS, len(keys)); rows = math.ceil(len(keys) / cols)
    W, H = cols * (tw + PAD) - PAD, rows * (th + PAD) - PAD
    A = Image.new('RGBA', (W, H), (0, 0, 0, 0)); src_n = 0
    for i, k in enumerate(keys):
        im = png_for(cid, k)
        if im is None:
            # 낱장 webp는 pub_layout.py가 정리하며 지운다 → 원본 조각 PNG(비공개 저장소)가 있어야 한다
            if 'src' not in F[k]: sys.exit('%s %s: 원본 조각 PNG가 없다 — <비공개>/characters/%s/poses/default/faces/ 확인' % (cid, k, cid))
            im = Image.open(os.path.join(PUB, F[k]['src'])).convert('RGBA')
        else: src_n += 1
        assert im.size == (tw, th), (cid, k, im.size)
        A.paste(im, ((i % cols) * (tw + PAD), (i // cols) * (th + PAD))); F[k]['i'] = i
    b = io.BytesIO(); A.save(b, 'WEBP', quality=90, method=6); d = b.getvalue()
    n = hashlib.sha1(d).hexdigest()[:12] + '.webp'; open(os.path.join(PUB, n), 'wb').write(d)
    P['atlas'] = {'src': n, 'cols': cols, 'w': W, 'h': H, 'tw': tw, 'th': th, 'pad': PAD}
    print('%s: %d칸 %dx%d → %s %dKB (원본 PNG %d개)' % (cid, len(keys), W, H, n, len(d) // 1024, src_n))
json.dump(t, open(TABLE, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
