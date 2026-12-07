"""1장 호텔 레브리 지도 생성기 — maps/ch1/*.txt(글자 지도)를 읽어 src/world_ch1.json을 만든다.

사용: python3 tools/build_ch1_map.py   (tools/ch1_base.json을 바탕으로 src/world_ch1.json 생성)
지도 고치기: maps/ch1/의 층 파일만 고치면 된다(형식은 maps/README.md). 미리보기: python3 tools/render_map_preview.py

tools/ch1_base.json: 예전 체험판 세계(src/world.json, 12-01 삭제)에서 1장이 그대로 물려받던 값만 남긴 바탕.
  - 대화·시야 거리, 플레이어, 깃발 이름, 진행자(host), 관계(rel), 여성 6명의 이름·색·말 걸기 대사 등.
  - 값이 null인 키는 아래에서 덮어쓰는 자리 — world_ch1.json의 키 순서를 예전과 같게 유지하려고 자리만 남겼다.
  - 이 파일로 만든 world_ch1.json이 체험판 바탕으로 만들던 것과 바이트까지 같음을 확인했다(12-01).
"""
import json, os, copy, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import textmap, ch1_schedule as SCH

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MAP, META = textmap.build(os.path.join(ROOT, 'maps', 'ch1'))
MAP['id'] = 'hotel_reverie_ch1'; MAP['tileSeconds'] = 4
W_, H_ = MAP['width'], MAP['height']
areas, landmarks, links, secrets, rows = MAP['areas'], MAP['landmarks'], MAP['links'], MAP['secrets'], MAP['rows']
LV = {l['name']: l for l in MAP['levels']}
F1 = LV['1층']['y0']
GUARDS = MAP['guards']

if __name__ == '__main__':
    base = json.load(open(os.path.join(ROOT, 'tools', 'ch1_base.json'), encoding='utf-8'))
    w = copy.deepcopy(base)
    w.update({'kind': 'troemerei-ch1', 'title': '몽환의 트로이메라이 1장 (뼈대)', 'chapter': 1, 'startTime': '18:00', 'map': MAP,
              'notes': '1장 뼈대: 지도·기본 루트 일정(tools/ch1_schedule.py)·임시 사건 대본. 재판은 1장 초안 K1(tools/ch1_trial.py).',
              'facts': [], 'events': {}, 'markers': [], 'items': [], 'notices': [], 'slots': [], 'branches': [], 'scenes': [],
              'trials': [], 'cases': [], 'debugTalk': [], 'onComplete': [], 'debugFlags': ['secret_linen', 'secret_wine', 'court_open', 'court_warn1', 'court_warn2', 'court_over', 'ladder_gone'],
              'device': {'cellSeconds': 43200, 'cells': 8, 'graceSeconds': 60, 'cost': {'photo': 300, 'callMin': 600, 'locate': 10800}}})
    # 플레이어 성향 4축(왼쪽 극 = +, 시험 표시 연노랑 / 오른쪽 극 = −, 연두).
    # ll·rr = 크게 기울었을 때 화면 표시 낱말(12-02 사용자 ㄷ안: 약간 = 극 이름, 많이 = 다른 말, 가운데 = 중립. 화면에만 — AI 「나」 줄은 예전 문구)
    w['pers'] = {'axes': [{'id': 'e', 'l': '감정', 'r': '이성', 'll': '격정', 'rr': '냉철'}, {'id': 'b', 'l': '대담', 'r': '신중', 'll': '무모', 'rr': '소심'},
                          {'id': 'h', 'l': '진실', 'r': '실리', 'll': '결벽', 'rr': '타산'}, {'id': 'o', 'l': '자유', 'r': '질서', 'll': '방종', 'rr': '경직'}],
                 'max': 50, 'tiers': [10, 30], 'aiMax': 5,
                 # 코드 없는 자유 판정(p='감정+2')은 축마다 이 간격(초)에 한 번(12-02 사용자: 2시간에 1번 — 너무 쉽게 기울면 늘린다)
                 'freeGap': 7200}
    # 성향 사건(12-02 사용자 문2 ㄱ, 8개 모두): 두 가치가 부딪치는 순간. 열린 동안 화면이 메시지에 「성향+코드」를 넣고(로어북이 상황을 알려 줌),
    # AI가 p='K1P2:대담'처럼 답하면 사건마다 한 번만 w점 반영. from·until = 절대 초(1일 00:00 = 0)
    T_ = lambda d, hm: (d - 1) * 86400 + int(hm[:2]) * 3600 + int(hm[3:]) * 60
    w['pers']['events'] = [
        {'code': 'K1P1', 'axis': 'o', 'w': 3, 'from': T_(1, '18:30'), 'until': T_(2, '07:00'), 'sit': '1일 저녁 지배인의 규칙 공지(살인이 일어나면 재판, 팔찌는 체크아웃 때까지 풀지 않기)와 전지 나누기(지배인은 분배에 끼어들지 않음) 뒤, 규칙을 두고 이야기할 때', 'lt': '규칙의 빈틈을 따져 각자 판단하자고 한다', 'rt': '정해진 대로 따르자고 한다'},
        {'code': 'K1P2', 'axis': 'b', 'w': 3, 'from': T_(2, '07:00'), 'until': T_(2, '12:00'), 'sit': '아침 식사 때 진열장의 예비 전지 4개가 사라진 것이 알려진 뒤', 'lt': '모두 앞에서 바로 범인을 찾자고 나선다', 'rt': '사정을 더 알아본 뒤로 미루자고 한다'},
        {'code': 'K1P3', 'axis': 'h', 'w': 3, 'from': T_(2, '08:30'), 'until': T_(2, '20:20'), 'sit': '저스틴이 「우리끼리만 알자」고 한 이야기(직접 들었거나 전해 들은 것)를 다른 사람이 물어볼 때', 'lt': '들은 것을 털어놓는다', 'rt': '혼란을 막으려고 지킨다'},
        {'code': 'K1P4', 'axis': 'e', 'w': 3, 'from': T_(2, '07:00'), 'until': T_(2, '20:20'), 'sit': '누군가 다른 사람을 전지 도둑으로 의심하는 말을 할 때', 'lt': '의심받는 사람의 사정부터 감싼다', 'rt': '근거부터 따진다'},
        {'code': 'K1P5', 'axis': 'b', 'w': 3, 'from': T_(2, '19:30'), 'until': T_(2, '20:20'), 'sit': '바위 해안에서 저스틴의 팔찌와 전지가 발견되고, 해가 진 뒤 수색할 때', 'lt': '어두운 바위 해안·전망 바위로 바로 나선다', 'rt': '사람과 불빛을 갖추고 함께 간다'},
        {'code': 'K1P6', 'axis': 'h', 'w': 3, 'from': T_(2, '20:20'), 'until': T_(2, '23:00'), 'sit': '조사 시간에 가까운 사람에게 불리한 단서를 찾았을 때', 'lt': '모두에게 알린다', 'rt': '일단 혼자 쥐고 있는다'},
        {'code': 'K1P7', 'axis': 'o', 'w': 3, 'from': T_(2, '20:20'), 'until': T_(2, '23:00'), 'sit': '조사 시간에 다른 사람의 객실이나 물건을 살펴볼 때', 'lt': '허락 없이 살핀다', 'rt': '허락을 구한다'},
        {'code': 'K1P8', 'axis': 'o', 'w': 3, 'from': T_(2, '22:00'), 'until': T_(2, '23:00'), 'sit': '재판 직전, 누군가 「투표는 다수를 따르자」고 할 때', 'lt': '내 판단대로 하겠다고 한다', 'rt': '함께 정한 방식을 따른다'},
    ]
    w['flagNames'] = sorted(set((base.get('flagNames') or []) + ['secret_linen', 'secret_wine', 'court_open', 'court_warn1', 'court_warn2', 'court_over', 'ladder_gone']))
    def center(name):
        a = next(a for a in areas if a['name'] == name); return [(a['x0'] + a['x1']) // 2, (a['y0'] + a['y1']) // 2 + 1]
    # 시작 위치: 로비 진열장 바로 아래 칸(12-02: 고정 좌표 F1+18은 가로벽 3줄 뒤 벽 칸이 됨 → 조사 지점 기준으로)
    _case = next(l for l in landmarks if l['id'] == 'case'); _px, _py = _case['x'], _case['y'] + 1
    while rows[_py][_px] == '#': _py += 1
    w['player'] = dict(base['player'], x=_px, y=_py)
    # 남성 5명(본편 정본). 일정은 3단계에서 채운다.
    MEN = [('varun', '바룬 가스파르', ['바룬', '가스파르'], '바', '#c0392b', '#9a9a9a', '#b8302a', '인도계 모리셔스 · 34 · 라이프가드 — 말수가 적고 수칙을 지킨다', '지나갈게. 좀 비켜 줘.'),
           ('justin', '저스틴 트루먼', ['저스틴', '트루먼'], '저', '#d9532c', '#c8442a', '#7a1f2a', '미국 · 22 · 쿼터백 — 건방진 에이스, 처음 보는 사람에게도 별명을 붙인다', '헤이, 길 좀 터 줄래?'),
           ('freddie', '프레디 데이비스', ['프레디', '데이비스'], '프', '#c9c9d4', '#d8d8e0', '#2a3450', '영국 · 28 · 성우 — 과묵하고 무심하다', '……지나갈게. 비켜 줘.'),
           ('killian', '킬리언 하퍼', ['킬리언', '하퍼'], '킬', '#2d4fa8', '#2a4fb0', '#6a6a50', '아일랜드 · 32 · 베이시스트 — 대화를 정리하고 중재한다', '잠깐 지나가도 될까요?'),
           ('karim', '카림 아타르', ['카림', '아타르'], '카', '#1f6f6a', '#22222a', '#1f5a5a', '레바논 · 25 · 셰프 — 다정한 큰형, 겁이 많다', '미안, 잠깐 지나갈게. 비켜 줄래?')]
    tpl = base['npcs'][0]
    for id_, nm, call, sym, col, hair, cloth, prof, line in MEN:
        n = copy.deepcopy(tpl); n.update({'id': id_, 'name': nm, 'call': call, 'symbol': sym, 'color': col, 'hair': hair, 'cloth': cloth, 'sex': 'm',
                  'profile': prof, 'rel': {'trust': 50, 'affection': 50}, 'block': [[{'text': line, 'face': '기본'}]]})
        n.pop('alias', None); n['look'] = dict(n.get('look') or {}, g=0)
        w['npcs'].append(n)
    # 여성 6명은 시험판 인물을 바탕으로 하므로, 성격·말투가 바뀐 인물의 수첩 소개와 길 막힘 대사를 여기서 덮어쓴다(docs/story/CAST_v2.txt).
    def B(t, f='기본', **k): return dict({'text': t, 'face': f}, **k)
    WOMEN_FIX = {
        'mei': ('「프랑스 귀족 영애」 · 21 — 말끝이 「~데스와」', [
            [B('거기, 길을 막고 있는데스와. 잠깐 비켜 주시지 않겠사와요?', '미소', alt=[{'if': {'rel': {'trust': [4, 5]}}, 'text': '귀하, 거기 잠깐만 비켜 주는데스와~ 금방 끝나는데스와.', 'face': '웃음'},
                                                                  {'if': {'rel': {'trust': [1, 2]}}, 'text': '……길을 막고 계신데스와. 비켜 주시는 게 좋은데스와.', 'face': '불만', 'pose': 'crossed'}])],
            [B('두 번 말하게 하지 마시는데스와!', '불만', pose='crossed')],
            [B('야, 비키라니까! ……크흠, 비켜 주시는데스와.', '격노')]]),
        'ruoxi': ('중국 · 31 · 의사 — 밝고 사교적, 웃으며 사람을 떠본다', [
            [B('어머, 거기 볼일이 있는데. 잠깐만 비켜 줄래?', '미소', alt=[{'if': {'rel': {'trust': [4, 5]}}, 'text': '잠깐 그 자리 좀 빌릴게. 30초면 돼, 약속.', 'face': '미소'}])],
            [B('어라, 못 들은 척? 같은 말 두 번 하게 하네.', '의심')],
            [B('……거기서 안 비키는 이유, 궁금해지는데? 말해 볼래?', '하라구로', pose='think')]]),
        'odile': ('프랑스 · 27 · 마술사 — 텐션 높은 슴다체, 「관객님」', [
            [B('아핫! 관객님, 무대 한가운데 서 계심다? 잠깐 비켜 주시겠슴까?', '웃음', alt=[{'if': {'rel': {'trust': [4, 5]}}, 'text': '관객님~ 거기 잠깐만임다! 비켜 주시면 박수 쳐 드리겠슴다☆', 'face': '웃음'}])],
            [B('어라, 안 비켜 주심까? 이건 마술로도 안 되는데 말임다.', '곤란')],
            [B('……관객님, 이건 장난 아님다. 비켜 주십쇼.', '불만', pose='crossed')]]),
    }
    for n in w['npcs']:
        if n['id'] in WOMEN_FIX: n['profile'], n['block'] = WOMEN_FIX[n['id']]
    spots = {'suzune': '정원', 'mei': '로비', 'ruoxi': '라운지 바', 'seoha': '2층 복도', 'clara': '라운지 바', 'odile': '연회장',
             'varun': '수영장', 'justin': '로비', 'freddie': '라운지 바', 'killian': '연회장', 'karim': '주방'}
    used = set()
    for n in w['npcs']:
        x, y = center(spots.get(n['id'], '로비'))
        while (x, y) in used or rows[y][x] == '#' or (x, y) == (w['player']['x'], w['player']['y']): x += 1
        used.add((x, y)); n.update({'x': x, 'y': y, 'agenda': SCH.agenda(n['id'], {l['id'] for l in landmarks}), 'notes': [], 'knows': []})
        if n['id'] in SCH.AVOID: n['avoid'] = SCH.AVOID[n['id']]
        n['knows'] = SCH.KNOWS.get(n['id'], [])
        if n['id'] == 'justin': n['band'] = {'flag': 'band_thrown', 'at': 'shore_ledge'}   # 위치 조회는 팔찌 자리를 가리킨다
        if n['id'] == 'mei': n['short'] = '메이'   # 정체를 밝힌 뒤 이름표
    # 본편 1장 재판(초안) — tools/ch1_trial.py.
    import ch1_trial as TRI
    LM = {l['id']: (l['x'], l['y']) for l in landmarks}
    K = TRI.trial(LM)
    rb = [i for i, ph in enumerate(K['phases']) if ph['type'] == 'rebut']
    w['trials'] = [K]
    w['events'] = {}
    for i in rb:
        ph = K['phases'][i]
        w['events'][ph['event']] = {'kinds': ['R'], 'npcs': [ph['npc']], 'trial': 'K1', 'phase': i}
        w['events'][ph['holdEvent']] = {'kinds': ['R'], 'npcs': [ph['npc']], 'trial': 'K1', 'phase': i, 'hold': True}
    w['flagNames'] = sorted(set(w['flagNames'] + ['k1_done']))
    # 비밀 로어북 해금(12-06 사용자 답, docs/systems/SECRET_UNLOCK_CH1.md): 조건이 맞으면 머리말에 표식 → 「현재 유저 입력만」 비밀 로어북이 켜진다.
    #  메이벨 정체: 조사 시간(2일 20:20 이후) + 메이벨 신뢰 「신뢰」(4단계) 이상이면 #메이해금. AI가 실제로 밝혀 e='MEI_REAL'을 붙이면 깃발 mei_real → 그 뒤로 #메이정체.
    #  바룬 과거: 재판 K1에서 바룬 고백 단계(28단계 — ch1_trial.py에 'mark': 'barun_confess')를 지난 뒤, 또는 재판이 끝난 뒤(k1_done) #바룬과거.
    #  윤서하 신분·저스틴 능력의 한계·저스틴 부상: 1장에서는 해금하지 않는다(서하는 이후 장에서 신뢰 「신뢰」 이상 — 사용자).
    w['unlocks'] = [
        {'token': '#메이해금', 'when': {'after': '2일 20:20', 'rel': {'npc': 'mei', 'scale': 'trust', 'min': 4}, 'notFlag': 'mei_real'}},
        {'token': '#바룬과거', 'when': [{'trialAfterMark': {'code': 'K1', 'mark': 'barun_confess'}}, {'flag': 'k1_done'}]},
    ]
    w['events']['MEI_REAL'] = {'kinds': ['T', 'R'], 'npcs': ['mei'], 'flag': 'mei_real', 'log': '메이벨이 본명과 내력을 밝혔다'}
    w['markers'] = (w.get('markers') or []) + [{'flag': 'mei_real', 'token': '#메이정체'}]
    w['flagNames'] = sorted(set(w['flagNames'] + ['mei_real']))
    w['items'] = [{'id': 'band_log', 'name': '저스틴의 팔찌 기록', 'at': None, 'desc': '06:00 전지 교체 · 18:00 전지 교체 · 18:40 해제 감지 (그 뒤 기록 없음)'}] + TRI.ITEMS
    # 기본 루트 일정·공지·물건·사건(시간표 v2.1)
    w['notices'] = SCH.NOTICES
    w['facts'] = SCH.FACTS
    w['items'] += SCH.ITEMS
    w['cases'] = [SCH.CASE]
    w['trials'] = [SCH.CASE_TRIAL] + w['trials']
    # 1일 저녁 장면(12-03): 18:30 규칙 안내(D1A)·19:00 저녁(D1B) — 시각으로 여는 연회장 소집 + 장면. 대본은 tools/ch1_day1.py
    import ch1_day1 as D1
    w['trials'] = D1.trials() + w['trials']
    w['cases'] = D1.cases(SCH.CASE['gather']['weights']) + w['cases']
    w['flagNames'] = sorted(set(w['flagNames'] + D1.flags()))
    _st = D1.search_tasks()   # 12-07 전지 찾기 수색 중 인물들이 둘러보는 방(임시)
    for n in w['npcs']: n['agenda'] = n.get('agenda', []) + _st.get(n['id'], [])
    # 조사 단계는 종류로 찾는다(앞에 자유 선택 단계가 끼어도 지급이 빠지지 않게). K1은 재판장에 들어가야 열린다(defer).
    SCH.CASE_TRIAL['then'] = [{'code': 'K1', 'defer': True}]; next(p for p in SCH.CASE_TRIAL['phases'] if p['type'] == 'investigate')['grant'] = TRI.GRANT
    # 마중 대사(AI 없음): fetch[부탁 차례]. {{user}} = 플레이어 이름. 화보다 걱정 위주, 인물 말투대로.
    FETCH = {
        'suzune': [['{{user}} 씨, 여기 계셨네요. ……다들 재판장으로 내려갔어요. 같이 가실래요?', '미소'], ['{{user}} 씨, 혹시 어디 불편하세요? 저, 기다릴게요. 그래도 너무 늦으면 안 될 것 같아서요.', '곤란'], ['{{user}} 씨……! 지배인이 계속 이름을 부르고 있어요. 제발 같이 가요.', '슬픔']],
        'killian': [['{{user}} 씨, 재판장 쪽으로 다들 모였어요. 아직 시간은 있으니까, 천천히 같이 내려가요.', '미소'], ['{{user}} 씨, 혹시 뭘 더 확인하고 계신 거예요? 순서대로 정리해 보면 재판장에서도 할 수 있어요.', '진지'], ['{{user}} 씨, 이제 정말 가야 해요. 늦으면 모두가 곤란해져요.', '곤란']],
        'karim': [['{{user}}, 여기 있었구나. 다들 지하로 내려갔어. ……솔직히 나도 혼자 내려가긴 좀 무서워서. 같이 갈래?', '곤란'], ['{{user}}, 괜찮아? 얼굴이 안 좋은데. 내려가서 앉아 있자, 응?', '곤란'], ['{{user}}! 지배인이 네 이름 부르는 거 들었지? 괘, 괜찮아. 같이 가 줄게.', '패닉']],
        'mei': [['귀하, 여기서 뭐 하는데스와? 다들 재판장으로 내려간데스와.', '의심'], ['아직도 여기 있는데스와? ……귀하가 걱정돼서 온 건 아니와요! 다른 분들이 기다리고 계시니까요!!', '부끄러움'], ['야, 빨리 가자니까! ……크흠, 지배인이 화내기 전에 가는 게 좋은데스와.', '격노']],
        'odile': [['아핫, 관객님 발견임다! 재판장 쪽 무대가 곧 열린다는데 안 가심까?', '웃음'], ['관객님, 혹시 길 잃으셨슴까? 제가 안내해 드릴 수 있슴다☆', '미소'], ['……관객님, 이건 진짜 장난 아님다. 다들 기다리고 있슴다.', '진지']],
        'varun': [['{{user}}. 재판장으로 가자. 다들 벌써 내려갔어.', '기본'], ['아직 여기 있었어? ……같이 가자. 혼자 다니면 위험해.', '진지'], ['{{user}}, 이번엔 진짜 가야 해. 지배인이 계속 부르고 있어.', '진지']],
        'ruoxi': [['어머, 여기 있었네. 다들 재판장이야. 혹시 일부러 늦게 가는 작전?', '미소'], ['아직도? 뭐 찾는 거 있으면 같이 찾아 줄까. 대신 재판장 가는 길에.', '하라구로'], ['{{user}}, 농담 그만하고 가자. 지배인이 네 이름 부르는 거, 나 별로 안 좋아.', '진지']],
        'clara': [['{{user}} 씨, 재판장에 모두 모였습니다. 함께 가시겠습니까?', '기본'], ['{{user}} 씨, 늦으시는 이유가 있다면 말씀해 주십시오. 기다리는 쪽도 사정을 알아야 합니다.', '진지'], ['{{user}} 씨, 지금 가셔야 합니다. 더 늦으면 모두에게 불공정합니다.', '불만']],
        'freddie': [['……재판장. 다들 갔어.', '기본'], ['……안 가?', '기본'], ['……가자. 아까부터 방송에 네 이름 계속 나와.', '곤란']],
        'seoha': [['당신, 재판장 안 가?', '기본'], ['아직 여기서 뭐 해? 볼 게 남았으면 말해. 같이 보고 내려가게.', '의심'], ['당신 이름 세 번째야. 가자.', '진지']],
    }
    for n in w['npcs']:
        if n['id'] in FETCH: n['fetch'] = [[{'text': t, 'face': f}] for t, f in FETCH[n['id']]]
    fl = ['spares_taken', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'spares_hidden', 'suzune_told', 'j_top', 'j_checked', 'justin_fell', 'band_thrown', 'justin_dead']
    fl += ['court_call1', 'court_call2', 'court_call3', 'court_force']
    w['flagNames'] = sorted(set(w['flagNames'] + fl)); w['debugFlags'] = w['debugFlags'] + fl
    # 디버그 대화(AI 없이 관계 단계별 인사·연출 시험, tools/ch1_debugtalk.py)
    import ch1_debugtalk; w['debugTalk'] = ch1_debugtalk.debug_talk()
    # 체험판에서 넘어온 찌꺼기 정리(2026-11-29 사용자 승인): 1장에서 안 쓰는 체험판 깃발 5개, 인물 대체 외형 값(look — 보행 도트가 없을 때만 쓰던 값).
    # 세계 지문이 바뀌어 이전 버전 상태 코드(옛 대화방)는 읽지 못한다. 상태 코드 기능 자체에는 영향 없음.
    DROP = {'brooch_gone', 'mei_early', 'recital_done', 'trial_brooch_done', 'trial_only'}
    w['flagNames'] = [f for f in w['flagNames'] if f not in DROP]; w['debugFlags'] = [f for f in w.get('debugFlags', []) if f not in DROP]
    for n in w['npcs']: n.pop('look', None)
    # 12-01 맵 확대(1층·2층·지하·전망 바위 쪽, 거리 약 1.3배)에 맞춰 걸음을 0.75배로 — 예전 걷는 시간과 비슷하게(마중·모이기·시간표)
    WALK = 0.75
    for n in w['npcs']: n['stepSeconds'] = max(3, round((n.get('stepSeconds') or 7) * WALK))
    json.dump(w, open(os.path.join(ROOT, 'src', 'world_ch1.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    print('world_ch1.json:', W_, 'x', H_, '방', len(areas), '조사 지점', len(landmarks), '계단', len(links), '숨은 공간', len(secrets))
