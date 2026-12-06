"""1장 UUMMAI 등록본 자동 생성 (12-06, 12-03 건의 수락 — 문1 ㄱ: 등록본에만 있던 부분을 저장소 정본으로).

  python3 -I tools/registration/build_ch1.py [출력 폴더] [--check | --pasted [항목 이름 ...]]
    출력 폴더 기본: C:/Work/Troemerei/트로이메라이_1장_등록본
    --check: 파일을 쓰지 않고, UUMMAI에 다시 붙여 넣을 항목(본문·키워드가 바뀐 것, 새 항목, 지울 항목)만 골라 보여 준다.
             기준은 registration/ch1/pasted.json(UUMMAI에 붙여 넣은 판의 지문). 출력 폴더가 낡았는지도 한 줄로 알린다.
    --pasted: 사용자가 UUMMAI에 붙여 넣었다고 확인해 준 뒤에 돌린다 — pasted.json을 지금 정본으로 갱신(이름을 주면 그 항목만, 본문은 MAIN.txt).
    (12-06 건의 수용) 순서: 저장소 정본 고침 → --check(다시 붙여 넣을 항목 확인) → 생성(도우미 HTML 맨 위에 그 항목만 모임)
                          → 사용자가 UUMMAI에 붙여 넣음 → --pasted.

정본(고칠 곳은 여기 한 곳):
- 본문 MAIN.txt            ← registration/ch1/MAIN.txt (동업자가 줄여 쓴 등록용 본문, 12-06부터 저장소 정본)
- 비밀 2항목(메이벨 정체·바룬 과거) ← CAST_v2 ③ 항목 13·15(의존 로어북·제외 키워드 포함, 12-06)
- 인물 12항목              ← docs/story/CAST_v2.txt ②의 [항목 1~12] 내용 + docs/prompt/MAIN_PROMPT_v3.txt §6의 그 인물 한 줄(맨 앞)
                             — 작가용 「성향 참고」 줄만 넣지 않는다. 키워드는 registration/ch1/keyword_overrides.json이 있으면 그것으로(등록용 조정)
- 사건 2항목(조사·재판)    ← registration/ch1/case_entries.json
- 기억 11·성향 8항목       ← prototype/npc_topdown/dist/MEMORY_LOREBOOK_ch1.txt (게임 빌드가 만드는 기억 로어북)
결과: MAIN.txt, LOREBOOK.json(항목 대조용), 등록 도우미.html(항목별 이름·키워드·본문 복사 버튼).
"""
import hashlib, html, json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
CHECK = '--check' in sys.argv
PASTED = '--pasted' in sys.argv
args = [a for a in sys.argv[1:] if not a.startswith('--')]
if PASTED: OUT, PASTED_ONLY = 'C:/Work/Troemerei/트로이메라이_1장_등록본', args   # --pasted 뒤 인자는 항목 이름
else: OUT, PASTED_ONLY = (args[0] if args else 'C:/Work/Troemerei/트로이메라이_1장_등록본'), []
PASTED_FILE = os.path.join(ROOT, 'registration/ch1/pasted.json')
MAIN_KEY = 'MAIN.txt'
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
SCOPE = '현재 유저 입력만'
_ko = os.path.join(ROOT, 'registration/ch1/keyword_overrides.json')
KEY_OVR = json.load(open(_ko, encoding='utf-8')) if os.path.exists(_ko) else {}


def cast_entries():
    t = rd('docs/story/CAST_v2.txt')
    sec = t[t.index('② 인물 로어북'):]
    sec = sec[:sec.index('==================================================================', sec.index('[항목 12]'))]
    main = rd('docs/prompt/MAIN_PROMPT_v3.txt')
    out = []
    for m in re.finditer(r'\[항목 (\d+)\] 이름: ([^\n]+)\n- 키워드: ([^\n]+?) / 검색 범위: [^\n]+\n- 내용:\n(.*?)(?=\n\[항목 |\Z)', sec, re.S):
        title, keys, body = m.group(2).strip(), [k.strip() for k in m.group(3).split(',')], m.group(4).strip()
        lines = [l for l in body.split('\n') if l.strip() and not l.startswith('성향 참고 —')]
        name = title.split('·', 1)[1].strip()
        short = re.search(r'^- ' + re.escape(name) + r'(?:\([^)]*\))?: (.+)$', main, re.M)
        if short: lines.insert(0, short.group(1).strip())
        keys = KEY_OVR.get(title, keys)   # 등록용 키워드 조정(registration/ch1/keyword_overrides.json)
        out.append({'group': '인물', 'title': title, 'keywords': keys, 'scope': SCOPE, 'body': '\n'.join(lines)})
    return out


# 비밀 로어북(CAST_v2 ③) 중 등록할 것 — 12-06 사용자 「넣는다」: 해금 표식이 화면에 구현된 메이벨 정체(13)·바룬 과거(15)만.
#  윤서하 신분(14)·저스틴 2개(16·17)는 1장에서 해금하지 않으므로 넣지 않는다(docs/systems/SECRET_UNLOCK_CH1.md).
SECRETS = ['비밀 · 메이벨 정체', '비밀 · 바룬 과거']


def secret_entries():
    t = rd('docs/story/CAST_v2.txt'); sec = t[t.index('③ 비밀 로어북'):]; sec = sec[:sec.index('④~⑦')]
    out = []
    for m in re.finditer(r'\[항목 \d+\] 이름: ([^\n]+)\n- 키워드: ([^\n]+?) / 검색 범위: [^\n/]+/ 의존 로어북: ([^\n/]+?) / 제외 키워드: ([^\n]+)\n- 내용:\n(.*?)(?=\n\[항목 |\n=+|\Z)', sec, re.S):
        title = m.group(1).strip()
        if title not in SECRETS: continue
        out.append({'group': '비밀', 'title': title, 'keywords': [k.strip() for k in m.group(2).split(',')], 'scope': SCOPE,
                    'depends': m.group(3).strip(), 'exclude': [k.strip() for k in m.group(4).split(',')], 'body': m.group(5).strip()})
    assert len(out) == len(SECRETS), ('비밀 항목을 다 못 찾음', [x['title'] for x in out])
    return out


def memory_entries():
    t = rd('prototype/npc_topdown/dist/MEMORY_LOREBOOK_ch1.txt'); out = []
    for m in re.finditer(r'\[항목\] 이름: ([^\n]+)\n- 키워드: ([^\n]+?) / 검색 범위: [^\n]+\n- 내용:\n(.*?)(?=\n\[항목\]|\Z)', t, re.S):
        title = m.group(1).strip()
        out.append({'group': '기억' if title.startswith('기억') else '성향', 'title': title, 'keywords': [m.group(2).strip()], 'scope': SCOPE, 'body': m.group(3).strip()})
    return out


def build():
    case = json.load(open(os.path.join(ROOT, 'registration/ch1/case_entries.json'), encoding='utf-8'))
    return rd('registration/ch1/MAIN.txt'), cast_entries() + secret_entries() + case + memory_entries()


h12 = lambda s: hashlib.sha1(s.encode('utf-8')).hexdigest()[:12]
FIELD_NAME = {'b': '본문', 'k': '키워드', 's': '검색 범위', 'd': '의존·제외'}


def fingerprints(main, L):
    """UUMMAI에 붙여 넣는 칸마다 지문(sha1 앞 12자). 내용은 저장하지 않는다 — 내용 정본은 저장소 원본."""
    fp = {MAIN_KEY: {'b': h12(main)}}
    for x in L:
        fp[x['title']] = {'b': h12(x['body']), 'k': h12(', '.join(x['keywords'])), 's': h12(x['scope'])}
        if x.get('depends'): fp[x['title']]['d'] = h12(x['depends'] + '|' + ', '.join(x['exclude']))
    return fp


def to_repaste(main, L):
    """[(이름, 바뀐 칸 목록 또는 '새 항목')], [UUMMAI에서 지울 항목] — pasted.json 기준."""
    old = json.load(open(PASTED_FILE, encoding='utf-8')) if os.path.exists(PASTED_FILE) else {}
    old = {k: v for k, v in old.items() if not k.startswith('_')}
    now, out = fingerprints(main, L), []
    for t, f in now.items():
        if t not in old: out.append((t, '새 항목')); continue
        diff = [FIELD_NAME[k] for k in f if old[t].get(k) != f[k]]
        if diff: out.append((t, diff))
    return out, [t for t in old if t not in now]


def helper_html(main, L, repaste=()):
    e = html.escape
    mark = {t for t, _ in repaste}
    def field(label, text): return '<div class="field"><button>복사</button><strong>%s</strong><pre>%s</pre></div>' % (label, e(text))
    parts = ['<!doctype html><html lang="ko"><meta charset="utf-8"><title>몽환의 트로이메라이 1장 등록 도우미</title>',
             '<style>body{font-family:"Malgun Gothic",sans-serif;max-width:900px;margin:20px auto;padding:0 12px;background:#f6f3ee}details{background:#fff;margin:6px 0;border-radius:6px;padding:6px 10px}summary{cursor:pointer;font-weight:700}summary small{color:#888;font-weight:400}.field{position:relative;margin:8px 0}.field strong{display:block;font-size:12px;color:#555}.field pre{white-space:pre-wrap;background:#faf8f4;border:1px solid #ddd;padding:8px;margin:2px 0 0;font-size:13px}.field button{position:absolute;right:0;top:0}h2{margin-top:24px}</style>',
             '<h1>몽환의 트로이메라이 · 1장 등록 도우미</h1><p>저장소 정본에서 자동 생성(tools/registration/build_ch1.py). 직접 고치지 말고 저장소 파일을 고친 뒤 다시 만든다.</p>',
             ]
    def entry(x, open_=False):
        star = '★ ' if x['title'] in mark else ''
        return '<details%s><summary>%s%s <small>%d자</small></summary>%s%s%s%s</details>' % (
            ' open' if open_ else '', star, e(x['title']), len(x['body']), field('이름', x['title']), field('키워드 (개별 OR)', ', '.join(x['keywords'])), (field('의존 로어북', x['depends']) + field('제외 키워드', ', '.join(x['exclude']))) if x.get('depends') else '', field('본문', x['body']))
    def main_box(open_=False):
        star = '★ ' if MAIN_KEY in mark else ''
        return '<details%s><summary>%sMAIN.txt <small>%d자</small></summary>%s</details>' % (' open' if open_ else '', star, len(main), field('본문', main))
    if repaste:
        parts.append('<h2 style="color:#b33">★ UUMMAI에 다시 붙여 넣을 항목 (%d)</h2><p>바뀐 칸만 붙여 넣으면 된다. 아래 전체 목록에도 ★로 표시.</p><ul>' % len(repaste))
        parts += ['<li>%s — %s</li>' % (e(t), e(c if isinstance(c, str) else '·'.join(c) + ' 바뀜')) for t, c in repaste]
        parts.append('</ul>')
        byt = {x['title']: x for x in L}
        parts += [main_box(True) if t == MAIN_KEY else entry(byt[t], True) for t, _ in repaste]
    else:
        parts.append('<p><b>다시 붙여 넣을 항목 없음</b> — UUMMAI에 붙여 넣은 판과 같다.</p>')
    parts.append('<h2>본문</h2>' + main_box())
    for g in ['인물', '비밀', '사건', '기억', '성향']:
        es = [x for x in L if x['group'] == g]
        if not es: continue
        parts.append('<h2>%s (%d)</h2>' % (g, len(es)))
        parts += [entry(x) for x in es]
    parts.append("<script>document.addEventListener('click',async e=>{if(e.target.tagName!=='BUTTON')return;const b=e.target,p=b.parentNode.querySelector('pre');try{await navigator.clipboard.writeText(p.textContent);b.textContent='복사됨'}catch{const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='선택됨 · 직접 복사'}})</script></html>")
    return ''.join(parts)


def folder_stale(main, L):
    """출력 폴더(등록 도우미)가 지금 정본과 다른 항목 수. 폴더가 없으면 None."""
    try:
        old_main = open(os.path.join(OUT, 'MAIN.txt'), encoding='utf-8').read()
        old = {x['title']: x for x in json.load(open(os.path.join(OUT, 'LOREBOOK.json'), encoding='utf-8'))}
    except FileNotFoundError: return None
    n = int(old_main != main) + sum(1 for x in L if old.get(x['title']) != x)
    return n + sum(1 for t in old if t not in {x['title'] for x in L})


def check(main, L):
    rep, gone = to_repaste(main, L)
    print('UUMMAI에 다시 붙여 넣을 항목 (기준: registration/ch1/pasted.json):')
    for t, c in rep: print('  ★', t, '—', c if isinstance(c, str) else '·'.join(c) + ' 바뀜')
    for t in gone: print('  ✗', t, '— 정본에 없음(UUMMAI에서 지우거나 끄기)')
    if not rep and not gone: print('  없음 — 붙여 넣은 판과 같다')
    print('전체 %d항목 + 본문 중 다시 붙여 넣기 %d, 지우기 %d' % (len(L), len(rep), len(gone)))
    n = folder_stale(main, L)
    print('등록본 폴더:', '없음 — 생성 필요' if n is None else ('최신' if n == 0 else '%d곳 낡음 — 인자 없이 다시 돌려 생성' % n), '(%s)' % OUT)


def mark_pasted(main, L, only):
    now = fingerprints(main, L)
    old = json.load(open(PASTED_FILE, encoding='utf-8')) if os.path.exists(PASTED_FILE) else {}
    bad = [t for t in only if t not in now]
    if bad: print('정본에 없는 이름(아무것도 안 고침):', ', '.join(bad)); sys.exit(1)
    if only: new = dict(old); new.update({t: now[t] for t in only})
    else: new = {'_설명': old.get('_설명', '')}; new.update(now)
    if not new['_설명']: new['_설명'] = 'UUMMAI에 붙여 넣은 판의 칸별 지문(sha1 앞 12자: b 본문·k 키워드·s 검색 범위). tools/registration/build_ch1.py --pasted가 고친다. 직접 고치지 않는다.'
    open(PASTED_FILE, 'w', encoding='utf-8', newline='\n').write(json.dumps(new, ensure_ascii=False, indent=1) + '\n')
    print('붙여 넣음으로 기록:', ', '.join(only) if only else '전체 %d항목 + 본문' % len(L))


if __name__ == '__main__':
    main, L = build()
    if CHECK: check(main, L); sys.exit(0)
    if PASTED: mark_pasted(main, L, PASTED_ONLY); sys.exit(0)
    rep, gone = to_repaste(main, L)
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, 'MAIN.txt'), 'w', encoding='utf-8', newline='\n').write(main)
    open(os.path.join(OUT, 'LOREBOOK.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(L, ensure_ascii=False, indent=1) + '\n')
    open(os.path.join(OUT, '등록 도우미.html'), 'w', encoding='utf-8', newline='\n').write(helper_html(main, L, rep))
    print('등록본 생성:', OUT, '· 항목', len(L), '· 본문', len(main), '자', '· 다시 붙여 넣을 항목', len(rep) + len(gone))
