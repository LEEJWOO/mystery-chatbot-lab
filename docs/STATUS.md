# 현재 상태·인수인계 — 누구든(사람·AI·새 동업자) 이 문서부터 읽는다

이 문서는 **지금 상태와 다음 할 일만** 담는다(목표 2만 자 이하). 끝난 요청·지난 방 기록·옛 결정의 원문은 [HISTORY.md](HISTORY.md)로 옮기고 평소엔 읽지 않는다.
대화 기억이나 모델 메모리를 기록으로 믿지 않는다 — 여기와 링크된 문서가 정본이다. 단계가 끝날 때마다 0-1·9절을 갱신한다.

---

## 0. 새 대화방에서 이어 받는 법 (Claude용)
새 대화방은 **빈 작업 공간**에서 시작한다. 저장소 두 개를 이 방에 연결(add_repo, push 권한)하고 내려받아야 한다.
1. 준비
   ```
   # LEEJWOO/mystery-chatbot-lab (공개, 코드·문서) — 작업 브랜치 troemerei/v2.0
   git clone --depth 1 -b troemerei/v2.0 https://github.com/LEEJWOO/mystery-chatbot-lab
   # 공개 그림 브랜치는 별도 작업 트리로(얕은 복제면 먼저 fetch)
   git fetch --depth 1 origin troemerei/prototype-v0.2:refs/remotes/origin/troemerei/prototype-v0.2
   git worktree add /tmp/wt -b troemerei/prototype-v0.2 origin/troemerei/prototype-v0.2
   # LEEJWOO/troemerei-private (비공개, 타일셋·원본·노출 그림)
   git clone --depth 1 https://github.com/LEEJWOO/troemerei-private /home/claude/troemerei-private
   cd mystery-chatbot-lab/prototype/npc_topdown && npm install && npm test   # 53개 통과 확인
   ```
   `npm install`이 package-lock.json을 바꾸면 `git checkout package-lock.json`으로 되돌린다.
2. 이 문서를 끝까지 읽는다(2·3절 규칙 먼저).
3. **0-1절 표의 '진행 중' 줄이 지금 할 일이다.** 없으면 9절.
4. **JSX를 통독하지 않는다.** `dist/Troemerei_ch1.jsx`는 48만 자 빌드 결과물이라 한 번 읽는 데 약 10만 토큰이 든다. 대신 [JSX_MAP.md](JSX_MAP.md)(JSX 지도)를 읽는다. 읽는 법: 지도에서 고칠 기능의 파일·함수 이름을 찾고 → `node tools/jsx_index.cjs <파일 일부>`로 현재 줄 번호를 보고 → 그 함수만 읽는다. 고치는 곳은 늘 `src/`·`tools/`의 원본이다. **구조를 바꾸면 지도도 같이 고친다.**
5. 9-4절 질문은 장기 휴식 작업용이다. 사용자가 "휴식(장기 작업) 시작"을 말하기 전에는 묻지 않는다.
6. 임시 파일(/tmp/pubcache 등)은 새 방에 없다. 만드는 법은 5절.
7. **잊지 말 것: 너(후임자)도 컨텍스트가 차기 전에, 늦기 전에 다음 후임자에게 인수인계를 남겨야 한다.** 0-1·9절을 갱신하고, 끝난 0-1 줄은 HISTORY.md 맨 아래로 옮기고, 커밋·푸시한 뒤 사용자에게 새 방 이동을 권한다. 대화가 길어졌거나, 큰 파일을 여러 번 읽었거나, 앞의 일이 흐릿하게 느껴지면 그때가 신호다. 그리고 **이 7번 항목을 다음 문서에도 그대로 옮겨 적는다.**

### 0-PC. PC의 Claude Code에서 이어 받는 법 (2026-11-29 사용자: 작업 환경을 Claude Code로 옮김)
PC에서는 저장소를 사용자 컴퓨터에 둔다. 저장소 맨 위 `CLAUDE.md`가 시작할 때 자동으로 읽힌다(사용자 작업 방식·절대 규칙 요약 — claude.ai 메모리는 Claude Code에서 안 보임).
1. 한 폴더에 세 가지를 나란히 둔다(처음 한 번):
   ```
   git clone -b troemerei/v2.0 https://github.com/LEEJWOO/mystery-chatbot-lab
   git clone https://github.com/LEEJWOO/troemerei-private
   cd mystery-chatbot-lab && git fetch origin troemerei/prototype-v0.2 && git worktree add ../troemerei-pub troemerei/prototype-v0.2 && cd ..
   ```
   이미 있으면 각 폴더에서 `git pull`(그림 브랜치는 `../troemerei-pub`에서).
2. Node 18 이상. `cd mystery-chatbot-lab/prototype/npc_topdown && npm install && npm test`(53개). package-lock.json이 바뀌면 되돌린다.
3. 화면 점검 도구(처음 한 번): 저장소 밖 폴더에 `npm i puppeteer-core`, `tools/screens/*.js`를 그 폴더로 복사. 크롬 위치를 `CHROME_PATH`로 준다(예: Windows `C:\Program Files\Google\Chrome\Application\chrome.exe`, macOS `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`).
4. 오프라인 시험본 빌드(5절과 같음, 경로만 PC 것):
   - `OFFLINE_DIR` = `../../../troemerei-pub/assets/pub`(그림 브랜치 작업 트리, 복사 불필요)
   - `LOCAL_EXTRA` = `troemerei-private/local_only/local_extra.json`을 복사한 뒤 안의 `/home/claude/local_assets/`를 PC의 `troemerei-private/local_only/` 절대 경로로 바꾼 파일
   - `TILESET_DIR` = `troemerei-private/tilesets/parts`(지도 굽기 때만)
   - `WORLD=ch1 node build.mjs` → `dist/Troemerei_ch1_Offline.html`은 브라우저로 바로 열어 볼 수 있다(사용자도 직접 확인 가능).
5. 이후는 위 0절 2~7번과 같다. 컨텍스트 사용량은 `/context`로 본다. **`/compact`나 자동 압축 전에 사용자에게 먼저 말하고, 그 전에 0-1·9절을 갱신한다**(사용자 선호).
6. 모바일 앱(클라우드 작업 공간)으로 다시 돌아가면 0절 1번(add_repo·/tmp 경로)으로 준비한다.
7. **사용자 PC(Windows 11) 실제 배치(2026-11-29 21:35)**: `C:\Work\Troemerei\` 안에 `mystery-chatbot-lab`(troemerei/v2.0), `troemerei-private`, `troemerei-pub`(그림 브랜치 작업 트리), `screen-tools`(puppeteer-core + check.js 복사본 + 경로 고친 local_extra.json). 크롬 `C:/Program Files/Google/Chrome/Application/chrome.exe`. OneDrive 폴더(`문서\ai chatbot`)는 사용자 작업 자료 모음이지 저장소가 아니다.
8. **Windows 함정**(21:45 사용자 PC에서는 모두 해결: 저장소별 autocrlf=false, `npm config set script-shell` Git Bash, Python312에 `python3.exe` 복사본, git 작성자 `LEEJWOO <114917422+LEEJWOO@users.noreply.github.com>`(저장소별), 명령 허용은 사용자가 직접 `mystery-chatbot-lab/.claude/settings.local.json`에 넣는다(Claude는 자기 권한 설정을 쓸 수 없음, git 제외됨) — 새 PC면 다시):
   - git 전역 `core.autocrlf=true` → 원본이 CRLF로 풀려 dist에 `\r\n`이 섞인다. 저장소마다 `git config core.autocrlf false` 후 다시 받기(`git rm -rq --cached . && git reset -q --hard`). 빌드 후 `git status`에 dist 변경이 없어야 정상.
   - npm 스크립트는 cmd로 돌아 `WORLD=ch1 node …`가 실패 → `npm_config_script_shell="C:/Program Files/Git/bin/bash.exe" npm test`(또는 `npm config set script-shell` 전역 설정).
   - `python3`가 Microsoft Store 바로가기(종료 코드 9009)라 표정 연결표 테스트 1개가 실패. 실제 Python은 `python`(3.12). 고칠 때까지 `python tools/expr_table.py --check`로 따로 확인.
   - check.js의 실패 그림 `/tmp/pt/`는 Windows에서 `C:\tmp\pt\`.
   - 그림 도구는 `python3 -I`(격리)라 사용자 영역(`pip --user`) 패키지가 안 보인다 → Pillow·numpy·scipy를 Python 3.12 본체에 설치(`python -m pip install --no-user --ignore-installed pillow numpy scipy`, 11-30 설치: Pillow 13.0.0 — 표정 모음판 해시가 저장소와 같게 재현됨).
   - 도구가 JSON을 쓸 때 `newline='\n'`·`encoding='utf-8'`이 없으면 CRLF·cp949로 저장된다(expr_atlas·expr_faceless는 11-30 고침, 다른 도구도 쓸 때 확인).
9. **단축 명령**: `/check`(커밋 전 확인 전체), `/handoff`(인수인계), `/merge-step`(푸시·PR·병합). 내용은 `.claude/commands/`.

PC Claude Code 첫 메시지(사용자가 붙여 넣는 문장):
> 《몽환의 트로이메라이》 작업을 이어서 한다. CLAUDE.md와 docs/STATUS.md를 처음부터 끝까지 읽고 0-PC 순서로 준비한 뒤(npm test 53개, 화면 점검 46항목 확인), 0-1절 '지금 진행 중인 요청'부터 이어 줘.

사용자가 새 방 첫 메시지로 붙여 넣는 문장:
> 《몽환의 트로이메라이》 작업을 이어서 한다. LEEJWOO/mystery-chatbot-lab(브랜치 troemerei/v2.0)과 LEEJWOO/troemerei-private를 붙이고, docs/STATUS.md를 처음부터 끝까지 읽은 뒤 0절 순서대로 준비하고, 0-1절 '지금 진행 중인 요청'부터 이어 줘.

## 0-1. 지금 진행 중인 요청 (원문 기록 — 컨텍스트 압축·방 이동 대비)
**규칙:** 사용자가 작업을 지시하면 시작하기 **전에** 지시 원문(요약 말고 사용자 말 그대로)과 받은 시각을 아래 표에 적고 커밋·푸시한다. 상태가 바뀌면 바로 고치고, 끝나면 '완료'와 커밋 번호를 적은 뒤 **그 줄을 HISTORY.md 맨 아래로 옮긴다**(이 표에는 진행 중·대기 중인 줄만 남긴다).

| 받은 시각 | 사용자 지시(원문) | 상태 |
|---|---|---|
| 2026-11-30 22:07 | 추천안대로 시작 (= 정리안 Q1 a docs 재정리·Q2 a 비공개 그림 구조 이동+도구 경로+바이트 비교·Q3 a 영어 id·Q4 a 편의 파일(단 /ship 대신 /merge-step), 평가 답 Q1 a 남성 표정 전신 원본을 비공개 characters/<id>/received/에 보관·Q2 a 클라라 속옷 2장 비교 보여 주고 고르게·Q3 a 세션을 mystery-chatbot-lab로 이동, 진행 순서 1~5: ① OneDrive 없는 자료 189개를 비공개 새 구조로(압축 중복 제외, OneDrive 원본 안 지움) ② 비공개 기존 폴더 이동+도구 2개·local_extra 수정+바이트 비교 ③ docs 재정리+링크 ④ /check·/handoff·/merge-step·npc_topdown/CLAUDE.md ⑤ 초기 시제품 흔적은 확인 후 삭제 후보만 질문) | 완료(비공개 1ad6f27, 도구 18fcce2, docs 500f805, 편의 파일·STATUS 다음 커밋) — 확인 대기: 클라라 속옷 비교(C:\Work\Troemerei\_review), 초기 시제품 흔적 삭제 후보 4가지, 받은 자료 중 내용 다른 것(비공개 README 확인 대기) |

## 0-2a. 이 방(2026-11-29 14:52~, session_01HGaMZoXeYwnQPoeFLGWCqN)에서 알아챈 일
- 한 일: 화면 코드 나누기(src/ui/ 13조각), 표정 연결표 갱신·npm test 대조, check.js 2차, 맵 2차.
- main 병합 명령은 자동 승인에서 막힐 때가 있다(15:10 막힘 → 15:4x 같은 명령 통과). 막히면 우회하지 말고 PR 링크를 알린다(8절 15:29).
- **dist/ 결과물(JSX·Standalone)은 git에 들어 있다** — 빌드 뒤 함께 커밋할 것(맵 2차 첫판 8b8f248 때 빠뜨림 → 19:35 정리 커밋에서 같이 넣음).
- 지도 그림 저장 설정: webp 품질 85·method 6(기존 지도와 바이트까지 같게 재현됨). `bake_textmap.py`는 결정적이라 같은 테마면 같은 그림.
- 맵을 그림만 바꾸면(theme.txt·bake_textmap.py) world_ch1.json이 그대로라 세계 지문이 안 바뀐다. 글자 지도(maps/ch1/*.txt)·막는 가구를 바꾸면 지문이 바뀌고 인물 동선 테스트도 다시 봐야 한다.

## 0-2. 직전 방(2026-11-29 10:30~14시, session_01HGaMZmvYQhDjC7YtDWuVHY)에서 알아챈 일
- 그 방에서 한 일: 메모리 49KB→8KB 재작성(3-1절), STATUS 재편(지난 기록은 HISTORY.md), JSX 지도·줄 번호 도구, 로어북 대기 목록·동업자 요약, 시험용 버튼 디버그 전용화, 휴식 함정 수정, 인물 상태 문장 개선, 예전 재판 3종·벡터 초상 삭제, 안 쓰는 CSS 정리, 체험판 깃발·대체 외형 삭제, **화면 자동 점검 도구 check.js**, 꿈 조각 결합형(form:'mix'), 디버그 대화 1장 데이터(인물별 관계 인사 — Claude 초안).
- **사고와 교훈**: 예전 재판 3종을 범위째 잘라내다 엇갈린 증언·반론 분기 두 줄까지 지워 미니게임이 먹통이 됐다(사용자 실기로 발견, 13:05 복구). `npm test`는 화면을 보지 않아 통과했다 → 이제 **코드를 고치면 커밋 전에 check.js**(46항목). 잘라낸 범위는 원래 코드와 diff로 대조한다(3절).
- 상태 코드: 세계 지문(규칙)이 바뀌면 옛 대화방 코드를 못 읽는다(기능은 그대로). JSX를 건넬 때 "새 대화방에서 시작해야 하는 버전인지" 함께 알린다. 2026-11-29 마지막 버전은 지문이 바뀐 버전.
- 디버그 대화는 사용자가 예전에 요청한 기능(출시 후 디버깅에도 필요). 디버그를 켜고 1:1 대화를 열면 화면 위 버튼으로 나온다 — 데이터 로직은 확인했고 버튼 화면은 사용자 실기 확인 필요.
- 겉모습 문장(일정마다 "저녁을 먹고 있다" 등)은 1장 사건 전 장면 작업과 함께 하기로 함(화면 문구 '집중하고 있다/바빠 보인다'와 AI용 인물 상태 문장을 한꺼번에 개선).
- `gh`는 GraphQL이 막혀 있다 → PR은 `gh api repos/LEEJWOO/mystery-chatbot-lab/pulls -f title=… -f head=troemerei/v2.0 -f base=main`, 병합은 `gh api -X PUT …/pulls/<번호>/merge -f merge_method=merge`.
- 메모리 크기(인수인계 확인): 작품 파일 약 8KB — 정상.

## 0-3. 후임자가 시작할 순서
1. 준비: PC는 0-PC, 모바일(클라우드)은 0절 1번. 오프라인 시험본을 만들어 **check.js가 46/46 통과하는지 먼저 확인**(5절).
2. (2026-11-29 완료) 화면 코드 나누기(`src/ui/` 13조각), check.js 2차, 맵 2차·정리, 디버그 대화 개편, 로비 몰림 수정(일정·엔진, 세계 지문 바뀜). 일정 시스템 설명은 [systems/SCHEDULE_SYSTEM.md](systems/SCHEDULE_SYSTEM.md).
3. 다음 후보 — 사용자에게 순서를 묻는다: **빈 방 가구 시안**(연회장·재판장 앞·리넨실, 사용자 11-29 q3.a·q4.a: 방마다 배치 시안 그림을 먼저 보이고 고른 것만 적용, 벽에 붙여 통로 폭 유지, 막는 가구는 세계 지문 바뀜) + 연회장 식사 자리, 1장 사건 전 장면 초안 + 겉모습 문장 + 먼저 말 걸기 일정 시안(11-29 q2.a), 남성 5명 비켜 달라는 말 보강, 장별 분리 시험 컴포넌트, PARTNER_BRIEF 사용자 검토, 일정 '반응 규칙'(SCHEDULE_SYSTEM 7절, 사용자 결정 전), 혼잡 경고 화면 점검(제안, 답 없음).
4. 사용자가 실기 결과를 주면 그 수정이 최우선.
5. **1장 완성까지 남은 것**: 사건 전 장면(18:30 규칙 공지·전지 분배, 2일 07:00, 19:30), 재판 25~28단계 대본(동업자)·34단계 결말·처형, 1장 종료 → 2장 연결, 목격 장면·수첩 메모, 그림(배경·증거·사망 공지 전용·처형·주인공 외형·의상·입 모션), 로어북·프롬프트(뒤로 미룸), R2 이전·링크 공개 테스트, 실기 반복.
6. 늦기 전에 다음 후임자에게 인수인계(0절 7번).

## 1. 작품 한눈에
| 항목 | 확정 |
|---|---|
| 제목 | 《몽환의 트로이메라이》(약칭 트로메라). **UUMMAI는 플랫폼 이름**이지 작품 이름이 아니다 |
| 장르 | 추리 데스게임 챗봇. 2D 탑다운 탐색(JSX) + AI 자유 대화 + 재판 미니게임 |
| 참가자 | 12명(플레이어 '키와무 하지메' + 11명) + 진행자 **'지배인'** |
| 장 | 3장, 장마다 2명 사망(피해자 1 + 처형 1) → 노멀 루트 6명 사망 |
| 루트 | 노멀(꿈 속) + 진엔딩(새 채팅방, 현실, 0명 사망) |
| 무대 | 바다 위 섬의 폐업 리조트 '호텔 레브리(Rêverie)'. 직원 없음 |
| 플랫폼 | UUMMAI: 본문 프롬프트 + JSX 컴포넌트(최대 20개, 각 100만 글자, 태그 중첩 ≤10, 훅은 네임스페이스 없이) + 로어북. 지금 1장 JSX 약 48만 1천 글자 |
| 스토리 정본 | [STORY.md](story/STORY.md) — [미정] 부분은 임의로 채우지 않는다 |

**참가자 11명** (상세: [docs/prompt/MAIN_PROMPT_v3.txt](prompt/MAIN_PROMPT_v3.txt) §6, 성격·말투: [docs/story/CAST_v2.txt](story/CAST_v2.txt))
아자토 스즈네 · 메이벨(=띠리 메이) · 션 루오시 · 윤서하 · 클라라 베버 · 오딜 르나르 · 바룬 가스파르 · 저스틴 트루먼 · 프레디 데이비스 · 킬리언 하퍼 · 카림 아타르. **전원 성인(성정상·외형상).**

## 2. 절대 규칙 (어기면 사용자가 크게 곤란해짐)
1. **진행자의 정체(바쿠)·되감기 능력을 화면·대본·대사에 절대 쓰지 않는다.** 화면 표기는 항상 「지배인」.
2. **이미지(맵 포함)를 암호화·base64·data URI로 JSX 안에 넣지 않는다**("절대 하지마"). 그림은 공개 그림 브랜치에서 주소로 불러온다. 오프라인 HTML(data URI 포함)은 로컬 확인용이며 JSX·저장소에 섞지 않는다.
3. **노출 그림**: 하의 속옷·맨몸 그림은 공개 저장소에 올리지 않는다(비공개 저장소 또는 압축 파일로만). **속옷 단계 초상은 공개 가능**(사용자: "속옷 단계에서 청소년 이용 불가에 걸릴만한 노출도의 캐릭터는 현재 없으며 등장인물은 모두 성정상, 외형상 성인"). 속옷 보행 도트는 지금 비공개(local_only)에 있다. 고어 그림도 비공개.
4. **RPG Maker 타일셋 원본은 공개 저장소에 올리지 않는다**(비공개 저장소 tilesets/에만). 구운 맵 그림만 공개 그림 브랜치에.
5. **인물 표시 규칙** ([DISPLAY_RULES.md](../prototype/npc_topdown/docs/DISPLAY_RULES.md)): 같은 인물 그림 사이에 배율·위치 보정 금지(인물마다 배율 1개·y 1개). 실제 키로 위치 계산 금지. 문제는 그림을 고치고 표시를 고치지 않는다. 벗어나려면 먼저 사용자와 상의.
6. **작업 단계가 끝날 때마다(JSX 전달·문서 정리 등 한 덩어리) 자동으로 main에 병합한다**(2026-11-29 11:19 사용자 지시, 이전: 요청할 때만 → 11:05 커밋마다). 작업 브랜치는 `troemerei/v2.0`. 방법은 0-2의 `gh api` PR 생성·병합.
7. 체험판 데이터(`src/world.json`, `tools/make_test_world.py`, TEST_LOREBOOK, MAIN_PROMPT.txt)는 고치지 않는다. 1장용 덮어쓰기는 `tools/build_ch1_map.py`에서.
8. Cloudflare 비밀번호는 묻지도 받지도 않는다. 버킷 한정 토큰만, 쓰고 나면 폐기.
9. 잠긴 메모·장면에 힌트를 주지 않는다. UUMMAI에 그림을 직접 등록하지 않는다.
10. 그림 제작·가공은 사용자 몫. Claude는 정해진 굽기·추출·색 바꾸기·모음판 도구만 쓰고, 나머지는 요청서를 쓴다.
11. 있는 미니게임·데이터를 다시 쓴다. 처음부터 새로 만들지 않는다.
12. 성격 참고 자료(인물 성격 레퍼런스)는 작가용 — 대사·화면에 드러내지 않는다.
13. **압축(minify) JSX를 배포하지 않는다.** esbuild 압축본은 UUMMAI에서 "실행 자체가 불가능"(저장은 됐고 미리보기 오류). build.mjs에서 압축 빌드를 뺐다. 다시 시도하려면 원인부터(11절).
14. GitHub 전송량 이야기를 할 때 "혼자 쓰면 캐싱되니 걱정 없다"는 식으로 말하지 않는다(사용자 요청).

## 3. 일하는 방식
**역할**
- 사용자: 기획 결정, 그림 제작(NovelAI 등), UUMMAI 실기 시험.
- Claude: JSX·엔진·로어북·프롬프트·맵·도구, 일부 초안 대사.
- 동업자(별도 AI 세션): 대본·검토. 사용자가 동업자의 글을 붙여 주면 Claude는 **객관적으로 타당성을 평가**하고 맞는 것만 반영한다(무조건 따르지 않음).

**사용자 선호**
- 한국어로 답한다. 잘한 것이 있으면 칭찬한다.
- 질문은 모아서 한 번에. **보기(선택지·추천안)는 질문 바로 아래**에. 앞서 말한 내용을 근거로 물을 땐 그 내용을 질문 안에 다시 적는다(주로 모바일로 봄). "n번 참고"·"문서 읽어 보라"로 넘기지 않는다.
- 질문 번호는 답변마다 Q1부터 새로.
- 사소한 것은 알아서 정하고 큰 것만 묻는다. **Claude가 사용자 지정 없이 채운 세부는 임시**이며 확정이 아니다.
- 사용자가 "왜 저렇게 말하지?"처럼 물으면 고치라는 뜻이 아닐 수 있다 — 먼저 설명하고 고칠지 확인.

**커밋**
- `npm test` 통과 후 커밋, 이 문서 갱신. 커밋 메시지 끝에:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: <현재 세션 주소>
  ```
- 결과물 JSX(`dist/Troemerei_ch1.jsx`)는 단계가 끝날 때마다 사용자에게 파일로 보낸다.

**매 대화 지침(2026-11-29 사용자)**: 매 대화마다, 앞으로의 더 효율적인 업무를 위해 질문하거나 건의할 사항이 있으면 이야기한다.

**지우기 규칙(2026-11-29 사용자)**: 기능·데이터를 지우기 전에 그 의미·작동 방식·목적을 명확히 알아야 한다. 확실하지 않으면 지우지 않는다. 지울 후보는 '없애도 될 이유'를 사용자에게 설명 → 확인받은 뒤에만 지운다. 특히 NPC가 목적을 갖고 스스로 움직이게 하는 코드(엔진 일정·경로·기억)는 수백 시간의 결과라 함부로 건드리지 않는다.

**삭제 전 확인 절차(2026-11-29 사용자 동의)**: 용도를 모르는 코드는 git 기록에서 실제로 쓰이던 시점을 찾아 확인한다. 코드를 잘라낼 때는 잘라낸 범위에 다른 기능이 섞이지 않았는지 diff로 확인하고, **관련 화면을 실제로 조작해 보는 확인**(화면이 열리는지만 보지 말 것)을 거친다.

**결정 기록 규칙(2026-11-29)**
- 사용자가 질문에 답하거나 결정을 내리면 **그 자리에서** 8절(확정 결정)이나 해당 문서에 적는다. 답이 대화에만 남지 않게 한다.
- 로어북에 들어갈 사실은 로어북에 바로 쓰지 않고 [story/LORE_PENDING.md](story/LORE_PENDING.md)에 모은다(로어북 작성·테스트는 뒤로 미룸).
- 동업자에게 넘길 공통 설명은 [partner/PARTNER_BRIEF.md](partner/PARTNER_BRIEF.md). 인물·1장 사건·대본 규칙이 바뀌면 같이 고친다.

**큰 작업은 새 방 초반에(2026-11-29 사용자 수용)**: 구조 변경·여러 파일을 건드리는 큰 작업은 컨텍스트가 깨끗한 새 방 초반에 한다. 긴 방에서는 범위가 작은 작업만.

**구조만 바꾸는 작업의 검증(2026-11-29 15:29 사용자 수용)**: 동작은 그대로 두고 파일 나누기·이름 정리처럼 구조만 바꿀 때는 바꾸기 전에 `dist/`를 복사해 두고, 바꾼 뒤 등록용 JSX·시험본을 바이트 단위로 비교한다(`cmp`). 같으면 동작이 같다는 가장 확실한 증거이고, 다르면 차이를 설명할 수 있어야 한다. 도구가 만드는 문서(지금은 `docs/art/EXPRESSION_TABLE.md`)는 `npm test`가 다시 만들어 보고 낡았으면 실패한다.

**그림을 바꾸는 작업(2026-11-29 21:32 사용자 수용)**: 지도·타일·인물 그림 등 눈으로 판단하는 변경은 Claude가 고친 뒤 사용자가 브라우저로 시험본을 직접 확인하고 승인하면 병합한다(그 전엔 작업 브랜치에만). 코드·문서 작업은 기존대로 단계마다 병합.

**병합·큰 파일**
- main 병합은 작업 단계(JSX 전달, 요청 하나 끝냄)가 끝날 때마다(2절 6번).
- 큰 파일(빌드된 JSX·세계 JSON·HISTORY.md)은 통째로 읽지 않고 필요한 부분만. 같은 큰 파일을 여러 번 읽으면 컨텍스트가 빨리 찬다.
- Claude는 자기 컨텍스트 사용량을 볼 수 없고 압축 시점도 모른다 → 잃지 않게 기록(0-1)하는 것이 대책.

## 3-1. 메모리 운영 규칙 (2026-11-29 사용자 승인)
- Claude 메모리(`/areas/troemerei-mystery-chatbot.md`)는 **GitHub 정본에서 뽑은 짧은 요약**이다: 작품 정체·세계 핵심·인물 한 줄씩·절대 규칙·문서 위치처럼 잘 안 바뀌는 것만. 진행 상황·세부 결정·대사·수치는 넣지 않는다.
- **메모리를 GitHub에 백업하지 않는다.** 내용이 GitHub의 부분집합이라 백업하면 같은 것을 두 곳에서 관리하게 된다. 둘이 다르면 **GitHub가 맞다**.
- **인수인계 때마다** 메모리 크기를 확인한다. 15KB를 넘으면 사용자와 함께 검수해 줄인다(대화가 끝날 때마다 자동 메모리 기록이 세부를 다시 쌓을 수 있음). 2026-11-29 기준 약 8KB.
- 메모리 한도는 파일 하나당 49,152바이트. 바뀐 결정은 중요한 것만 "(이전: …)"을 붙여 남긴다.
- 사용자의 일반 작업 선호(질문 방식·변경 사전 고지·Claude가 채운 설정은 임시 등)는 메모리의 공통 선호에 있다.

## 4. 어디에 무엇이 있나
| 곳 | 내용 |
|---|---|
| GitHub `LEEJWOO/mystery-chatbot-lab` (공개) | 코드·문서. 작업 브랜치 **`troemerei/v2.0`** (마지막 기능 커밋 8b8f248 — 맵 2차) |
| 같은 저장소 브랜치 `troemerei/prototype-v0.2` | **공개 그림 브랜치** — `assets/pub/<sha1 앞 12자>.webp`. JSX가 raw.githubusercontent.com 주소로 불러옴 |
| GitHub `LEEJWOO/troemerei-private` (비공개) | 아래 표 |
| `prototype/npc_topdown/` | **작업본.** 아래 표 |
| `docs/story/` | 이야기·결정: [STORY.md](story/STORY.md)(정본), [CAST_v2.txt](story/CAST_v2.txt)(인물 로어북), [CH1_DECISIONS.md](story/CH1_DECISIONS.md), [CH1_TIMELINE_v2.md](story/CH1_TIMELINE_v2.md), [TRIAL_CH1_K1.md](story/TRIAL_CH1_K1.md)(단축 재판 기획 포함), TRICK_NOTES·MAIN_PLAN_v1·v2·TRIAL_CH1_DRAFTS·PERSONALITY_REFS(작가용) |
| `docs/systems/` | 게임 장치 설계: [SCHEDULE_SYSTEM.md](systems/SCHEDULE_SYSTEM.md), [PERSONALITY_SYSTEM.md](systems/PERSONALITY_SYSTEM.md), TRIAL_V2·STAGE_TIME_UI. 화면 표시 규칙·표정 가공 안내는 코드 주석이 경로를 가리켜 `prototype/npc_topdown/docs/`에 그대로 |
| `docs/art/` | 그림: 요청서·필요 목록·[IMAGE_PROMPTS_CH1.md](art/IMAGE_PROMPTS_CH1.md)·표정 프롬프트·[EXPRESSION_TABLE.md](art/EXPRESSION_TABLE.md)(도구가 만듦)·[MAPCHIPS_CH1.md](art/MAPCHIPS_CH1.md)·`maps/`(지도 미리보기) |
| `docs/archive/` | 옛 시간표 v1·초안 캐스트·옛 배포 상태(평소엔 안 읽음) |
| `docs/JSX_MAP.md` | **JSX 지도** — 통독 대신 이것부터. 보조 도구 `prototype/npc_topdown/tools/jsx_index.cjs` |
| `docs/HISTORY.md` | 끝난 요청·지난 방 기록·옛 결정 원문(평소엔 안 읽음) |
| `docs/story/LORE_PENDING.md`, `docs/partner/PARTNER_BRIEF.md` | 로어북에 들어갈 사실 대기 목록, 동업자용 요약 |
| `docs/prompt/` | 본문 프롬프트 v3(§7 관계, §7-1 성향), 작성 안내 |
| `prototype/npc_topdown/uummai/` | UUMMAI 제출물 원본: 1장 로어북 `CH1_LOREBOOK.txt`, 체험판 `MAIN_PROMPT.txt`·`TEST_LOREBOOK*.txt`(고치지 않음), 실기 계획 |

비공개 저장소 `troemerei-private` (2026-11-30 정리 — 자세한 구조·인물 이름표·옛 경로 대응표는 그 저장소 README):
| 폴더 | 내용 |
|---|---|
| `characters/<id>/poses/default/full/` | 의상별 전신: `default`·`light`(남성=셔츠)·`underwear`(남성=박서)·`underwear_lower`(여성)·`nude`·`tank`(남성, 미사용) |
| `characters/<id>/poses/default/faceless/`, `faces/` | 빈 얼굴 몸 원본 / 표정 조각 PNG + `00-faceless(몸).png` + 좌표.json (`expr_atlas.py`·`expr_faceless.py` 입력·출력) |
| `characters/<id>/sprites/`, `sd/`, `received/` | 보행 도트 원본 PNG, SD 아이콘, 받은 그대로(남성 표정 전신 원본 `received/expressions/`) |
| `player/parts/` | 플레이어 외형 파츠(`avatar_parts.py` 입력) |
| `tilesets/parts/`, `tilesets/zips/` | RPG Maker 맵칩 원본(`TILESET_DIR`) / 받은 압축 |
| `local_only/` | 오프라인 시험본 입력: `sprites_under.png`, `local_extra.json` |
| push | `git -c push.negotiate=true push` |

`prototype/npc_topdown/` 안:
| 파일 | 역할 |
|---|---|
| `src/ui/*.jsx`(화면 조각 13개, 이름순으로 합침), `src/engine.js`, `src/codec.js`, `src/style.css` | 화면·엔진·상태 코드. JSX로 합쳐짐 |
| `src/assets.web.json` | 그림 주소표(인물·표정 모음판·맵) |
| `maps/ch1/*.txt`, `theme.txt` | **글자 지도**(층별, 칸 하나 = 글자 하나), 맵 그림 테마. 형식은 [maps/README.md](../prototype/npc_topdown/maps/README.md) |
| `tools/build_ch1_map.py` | 글자 지도 + 일정 + 재판 → `src/world_ch1.json`. 1장 인물 덮어쓰기(WOMEN_FIX·MEN), 성향 축, 마중 대사 |
| `tools/ch1_schedule.py` | 1장 일정·기억·사건(CASE_TRIAL: 발견 장면·공지·자유 선택·소집)·선호 위치(HANG·CORNER)·소집 설정(CASE['gather']) |
| `tools/ch1_trial.py` | 1장 재판 K1 데이터(34단계) |
| `tools/expr_atlas.py` | 인물별 표정 모음판(5열, 여백 4px) |
| `tools/bake_textmap.py` | 맵 그림 굽기(타일셋 원본 필요) |
| `tools/screens/` | Puppeteer 화면 확인 스크립트(이전 방 /tmp/pt에서 옮김, README 참고) |
| `CH1_LOREBOOK.txt` | 1장 조사·재판 로어북(진상·반론 판정) |
| `dist/Troemerei_ch1.jsx` | **UUMMAI에 올리는 본편 1장 JSX** |
| `dist/MEMORY_LOREBOOK_ch1.txt` | 기억 코드 로어북 |
| `test/test.cjs` | 자동 테스트(53개) |

## 5. 만들고 확인하는 법
```
cd prototype/npc_topdown
python3 tools/build_ch1_map.py          # 지도·일정·재판 → src/world_ch1.json
npm test                                # 53개 모두 통과해야 커밋 (체험판·1장 빌드 포함)
WORLD=ch1 node build.mjs                # dist/Troemerei_ch1.jsx
node build.mjs                          # 체험판 dist/Troemerei.jsx
```
**오프라인 시험본(로컬 전용, 화면 확인용)**
```
mkdir -p /tmp/pubcache && cp /tmp/wt/assets/pub/*.webp /tmp/pubcache/
# local_extra.json은 비공개 저장소 local_only/에서 복사하고 안의 "file" 경로를 실제 위치로 고친다
WORLD=ch1 OFFLINE_DIR=/tmp/pubcache LOCAL_EXTRA=<local_extra.json> node build.mjs
```
**그림 올리기**: webp로 저장 → 이름 = sha1 앞 12자 → `/tmp/wt/assets/pub/`에 넣고 커밋 → `git push -q origin HEAD:refs/heads/troemerei/prototype-v0.2` → `assets.web.json` 주소 교체.
**맵 다시 굽기**: `TILESET_DIR=<타일셋 폴더> python3 tools/bake_textmap.py ch1 /tmp/map_ch1.png /tmp/mapprev` → 위와 같이 올리고 `mapCh1.src` 교체.
**화면 점검(커밋 전 필수)**: 오프라인 시험본을 만든 뒤 `node tools/screens/check.js dist/Troemerei_ch1_Offline.html src/world_ch1.json`(puppeteer-core는 /tmp/pt에 설치, 자세한 준비는 `tools/screens/README.md`). 화면 확인: 같은 README. puppeteer-core는 임시 폴더에 설치(저장소 안 `npm i -D`는 자동 승인에서 막혔던 적 있음). 크롬 `/usr/bin/google-chrome`.

UUMMAI 실기 시험: `dist/Troemerei_ch1.jsx` + 본문 프롬프트(`docs/prompt/MAIN_PROMPT_v3.txt`) + 로어북(`docs/story/CAST_v2.txt`, `CH1_LOREBOOK.txt`, `dist/MEMORY_LOREBOOK_ch1.txt`).
재판만 빨리 보기: 화면 ≡ → 설정 → **디버그 체크** → 재판 단계 바로가기(11-29부터 재판 바로가기·관계/성향 ±·재판 「중단」·대사 분기 색은 디버그를 켰을 때만 보임).

## 6. 1장 사건 (확정 요약 — 상세는 CH1_DECISIONS·TIMELINE·TRIAL_CH1_K1)
- **팔찌 장치**: 전원 동일. 전지 1개 12시간, 1인 8개, 남은 예비 4개는 로비 진열장. 기능(사진·통화·위치 조회 3시간)은 전지를 깎음. 일찍 뺀 전지의 남은 시간은 버려짐. 해제 감지 후 10분 안에 다시 안 차면 처형 — 단 **저스틴에게는 집행되지 않았다**(그 전에 익사).
- **저스틴의 미끼**: 진열장 4개 + 자기 몫 1개 = 5곳에 숨기고, 다섯 사람에게 각기 다른 자리를 "우리끼리만"이라고 알림(08:30 클라라·08:55 킬리언·09:15 프레디·09:40 스즈네·10:05 서하).
- **바룬**: 스즈네에게 전망 바위 이야기를 전해 듣고(09:55), 12:50 전망 바위 바다 쪽 밧줄 사다리를 걷은 뒤 13:10~19:00 벤치에서 비탈 입구를 지킴.
- **저스틴**: 오후 썰물에 갯바위로 가서 사다리 없는 바위벽을 맨손으로 오름(16:00 정상), 16:05 프레디가 위치 조회(전망 바위 위), 16:14 무렵 바위틈으로 추락·갇힘, 18:00 전지 교체, 18:40 팔찌를 바위 해안 쪽으로 던짐, 밀물에 익사.
- **18:40 투척의 뜻은 미확정** — 인물은 추측만 한다. '정해지지 않았다'는 작가용 지침이라 대사로 말하지 않는다.
- 저스틴의 허세("모두의 말을 기억했다")·무릎·능력·연기는 노멀 재판 끝까지 아무도 알아채거나 말하지 않는다.
- 20:20 수색대가 전망 바위 끝에서 발견 → 22:55까지 조사 → 재판장 소집 → 재판 K1 → 범인(그 죽음을 일으킨 행동을 한 사람) = **바룬**.
- 벤치에서는 갯바위와 물가 바위턱이 **보이지 않는다**(능선, 테스트로 고정).

## 7. 구현 상태 (요약 — 기능 위치는 JSX_MAP, 상세 이력은 HISTORY)
- 지도 5층(외부·1층·2층·옥상·지하) 글자 지도 + 타일 그림 2차(11-29: 썰물 입구 젖은 바위·바위 끝 금·바위벽 밑 그늘·바위틈 그림 없앰·계단 타일·증언대·재판장 앞 깔개·리넨실 — 그림만, 걷기·시야 칸 그대로. **걷는 칸 위에 장애물처럼 보이는 그림 금지**(사용자 19:35). 되돌리기: maps/README.md), 전체 지도 탭. 인물 11명 하루 일정이 6절 시간표를 재현(테스트), 기억 11개.
- 인물 11명: 빈 얼굴 몸 + 표정 21~23종(인물마다 표정 모음판 1장), 걷기 도트(착의·가벼운 차림, 속옷은 비공개). 의상 초상은 아직 기본 복장만 연결.
- 1장 흐름: 발견 장면 → 자유 선택 「그 순간」 → 조사(필수 단서 7개) → 마감 → 재판장 소집(마중·지배인 지목 공지·강제 이동) → 재판 K1 34단계 → 투표. 결말·처형은 대본 자리.
- 재판 미니게임: 엇갈린 증언(논스톱)·반론(AI)·고르기·면담표·팔찌 기록 대조·동선 재현·꿈 조각 잇기·진상 결정·투표. 위치 조회 카메라·속보풍 공지 SVG.
- 성향 4축·체크인 4쪽(문진·서명)·관계 신뢰/애정, 대사 분기 색(디버그). 상태 코드 v13.
- 팔찌 전지(12시간·8개·기능 소모·0 뒤 1분 사망), 휴식은 전지 1분 이하면 거부.

## 8. 확정 결정 모음 (주제별)
- 단축 재판(보류)·동업자 확인 사항·작업량 추산은 HISTORY.md 맨 아래.
- **SVG**: 종류마다 코드는 한 번만 들어감(약 1만 자), 쓸 때마다는 약 100자. 새 종류를 늘릴 때만 글자 수를 따진다.
- **글자 수 대책**: 압축 대신 **장별 분리**(장마다 컴포넌트 1개) 우선 — UUMMAI에서 컴포넌트 여러 개 등록·AI가 장에 맞는 태그 출력·상태 코드 인계가 되는지 작은 시험 후 결정.
- **관계·성향은 재판 중에도 즉시 반영**(재판 시작 때 고정하지 않음). 이미 나온 줄은 그대로, 다음 줄부터 반영.
- **그림 호스팅**: raw.githubusercontent.com은 공개 월 한도가 없지만 과도하면 제한·정지 가능, 2025-05부터 비로그인 속도 제한. 플레이어당 현재 약 표정 3.7MB + 몸 1.1MB + 맵 0.9MB + 도트 0.46MB. **R2 이전은 장기 휴식 뒤, 링크 공개 테스트 전**(커스텀 도메인, 버킷 전용 토큰; R2 egress 무료, 무료 10GB·읽기 월 1천만).
- **입 모션**: 바룬 표정 3종(기본·절망·눈 감음)으로 먼저 시험. 입 연 조각은 모음판에. 대사 중 여닫기, 쉼표에서 쉼, 끝은 닫힘.
- **주인공 외형(맞춤)**: 여성부터 시험. 대머리·얼굴 빈 **속옷 바탕** 1장 → 앞머리·뒷머리 따로 인페인트(Claude가 한 장에서 나누지 않음) → Claude 추출 → 회색조 머리 칠하기. 옷은 상의·하의·한 벌 조합(어려우면 성별당 3~4벌), 색은 그려진 그대로. 부품은 성별별 같은 캔버스·같은 합성 위치.
- **의상 초상 연결 범위**: 가벼운 차림 + 속옷 연결, 하의 속옷·맨몸은 연결하지 않음. (남성 박서 처리는 9-4 Q1)
- **2026-11-29 15:29 사용자 답**: main 병합 명령이 자동 승인에서 막혀도(15:10 사례) 단계마다 Claude가 다시 시도하고, 막히면 PR 링크만 알린다(사용자가 GitHub에서 병합). 다음 작업 순서 = 화면 점검 도구 2차 → 맵 2차.
- **2026-11-29 12:25 사용자 답**: 체험판은 앞으로 빌드 유지 불필요(정리는 이유 설명·확인 뒤). 효율화는 화면 자동 점검 도구를 먼저 만든 뒤 검증하며. 「+10초」는 비켜 달라는 말이 단계적으로 심해지는지 제자리에서 시간을 넘겨 보려고 넣은 디버그 버튼 — 유지(디버그 전용 가능). 디버그 기능 다수는 출시 후 디버깅용으로 남긴다(예: 신뢰도별 대사 확인). 반론 입력창 힌트 문구는 재판 난이도 때문에 그대로. 팔찌 전지는 지금 단계에서 플레이어만 닳는다.
- **2026-11-29 사용자 답**: 2장 이전 범인 '노아' 폐기 — 2장 트릭은 RIGHT / LEFT와 거의 같고 피해자 스즈네(A, 확정), 범인·시각·동기는 거의 미정. 「겨우살이」는 3장 후보(3장 스토리 전까지 보류). 클라라 = 주모자 페이크·3장 피해자(확정). 예전 '1C = 범인 그대로·다른 피해자' 폐기 — 1장은 바룬·저스틴의 오해가 낳은 비극, 진엔딩은 두 사람에게 정보를 전해 막고 가짜 사건을 꾸미는 방향(CH1_DECISIONS '진엔딩 1장'까지가 마지막 정리). 갈래는 지금 1장 A만. 시간대 표식 방식 유지(로어북은 뒤로). 능력치 4종은 넣지 않되 기록 유지. 능력은 이름에서 연상, 처음 주장한 능력 ≠ 실제 능력일 수 있음. '안의 하루=바깥 1년' 폐기. UUMMAI 로어북 항목당 1만 자·한 번에 합계 3만 자, JSX 20개. 연애 서브·성인 장면 일부. 장기 그림 구조(알몸 바탕+머리+의상 레이어)·자세 4종 유지. 공개: 1장 링크 공개 테스트 → 노멀 완성 후 정식. 성인 장면 서술 지침은 시작 전.

## 9. 다음 할 일 (갱신 2026-11-29 — 시작 순서는 0-3절이 우선)
### 9-1. 사용자
| 순서 | 할 일 |
|---|---|
| 1 | 최신 빌드 실기: 재판장 소집·마중(친한 사람에 따라 오는 사람이 바뀌는지, 「같이 가자」 동행 흐름)·지목 공지 길 안내, 성향 체크인, 카메라 장면, 표정 모음판 |
| 2 | 9-4 질문 답 |
| 3 | 바룬 입 연 그림 3장(기본·절망·눈 감음, 832×1216 그대로, 입 주변 인페인트) |
| 4 | 주인공 여성 속옷 바탕 1 → (Claude 영역판 받은 뒤) 앞머리 2·뒷머리 2(흰 머리)·상의 2·하의 1·눈 1~2(회색 눈) |
| 5 | 장기 휴식 뒤 R2: 버킷 + 커스텀 도메인 + 버킷 전용 토큰 |
| 6 | 배경·증거 그림(IMAGE_PROMPTS_CH1.md) |
| 7 | 장별 분리 시험(Claude가 만든 시험용 컴포넌트 2개 등록) → 링크 공개 테스트(R2 이전 뒤) |

### 9-2. Claude — 장기 휴식 작업 (사용자가 시작 메시지를 주면 이 순서로, 단계마다 커밋·JSX 전달)
| 순서 | 할 일 |
|---|---|
| ① | **의상 초상 연결**(가벼운 차림 + 속옷): 의상별 빈 얼굴 몸(얼굴 자리를 빈 얼굴 픽셀로 덮음) + 얼굴만 남긴 표정 조각 재추출(옷깃 없이, 모든 의상 공용) + 모음판 + 디버그 갤러리. 하의 속옷·맨몸 제외 |
| ② | **화면 자동 점검 도구**: 재판 전 단계·J1·체크인·팔찌 앱을 Puppeteer로 돌며 넘침·오류·정답 경로 확인. `npm test`와 별도 명령. tools/screens/ 바탕 |
| ③ | **하지메 독백·서술 성향 변형 1차**(K1·J1, 장면마다 축 1~2개) |
| ④ | **AI 성향 판정 중복 거르기**: 세계 데이터에 사건 목록, 상태 코드에 비트셋, 한 번만 반영 |

### 9-3. Claude — 그 밖
- (할 일 목록) **노출 그림(알몸 바탕 레이어·성인 장면)을 만들기 전에 R2 이전부터** — 공개 GitHub에 올릴 수 없어 넣을 곳이 없다. 의상 레이어를 못 불러오면 바탕이 그대로 보이는 위험도 같이 대비.
- JSX_MAP 9절의 고칠 거리(체험판 찌꺼기 정리 등).
- 실기에서 나온 문제 수정(최우선).
- 입 모션(바룬 3장 받으면), R2 이전(정보 받으면, 토큰 폐기까지), 장별 분리 시험 컴포넌트 2개.
- 주인공 부품 도구(바탕 받으면): 영역판 → 앞/뒷머리·옷·눈 추출 → 회색조 칠하기 → 체크인 연결 → 도트 대응표.
- 남은 `(초안)` 대사 다듬기, 단말 UI 2차, 필드 대화 변형 색 표식.
- (보류) 단축 재판, 압축 배포 원인 조사.

### 9-4. 장기 휴식 작업용 질문 (2026-11-29 07:53, 답 미수신 — 사용자가 휴식 시작을 말하기 전에는 묻지 않는다)
새 방에서 다시 물을 때는 아래를 그대로(보기 포함)쓴다. 번호는 그 답변 기준 Q1부터.

**의상 남성 범위** — 여성은 01 가벼운 복장·02 속옷 연결, 03 하의 속옷·04 전라 제외. 남성 원본은 01 셔츠(=가벼운 차림)·02 민소매(미사용)·03 박서 브리프(=속옷이자 하의 속옷)·04 탈의.
- a) 셔츠 + 박서 연결 — 남성은 박서가 속옷 단계라 여성 02와 같은 위치로 봄 (추천)
- b) 셔츠만 연결, 박서는 하의 속옷으로 보고 제외
- c) 민소매까지 셔츠와 함께 가벼운 차림으로 연결

**옷이 바뀌는 조건**
- a) 이번엔 연결·갤러리까지만, 조건은 나중에 이야기와 함께 (추천)
- b) 시간·장소 규칙으로 바로(예: 22시 이후 객실 안 = 가벼운 복장)
- c) 사건 플래그로만

**③ 독백 변형 기준**(성향 단계 기준 10·30)
- a) 10 이상이면 단어·어미만 살짝, 30 이상이면 다른 문장 (추천)
- b) 30 이상일 때만
- c) 10 이상부터 완전히 다른 문장

**③ 범위**(초안 표시는 붙이지 않음)
- a) K1·J1 핵심 장면 15~20곳, 장면마다 축 1~2개 (추천)
- b) 독백 전체
- c) 5곳 시범

**④ 같은 입장 한 번만의 기준**
- a) 세계 데이터에 사건 목록(예: 시신 발견 반응, 바룬 감싸기) → AI가 p 신호에 사건 이름을 붙이고 같은 사건은 한 번만; 목록에 없는 자유 대화 신호는 하루 축마다 ±5까지 (추천)
- b) 목록에 없는 신호는 무시
- c) 목록 없이 '같은 날·같은 축·같은 방향'이면 한 번만

### 9-5. 동업자
| 순서 | 할 일 |
|---|---|
| 1 | 1장 재판 7장 이후 대본 확정(26~28단계 초안 교체: 비탈 자국 → 경로 → 오딜 목격 → 바룬 고백) |
| 2 | 판결 뒤 결말·처형 연출(34단계 대본 자리: 18:00 교체와 18:40 투척을 돌아보되 뜻은 단정하지 않음) |
| 3 | 시신 발견 장면(Claude 작성) 검토 |
| 4 | 대본에 성향 변형 넣기(PERSONALITY_SYSTEM.md 문법) |
| 5 | 단축 재판 세부(보류, 기획만) |

## 10. 열린 결정
- **벤치 시야**: 동업자는 "먼 갯바위는 보이고 진입 칸만 가리자"고 했으나, 벤치에서 보이는 갯바위는 전부 저스틴의 오후 동선 위라 보이면 바룬이 저스틴을 봤어야 함. 현재는 전부 가림(추천: 그대로).
- 저스틴 별명(초안, CAST_v2): 분홍이·소라빵·가운 누나·코트 누나·보라돌이·모자 장수·츄리닝 형·은갈치·퍼렁이·주방장·집사 양반·신입.
- 결말 대사, 처형 연출 수위, 진엔딩에서 두 사람을 살리는 개입 조건.
- 장별 분리 여부(시험 뒤), 마중 실패 벌(지금 체력 −1).

## 11. 알려진 함정
- **압축 JSX 실패**: 표준 파서·브라우저는 통과했는데 UUMMAI 미리보기 오류. 의심: 줄 첫머리 컴포넌트 감지, `?.` 변환, 붙은 속성. 다시 하려면 변형별 이분 시험 + 미리보기 오류 문구부터.
- **컴포넌트 안 변수 이름 충돌**: props `p`와 지역 `p`가 겹쳐 오류 → props는 `p: pTag`.
- **단계 번호로 찾는 코드**: 단계를 끼워 넣으면 깨짐(조사 단서 지급 누락 사례). 종류·id로 찾는다. 테스트가 '아무것도 안 하고 통과'하지 않는지 확인.
- **k1all.js는 단계 목록 인자 필수**(없으면 빈 통과).
- `.tr-card button`이 다른 버튼 모양을 덮어씀 → `.tr-card button.tr-blade`처럼 좁혀 쓴다.
- SVG 안 transform-box % 이동이 안 먹음 → px 변수(--H).
- 저장소 안 `npm i -D <패키지>`는 자동 승인에서 막힐 수 있음 → /tmp 임시 폴더에 설치. typescript@7은 네이티브라 파서 시험엔 typescript@5.
- 오프라인 시험본(data URI)은 절대 커밋·전달용 JSX에 섞지 않는다(.gitignore).
