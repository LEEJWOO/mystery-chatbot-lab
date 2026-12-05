"""1장 UUMMAI 등록본 자동 생성 (12-06, 12-03 건의 수락 — 문1 ㄱ: 등록본에만 있던 부분을 저장소 정본으로).

  python3 -I tools/registration/build_ch1.py [출력 폴더] [--check]
    출력 폴더 기본: C:/Work/Troemerei/트로이메라이_1장_등록본
    --check: 파일을 쓰지 않고, 지금 출력 폴더의 등록본과 항목별로 비교만 한다.

정본(고칠 곳은 여기 한 곳):
- 본문 MAIN.txt            ← registration/ch1/MAIN.txt (동업자가 줄여 쓴 등록용 본문, 12-06부터 저장소 정본)
- 인물 12항목              ← docs/story/CAST_v2.txt ②의 [항목 1~12] 내용 + docs/prompt/MAIN_PROMPT_v3.txt §6의 그 인물 한 줄(맨 앞)
                             — 작가용 「성향 참고」 줄만 넣지 않는다. 키워드는 registration/ch1/keyword_overrides.json이 있으면 그것으로(등록용 조정)
- 사건 2항목(조사·재판)    ← registration/ch1/case_entries.json
- 기억 11·성향 8항목       ← prototype/npc_topdown/dist/MEMORY_LOREBOOK_ch1.txt (게임 빌드가 만드는 기억 로어북)
결과: MAIN.txt, LOREBOOK.json(항목 대조용), 등록 도우미.html(항목별 이름·키워드·본문 복사 버튼).
"""
import html, json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
OUT = args[0] if args else 'C:/Work/Troemerei/트로이메라이_1장_등록본'
CHECK = '--check' in sys.argv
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


def memory_entries():
    t = rd('prototype/npc_topdown/dist/MEMORY_LOREBOOK_ch1.txt'); out = []
    for m in re.finditer(r'\[항목\] 이름: ([^\n]+)\n- 키워드: ([^\n]+?) / 검색 범위: [^\n]+\n- 내용:\n(.*?)(?=\n\[항목\]|\Z)', t, re.S):
        title = m.group(1).strip()
        out.append({'group': '기억' if title.startswith('기억') else '성향', 'title': title, 'keywords': [m.group(2).strip()], 'scope': SCOPE, 'body': m.group(3).strip()})
    return out


def build():
    case = json.load(open(os.path.join(ROOT, 'registration/ch1/case_entries.json'), encoding='utf-8'))
    return rd('registration/ch1/MAIN.txt'), cast_entries() + case + memory_entries()


def helper_html(main, L):
    e = html.escape
    def field(label, text): return '<div class="field"><button>복사</button><strong>%s</strong><pre>%s</pre></div>' % (label, e(text))
    parts = ['<!doctype html><html lang="ko"><meta charset="utf-8"><title>몽환의 트로이메라이 1장 등록 도우미</title>',
             '<style>body{font-family:"Malgun Gothic",sans-serif;max-width:900px;margin:20px auto;padding:0 12px;background:#f6f3ee}details{background:#fff;margin:6px 0;border-radius:6px;padding:6px 10px}summary{cursor:pointer;font-weight:700}summary small{color:#888;font-weight:400}.field{position:relative;margin:8px 0}.field strong{display:block;font-size:12px;color:#555}.field pre{white-space:pre-wrap;background:#faf8f4;border:1px solid #ddd;padding:8px;margin:2px 0 0;font-size:13px}.field button{position:absolute;right:0;top:0}h2{margin-top:24px}</style>',
             '<h1>몽환의 트로이메라이 · 1장 등록 도우미</h1><p>저장소 정본에서 자동 생성(tools/registration/build_ch1.py). 직접 고치지 말고 저장소 파일을 고친 뒤 다시 만든다.</p>',
             '<h2>본문</h2><details><summary>MAIN.txt <small>%d자</small></summary>%s</details>' % (len(main), field('본문', main))]
    for g in ['인물', '사건', '기억', '성향']:
        es = [x for x in L if x['group'] == g]
        if not es: continue
        parts.append('<h2>%s (%d)</h2>' % (g, len(es)))
        for x in es:
            parts.append('<details><summary>%s <small>%d자</small></summary>%s%s%s</details>' % (
                e(x['title']), len(x['body']), field('이름', x['title']), field('키워드 (개별 OR)', ', '.join(x['keywords'])), field('본문', x['body'])))
    parts.append("<script>document.addEventListener('click',async e=>{if(e.target.tagName!=='BUTTON')return;const b=e.target,p=b.parentNode.querySelector('pre');try{await navigator.clipboard.writeText(p.textContent);b.textContent='복사됨'}catch{const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='선택됨 · 직접 복사'}})</script></html>")
    return ''.join(parts)


def check(main, L):
    old_main = open(os.path.join(OUT, 'MAIN.txt'), encoding='utf-8').read()
    old = {x['title']: x for x in json.load(open(os.path.join(OUT, 'LOREBOOK.json'), encoding='utf-8'))}
    print('본문 MAIN.txt:', '같음' if old_main == main else '다름')
    same = 0
    for x in L:
        o = old.get(x['title'])
        if o is None: print('  새 항목:', x['title']); continue
        diff = [k for k in ('group', 'keywords', 'scope', 'body') if o.get(k) != x.get(k)]
        if diff: print('  다름:', x['title'], diff)
        else: same += 1
    for t in old:
        if t not in {x['title'] for x in L}: print('  등록본에만 있음:', t)
    print('항목 %d개 중 같음 %d' % (len(L), same))


if __name__ == '__main__':
    main, L = build()
    if CHECK: check(main, L); sys.exit(0)
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, 'MAIN.txt'), 'w', encoding='utf-8', newline='\n').write(main)
    open(os.path.join(OUT, 'LOREBOOK.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(L, ensure_ascii=False, indent=1) + '\n')
    open(os.path.join(OUT, '등록 도우미.html'), 'w', encoding='utf-8', newline='\n').write(helper_html(main, L))
    print('등록본 생성:', OUT, '· 항목', len(L), '· 본문', len(main), '자')
