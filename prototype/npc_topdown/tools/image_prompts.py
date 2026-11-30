"""배경·증거 프롬프트 완성본 만들기: docs/art/IMAGE_PROMPTS_CH1.md의 블록을 이어 붙여 docs/art/IMAGE_PROMPTS_CH1_FULL.md로.

사용: python3 tools/image_prompts.py
  완성본 = [작가·퀄리티 블록] + [공통 블록] + [장소/물건 태그]. 이름 옆 ☾(창 없는 곳)은 공통 블록에서 `day, natural light,`를 뺀다.
  증거의 한글 설명(생김새·들어가야 할 것·들어가면 안 되는 것)은 아래 NOTES. 블록·태그를 고치려면 IMAGE_PROMPTS_CH1.md를 고치고 다시 돌린다.
"""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', '..', '..', 'docs', 'art', 'IMAGE_PROMPTS_CH1.md')
OUT = os.path.join(HERE, '..', '..', '..', 'docs', 'art', 'IMAGE_PROMPTS_CH1_FULL.md')
t = open(SRC, encoding='utf-8').read()
def block(title):
    m = re.search(r'## ' + re.escape(title) + r'[^\n]*\n```\n(.*?)\n```', t, re.S); return m.group(1).strip()
ART, BG, BGUC, EV, EVUC = block('작가·퀄리티 블록'), block('배경 공통 블록'), block('배경 제외 프롬프트(UC)'), block('증거 공통 블록'), block('증거 제외 프롬프트(UC)')
items = re.findall(r'\n(\d\d)\. \*\*(.+?)\*\*(.*?)\n```\n(.*?)\n```', t, re.S)
bg_part, ev_part = t.split('## 증거 14장')[0], t.split('## 증거 14장')[1]
bgs = [(n, name, tail, tags) for n, name, tail, tags in items if '\n%s. **%s**' % (n, name) in bg_part]
evs = [(n, name, tail, tags) for n, name, tail, tags in items if '\n%s. **%s**' % (n, name) in ev_part]

NOTES = {   # 증거 id → (생김새, 들어가야 할 것, 들어가면 안 되는 것, 상태)
 'band': ('검은 무광 손목 팔찌. 작은 직사각형 화면, 얇은 은색 테두리. 화면은 꺼짐.', '모든 참가자가 차는 같은 팔찌라는 느낌(장식 없음).', '글자·숫자·로고, 사람 손·팔.', '사건 전 장면(18:30 규칙 공지·전지 분배)용 — 지금 게임엔 아직 없음'),
 'band_open': ('위 팔찌의 옆면에서 전지 서랍이 튀어나온 모습. 서랍 안은 비어 있음.', '옆면 서랍(전지 칸)이 열려 있음이 한눈에 보일 것.', '전지가 들어 있는 모습, 글자, 손.', '사건 전 장면용 — 지금 게임엔 아직 없음'),
 'battery': ('작고 납작한 직사각형 전지 1개. 은색 금속 몸체, 금색 접점.', '딱 1개.', '여러 개, 상표·글자·숫자, 손.', '게임에 있음 — 숨긴 전지 3곳(전망 바위·리넨실 틈·와인 저장고 틈) 공용'),
 'case_empty': ('작은 유리 진열장. 안쪽에 전지를 꽂는 빈 홈이 한 줄(4칸).', '홈이 비어 있음(전지 4개가 사라진 상태), 나무 받침.', '전지, 깨진 유리, 글자·가격표.', '게임에 있음'),
 'roster': ('종이 한 장. 표 칸만 흐리게 그려진 빈 양식, 살짝 구겨짐.', '빈 표.', '글자·이름·숫자(화면이 얹음).', '사건 전 장면용 — 지금 게임엔 아직 없음'),
 'rule_card': ('두꺼운 고급 호텔 카드. 크림색 종이, 금박 테두리, 돋을새김.', '아무것도 안 적힌 카드.', '글자·문장·로고, 진행자 정체를 떠올리게 하는 문양(맥·꿈 상징 등).', '사건 전 장면용 — 지금 게임엔 아직 없음'),
 'band_log': ('저스틴의 팔찌. 화면이 켜져 기록 목록 줄이 빛남(내용은 빈 줄).', '켜진 화면, 목록처럼 보이는 빈 줄.', '읽히는 글자·시각·숫자(화면이 기록을 얹음), 손.', '게임에 있음'),
 'freddie_log': ('프레디의 팔찌. 화면에 섬 지도와 위치 점.', '—', '—', '**보류**(12-01 동업자 GPT: 지금 요청서대로 붉은 위치 점을 그리면 GPT가 찾은 모순이 원화에 굳어짐 — 모순 내용 확정 뒤 다시 정함)'),
 'justin_band': ('잠금이 풀린 팔찌와 그 옆의 작은 전지 4개(팔찌 안의 1개와 합쳐 5개). 바닷물에 젖어 물방울.', '풀린 팔찌, 옆 전지 정확히 4개, 젖은 느낌.', '피·시신·손, 5개를 넘는 전지, 글자.', '게임에 있음(바위 해안 물가 바위턱에서 발견)'),
 'tide_chart': ('비바람에 바랜 나무 표지판. 물결 그림 칸만 있고 글자는 없음.', '물때를 알리는 표지판이라는 느낌(물결 그림).', '읽히는 글자·숫자(시각은 화면이 얹음 — 관찰하면 내용이 뜸).', '게임에 있음(바위 해안)'),
 'suzune_sketch': ('펼친 스케치북에 연필로 그린 바위 해안 풍경. 스프링 제본, 연필.', '바위 해안 풍경만.', '사람·저스틴의 모습(힌트가 되면 안 됨), 읽히는 글자·시각(화면이 얹음).', '게임에 있음'),
 'ladder': ('둘둘 말린 밧줄 사다리. 나무 발판, 굵은 삼끈, 끝이 해짐.', '걷어 올려 말아 둔 모습.', '사람·손, 끊어진 칼자국처럼 단정하는 표현.', '게임에 있음'),
 'slope_prints': ('밤, 손전등 불빛 아래 이끼·진흙 비탈의 신발 자국. 올라간 자국과 내려온 자국.', '오르내린 방향이 다른 자국, 한 사람 분량.', '사람·발, 여러 사람의 자국, 피.', '게임에 있음(장면형 — 단색 배경 대신 근접 장면)'),
 'body_spot': ('밤, 바위 끝에서 손전등으로 내려다본 좁은 바위틈. 안에 검은 바닷물이 고임.', '위에서 내려다보는 시점, 손전등 빛, 젖은 바위.', '시신·피·사람의 몸(고어·노출 그림은 공개 금지 규칙). 물속에 무엇이 있는지 보이지 않게.', '게임에 있음(장면형)'),
}
ids = re.findall(r'\(`(\w+)`\)', ev_part)
L = ['# 1장 배경·증거 프롬프트 완성본 (자동 생성 — 손으로 고치지 않는다)', '',
     '`prototype/npc_topdown/tools/image_prompts.py`가 [IMAGE_PROMPTS_CH1.md](IMAGE_PROMPTS_CH1.md)의 블록을 이어 붙여 만든다. 블록·태그를 고치려면 그 문서를 고치고 다시 돌린다.', '',
     '- **배경 %d장**: 세로 832×1216, 낮(☾ 창 없는 곳은 `day, natural light,` 뺌), 인물 없음. 객실 12개 1장 공용, 지하 계단참은 지하 복도 공용.' % len(bgs),
     '- **증거 %d장**: 정사각 1024×1024, 물건 하나 가운데, 글자 없음. 게임에 이미 있는 것 10장(전지 1장은 3곳 공용) + 사건 전 장면용 4장. 그중 「프레디의 팔찌 기록」은 보류.' % len(evs),
     '- 대화 배경은 그 장소에 있다는 분위기용 — 특정 소품을 강조하거나 위치를 지시하지 않는다(사건 물건은 증거 그림으로).', '',
     '## 배경 제외 프롬프트(UC)', '```', BGUC, '```', '', '## 증거 제외 프롬프트(UC)', '```', EVUC, '```', '']
for n, name, tail, tags in bgs:
    dark = '☾' in tail
    common = BG.replace(' day, natural light,', '') if dark else BG
    L += ['=' * 66, '배경 %s %s%s' % (n, name, ' (창 없음)' if dark else ''), '=' * 66, ART + ' ' + common + ' ' + tags.strip(), '']
for (n, name, tail, tags), i in zip(evs, ids):
    look, must, never, state = NOTES.get(i, ('', '', '', ''))
    L += ['=' * 66, '증거 %s %s (`%s`) — %s' % (n, name, i, state), '=' * 66,
          '- 생김새: ' + look, '- 들어가야 할 것: ' + must, '- 들어가면 안 되는 것: ' + never, '']
    ev = 'no humans, scenery, detailed,' if '장면형' in name else EV   # 장면형은 단색 배경 대신 근접 장면
    if i != 'freddie_log': L += [ART + ' ' + ev + ' ' + tags.strip() + ('' if tags.strip().endswith(',') else ','), '']
    else: L += ['(보류 — 프롬프트는 모순 정리 뒤 다시 씀)', '']
open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
print('배경', len(bgs), '증거', len(evs), '→', os.path.normpath(OUT))
