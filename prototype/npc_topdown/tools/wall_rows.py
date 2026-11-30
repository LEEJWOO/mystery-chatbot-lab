"""가로벽 높이 맞추기(12-01 사용자: 벽을 1칸으로 끝내면 높이·창문·입체감이 안 나온다 — 옷장처럼 비스듬히 내려다본 2~3칸).

사용: python3 tools/wall_rows.py maps/ch1/2_1층.txt [...] [--rows 3]
- 바닥 바로 위의 벽(벽면)이 위로 몇 줄 이어지는지 세어, rows(기본 3 = 천장 1 + 벽면 2)보다 얇으면 그 줄을 복제해 끼운다.
- 끼운 줄: 벽(# x n)은 #, 문(+)과 방 글자(대문자)는 그대로(문 통로·이어진 방이 한 줄 길어짐), 표시 글자(숫자·소문자)는 같은 줄 옆 방 글자로.
- 칸 판정 규칙(벽은 막힘)은 그대로라 지도가 세로로 길어질 뿐이다. 세로벽·바깥 아래 벽은 건드리지 않는다.
- 글자 지도가 원본이므로 한 번 돌린 뒤엔 다시 돌려도 바뀌지 않는다(이미 3줄).
"""
import sys
ROWS = int(sys.argv[sys.argv.index('--rows') + 1]) if '--rows' in sys.argv else 3
WALL = set('#xn')
files = [a for a in sys.argv[1:] if a.endswith('.txt')]

def copy_row(r):
    out = []
    for i, c in enumerate(r):
        if c in WALL: out.append('#')
        elif c == '+' or c.isupper(): out.append(c)
        else:
            near = next((r[j] for d in range(1, len(r)) for j in (i - d, i + d) if 0 <= j < len(r) and r[j].isupper()), None)
            out.append(near or '#')
    return ''.join(out)

for f in files:
    L = open(f, encoding='utf-8').read().split('\n')
    a = L.index('@grid') + 1; b = next(i for i in range(a, len(L)) if L[i].startswith('@'))
    g = L[a:b]; added = 0
    y = len(g) - 2
    while y >= 0:
        # 벽 줄(대문자 방 글자가 없는 줄) 안의 표시 칸(* 등 벽에 붙은 물건)도 벽으로 센다
        wall = lambda yy, x: g[yy][x] in WALL or (g[yy][x] not in '+' and not g[yy][x].isupper() and not any(ch.isupper() for ch in g[yy]))
        face = [x for x in range(len(g[y])) if wall(y, x) and not wall(y + 1, x)]
        if face:
            def run(x):
                n, yy = 0, y
                while yy >= 0 and wall(yy, x): n += 1; yy -= 1
                return n
            need = ROWS - min(run(x) for x in face)
            for _ in range(max(0, need)): g.insert(y, copy_row(g[y])); added += 1
        y -= 1
    L[a:b] = g
    open(f, 'w', encoding='utf-8', newline='\n').write('\n'.join(L))
    print(f, '줄 추가', added, '→ 세로', len(g))
