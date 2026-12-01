"""글자 지도 + 테마 → 맵 그림 한 장(게임 칸 36px). 타일셋 원본은 저장소에 두지 않는다(TILESET_DIR).

사용: TILESET_DIR=<비공개 저장소>/tilesets/parts python3 tools/bake_textmap.py [장=ch1] [출력.png] [층별 미리보기 폴더]
- 칸 판정은 글자 지도 그대로. 그림은 판정을 바꾸지 않는다(막힌 칸은 막혀 보이게, 걷는 칸은 걷는 칸답게).
- 자동 타일은 가장자리 없이 '속' 조각만 쓴다(대략 지도용). 바꿀 그림은 maps/<장>/theme.txt만 고치면 된다.
"""
import os, sys, math
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import textmap

T, CELL = 48, 36
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CH = sys.argv[1] if len(sys.argv) > 1 else 'ch1'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/map_%s.png' % CH
PREV = sys.argv[3] if len(sys.argv) > 3 else None
SRC = os.environ.get('TILESET_DIR', '/home/claude/local_assets/tilesets_src/x')
MAP, META = textmap.build(os.path.join(ROOT, 'maps', CH))
W, H, ROWS, TER = MAP['width'], MAP['height'], MAP['rows'], MAP['terrain']

_sheets = {}
def sheet(n):
    if n not in _sheets: _sheets[n] = Image.open(os.path.join(SRC, n + '.png')).convert('RGBA')
    return _sheets[n]
def piece(tok):
    k = tok[0]
    if k == 'color': return Image.new('RGBA', (T, T), tok[1])
    S, x, y = sheet(tok[1]), int(tok[2]), int(tok[3])
    if k == 'in': return S.crop((x * T + 24, y * T + 72, x * T + 72, y * T + 120))
    if k == 'a3': return S.crop((x * T + 24, y * T + 24, x * T + 72, y * T + 72))
    if k == 'face':
        t = Image.new('RGBA', (T, T)); t.paste(S.crop((x * T + 24, y * T, x * T + 72, y * T + 24)), (0, 0)); t.paste(S.crop((x * T + 24, y * T + 72, x * T + 72, y * T + 96)), (0, 24)); return t
    if k == 'px': return S.crop((x, y, x + int(tok[4]), y + int(tok[5])))   # px 시트 x y w h — 픽셀 단위(칸에 안 맞는 창문 등)
    if k == 'tile':
        w, h = (int(tok[4]), int(tok[5])) if len(tok) > 5 else (1, 1)
        return S.crop((x * T, y * T, (x + w) * T, (y + h) * T))
    raise ValueError(tok)
def autotile(name, bx, by, same):
    """RPG Maker A1·A2 자동 타일 한 칸. same(dx,dy) = 이웃이 같은 종류인가. 반 칸(24px) 넷을 골라 붙인다."""
    S, X, Y, h = sheet(name), bx * T, by * T, 24
    q = lambda cx, cy: S.crop((X + cx * h, Y + cy * h, X + cx * h + h, Y + cy * h + h))
    out = Image.new('RGBA', (T, T))
    for qx, qy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        sx, sy = (1 if qx else -1), (1 if qy else -1)
        hh, vv, dd = same(sx, 0), same(0, sy), same(sx, sy)
        if hh and vv: src = ({(0, 0): (2, 4), (1, 0): (1, 4), (0, 1): (2, 3), (1, 1): (1, 3)} if dd else {(0, 0): (2, 0), (1, 0): (3, 0), (0, 1): (2, 1), (1, 1): (3, 1)})[(qx, qy)]
        elif vv: src = {(0, 0): (0, 4), (1, 0): (3, 4), (0, 1): (0, 3), (1, 1): (3, 3)}[(qx, qy)]
        elif hh: src = {(0, 0): (2, 2), (1, 0): (1, 2), (0, 1): (2, 5), (1, 1): (1, 5)}[(qx, qy)]
        else: src = {(0, 0): (0, 2), (1, 0): (3, 2), (0, 1): (0, 5), (1, 1): (3, 5)}[(qx, qy)]
        out.alpha_composite(q(*src), (qx * h, qy * h))
    return out
def spec(s):
    s = s.strip()
    if s in ('none', ''): return None
    if s.startswith('draw '): return {'draw': s.split()[1]}
    if s.startswith('auto '): t = s.split(); return {'auto': (t[1], int(t[2]), int(t[3])), 'under': ' '.join(t[4:]) == 'under'}
    if s.startswith('cliff '): t = s.split(); return {'cliff': (t[1], int(t[2]), int(t[3]))}   # A4 벼랑: 윗면 자동 타일 + 아래가 낮으면 바위 면
    opts = {}
    parts = []
    for seg in s.split('+'):
        toks = seg.split()
        keep = []
        for t in toks:
            if t in ('fit', 'repeat', 'span'): opts[t] = True
            elif t.startswith('up='): opts['up'] = int(t[3:])
            elif t.startswith('grow='): opts['grow'] = int(t[5:])   # 12-02: 가운데 한 줄을 N번 더 끼워 길게(벽면 3줄이 된 뒤 계단이 천장까지 닿게)
            else: keep.append(t)
        parts.append(piece(keep))
    im = parts[0].copy()
    for p in parts[1:]:
        if p.size == im.size: im.alpha_composite(p)
        else: im.alpha_composite(p, (0, im.height - p.height))
    for _ in range(opts.get('grow', 0)):
        m_ = (im.height // T // 2) * T; g_ = Image.new('RGBA', (im.width, im.height + T))
        g_.paste(im.crop((0, 0, im.width, m_ + T)), (0, 0)); g_.paste(im.crop((0, m_, im.width, im.height)), (0, m_ + T)); im = g_
    return {'im': im, **opts}

TH = {'floor': {}, 'terrain': {}, 'wall': {}, 'object': {}, 'link': {}, 'guard': {}, 'overlay': {}, 'misc': {}, 'rug': {}, 'wallart': {}, 'ground': {}, 'patch': {}, 'dots': {}, 'walltop': {}, 'wallin': {}}
for line in open(os.path.join(ROOT, 'maps', CH, 'theme.txt'), encoding='utf-8'):
    line = line.strip()
    if not line or line.startswith('#') or '=' not in line: continue
    kind, _, rest = line.partition(' ')
    if rest.startswith('= = '): name, right = '=', rest[4:]        # terrain = = …(건물)
    elif rest.startswith('= '): name, right = '', rest[2:]        # building_face = …
    else: i = rest.find(' = ', 1); name, right = rest[:i], rest[i + 3:]
    v = spec(right)
    if kind in ('wall', 'building_upper', 'building_lower') and v and right.strip().startswith('face '):   # 벽면 2줄(12-01): A4 벽 블록(2×2칸)의 위 절반·아래 절반을 따로
        t_ = right.split(); S_ = sheet(t_[1]); bx_, by_ = int(t_[2]), int(t_[3])
        v['up'] = S_.crop((bx_ * T + 24, by_ * T, bx_ * T + 72, by_ * T + 48)); v['lo'] = S_.crop((bx_ * T + 24, by_ * T + 48, bx_ * T + 72, by_ * T + 96)); v['mid'] = S_.crop((bx_ * T + 24, by_ * T + 24, bx_ * T + 72, by_ * T + 72))
    if kind == 'rug':
        t = name.split(); TH['rug'][' '.join(t[:-4])] = TH['rug'].get(' '.join(t[:-4]), []) + [(tuple(int(q) for q in t[-4:]), v)]
    elif kind in ('patch', 'dots'):     # patch 방이름 밀도 크기 씨앗 = auto … / dots 방이름 밀도 씨앗 = tile …
        t = name.split(); n = 3 if kind == 'patch' else 2; TH[kind].setdefault(' '.join(t[:-n]), []).append((tuple(float(q) for q in t[-n:]), v))
    elif kind in ('wallart', 'wallin'):   # wallart 방이름 간격 = 조각 (바깥벽 — 창문), wallin = 안쪽 벽(복도 쪽 — 그림). wallin이 없으면 wallart를 안쪽 벽에도
        t = name.split(); TH[kind][' '.join(t[:-1])] = (int(t[-1]), v)
    elif kind in TH and name: TH[kind][name.strip()] = v
    else: TH['misc'][kind] = v

areas = MAP['areas']
def area_at(x, y):
    for a in areas:
        if a['x0'] <= x <= a['x1'] and a['y0'] <= y <= a['y1']: return a
def near_area(x, y):
    a = area_at(x, y)
    if a: return a
    for d in range(1, 5):
        for dx, dy in ((0, d), (0, -d), (d, 0), (-d, 0)):
            a = area_at(x + dx, y + dy)
            if a: return a
def level_at(y):
    for L in MAP['levels']:
        if L['y0'] <= y <= L['y1']: return L['name']
def floor_im(a):
    if not a: return TH['floor'].get('*')
    n = a['name']
    for key in (n, n.rstrip('0123456789 ')):
        if key in TH['floor']: return TH['floor'][key]
    return TH['floor'].get('*')

def hrand(x, y, seed=0):
    h = (x * 374761393 + y * 668265263 + int(seed) * 2246822519) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffffff) / 0x1000000
def noise(x, y, seed=0, sc=3.0):
    """부드러운 값 잡음(0~1) — 덩어리 무늬용. sc = 덩어리 크기(칸)."""
    fx, fy = x / sc, y / sc; ix, iy = math.floor(fx), math.floor(fy); tx, ty = fx - ix, fy - iy
    sm = lambda t: t * t * (3 - 2 * t); tx, ty = sm(tx), sm(ty)
    a, b, c, d = hrand(ix, iy, seed), hrand(ix + 1, iy, seed), hrand(ix, iy + 1, seed), hrand(ix + 1, iy + 1, seed)
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty
ROCKY = {'바위 해안', '갯바위', '전망 바위', '이끼 비탈'}   # 이 방에 붙은 바다 칸에는 바위를 띄엄띄엄 놓는다
walk = lambda x, y: 0 <= x < W and 0 <= y < H and ROWS[y][x] != '#'
img = Image.new('RGBA', (W * T, H * T), (12, 10, 18, 255))
def put(im, x, y): img.alpha_composite(im, (int(round(x * T)), int(round(y * T))))
secret = {(q['x'], q['y']) for q in MAP['secrets']}
inlevel = lambda y: level_at(y) is not None

# 1) 바닥(걷는 칸 + 가구 밑). 층 바탕(ground)을 먼저 깔고, auto 바닥은 다른 바닥과 만나는 곳에 가장자리를 그린다.
land = lambda x, y: 0 <= x < W and 0 <= y < H and inlevel(y) and (walk(x, y) or TER[y][x] in '*^')
FK = [[None] * W for _ in range(H)]
for y in range(H):
    for x in range(W):
        if land(x, y): FK[y][x] = id(floor_im(near_area(x, y)))
def floor_at(f, x, y):
    if not f: return
    if 'auto' in f:
        k = FK[y][x]; put(autotile(*f['auto'], lambda dx, dy: not land(x + dx, y + dy) or FK[y + dy][x + dx] in (k, None)), x, y)
    else: put(f['im'], x, y)
def floor_full(f, x, y):      # 가장자리 없는 속(바다·벼랑 밑에 깔 때)
    if not f: return
    if 'auto' in f: put(autotile(*f['auto'], lambda dx, dy: True), x, y)
    else: put(f['im'], x, y)
for y in range(H):
    if not inlevel(y): continue
    gb = TH['ground'].get(level_at(y))
    for x in range(W):
        if land(x, y):
            if gb: floor_full(gb, x, y)
            floor_at(floor_im(near_area(x, y)), x, y)
# 1a) 덩어리 무늬(patch): 잡음으로 고른 칸에 자동 타일 — 같은 그림이 칸마다 되풀이되지 않게
taken = set()
for l in MAP['landmarks']: taken |= {tuple(c) for c in (l['hit'] or [])} | {(l['x'], l['y'])}
for pp in META['props']: taken |= {tuple(c) for c in pp['cells']}
for L_ in MAP['links']: taken |= {tuple(L_['a']), tuple(L_['b'])}
for a in areas:
    key = a['name'] if a['name'] in TH['patch'] else a['name'].rstrip('0123456789 ')
    for k, ((dens, sc, seed), v) in enumerate(TH['patch'].get(key, [])):
        if not v or 'auto' not in v: continue
        inp = lambda xx, yy: a['x0'] <= xx <= a['x1'] and a['y0'] <= yy <= a['y1'] and land(xx, yy) and noise(xx, yy, seed, sc) > 1 - dens
        for yy in range(a['y0'], a['y1'] + 1):
            for xx in range(a['x0'], a['x1'] + 1):
                if inp(xx, yy): put(autotile(*v['auto'], lambda dx, dy, xx=xx, yy=yy: inp(xx + dx, yy + dy)), xx, yy)
# 1c) 흩뿌림(dots): 걷는 칸에 작은 풀·꽃·자갈(막는 것처럼 보이는 건 쓰지 않는다)
for a in areas:
    key = a['name'] if a['name'] in TH['dots'] else a['name'].rstrip('0123456789 ')
    for (dens, seed), v in TH['dots'].get(key, []):
        if not v or 'im' not in v: continue
        got = set()
        for yy in range(a['y0'], a['y1'] + 1):
            for xx in range(a['x0'], a['x1'] + 1):
                if not walk(xx, yy) or (xx, yy) in taken or hrand(xx, yy, seed) >= dens or {(xx - 1, yy), (xx, yy - 1), (xx - 1, yy - 1), (xx + 1, yy - 1)} & got: continue
                got.add((xx, yy)); put(v['im'], xx, yy)
# 1b) 깔개(방 사각형 기준 위치·크기, 자동 타일 가장자리)
for a in areas:
    for (dx, dy, rw, rh), v in TH['rug'].get(a['name'], []):
        if not v or ('auto' not in v and 'im' not in v): continue
        X0, Y0 = a['x0'] + dx, a['y0'] + dy
        if 'im' in v:                 # 'in'·'tile' 조각: 가장자리 없이 걷는 칸마다(맵 2차 썰물 입구)
            for yy in range(Y0, Y0 + rh):
                for xx in range(X0, X0 + rw):
                    if 0 <= xx < W and 0 <= yy < H and walk(xx, yy): put(v['im'], xx, yy)
            continue
        inside = lambda xx, yy: X0 <= xx < X0 + rw and Y0 <= yy < Y0 + rh
        for yy in range(Y0, Y0 + rh):
            for xx in range(X0, X0 + rw):
                if 0 <= xx < W and 0 <= yy < H and (walk(xx, yy) or TER[yy][xx] == '*'):
                    put(autotile(*v['auto'], lambda ddx, ddy, xx=xx, yy=yy: inside(xx + ddx, yy + ddy)), xx, yy)
# 2) 지형·벽
for y in range(H):
    if not inlevel(y): continue
    lv = level_at(y)
    for x in range(W):
        t = TER[y][x]
        if t in '~%|=' or t == '^':
            v = TH['terrain'].get(t)
            if v and 'cliff' in v:
                nm_, bx, by = v['cliff']; floor_full(floor_im(near_area(x, y)), x, y)
                cl = lambda yy: 0 <= yy < H and TER[yy][x] in '^|' and inlevel(yy)
                low = y + 1 < H and not cl(y + 1) and inlevel(y + 1)
                S_ = sheet(nm_); FX, FY = bx * T + 24, (by + 3) * T
                if cl(y + 1) and not cl(y + 2) and y + 2 < H and inlevel(y + 2): put(S_.crop((FX, FY, FX + 48, FY + 48)), x, y)   # 12-02: 벽면 위 절반
                elif low and cl(y - 1): put(S_.crop((FX, FY + 48, FX + 48, FY + 96)), x, y)                                    # 벽면 아래 절반(물·낮은 땅에 닿음)
                elif low: put(piece(['face', nm_, bx, by + 3]), x, y)
                else: put(autotile(nm_, bx, by, lambda dx, dy, x=x, y=y: not (0 <= x + dx < W and 0 <= y + dy < H) or TER[y + dy][x + dx] in '^|'), x, y)
            elif v and 'auto' in v:
                if t == '~':          # 바다 가장자리 밑에는 이웃 땅의 바닥을 깐다
                    floor_full(floor_im(near_area(x, y)), x, y)
                same = lambda dx, dy, t=t, x=x, y=y: not (0 <= x + dx < W and 0 <= y + dy < H) or TER[y + dy][x + dx] == t or not inlevel(y + dy)
                put(autotile(*v['auto'], same), x, y)
            elif v: put(v['im'], x, y)
            if t == '~' and TH['misc'].get('sea_rocks') and any(0 <= x + dx < W and 0 <= y + dy < H and (TER[y + dy][x + dx] in '^|' or (area_at(x + dx, y + dy) or {}).get('name') in ROCKY) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) and (x * 7 + y * 3) % 3 == 0:
                put(TH['misc']['sea_rocks']['im'], x, y)
            if t == '=' and TH['misc'].get('building_upper'):
                d = 0
                while y + d + 1 < H and TER[y + d + 1][x] == '=': d += 1          # 건물 아랫줄에서 몇 줄 위인가
                x0b = x
                while x0b - 1 >= 0 and TER[y][x0b - 1] == '=': x0b -= 1
                k = x - x0b
                part = lambda dd: 'up' if dd == 2 else ('lo' if dd == 0 else 'mid')
                if d == 6: put(Image.new('RGBA', (T, T // 3), (0, 0, 0, 90)), x, y + 2 / 3)   # 처마 그림자
                if 3 <= d <= 5:
                    put(TH['misc']['building_upper'][part(d - 3)], x, y)
                    w_ = TH['misc'].get('building_window')
                    if d == 4 and k % 3 == 1 and w_: put(w_['im'], x + (1 - w_['im'].width / T) / 2, y + (1 - w_['im'].height / T) / 2)
                elif d <= 2:
                    put(TH['misc']['building_lower'][part(d)], x, y)
                    w_ = TH['misc'].get('building_window_lo')
                    door = [L_['a'][0] for L_ in MAP['links'] if L_['name'] == '정문']
                    if d == 1 and k % 3 == 1 and w_ and all(abs(x - dx_) > 2 for dx_ in door): put(w_['im'], x + (1 - w_['im'].width / T) / 2, y + (1 - w_['im'].height / T) / 2)
            elif t == '=' and not (y + 1 < H and TER[y + 1][x] == '='):
                put(TH['misc']['building_face']['im'], x, y)
        elif t == '#' or (x, y) in secret:
            # 가로벽(12-01): 바닥 바로 위 = 벽면 아래 절반, 그 위 = 벽면 위 절반, 나머지 = 천장(검은 심지·윗면). 벽면 2줄이라 창문·높이가 보인다.
            flo = lambda xx, yy: 0 <= yy < H and (walk(xx, yy) or TER[yy][xx] == '*') and level_at(yy) == lv
            iswall = lambda xx, yy: 0 <= yy < H and (TER[yy][xx] == '#' or (xx, yy) in secret)
            wspec = lambda yy: (lambda rb: TH['wall'].get(rb) or TH['wall'].get(lv) or TH['wall']['*'])((near_area(x, yy) or {}).get('name'))
            below = flo(x, y + 1)
            mid3 = not below and iswall(x, y + 1) and flo(x, y + 2) and iswall(x, y - 1) and iswall(x, y - 2) and level_at(y - 2) == lv and 'mid' in wspec(y + 2)   # 벽 4줄 이상일 때만 가운데
            upper2 = not below and not mid3 and iswall(x, y + 1) and flo(x, y + 2) and 'up' in wspec(y + 2)          # 벽 3줄(옥상 난간 등): 아래·위 절반
            upper = not below and not mid3 and not upper2 and iswall(x, y + 1) and iswall(x, y + 2) and flo(x, y + 3) and 'up' in wspec(y + 3)
            if below: v_ = wspec(y + 1); put(v_.get('lo', v_['im']), x, y)
            elif mid3: put(wspec(y + 2)['mid'], x, y)
            elif upper2: put(wspec(y + 2)['up'], x, y)
            elif upper: put(wspec(y + 3)['up'], x, y)
            else:
                wt = TH['walltop'].get(lv) or TH['misc'].get('wall_top')
                if wt and 'auto' in wt:
                    isface = lambda xx, yy: flo(xx, yy + 1) or (iswall(xx, yy + 1) and flo(xx, yy + 2)) or (iswall(xx, yy + 1) and iswall(xx, yy + 2) and flo(xx, yy + 3))
                    istop = lambda xx, yy: not (0 <= xx < W and 0 <= yy < H) or level_at(yy) != lv or (TER[yy][xx] == '#' and not isface(xx, yy))
                    put(TH['misc']['wall_fill']['im'], x, y) if TH['misc'].get('wall_fill') else None
                    put(autotile(*wt['auto'], lambda dx, dy: istop(x + dx, y + dy)), x, y)
                else: put(wt['im'], x, y)
# 그림자: 벽 바로 오른쪽 바닥의 왼쪽 반(알만툴 자동 그림자처럼)
SH = Image.new('RGBA', (T // 2, T), (0, 0, 0, 70))
for y in range(1, H):
    if not inlevel(y): continue
    for x in range(1, W):
        if (walk(x, y) or TER[y][x] == '*') and TER[y][x - 1] in '#=' and TER[y - 1][x - 1] in '#=' and level_at(y - 1) == level_at(y): put(SH, x, y)
# 벽 장식(창문·액자): 벽 아래 방 기준, 간격마다. 문 옆 칸은 건너뜀
for y in range(H):
    if not inlevel(y): continue
    for x in range(W):
        if not (TER[y][x] == '#' and y + 1 < H and (walk(x, y + 1) or TER[y + 1][x] == '*') and level_at(y + 1) == level_at(y)): continue   # 바로 아래가 가구 칸이어도 벽면엔 건다
        a = area_at(x, y + 1)
        if not a: continue
        outer = y - 4 < 0 or level_at(y - 4) != level_at(y)      # 벽 4줄(천장 1 + 벽면 3) 위가 층 밖 = 건물 바깥벽
        pick = lambda tb: tb.get(a['name']) or tb.get(a['name'].rstrip('0123456789 '))
        art = pick(TH['wallart']) if outer else (pick(TH['wallin']) or pick(TH['wallart']))
        if not art: continue
        step, v = art
        if (x - a['x0']) % step != step // 2 or any(walk(x + d, y) for d in (-1, 1)) or any(TER[y][x + d] != '#' for d in (-1, 1)): continue
        n_ = 1
        while n_ < 3 and y - n_ >= 0 and TER[y - n_][x] == '#' and level_at(y - n_) == level_at(y) and y - n_ - 1 >= 0 and TER[y - n_ - 1][x] == '#': n_ += 1   # 벽면 줄 수(천장 1줄 남김)
        put(v['im'], x - (v['im'].width / T - 1) / 2, y + 1 - n_ + (n_ - v['im'].height / T) / 2)   # 벽면 가운데에
# 정문: 건물 아랫줄 가운데 문
for L_ in MAP['links']:
    if L_['name'] == '정문':
        for p in (L_['a'], L_['b']):
            if p[1] > 0 and TER[p[1] - 1][p[0]] == '=': put(TH['misc']['building_door']['im'], p[0] + .5 - TH['misc']['building_door']['im'].width / T / 2, p[1] - TH['misc']['building_door']['im'].height / T)   # 문 폭 가운데 맞춤(12-02: 3칸 아치문)
            elif p[1] + 1 < H and TER[p[1] + 1][p[0]] == '#':      # 실내 쪽: 아래 벽에 열린 문 + 발판(나가는 곳이 보이게)
                X0, Y0 = p[0] * T, (p[1] + 1) * T; d_ = ImageDraw.Draw(img)
                floor_full(floor_im(near_area(p[0], p[1])), p[0], p[1] + 1)
                d_.rectangle([X0, Y0, X0 + T - 1, Y0 + T - 1], fill=(250, 236, 200, 90))
                d_.rectangle([X0 - 6, Y0, X0 + 3, Y0 + T - 1], fill=(92, 60, 38, 255)); d_.rectangle([X0 + T - 4, Y0, X0 + T + 5, Y0 + T - 1], fill=(92, 60, 38, 255))
                d_.rectangle([p[0] * T + 5, p[1] * T + 14, p[0] * T + T - 6, p[1] * T + T - 4], fill=(122, 44, 40, 255), outline=(200, 160, 90, 255), width=2)

# 3) 직접 그리는 것
D = ImageDraw.Draw(img)
def draw(kind, x0, y0, x1, y1):
    X0, Y0, X1, Y1 = x0 * T, y0 * T, (x1 + 1) * T, (y1 + 1) * T
    if kind == 'piano':
        PW, PH = X1 - X0, Y1 - Y0
        D.ellipse([X0 + 6, Y0 - 18, X1 - 4, Y0 + PH * .9], fill=(18, 16, 22, 255)); D.rectangle([X0 + 4, Y0 + PH * .45, X1 - 4, Y1 - 14], fill=(18, 16, 22, 255))
        D.ellipse([X0 + 18, Y0 - 6, X1 - 22, Y0 + PH * .6], outline=(70, 64, 86, 255), width=3)
        ky = Y1 - 26; D.rectangle([X0 + 8, ky, X1 - 8, ky + 14], fill=(240, 236, 228, 255))
        for i in range(X0 + 12, X1 - 10, 9): D.rectangle([i, ky, i + 4, ky + 8], fill=(20, 18, 24, 255))
    elif kind == 'diving':
        D.rectangle([X0 + 18, Y0 - 30, X0 + 30, Y1 - 4], fill=(200, 200, 205, 255)); D.rectangle([X0 - 30, Y0 - 34, X0 + 34, Y0 - 24], fill=(240, 240, 240, 255), outline=(90, 90, 100, 255))
        for k in range(4): D.line([X0 + 18, Y0 - 20 + k * 14, X0 + 30, Y0 - 20 + k * 14], fill=(90, 90, 100, 255), width=2)
    elif kind == 'door':
        D.rectangle([X0 + 8, Y0 + 4, X1 - 8, Y1], fill=(70, 46, 32, 255), outline=(30, 20, 14, 255), width=2); D.ellipse([X1 - 18, Y0 + 24, X1 - 12, Y0 + 30], fill=(220, 190, 90, 255))
    elif kind == 'tank':
        D.ellipse([X0 + 4, Y0 - 20, X1 - 4, Y1 - 4], fill=(150, 160, 170, 255), outline=(60, 66, 74, 255), width=3); D.ellipse([X0 + 30, Y0 - 6, X1 - 30, Y1 - 30], outline=(90, 98, 108, 255), width=3)
    elif kind == 'antenna':
        cx = (X0 + X1) / 2; D.line([cx, Y0 - 40, cx, Y1 - 4], fill=(70, 70, 80, 255), width=4)
        for k in range(3): D.line([cx - 16 + k * 3, Y0 - 30 + k * 12, cx + 16 - k * 3, Y0 - 30 + k * 12], fill=(70, 70, 80, 255), width=3)
    elif kind == 'generator':
        D.rectangle([X0 + 4, Y0 - 16, X1 - 4, Y1 - 4], fill=(60, 74, 66, 255), outline=(24, 30, 26, 255), width=3)
        for i in range(X0 + 14, X1 - 10, 12): D.line([i, Y0 - 6, i, Y1 - 14], fill=(34, 42, 38, 255), width=3)
        D.rectangle([X1 - 30, Y0 - 8, X1 - 12, Y0 + 6], fill=(220, 180, 60, 255))
    elif kind == 'podium':    # 맵 2차: 증언대 — 나무 단(앞판 결·놋쇠 테) + 비스듬한 윗판 + 그림자
        img.alpha_composite(Image.new('RGBA', (X1 - X0 - 8, 8), (0, 0, 0, 90)), (X0 + 6, Y1 - 6))
        D.rounded_rectangle([X0 + 5, Y0 - 4, X1 - 5, Y1 - 5], radius=6, fill=(92, 52, 36, 255), outline=(40, 22, 16, 255), width=2)
        for k in range(X0 + 12, X1 - 8, 9): D.line([k, Y0 + 8, k, Y1 - 9], fill=(74, 40, 28, 255), width=2)
        D.line([X0 + 7, Y1 - 12, X1 - 7, Y1 - 12], fill=(196, 156, 82, 255), width=2)
        D.polygon([(X0 + 3, Y0 - 6), (X1 - 3, Y0 - 6), (X1 - 7, Y0 + 6), (X0 + 7, Y0 + 6)], fill=(132, 80, 52, 255), outline=(196, 156, 82, 255))
    elif kind == 'hostseat':
        D.rectangle([X0 + 4, Y0 - 26, X1 - 4, Y1 - 4], fill=(40, 20, 30, 255), outline=(200, 160, 80, 255), width=3); D.ellipse([X0 + 16, Y0 - 20, X1 - 16, Y0 + 2], fill=(200, 160, 80, 255))
    elif kind == 'stairs':
        D.rectangle([X0 + 2, Y0 + 2, X1 - 2, Y1 - 2], fill=(120, 96, 70, 255))
        for k in range(5): D.line([X0 + 4, Y0 + 6 + k * 9, X1 - 4, Y0 + 6 + k * 9], fill=(70, 52, 36, 255), width=3)
    elif kind == 'pit':
        D.ellipse([X0 + 8, Y0 + 8, X1 - 8, Y1 - 8], fill=(8, 10, 14, 255)); put(autotile('World_A1', 8, 6, lambda dx, dy: False), x0, y0)
    elif kind == 'crevice':   # 맵 2차: 바위틈 — 가로로 긴 어두운 틈 + 바위 테두리(위에서 내려다본 좁은 갈라짐)
        pts = [(X0 + 4, Y0 + 20), (X0 + 14, Y0 + 12), (X0 + 26, Y0 + 16), (X0 + 36, Y0 + 9), (X1 - 4, Y0 + 18), (X1 - 8, Y0 + 30), (X0 + 30, Y0 + 34), (X0 + 18, Y1 - 8), (X0 + 8, Y0 + 32)]
        D.polygon([(x + 2, y + 2) for x, y in pts], fill=(30, 34, 32, 255)); D.polygon(pts, fill=(6, 8, 10, 255), outline=(96, 92, 80, 255))
        D.line([(X0 + 12, Y0 + 22), (X0 + 24, Y0 + 24), (X0 + 34, Y0 + 20)], fill=(30, 34, 40, 255), width=2)
    elif kind == 'foot':      # 맵 2차: 바위벽 밑 — 벽에 붙은 그늘(위쪽) 한 줄(걷는 칸이라 막는 것처럼 보이는 그림은 없음)
        img.alpha_composite(Image.new('RGBA', (X1 - X0, 8), (0, 0, 0, 70)), (X0, Y0))
    elif kind == 'edge':      # 맵 2차: 바위 끝 — 아래로 꺼지는 가장자리. 바닥 쪽으로 갈라진 금 두 줄
        for ln in ([(X0 + 6, Y1 - 4), (X0 + 14, Y0 + 30), (X0 + 12, Y0 + 18), (X0 + 20, Y0 + 8)], [(X0 + 30, Y1 - 3), (X0 + 34, Y0 + 32), (X0 + 42, Y0 + 24)]):
            D.line(ln, fill=(34, 32, 28, 255), width=3); D.line([(x + 1, y + 1) for x, y in ln], fill=(150, 146, 130, 255), width=1)
    elif kind == 'ledge':     # 맵 2차: 물가 바위턱 — 평평한 턱(밝은 윗면 + 물 쪽 그늘)
        D.rounded_rectangle([X0 + 4, Y0 + 12, X1 - 4, Y1 - 8], radius=8, fill=(126, 120, 108, 255), outline=(70, 66, 58, 255), width=2)
        D.line([(X0 + 8, Y1 - 10), (X1 - 8, Y1 - 10)], fill=(40, 44, 50, 255), width=3)
    elif kind == 'crack':
        D.polygon([(X0 + 10, Y0 + 6), (X0 + 30, Y0 + 14), (X0 + 40, Y0 + 30), (X0 + 26, Y1 - 6), (X0 + 14, Y0 + 30)], fill=(10, 14, 18, 255))
    elif kind == 'posts':
        for px in (X0 + 6, X1 - 14): D.rectangle([px, Y0 + 14, px + 8, Y1 - 6], fill=(80, 56, 36, 255))
    elif kind == 'anchor':
        D.rectangle([X0 + 18, Y0 + 10, X0 + 30, Y1 - 8], fill=(110, 80, 50, 255)); D.arc([X0 + 8, Y0 + 20, X1 - 8, Y1 - 4], 0, 180, fill=(190, 170, 120, 255), width=3)

def place(v, cells):
    if not v: return
    xs, ys = [c[0] for c in cells], [c[1] for c in cells]
    x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
    if 'draw' in v: draw(v['draw'], x0, y0, x1, y1); return
    im = v['im']
    if v.get('repeat'):
        for cx, cy in sorted(cells, key=lambda c: c[1]): put(im, cx + (1 - im.width / T) / 2, cy + 1 - im.height / T)
        return
    bw = x1 - x0 + 1
    if v.get('span'):                 # 왼쪽 끝 · 가운데(반복) · 오른쪽 끝
        n = im.width // T; L_, M_, R_ = im.crop((0, 0, T, im.height)), im.crop((T * (n // 2), 0, T * (n // 2 + 1), im.height)), im.crop((im.width - T, 0, im.width, im.height))
        top = y1 + 1 - im.height / T
        for i in range(bw): put(L_ if i == 0 else R_ if i == bw - 1 else M_, x0 + i, top)
        return
    # fit: 늘이거나 줄이지 않는다(도트가 뭉개짐) — 원래 크기로 덩어리 가운데에
    put(im, x0 + (bw - im.width / T) / 2, y1 + 1 - im.height / T)

jobs = []
for l in MAP['landmarks']:
    v = TH['object'].get(l['id'])
    if v: jobs.append((max([c[1] for c in l['hit']] or [l['y']]), v, l['hit'] or [[l['x'], l['y']]]))
for p in META['props']:
    v = TH['object'].get(p['name'])
    if v: jobs.append((max(c[1] for c in p['cells']), v, p['cells']))
for L_ in MAP['links']:
    key = next((k for k in TH['link'] if L_['name'].startswith(k)), None)
    if key and TH['link'][key]:
        for p in (L_['a'], L_['b']): jobs.append((p[1] - .5, TH['link'][key], [p]))
for g in MAP['guards']:
    v = TH['guard'].get(g['id'])
    if v: jobs.append((max(c[1] for c in g['cells']), v, g['cells']))
for _, v, cells in sorted(jobs, key=lambda j: j[0]): place(v, cells)

# 깃발에 따라 보였다 사라지는 덧그림(예: 밧줄 사다리 — ladder_gone이면 숨김). 따로 저장하고 위치는 json으로.
OVER = []
for name, v in TH['overlay'].items():
    L_ = next((l for l in MAP['links'] if l['name'] == name), None)
    if not (v and L_): continue
    x0, y0, y1 = L_['a'][0], min(L_['a'][1], L_['b'][1]), max(L_['a'][1], L_['b'][1])
    hcell = y1 - y0 + 1; im = v['im'].resize((CELL, hcell * CELL), Image.LANCZOS)
    p = OUT.rsplit('.', 1)[0] + '_ov_%d.png' % len(OVER); im.save(p)
    OVER.append({'file': p, 'x': x0, 'y': y0, 'w': 1, 'h': hcell, 'unless': L_.get('off')})
import json as _j
_j.dump(OVER, open(OUT.rsplit('.', 1)[0] + '_overlays.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False)
small = img.resize((W * CELL, H * CELL), Image.LANCZOS).convert('RGB')
small.save(OUT); print('맵', OUT, small.size)
if PREV:
    os.makedirs(PREV, exist_ok=True)
    for i, L in enumerate(MAP['levels']):
        p = os.path.join(PREV, '%s_tiles_%d_%s.png' % (CH, i + 1, L['name']))
        small.crop((L['x0'] * CELL, L['y0'] * CELL, (L['x1'] + 1) * CELL, (L['y1'] + 1) * CELL)).save(p); print(p)
