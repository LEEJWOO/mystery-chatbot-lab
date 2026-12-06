"""주인공 맞춤 보행 도트 2판(12-06 Codex 납품 — 네 방향, 앞머리 bob/swept × 뒷머리 short/long) → 게임용 모음판 + 주소표 'customPx'(v 2).

  python3 -I tools/avatar_custom/pack_custom_px2.py <그림 브랜치 assets/pub 폴더> [납품 폴더]
    납품 폴더 기본: 비공개 저장소 player/custom/female/walk_modular (브랜치 gpt/female-player-walk 6d10ae4)
    쓰는 파일: HEAD·OUTFIT·F_bob·F_swept·B_short_rear·B_short_sides·B_long_rear·B_long_sides 의 -432x54.png (칸 36×54 × 12칸)

납품 규칙(CLAUDE_HANDOFF.txt):
- 겹치는 순서: 아래·왼쪽·오른쪽 = 뒷머리(뒤) → 얼굴 → 의상 → 뒷머리(옆) → 앞머리 / 위 = 얼굴 → 의상 → 뒷머리(뒤) → 뒷머리(옆) → 앞머리. (화면 trCustomPx가 v 2면 이 순서)
- 머리 흔들림·얼굴 오르내림은 그림에 들어 있다 → 1판의 「목 아래 숨김」을 쓰지 않는다(neck 없음).
- 머리색: 8단계 명암(가장 어두운 윤곽선 ~ 가장 밝은 빛)을 밝기 순서 그대로 NPC 머리 색 곡선(recolor.py와 같은 곡선)의 같은 자리로 옮긴다.
  1판처럼 층마다 화소 순위로 옮기면 같은 분홍이 앞머리·뒷머리에서 다른 색이 되므로, 2판은 8색 표를 하나 만들어 모든 층에 똑같이 쓴다.
  윤곽선(가장 어두운 색)은 NPC처럼 거의 검게. 분홍은 원본 그대로. 얼굴(피부·눈)·의상은 바꾸지 않는다.
- 의상: OUTFIT(O01) + 납품된 낱벌(outfits/O02 후드티 08b2209·O03 니트+플레어 스커트 fb9c8e2·O05 블라우스+플리츠 스커트 b316e4f·O06 카디건+흰 티+청 반바지 3453f72·O07 집업+흰 티+운동복 바지 2f15897 — 12-06, 머리색 변환 안 함). 아직 없는 의상은 O01로 대신(임시). 눈동자 색은 Codex 눈 표시 층 EYE_MASK(d0d0add)의 칸만 칠한다(얼굴의 눈·입·볼이 같은 색 계열이라 색으로 고르지 않음).
- 초상 부품 → 도트 모양 대응(12-06 사용자 문2 ㄱ, 임시): 아래 FMAP·BMAP.
"""
import hashlib, io, json, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import recolor as Rc   # noqa: E402

PUB = sys.argv[1]
D = sys.argv[2] if len(sys.argv) > 2 else 'C:/Work/Troemerei/troemerei-private/player/custom/female/walk_modular'
TABLE = os.path.join(HERE, '..', '..', 'src', 'assets.web.json')
HAIR = ['black', 'brown', 'blonde', 'grey', 'pink', 'purple']   # 머리색 번호 순서(pack_custom2.py·pack_custom_px.py와 같음)
# 초상 앞머리 5종(12-06 사용자 확정, 체크인 순서 F06·F04·F05·F10·F08) → 도트 A 'b' 갈라지는 · B 's' 옆으로 흐르는 · D 'd' 한쪽 눈 가림 · E 'e' 가르마+바보털 · F 'f' 웨이브.
#  D·E·F = Codex d0d0add(납품 폴더 fronts/def/F_one_eye·F_ahoge·F_wavy). 폴더가 없으면 그 칸은 A로.
FMAP = ['b', 's', 'd', 'e', 'f']
EXTRA_FRONT = {'d': 'F_one_eye', 'e': 'F_ahoge', 'f': 'F_wavy'}
# 눈동자 색(12-06 사용자 ㄱ): Codex 눈 표시 층 EYE_MASK(자홍 #FF00FF = 어두운 눈동자, 청록 #00FFFF = 밝은 눈동자)의 칸만 얼굴(HEAD)에서 칠한다.
#  색은 체크인 눈동자 7가지(AV.ec 순서: 갈·흑·청·녹·회·적·금), 칠하는 법은 1판과 같다(어두운 칸 = 색 × 0.62, 밝은 칸 = 색 × 0.75 + 0.25). 표시 층 원색은 화면에 쓰지 않는다.
EC = ['#6b4630', '#2a2230', '#4a78c8', '#3f9a6a', '#8a96a6', '#b04a4a', '#d0a040']
# (옛) 초상 뒷머리(체크인 0 = 짧게(없음), 1~8 = B01·B03·B04·B05·B06·B07·B08·B09) → 's' 짧은 / 'l' 긴 / 'p' 포니테일. 어깨 아래로 내려오면 긴. 임시(12-06).
#  'p' 포니테일(12-06 Codex 66b75d9, 납품 폴더 hair/ponytail/): 사용자 「초상과 정확히 같지 않아도 일반적인 포니테일이면 된다, 바뀔 수 있다」 — B01 대응은 교체 가능한 제안.
#  옆(sides)은 짧은 것과 같은 그림, 새 부분은 뒤(rear)의 묶음·꼬리. 납품 폴더에 없으면 B01은 짧은 머리로.
#  't' 양갈래(12-06 Codex 53dc723, hair/twintails/) → B03, 'w' 낮은 양갈래(12-06 Codex 24a6762, hair/low_twintails/) → B04. 모두 교체 가능한 제안.
# 12-06 사용자: 체크인 뒷머리 = 0 짧게·1 B01 포니테일·2 B03 양갈래·3 B04 낮은 양갈래·4 B05 긴 생머리(5종). 만두머리 B07(확정)은 도트가 오면 'm'으로 끝에 더한다.
BMAP = ['s', 'p', 't', 'w', 'l']
# 뒷머리 키 → (납품 폴더 hair/<폴더>/<접두>_rear·_sides, 그 폴더가 없을 때 대신 쓸 키)
EXTRA_BACK = {'p': ('ponytail', 'B_ponytail', 's'), 't': ('twintails', 'B_twintails', 'l'), 'w': ('low_twintails', 'B_low_twintails', 's')}


def load(n):
    im = Image.open(os.path.join(D, n + '-432x54.png')).convert('RGBA'); assert im.size == (432, 54), (n, im.size)
    return np.array(im)


def hair_palette(layers):
    """머리 층들에 쓰인 색(8개)을 밝기 순서로."""
    cs = np.unique(np.concatenate([L[L[:, :, 3] > 0][:, :3] for L in layers]), axis=0)
    return cs[np.argsort(Rc.lum(cs.astype(float) / 255))]


def color_table(pal, target):
    """밝기 순서 k(0 = 윤곽선 … n-1 = 빛) → 그 머리색. 곡선 자리는 원본 분홍의 밝기 순위를 그대로(간격 유지)."""
    if target == 'pink': return pal.copy()
    # NPC 초상 머리 곡선은 중간이 평평해(큰 그림은 중간 톤이 대부분) 곡선 자리로 옮기면 8단계 중 5~6단계가 한 색으로 뭉친다(12-06 실측).
    # 그래서 곡선에서는 기본색(가운데)·빛(맨 위)만 쓰고, 명암은 분홍 원본의 밝기 비율을 그대로 옮긴다:
    #   기준 단계(분홍에서 가장 많이 쓰인 중간 톤 #d3999c = 6번째)보다 어두우면 기본색 × 밝기 비율, 밝으면 기본색 → 빛으로 비율만큼.
    cv = Rc.curve(Rc.npc_hair(*Rc.REF[target])); base, hl = cv[len(cv) // 2], cv[-1]
    y = Rc.lum(pal.astype(float) / 255); m = 5; r = y / y[m]
    rgb = np.array([base * rk if rk <= 1 else base + (hl - base) * (rk - 1) / max(1e-6, r[-1] - 1) for rk in r])
    d = np.clip((0.22 - y) / 0.15, 0, 1)[:, None]                                      # 가장 어두운 선은 검게(recolor.py와 같은 규칙)
    rgb = rgb * (1 - d) + np.array([.07, .06, .08]) * d
    out = (np.clip(rgb, 0, 1) * 255).round().astype(int)
    for k in range(1, len(out)):                                                        # 8단계가 서로 겹치지 않게(밝기 순서 유지)
        if (out[k] == out[k - 1]).all(): out[k] = np.minimum(out[k] + 3, 255)
    return out


def remap(L, pal, tab):
    X = L.copy(); m = L[:, :, 3] > 0
    for src, dst in zip(pal, tab):
        hit = m & (L[:, :, :3] == src).all(2); X[:, :, :3][hit] = dst
    return X


rows, keys = [], {}
def add(k, A): keys[k] = len(rows); rows.append(A.astype(np.uint8))

HEAD, OUT = load('HEAD'), load('OUTFIT')
add('head', HEAD); add('outfit', OUT)
_em = os.path.join(D, 'EYE_MASK-432x54.png')
if os.path.exists(_em):   # 눈동자 색마다 얼굴 줄 head_e<번호>
    M = np.array(Image.open(_em).convert('RGBA')).astype(int); dk = (M[:, :, :3] == [255, 0, 255]).all(2) & (M[:, :, 3] > 0); lt = (M[:, :, :3] == [0, 255, 255]).all(2) & (M[:, :, 3] > 0)
    assert ((dk | lt) & (HEAD[:, :, 3] == 0)).sum() == 0, '눈 표시가 얼굴 밖에 있음'
    for ci, hx in enumerate(EC):
        c = np.array([int(hx[i:i + 2], 16) for i in (1, 3, 5)]) / 255; X = HEAD.copy()
        X[:, :, :3][dk] = (c * 0.62 * 255).round(); X[:, :, :3][lt] = (np.clip(c * 0.75 + 0.25, 0, 1) * 255).round(); add('head_e%d' % ci, X)   # 'outfit' = O01(셔츠+슬랙스), 아직 없는 의상의 대신
# 의상 낱벌(12-06~): 납품 폴더 outfits/<번호>/OUTFIT_<번호>-432x54.png → 줄 'o<체크인 의상 칸>'. 초상 의상 순서 O01·O02·O03·O05·O06·O07.
OF = ['O01', 'O02', 'O03', 'O05', 'O06', 'O07']
for i, o in enumerate(OF[1:], 1):
    p = os.path.join(D, 'outfits', o, 'OUTFIT_%s-432x54.png' % o)
    if os.path.exists(p):
        im = Image.open(p).convert('RGBA'); assert im.size == (432, 54), (p, im.size); add('o%d' % i, np.array(im))
H = {'fb': load('F_bob'), 'fs': load('F_swept'), 'rs': load('B_short_rear'), 'ss': load('B_short_sides'), 'rl': load('B_long_rear'), 'sl': load('B_long_sides')}
for k, nm in EXTRA_FRONT.items():   # 추가 앞머리
    if os.path.exists(os.path.join(D, 'fronts', 'def', nm + '-432x54.png')): H['f' + k] = load('fronts/def/' + nm)
    else: FMAP = [f if f != k else 'b' for f in FMAP]
for k, (fd, pre, fb) in EXTRA_BACK.items():   # 추가 뒷머리(뒤·옆 함께). 폴더가 없으면 그 칸은 대신 쓸 키로
    if os.path.exists(os.path.join(D, 'hair', fd, pre + '_rear-432x54.png')):
        H['r' + k], H['s' + k] = load('hair/%s/%s_rear' % (fd, pre)), load('hair/%s/%s_sides' % (fd, pre))
    else: BMAP = [b if b != k else fb for b in BMAP]
pal = hair_palette(list(H.values())); assert len(pal) == 8, ('머리 색이 8개가 아님', len(pal))
tables = {}
for ci, c in enumerate(HAIR):
    tab = color_table(pal, c); tables[c] = ['#%02x%02x%02x' % tuple(x) for x in tab]
    for k, L in H.items(): add('%s_%d' % (k, ci), remap(L, pal, tab))
sheet = np.concatenate(rows, 0)
buf = io.BytesIO(); Image.fromarray(sheet).save(buf, 'WEBP', lossless=True); data = buf.getvalue()
name = hashlib.sha1(data).hexdigest()[:12] + '.webp'; open(os.path.join(PUB, name), 'wb').write(data)
A = json.load(open(TABLE, encoding='utf-8'))
A['customPx'] = {'v': 2, 'src': name, 'w': 432, 'h': sheet.shape[0], 'cw': 36, 'ch': 54, 'rows': keys,
                 'dirs': {'down': 0, 'left': 3, 'right': 6, 'up': 9}, 'seq': [0, 1, 2, 1], 'idle': 1, 'fmap': FMAP, 'bmap': BMAP,
                 'note': '12-06 Codex 보행 도트 2판(비공개 gpt/female-player-walk 6d10ae4·08b2209·fb9c8e2·b316e4f·3453f72·2f15897·66b75d9·53dc723·24a6762·d0d0add) — 앞머리 5종 bob/swept/one_eye/ahoge/wavy·뒷머리 short/long/ponytail/twintails/low_twintails(뒤·옆 두 층), 의상 6종 O01·O02·O03·O05·O06·O07, 눈동자 색 7가지(EYE_MASK), 뒷머리 초상 대응은 임시'}
open(TABLE, 'w', encoding='utf-8', newline='\n').write(json.dumps(A, ensure_ascii=False, indent=1) + '\n')
print('보행 도트 2판 모음판', name, sheet.shape, len(data) // 1024, 'KB · 줄', len(rows))
print('머리 8단계(분홍 원본):', ['#%02x%02x%02x' % tuple(x) for x in pal])
for c, t in tables.items(): print(' ', c, t)
