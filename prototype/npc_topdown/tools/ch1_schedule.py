"""1장 기본 루트 일정(시간표 v2.1 기준) — build_ch1_map.py가 읽는다.

한 줄 = (날, 시작, 끝, 어디, 분, 우선순위, 옵션)
- 어디: 조사 지점 아이디(fountain…) / 방 이름('객실 202') / '@인물'(그 사람을 찾아가 이야기)
- 분: 머무는 시간. 우선순위가 높은 일이 먼저. 옵션: once, flag=…(끝나면 켬), warp=…(끝나면 그 자리로 옮김: 맨손 등반·추락), spot=n(방 안 n번째 칸), unless=…/if=…
- 일정이 겹치면 우선순위가 높은 것만 고른다. 같은 우선순위끼리는 무작위(씨앗 고정).
대사·심리는 여기 없다(로어북). 화면에 보이는 이동만.
"""
ROOMS = {'suzune': '객실 202', 'mei': '객실 203', 'ruoxi': '객실 204', 'seoha': '객실 205', 'clara': '객실 206', 'odile': '객실 207',
         'varun': '객실 208', 'justin': '객실 209', 'freddie': '객실 210', 'killian': '객실 211', 'karim': '객실 212'}
# 조별 낮 시간 머무는 곳(번갈아 감)
# 2026-11-29: 로비 쏠림을 줄이고 인물별 선호를 반영(로비 단골은 사교적인 오딜·메이벨과 면담하는 저스틴만).
#  오후의 해안 산책로·바위 쪽은 사건 목격 판정에 걸리므로 넣지 않는다.
HANG = {'varun': ['수영장', '해변'], 'suzune': ['정원', '수영장'], 'karim': ['주방', '연회장'], 'clara': ['라운지 바', '연회장'],
        'killian': ['연회장', '라운지 바'], 'odile': ['로비', '앞마당'], 'mei': ['로비', '정원'], 'freddie': ['정원', '휴게 코너'],
        'ruoxi': ['라운지 바', '1층 복도'], 'seoha': ['1층 계단홀', '휴게 코너'], 'justin': ['로비', '앞마당']}
# 2026-12-03: 1일 저녁 조 편성(tools/ch1_day1.py D1B)대로 짝이 같은 곳에 머문다 — 「둘씩 다니자」 합의.
#  1일 20:30~22:00 첫 탐색: 장면에서 정한 곳(카림·클라라 = 건물 안 부엌·식료품 창고, 오딜·킬리언 = 선착장, 스즈네·바룬 = 바깥). 나머지 두 조는 Claude 임시.
#  2일 낮(면담·특별 일정이 없는 시간): 짝끼리 같은 목록(Claude 임시). 저스틴은 혼자라 HANG 그대로. 오후 해안 산책로·바위 쪽은 여전히 넣지 않는다.
#  같은 우선순위 무작위로 고르면 짝끼리 어긋나므로, 시간대를 SLOT분 단위로 잘라 목록을 차례로 돈다(짝은 같은 순서 → 같은 시각에 같은 방).
PAIRS = [('karim', 'clara'), ('killian', 'odile'), ('varun', 'suzune'), ('mei', 'freddie'), ('ruoxi', 'seoha')]
PAIR_HANG = {1: {'karim': ['주방', '식료품 창고'], 'killian': ['선착장', '앞마당'], 'varun': ['정원', '수영장'], 'mei': ['로비', '라운지 바'], 'ruoxi': ['휴게 코너', '1층 복도']},
             2: {'karim': ['주방', '연회장'], 'killian': ['앞마당', '로비'], 'varun': ['수영장', '정원'], 'mei': ['정원', '로비'], 'ruoxi': ['라운지 바', '휴게 코너']}}
for _d in PAIR_HANG.values():
    for _a, _b in PAIRS: _d[_b] = _d[_a]
SLOT = 60


def _slots(a, b):   # 'HH:MM' 구간을 SLOT분씩 자른 (시작, 끝) 목록
    m = lambda x: int(x[:2]) * 60 + int(x[3:])
    f = lambda v: '%02d:%02d' % (v // 60, v % 60)
    t, e, out = m(a), m(b), []
    while t < e: out.append((f(t), f(min(t + SLOT, e)))); t += SLOT
    return out
# 방 안에서 가운데보다 가장자리·구석을 고르는 인물(칸 번호를 크게 → 방 가운데에서 먼 칸). 서하는 조용히 전체를 내려다보는 자리.
CORNER = {'freddie': 40, 'killian': 30, 'seoha': 36, 'varun': 22}
SPOT = {k: i for i, k in enumerate(ROOMS)}
# 1일 18:00 로비 모임 자리(2026-11-29 사용자 지정 순서): 메이벨(가장 가운데) < 오딜 < 저스틴 < 스즈네 < 루오시 < 카림 < 클라라 < 바룬 < 킬리언 < 서하 < 프레디(가장 구석).
# 칸 번호 = 엔진 areaCell 후보(문 주변 2칸·문과 문 사이 통로를 뺀 칸, 가운데에서 가까운 순)의 번호. 순서대로 서로 8방향으로 붙지 않게 고름.
# 지도·조사 지점이 바뀌면 다시 계산: node tools/sim/lobby_spots.cjs $PWD 로비 mei,odile,justin,suzune,ruoxi,karim,clara,varun,killian,seoha,freddie
# 로비 면담(2일 08:30~09:55) 칸 번호도 같은 후보 기준으로 원래 자리와 가장 가까운 칸으로 옮김: 저스틴 14(22,47) 클라라 10 카림 11 오딜 12 킬리언 6 바룬 15 스즈네 22
LOBBY_SPOT = {'mei': 0, 'odile': 6, 'justin': 8, 'suzune': 12, 'ruoxi': 16, 'karim': 21, 'clara': 24, 'varun': 28, 'killian': 32, 'seoha': 36, 'freddie': 37}
AVOID = {'justin': ['이끼 비탈']}   # 저스틴은 비탈에 자국을 남기지 않으려고 비탈을 피한다   # 같은 방에 모일 때 서로 다른 칸


def common(id_):
    r, s = ROOMS[id_], SPOT[id_]
    rows = [(1, '18:00', '18:30', '로비', 20, 30, {'spot': LOBBY_SPOT[id_]}),
            (1, '18:30', '19:00', '연회장', 30, 50, {'spot': s, 'once': 1}),      # 규칙 공지
            (1, '19:00', '20:30', '연회장', 30, 50, {'spot': s}),                 # 저녁
            (1, '22:00', '23:59', r, 30, 40, {}),                                   # 잠(짧게 끊어 두어야 밤일이 끼어들 수 있음)
            (2, '00:00', '07:00', r, 30, 40, {}),
            (2, '07:00', '08:00', '연회장', 30, 50, {'spot': s}),                 # 아침
            (2, '12:00', '12:40', '연회장', 30, 45, {'spot': s, 'skip': ('varun', 'suzune')}),   # 점심(감시하는 둘은 거름)
            (2, '19:00', '19:30', '연회장', 30, 50, {'spot': s}),                 # 저녁(저스틴 불참)
            (2, '19:40', '20:10', '바위 해안', 15, 60, {'spot': s}),              # 팔찌 발견 뒤 수색
            (2, '22:30', '23:59', '재판장 앞', 30, 40, {'spot': s})]
    for d, a, b in ((1, '20:30', '22:00'), (2, '08:00', '19:00')):
        hang = PAIR_HANG[d].get(id_)
        if hang:   # 짝이 있으면 시간대별로 차례로(짝과 같은 방, 칸은 사람마다 다름)
            for j, (a2, b2) in enumerate(_slots(a, b)):
                k = j % len(hang); rows.append((d, a2, b2, hang[k], 10, 20, {'spot': s + k + CORNER.get(id_, 0)}))
        else:
            for k, h in enumerate(HANG[id_]): rows.append((d, a, b, h, 10, 20, {'spot': s + k + CORNER.get(id_, 0)}))   # 짧게 끊어야 정해진 일이 제때 끼어든다
    return rows


SPECIAL = {
    'justin': [   # 순서가 중요한 일은 앞 일이 켠 깃발(if)로 잇는다
        (1, '23:20', '23:59', 'case', 5, 90, {'once': 1, 'flag': 'spares_taken'}),                     # 진열장 예비 4개
        (2, '02:20', '04:00', 'diving', 5, 90, {'once': 1, 'if': 'spares_taken', 'flag': 'h1'}),      # 다이빙대 꼭대기
        (2, '02:20', '04:00', 'eaves', 5, 90, {'once': 1, 'if': 'h1', 'flag': 'h2'}),                 # 외벽 처마
        (2, '02:20', '04:00', 'linen_shelf', 5, 90, {'once': 1, 'if': 'h2', 'flag': 'h3'}),           # 리넨실 틈
        (2, '02:20', '04:00', 'wine_rack', 5, 90, {'once': 1, 'if': 'h3', 'flag': 'h4'}),             # 와인 저장고 틈
        (2, '02:20', '04:30', 'wall_foot', 3, 90, {'once': 1, 'if': 'h4', 'flag': 'h5'}),             # 썰물 · 갯바위
        (2, '02:20', '04:30', 'view_site', 5, 91, {'once': 1, 'if': 'h5', 'flag': 'spares_hidden'}),  # 사다리로 올라 전망 바위(자기 몫)
        (2, '02:20', '04:40', 'wall_foot', 3, 92, {'once': 1, 'if': 'spares_hidden', 'id': 'down1', 'flag': 'h6'}),  # 사다리로 내려옴(비탈 자국 없음)
        (2, '08:30', '08:55', '로비', 20, 80, {'once': 1, 'spot': 14, 'fact': 'tell_clara', 'with': ['clara']}),                                # 면담(보이는 거리, 한 명씩): 카림–클라라 → 외벽 처마
        (2, '08:55', '09:15', '로비', 18, 80, {'once': 1, 'spot': 14, 'id': 'iv2', 'fact': 'tell_killian', 'with': ['killian']}),                   # 킬리언–오딜 → 와인 저장고
        (2, '09:15', '09:40', '정원', 20, 80, {'once': 1, 'spot': 5, 'id': 'iv3', 'fact': 'tell_freddie', 'with': ['freddie']}),                    # 메이벨–프레디 → 리넨실
        (2, '09:40', '09:55', '로비', 13, 80, {'once': 1, 'spot': 14, 'id': 'iv4', 'flag': 'suzune_told', 'fact': 'tell_suzune', 'with': ['suzune']}),  # 바룬–스즈네 → 전망 바위
        (2, '10:05', '10:30', '휴게 코너', 20, 80, {'once': 1, 'spot': 5, 'id': 'iv5', 'fact': 'tell_seoha', 'with': ['seoha']}),               # 루오시–서하 → 다이빙대
        (2, '11:00', '11:20', 'eaves', 10, 70, {'once': 1, 'id': 'chk_eaves'}),                         # 1차 확인
        (2, '11:20', '12:00', 'diving', 10, 70, {'once': 1, 'id': 'chk_diving'}),
        (2, '13:30', '14:10', 'linen_shelf', 10, 70, {'once': 1, 'id': 'chk_linen'}),                   # 2차 확인
        (2, '14:10', '15:00', 'wine_rack', 10, 70, {'once': 1, 'id': 'chk_wine'}),
        (2, '15:30', '16:10', 'wall_foot', 15, 95, {'once': 1, 'id': 'climb', 'warp': 'view_site', 'flag': 'j_top'}),   # 사다리 없음 → 맨손으로 오름
        (2, '15:30', '16:30', 'view_site', 10, 96, {'once': 1, 'id': 'check_top', 'if': 'j_top', 'flag': 'j_checked'}),
        (2, '15:30', '16:40', 'rock_edge', 3, 97, {'once': 1, 'id': 'fall', 'if': 'j_checked', 'warp': 'crevice', 'flag': 'justin_fell'}),  # 내려오다 무릎 → 바위틈
        (2, '16:00', '18:40', 'crevice', 2, 98, {'if': 'justin_fell', 'id': 'stuck', 'cool': 0}),                    # 바위틈에서 발버둥(짧게 끊어 18:40에 맞춘다)
        (2, '18:40', '18:55', 'crevice', 1, 99, {'once': 1, 'id': 'throw', 'if': 'justin_fell', 'flag': 'band_thrown'}),   # 18:40 팔찌·전지를 바위 해안 쪽으로
        (2, '18:41', '19:10', 'crevice', 6, 99, {'once': 1, 'id': 'drown', 'if': 'band_thrown', 'flag': 'justin_dead'}),     # 18:47 무렵
        (2, '16:00', '23:59', 'crevice', 999, 100, {'if': 'justin_dead', 'id': 'body', 'cool': 0}),
        (3, '00:00', '23:59', 'crevice', 999, 100, {'if': 'justin_dead', 'id': 'body3'}),
    ],
    'varun': [
        (2, '09:40', '09:55', '로비', 13, 72, {'spot': 15}),                               # 스즈네 면담을 몇 걸음 떨어져 봄
        (2, '11:00', '12:40', 'slope_foot', 20, 70, {}),                                   # 전망 바위 둘레를 라이프가드 눈으로
        (2, '12:40', '13:10', 'rope_spot', 10, 85, {'once': 1, 'flag': 'ladder_gone', 'fact': 'varun_ladder'}),    # 12:50 사다리를 끌어 올려 걷음(비탈 자국)
        (2, '13:10', '19:00', 'bench', 350, 75, {'fact': 'varun_watch'}),                  # 벤치에서 비탈 입구 감시
        (2, '20:10', '20:40', 'rock_edge', 25, 70, {}),          # 20:10 비탈 입구 자국 확인 뒤 오름                                    # 수색 — 바위 끝에서 내려다봄(20:20 발견)
    ],
    'suzune': [
        (2, '09:40', '09:55', '로비', 13, 72, {'spot': 22}),
        (2, '09:55', '10:40', '해안 산책로', 8, 72, {'once': 1, 'spot': 2, 'fact': 'suzune_shared', 'with': ['varun'], 'if': 'suzune_told'}),   # 걸으며 바룬에게 전함
        (2, '11:00', '12:40', '해안 산책로', 30, 70, {'spot': 2}),
        (2, '13:10', '19:00', 'bench', 350, 75, {'fact': 'suzune_sketch'}),                # 옆에서 비탈 쪽을 그림(시각 적음)
        (2, '20:10', '20:40', '전망 바위', 20, 70, {'spot': 3}),
    ],
    'killian': [(2, '08:55', '09:15', '로비', 24, 70, {'spot': 6}), (2, '20:10', '20:40', '전망 바위', 20, 65, {'spot': 1})],
    'clara': [(2, '08:30', '08:55', '로비', 26, 70, {'spot': 10})],
    'karim': [(2, '08:30', '08:55', '로비', 26, 70, {'spot': 11})],
    'odile': [(2, '08:55', '09:15', '로비', 24, 70, {'spot': 12})],
    'freddie': [(2, '09:15', '09:40', '정원', 26, 70, {'spot': 1}),
                (2, '15:55', '16:30', '정원', 6, 85, {'once': 1, 'spot': 1, 'fact': 'freddie_locate'})],   # 16:04 일찍 교체 · 16:05 저스틴 위치 조회
    'mei': [(2, '09:15', '09:40', '정원', 26, 70, {'spot': 2})],
    'seoha': [(2, '10:05', '10:30', '휴게 코너', 26, 70, {'spot': 1})],
    'ruoxi': [(2, '10:05', '10:30', '휴게 코너', 26, 70, {'spot': 2})],
}

# 조사 시간(20:30~22:30): 각자 자기 일과 관련된 곳을 들른다(집합이 풀린 뒤). 플레이어가 찾아가 물을 수 있게 흩어 둔다.
INV = {'ruoxi': [('shore_ledge', '20:30', '21:20', 0), ('로비', '21:20', '22:30', 4)],
       'varun': [('bench', '20:40', '22:30', 0)],
       'suzune': [('로비', '20:40', '21:30', 5), ('해안 산책로', '21:30', '22:30', 1)],
       'mei': [('로비', '20:40', '22:30', 1)],
       'karim': [('stove', '20:40', '21:30', 0), ('로비', '21:30', '22:30', 2)],
       'seoha': [('diving', '20:40', '21:20', 0), ('휴게 코너', '21:20', '22:30', 1)],
       'clara': [('eaves', '20:40', '21:20', 0), ('라운지 바', '21:20', '22:30', 1)],
       'killian': [('wine_rack', '20:40', '21:20', 0), ('라운지 바', '21:20', '22:30', 2)],
       'freddie': [('linen_shelf', '20:40', '21:20', 0), ('정원', '21:20', '22:30', 1)],
       'odile': [('dock_end', '20:40', '21:40', 0), ('로비', '21:40', '22:30', 3)]}
for k, rows in INV.items():
    SPECIAL.setdefault(k, []).extend((2, a, b, where, 20, 55, {'spot': sp}) for where, a, b, sp in rows)


def agenda(id_, landmark_ids):
    out = []
    for i, (d, a, b, where, mins, prio, o) in enumerate(common(id_) + SPECIAL.get(id_, [])):
        if id_ in o.get('skip', ()): continue
        t = {'id': o.get('id') or '%s_%d_%s' % (id_, d, a.replace(':', '')) + ('_%d' % i), 'kind': 'visit', 'day': d, 'from': a, 'until': b,
             'durationSeconds': mins * 60, 'priority': prio, 'weight': 1, 'interruptible': prio < 80}
        if where.startswith('@'): t.update({'kind': 'meet', 'targetNpc': where[1:]})
        elif where in landmark_ids: t['landmark'] = where
        else: t['area'] = where
        if 'spot' in o: t['spot'] = o['spot']
        if o.get('once'): t['once'] = True
        else: t['cooldownSeconds'] = o.get('cool', 60)
        if o.get('flag'): t['onCompleteFlag'] = o['flag']
        if o.get('warp'): t['onCompleteWarp'] = o['warp']
        if o.get('fact'): t['onCompleteFact'] = o['fact']
        if o.get('with'): t['factWith'] = o['with']
        if o.get('if'): t['ifFlag'] = o['if']
        if o.get('unless'): t['unlessFlag'] = o['unless']
        out.append(t)
    return out


NOTICES = [{'day': 1, 'time': '18:30', 'text': '연회장 집합 — 지배인의 규칙 공지', 'place': '연회장'},
           {'day': 1, 'time': '19:00', 'text': '저녁 식사', 'place': '연회장'},
           {'day': 2, 'time': '07:00', 'text': '아침 식사 · 진열장 예비 전지 4개가 사라진 것이 알려진다', 'place': '연회장'},
           {'day': 2, 'time': '08:30', 'text': '저스틴의 조별 면담(한 조씩)', 'place': '로비'},
           {'day': 2, 'time': '12:00', 'text': '점심', 'place': '연회장'},
           {'day': 2, 'time': '19:00', 'text': '저녁 식사', 'place': '연회장'},
           {'day': 2, 'time': '19:30', 'text': '바위 해안에서 저스틴의 팔찌와 전지가 발견됐다 — 수색', 'place': '바위 해안'}]

ITEMS = [{'id': 'justin_band', 'name': '저스틴의 팔찌와 전지 5개', 'at': 'shore_ledge', 'from': '2일 18:40', 'flag': 'band_thrown', 'desc': '물가 바위턱에 떨어져 있던 팔찌와, 끼운 것 1개를 포함한 전지 5개.'},
         {'id': 'spare_view', 'name': '전망 바위의 전지', 'at': 'view_site', 'from': '2일 03:20', 'flag': 'spares_hidden', 'desc': '옛 전망대 터 돌 틈에 끼워 둔 전지 1개.'},
         {'id': 'spare_linen', 'name': '리넨실 틈의 전지', 'at': 'linen_nook', 'from': '2일 03:00', 'flag': 'spares_taken', 'desc': '선반 뒤 틈에 숨겨 둔 전지 1개.'},
         {'id': 'spare_wine', 'name': '와인 저장고 틈의 전지', 'at': 'wine_nook', 'from': '2일 03:10', 'flag': 'spares_taken', 'desc': '헐거운 벽돌 뒤에 숨겨 둔 전지 1개.'}]

CASE = {'id': 'J1', 'flag': 'justin_dead', 'spot': 'rock_edge',   # 바위 끝에서 내려다볼 때 발견(바위틈은 다른 구역이라 보는 판정은 바위 끝 기준)
         'from': '20:20', 'watchers': ['varun', 'suzune', 'killian'], 'trial': 'J1', 'wait': 600,
        'notice': '전망 바위 끝에서 손전등으로 내려다보던 수색대가 바위틈의 저스틴을 발견했다.',
        'task': {'id': 'gather_J1', 'kind': 'visit', 'spread': True, 'area': '전망 바위', 'durationSeconds': 1800, 'priority': 300, 'weight': 1, 'interruptible': False, 'once': True},
        # 재판장 소집(조사 마감 공지 뒤): 모두 재판장으로, 플레이어가 재판장에 들어가야 재판 시작. 안 오면 마중·지배인 지목 공지 3번 → 강제로 모셔 감(재판 체력 −1).
        'gather': {'area': '재판장', 'trial': 'K1', 'victim': 'justin', 'flag': 'court_open',
                   'task': {'id': 'gather_K1', 'kind': 'visit', 'spread': True, 'area': '재판장', 'durationSeconds': 7200, 'priority': 310, 'weight': 1, 'interruptible': False, 'once': True},
                   'fetchTask': {'id': 'fetch_K1', 'kind': 'visit', 'targetPlayer': True, 'fetch': True, 'durationSeconds': 40, 'priority': 400, 'weight': 1, 'interruptible': False},
                   'fetchAfter': 180, 'fetchGap': 120, 'fetchMax': 3,
                   'calls': [360, 600, 900], 'callFlags': ['court_call1', 'court_call2', 'court_call3'], 'forceAfter': 120, 'forceFlag': 'court_force', 'penalty': 1,
                   # 마중 순위 = 가중치 + 애정(0~100) + 0.6 × 신뢰(0~100) — 친한 정도가 우선, 가중치는 같은 관계일 때의 순서
                   'weights': {'suzune': 30, 'killian': 27, 'karim': 24, 'mei': 21, 'odile': 18, 'varun': 15, 'ruoxi': 12, 'clara': 9, 'freddie': 6, 'seoha': 3}}}

CASE_TRIAL = {'id': 'case_j1', 'code': 'J1', 'kind': 'case', 'title': '바위틈의 저스틴', 'stage': '전망 바위', 'hp': 5, 'evidence': [], 'issues': [], 'then': [{'code': 'K1'}],
              'phases': [{'type': 'talk', 'lines': [
                  # Claude 초안(화면 표시 없음): ① 바위 끝에서 본 것 → ② 바룬이 내려가 확인 → ③ (루오시가 있으면) 의사 소견은 추정까지만
                  {'who': '', 'text': '손전등 불빛이 전망 바위 끝 아래, 바다 쪽 바위틈을 훑는다. 차오른 물 위로 붉은 머리카락과 재킷 어깨가 떠 있다. 움직임이 없다.'},
                  {'who': 'suzune', 'text': '저스틴 씨……? 저스틴 씨! 대답해 주세요!', 'face': '충격', 'here': True},
                  {'who': 'varun', 'text': '비켜. 내가 내려갈게. 불 계속 비춰 줘.', 'face': '진지', 'here': True},
                  {'who': 'killian', 'text': '네, 계속 비출게요! 바룬 씨, 발밑 조심하세요!', 'face': '곤란', 'here': True, 'if': {'here': 'varun'}},
                  {'who': 'killian', 'text': '스즈네 씨! 조금만 뒤로 물러나 주세요. 위험해요.', 'face': '곤란', 'here': True, 'if': {'here': 'suzune'}},
                  {'who': '', 'text': '바룬이 바위틈 벽을 딛고 내려가 허리까지 차는 물에 선다. 저스틴의 어깨를 받쳐 얼굴을 물 밖으로 들어 올린다.', 'if': {'here': 'varun'}},
                  {'who': 'varun', 'text': '……저스틴.', 'face': '충격', 'here': True},
                  {'who': 'varun', 'text': '숨을 안 쉬어. 맥도 안 잡혀.', 'face': '절망', 'here': True},
                  {'who': 'ruoxi', 'text': '바룬 씨, 그대로 받쳐 주세요. 제가 내려갈게요.', 'face': '진지', 'here': True, 'if': {'here': 'varun'}},
                  {'who': 'ruoxi', 'text': '……맥박이 없어요. 몸도 많이 식었고요. 얼마나 오래 물에 있었는지는 지금 단정하기 어려워요. 일단 위로 올려요.', 'face': '진지', 'here': True, 'if': {'here': 'varun'}},
                  {'who': 'host', 'text': '손님 여러분. [[저스틴 트루먼 님]]의 시신이 발견되었습니다.', 'fx': 'flash', 'news': {'kind': 'dead', 'id': 'justin', 'head': '시신 발견', 'sub': '저스틴 트루먼 님', 't': '2일 20:20', 'place': '전망 바위 아래 · 바다 쪽 바위틈', 'ticker': '지금부터 조사 시간입니다 · 23시에 재판이 열릴 예정입니다 · 손님 여러분은 각자 확인하실 내용들을 충분히 확인해 주십시오'},
                   'alt': [{'if': {'not': {'allHere': True}}, 'text': '일단, 먼저 모이신 분들께 말씀드리겠습니다. [[저스틴 트루먼 님]]의 시신이 발견되었습니다.'}]},
                  {'who': 'host', 'text': '지금부터 조사 시간입니다. 23시에 지하 재판장을 열겠습니다. 그 전에 준비가 끝나셨다면 말씀해 주십시오.', 'news': {'kind': 'dead', 'id': 'justin', 'head': '시신 발견', 'sub': '저스틴 트루먼 님', 't': '2일 20:20', 'place': '전망 바위 아래 · 바다 쪽 바위틈', 'ticker': '지금부터 조사 시간입니다 · 23시에 재판이 열릴 예정입니다 · 손님 여러분은 각자 확인하실 내용들을 충분히 확인해 주십시오'}, 'speed': 0.85},
                  {'who': 'seoha', 'text': '……두 시간 반쯤 남았네. 당신도 조사할 거면 서둘러.', 'face': '진지', 'here': True},
              ]},
                  # 자유 선택(어느 쪽이든 진행): 고른 쪽으로 성향이 기운다(시험용 첫 선택지)
                  {'type': 'choice', 'free': True, 'title': '그 순간', 'guide': '어느 쪽을 골라도 이야기는 이어진다', 'question': '(바위틈을 내려다보며 숨을 고른다. 지금 나는…)',
                   'options': [{'t': '무너진 사람 곁에 먼저 다가간다', 'pers': {'감정': 2}, 'reply': {'who': 'me', 'text': '(누군가는 곁에 있어 줘야 한다. 지금은 그게 먼저다.)'}},
                               {'t': '지금 보이는 것을 하나도 빠짐없이 눈에 새긴다', 'pers': {'이성': 2}, 'reply': {'who': 'me', 'text': '(물 높이, 손전등이 닿는 각도, 누가 어디 서 있었는지. 전부 기억해 둔다.)'}},
                               {'t': '바위 끝으로 한 걸음 더 나가 직접 내려다본다', 'pers': {'대담': 3}, 'reply': {'who': 'me', 'text': '(발밑이 미끄럽다. 그래도 내 눈으로 직접 봐야 한다.)'}}]},
                  {'type': 'investigate', 'grant': [], 'declare': True, 'until': '22:55'},
                  {'type': 'talk', 'lines': [{'who': 'host', 'text': '시간이 되었습니다. 손님 여러분, 지하 재판장으로 모여 주십시오.', 'fx': 'flash', 'speed': 0.8, 'news': {'kind': 'call', 'head': '재판 소집', 'sub': '저스틴 트루먼 님 사건', 't': '2일 22:55', 'place': '지하 재판장', 'ticker': '모든 손님은 지하 재판장으로 모여 주십시오 · 재판은 23시에 시작합니다'}}]}]}

# 사실(누가 무엇을 겪었나/보았나) — 대화 AI에게 넘기는 인물의 기억. self = 직접 겪은 사람의 말, seen = 옆에서 본 사람, player = 플레이어가 보았을 때.
FACTS = [
    {'id': 'tell_clara', 'code': 'K1C1', 'self': {'clara': '2일 08:30 로비에서 저스틴이 "앞마당에서 올려다봤더니 외벽 처마에 예비 전지가 있던데? 내가 한 번 더 확인할 때까진 우리끼리만"이라고 했다'},
     'seen': '2일 08:30쯤 로비에서 클라라가 저스틴과 단둘이 이야기하는 걸 봤다(내용은 못 들음)', 'player': '로비에서 저스틴이 클라라와 단둘이 이야기했다'},
    {'id': 'tell_killian', 'code': 'K1C2', 'self': {'killian': '2일 08:55 로비에서 저스틴이 와인 저장고 헐거운 벽돌 뒤에 예비 전지가 있다고, 우리끼리만 알자고 했다'},
     'seen': '2일 08:55쯤 로비에서 킬리언이 저스틴과 단둘이 이야기하는 걸 봤다(내용은 못 들음)', 'player': '로비에서 저스틴이 킬리언과 단둘이 이야기했다'},
    {'id': 'tell_freddie', 'code': 'K1C3', 'self': {'freddie': '2일 09:15 정원에서 저스틴이 리넨실 선반 뒤 틈에 예비 전지가 있다고, "내가 한 번 더 확인할 때까진 우리끼리만"이라고 했다'},
     'seen': '2일 09:15쯤 정원에서 프레디가 저스틴과 단둘이 이야기하는 걸 봤다(내용은 못 들음)', 'player': '정원에서 저스틴이 프레디와 단둘이 이야기했다'},
    {'id': 'tell_suzune', 'code': 'K1C4', 'self': {'suzune': '2일 09:40 로비에서 저스틴이 "전망 바위 위에서 예비 전지를 봤다. 내가 한 번 더 확인할 때까진 우리끼리만"이라고 했다'},
     'seen': '2일 09:40쯤 로비에서 스즈네가 저스틴과 단둘이 이야기하는 걸 몇 걸음 떨어져 봤다(내용은 못 들음)', 'player': '로비에서 저스틴이 스즈네와 단둘이 이야기했다'},
    {'id': 'tell_seoha', 'code': 'K1C5', 'self': {'seoha': '2일 10:05 휴게 코너에서 저스틴이 다이빙대 꼭대기에 예비 전지가 있다고, 우리끼리만 알자고 했다'},
     'seen': '2일 10:05쯤 2층 휴게 코너에서 서하가 저스틴과 단둘이 이야기하는 걸 봤다(내용은 못 들음)', 'player': '2층 휴게 코너에서 저스틴이 서하와 단둘이 이야기했다'},
    {'id': 'suzune_shared', 'code': 'K1C6', 'self': {'suzune': '2일 09:55 걸으며 바룬 씨에게 저스틴이 전망 바위 위에서 전지를 봤다고 한 말을 전했다(같이 다니는 파트너라서)', 'varun': '2일 09:55 스즈네에게서, 저스틴이 전망 바위 위에서 예비 전지를 봤다고 했다는 말을 들었다'},
     'seen': '2일 아침 스즈네와 바룬이 산책로를 걸으며 무언가 이야기했다', 'player': '스즈네와 바룬이 산책로를 걸으며 이야기했다'},
    {'id': 'varun_ladder', 'code': 'K1C7', 'self': {'varun': '2일 12:50 비탈로 전망 바위에 올라가 바다 쪽 바위벽의 밧줄 사다리를 끌어 올려 걷었다. 가지러 오는 사람이 비탈로, 내 앞으로 오게 하려고(재판 전에는 말하지 않는다)'},
     'seen': '2일 점심 무렵 바룬이 전망 바위 위에서 바다 쪽을 내려다보고 있었다', 'player': '바룬이 전망 바위 위에서 바다 쪽을 내려다보고 있었다'},
    {'id': 'varun_watch', 'code': 'K1C8', 'self': {'varun': '2일 13:10부터 19:00까지 산책로 벤치에서 이끼 비탈 입구를 지켜봤다. 내려온 사람은 없었다'},
     'seen': '2일 오후 내내 바룬이 산책로 벤치에 앉아 비탈 쪽을 보고 있었다', 'player': '바룬이 오후 내내 산책로 벤치에서 비탈 쪽을 보고 있었다'},
    {'id': 'suzune_sketch', 'code': 'K1C9', 'self': {'suzune': '2일 오후 바룬 씨 옆에서 비탈 쪽을 그리며 그림마다 시각을 적었다. 그리는 동안 지나간 사람을 다 봤다고는 못 한다'},
     'seen': '2일 오후 스즈네가 벤치에서 그림을 그리고 있었다', 'player': '스즈네가 벤치에서 그림을 그리고 있었다'},
    {'id': 'freddie_locate', 'code': 'K1D1', 'self': {'freddie': '2일 16:04 전지를 일찍 갈아 끼우고(남은 1시간 56분은 버림) 16:05 저스틴 위치를 조회했다. 리넨실이 아니라 외부, 전망 바위 위였다'},
     'seen': '2일 오후 4시쯤 프레디가 정원에서 팔찌를 만지작거렸다', 'player': '프레디가 정원에서 팔찌를 만지작거렸다'},
    {'id': 'odile_ladder', 'code': 'K1D2', 'self': {'odile': '1일 17:30 배에서 내려 선착장 끝에 섰을 때, 바다 건너 전망 바위 바위벽에 밧줄 사다리가 걸려 있는 걸 봤다'},
     'seen': '오딜이 선착장 끝에서 바다 건너를 한참 봤다', 'player': '오딜이 선착장 끝에서 바다 건너를 봤다'},
]
KNOWS = {'odile': ['odile_ladder']}
