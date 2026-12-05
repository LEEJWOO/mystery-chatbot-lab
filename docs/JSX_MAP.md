# JSX 지도 — 1장 JSX(`dist/Troemerei_ch1.jsx`)를 통독하지 않고 고치기 위한 안내

> 2026-11-29 작성(JSX 전체를 한 번 읽은 Claude). 같은 날 화면 코드를 `src/ui/` 조각 13개로 나눔(1·6절). **구조를 바꾼 사람이 이 지도도 같이 고친다.** 줄 번호는 적지 않는다(수정마다 바뀜) — 위치는 아래 0절의 도구로 그때그때 찾는다.

## 0. 읽는 법 (반드시 이 순서)
1. **`dist/*.jsx`는 읽지도 고치지도 않는다.** 빌드 결과물이다(48만 자, 4~6번째 줄은 한 줄이 수만~13만 자). 고칠 곳은 항상 `prototype/npc_topdown/src/`와 `tools/`의 원본.
2. 이 지도에서 고칠 기능이 어느 파일·어느 함수인지 찾는다.
3. 줄 번호 찾기: `node tools/jsx_index.cjs component`(화면 조각 `src/ui/` 전부. 파일 이름 일부도 됨: engine·codec·dialogue·trial·device·checkin …) → 조각마다 설명 한 줄과 함수·구역 머리 주석이 줄 번호와 함께 나온다. 세계 데이터 요약은 `node tools/jsx_index.cjs --world ch1`.
4. 그 함수만 `Read`(offset/limit)로 읽는다. 이름 검색은 `grep -n "이름" src/ui/*.jsx`.
5. 고친 뒤: `python3 tools/build_ch1_map.py`(세계 데이터를 바꿨을 때) → `npm test` → `WORLD=ch1 node build.mjs` → **화면 점검** `tools/screens/check.js`(STATUS 5절). 자동 테스트는 화면을 보지 않는다 — 2026-11-29 엇갈린 증언이 먹통인데도 `npm test`는 통과했다.

## 1. 빌드 구조
```
maps/ch1/*.txt + tools/ch1_schedule.py + tools/ch1_trial.py ──(tools/build_ch1_map.py)──▶ src/world_ch1.json
src/assets.web.json (그림 주소표, expr_atlas.py 등이 갱신, tools/pub_layout.py가 하위 폴더 주소로 정리)
src/style.css · engine.js · codec.js · dialogue.js · ui/*.jsx(화면 조각 13개, 이름순)
        └──(build.mjs, WORLD=ch1)──▶ dist/Troemerei_ch1.jsx (+ _Standalone.html 브라우저 시험본)
```
- dist JSX의 줄 순서: 1~3 머리 주석(AI 출력 형식) → 4 `TN_WORLD`(세계 JSON) → 5 `TN_CSS` → 6 `TN_ASSETS` → engine → codec → dialogue → 화면 조각(`src/ui/00_…` ~ `22_…`).
- **화면 조각(2026-11-29 나눔, 전에는 `src/component.jsx` 한 파일)**: build.mjs가 `src/ui/*.jsx`를 **파일 이름순**으로 이어 붙이고 각 파일 첫 줄 `//@조각 …`(설명)은 뺀다. 그래서 등록용 JSX는 예전과 같은 한 파일이다. **10~15번은 본체 `Troemerei` 함수 안쪽 조각**이라 혼자서는 문법이 맞지 않고 본체의 상태·함수를 그대로 쓴다 — 조각 사이로 코드를 옮길 땐 순서(이름 번호)를 지킨다. 새 조각을 만들면 이름 번호로 자리를 정하고 첫 줄에 `//@조각 이름 — 설명` 을 쓴다. 표정 이름표(`TR_FACES`·`TR_FB`)를 읽는 `test/test.cjs`·`tools/expr_table.py`도 조각을 이름순으로 합쳐 읽는다.
- build.mjs가 `TroemereiNPC/Codec/Talk` → `trNPC/trCodec/trTalk`로 이름을 바꾼다(UUMMAI 컴포넌트 목록에 `Troemerei` 하나만 보이게). **원본에서는 긴 이름으로 쓴다.**
- 주소표의 `map`이 1장 지도(12-01 체험판 지도·`mapCh1` 항목 정리), 덮개는 `overlaysCh1`. 예전 체험판 방 배경 `bg`는 디버그 갤러리의 보조 배경(`bgExtra`)으로만 쓴다(build.mjs 위쪽).
- `src/world_ch1.json`은 **손으로 고치지 않는다** — 파이썬 도구를 고치고 다시 만든다. 체험판 `src/world.json`·`make_test_world.py`는 건드리지 않는다.
- ⚠ **세계 지문**: 판정에 쓰는 규칙(지도·일정·사실·깃발·물건·사건·재판·관계 척도·성향 축 등)이 바뀌면 세계 지문이 바뀌어 **기존 상태 코드를 못 읽는다.** 대사 문구(text·desc 등)는 지문에서 빠진다(codec.js `fingerprint`).

## 2. 세계 데이터(`world_ch1.json`) 키
| 키 | 뜻 |
|---|---|
| `map` | `rows`(칸 글자, `#` 벽), `terrain`(~바다 %물 ^바위 =지붕), `areas`(방 사각형·이름·색), `landmarks`(조사·목적지 지점, `hit` 칸), `props`(가구, `low`면 시선 안 막음), `links`(계단·사다리, `off`/`on` 깃발), `secrets`(숨은 공간: 정해진 칸에서 벽 쪽으로 한 번 더), `levels`(층 범위), `guards`(재판장 문 등: `open` 깃발, `warn`·`over`, 대사 `lines`), `tide`(썰물에만 걷는 칸) |
| `player` | 시작 칸·걸음 초·성별 기본값 |
| `npcs[]` | `id·name·alias{name,until}·call·profile·color·hair·cloth·rel{trust,affection}·agenda[]`(일정)·`knows`(처음 기억)·`block`(비켜 달라는 대사)·`fetch`(마중 대사 3단계)·`notes`(수첩 메모·해금 조건)·`band`(팔찌를 풀어 둔 자리)·`avoid`(피해 가는 방)·`look`(도트 없을 때 대체 외형) |
| 일정 task | `kind`(visit/meet)·`day`·`from/until`·`area+spot`/`landmark`/`targetNpc`/`targetPlayer`·`priority`·`weight`·`interruptible`·`once`·`cooldownSeconds`·`ifFlag/unlessFlag`·`onCompleteFlag/Fact/Warp`·`factWith`·`block` |
| `facts[]` | 기억: `id·code(4자, 로어북 키워드)·self{인물:본인 기억}·seen(목격자 기억)·player(플레이어 단서 문구)` |
| `items[]` | 증거: `id·name·at(랜드마크)·from(등장 시각)·flag(등장 깃발)·desc` |
| `notices[]` | 공지(휴식이 여기서 멈춤) |
| `events` | AI 사건 코드 `e` 판정 규칙(재판 반론 K1_R1/R2 등) |
| `cases[]` | 사건: J1(발견 → 사건 대본 J1 → `gather` 재판장 소집 → K1) |
| `trials[]` | J1(발견·자유 선택·조사), K1(재판 34단계) — 단계 종류는 7절 |
| `rel`·`pers`·`device` | 관계 척도(신뢰·애정 5단계)·성향 4축(±50, 단계 10·30)·팔찌(전지 12시간·8개·기능 비용) |
| `flagNames`·`debugFlags` | 깃발 목록(상태 코드 비트 순서)·디버그 상자 깃발 |
| `scenes`·`branches`·`slots`·`markers`·`debugTalk` | 지금 비어 있음(목격 앨범·갈래·시간대·로어북 표식·디버그 대화) |

## 3. `src/engine.js` — `TroemereiNPC` (결정적 시뮬레이션, DOM·AI 없음)
- **시야·이동**: `areaOf`(방 번호, -1 통로) · `sees`(같은 방·거리·`lineOfSight`) · `blockers` · `walkable`(벽·숨은 공간·막는 칸·물때) · `linkOf`(계단) · `route`/`routeFor`/`goalOf`/`areaCell`(BFS, 방의 n번째 빈칸).
- **기억**: `learn`(인물당 12개) · `witness`(직접·목격) · `hearFacts`/`parseK`/`factCode`(AI 증언 `k` 검증 → 플레이어 단서).
- **사건**: `checkCases`(발견 → 모두 현장으로 → 사건 대본 열기) · `startGather`/`gatherStep`/`fetchScore`(재판장 소집·마중·지목 공지·강제 이동·체력 벌) · `checkScenes`(목격 앨범). 사건 단계 `s.cases[id] = [단계, 시각, 발견자]` — 1 발견 · 2 사건 대본 · 3 모이는 중 · 4 K1 열림.
- **NPC 행동**: `decide`(가능한 일정 중 최고 우선순위 가중 추첨) → `arrive` → `complete` · `npcStep`(막힘·비켜 서기·자리 바꾸기·우회) · `askMove`(플레이어가 자리를 막으면 `s.block`) · `finishCall`/`caller`(먼저 말 걸기).
- **시간**: `nextDue` → `advance`(최대 2시간)/`advanceUntil`(최대 2일, 멈춤 조건)/`advanceSlow`(1초씩, 테스트 비교용 — build.mjs가 등록용 JSX에서 뺀다). 재판 중(조사 제외)에는 시간이 멈춘다.
- **관계·성향**: `relLevel/relAdd/applyRel`(AI `r`, 한 번에 ±1단계) · `persLevel/persAdd/applyPers`(AI `p`, 축마다 한 번, 1~5).
- **재판**: `openTrial`(부족한 필수 증거는 지배인이 건넴) · `enterPhase`(조사 단계면 마감·지급) · `trialNext`(끝나면 `then`: defer면 소집) · `checkDeadline` · `trialHit`(체력, 노멀은 되감기·진엔딩은 실패) · `trialStep`(NEXT/SUB/QUIT).
- **팔찌**: `battery`(남은 양·예비·사망 판정) · `batUse`.
- **`dispatch(action)`**: DEVICE(photo/call/locate/swap) · MOVE_TO · MOVE_ONE(숨은 공간·막는 칸 경고 포함) · ACCOMPANY · RELEASE · TALK_REQUEST(대화 상대 잠금 `s.pend`) · WAIT · SEARCH(조사 20초) · FETCH_REPLY · DISMISS_CALL · UNSTUCK · CLEAR_ROUTE.
- `applyTalk`(대화 시간 반영) · `talkSeconds`(글자 수 ÷ 6 + 4) · `describe`(AI에 넘기는 인물 상태 문장: 지점 이름 → 없으면 방 이름, "…에 머무는 중/쪽으로 가는 중". 화면·AI 글에만 쓰고 일정·이동·상태 코드와 무관 — 더 사실적으로 하려면 일정마다 겉모습 문장을 두는 방안이 남아 있음) · `markers`(로어북 표식 `#장1 #재판K1 #1일저녁A`).
- 상태 `s`: `clock`(초, 1일 0시 기준) · `player{x,y,route,mem,seen,items,given,talked,scenes,rel,pers,look,batAt,batUsed,cells,lastLocate}` · `npcs[]` · `flags` · `cases` · `trial{i,phase,hp,sub,failed,hold}` · `block` · `pend/pk/pc/pv`.

## 4. `src/codec.js` — `TroemereiCodec` (상태 코드)
- `pack`/`unpack`: 상태 → base64url(끝 2바이트 체크섬). **순서가 같아야 한다.** 상태에 필드를 더하면 `VERSION`(지금 13)을 올리고 두 함수를 같이 고친다.
- `fingerprint`: 1절의 세계 지문. `taskTable`: 일정·사건·소집 task 번호표.

## 5. `src/dialogue.js` — `TroemereiTalk` (AI 대사 해석·인계 문장)
- `parse(d)`: `이름(표정·움직임·자세):대사|*서술`. 움직임 낱말 흔들림·다가섬·번쩍·깨짐, 자세 낱말 생각·지목·팔짱.
- `paginate`(한 화면 54칸) · `origPos`/`partialSeconds`(끼어들기) · `handoff`(AI로 보내는 인계 문장: `TRM1 종류 대상 | 시각 장소 표식` + 상황 줄 + 입력 + `s=코드`).

## 6. `src/ui/*.jsx` — 화면 (조각 13개, 이름순으로 합쳐짐)
| 조각 | 내용 |
|---|---|
| `00_names_faces` | 이름·조사·장소·기억 코드·전지 도우미, 그림 고르기(`TR_FACES`·`TR_FB`·`TR_SYN`·`trPick`) |
| `01_avatar` | 플레이어 외형(`AV`·`TR_CK_Q`·도트·파츠 초상·반론 컷인), 탐색 인물 도트 `trCharSprite` |
| `02_rel` | 관계·성향 표시·분기 색, 디버그 대화 `trDebugTalk`, 비켜 달라는 말, 실루엣 |
| `03_script` | 재판 대본 도우미(`trCond`·`trLineOf`·`trSegs`·증거 그림·논스톱 빗나감/독백·꿈 조각 기본값), 인물 그림 `trActor` |
| `10_main` | **본체 `Troemerei` 시작**: 상태·효과·입력·AI 인계·휴식 `skipTo` |
| `11_trial_act` | (본체 안) 재판 처리: `trialRight/Wrong`·`flyFor`·`castVote`·`trReel`·`sendRebut` |
| `12_checkin` | (본체 안) 체크인 4쪽 `trCheckin` |
| `13_minigames` | (본체 안) 미니게임: `trNonstop`·`trChoice`·`trLogs`·`trTable`·`trDreamMix`·`trDreamSentence`·`trDream`·`trRebut` |
| `14_trial_screen` | (본체 안) 재판 총괄 화면 `trTrialScreen` |
| `15_screens` | **본체 끝**: `answerCall`·`menuDo`, 화면 분기(1:1 대화 → 체크인 → 재판 → 탐색 화면) |
| `20_map_debug` | `trStaticLayer`·`trDebugBox`·`trGallery` |
| `21_device` | 팔찌: `trBatPill`·`trFloorMap`·`trNews`·`trLocateCam`·`TrWorldMap`·`trDevice`·`trSheet`·`trRest` |
| `22_notebook` | `trNoteOpen`·`trFaceImg`·`trPortrait`·`trNotebook`·`trScenes` |

**모듈 수준 도우미(위에서부터, 00~03)**: 이름·조사(`trNpc`·`trShort`·`trJ`·`trJosa`) → 그림 고르기(`trPick`: 표정 12종 `TR_FACES` + 대체 24종 `TR_FB` = 36종, 유의어 `TR_SYN`, 자세 자동 `TR_AUTO_POSE`) → 플레이어 외형(`AV` 항목표, 체크인 문진 `TR_CK_Q`, 도트 `trAvatarPx`, 파츠 초상 `trAvatarImg`, 반론 컷인 `trCutinImg`) → 탐색 인물 `trCharSprite`/`trSprite`(인물@의상 줄) → 관계·성향 표시(`trRelBars`·`trPersBars`·`trLeanOk`·`trCondTag` 분기 색) → 대본 도우미(`trCond` 조건 키: here·allHere·hold·rel·talked·seen·fact·heard·scene·item·flag·lean·not / `trLineOf` alt 변형 / `trSegs` 강조 `[[붉게]]`·`<<크게>>`·`((속삭임))`) → 논스톱 빗나감 `TR_MISS`·독백 `TR_MONO`·`trMono` → 인물 그림 `trActor`(**표시 규칙: 인물마다 배율 s·y 하나, 보정 금지**)·`trActorStub`(그림 없을 때).

**`Troemerei` 본체(10~15)** (AI 태그 속성 `s` 상태 · `d` 대사 · `t` 자유 행동 초 · `e` 사건 · `k` 증언 · `f` 화면 밖 · `r` 관계 · `p` 성향):
- `boot`: 상태 복원 → `e`·`r`·`p` 검증 반영, 반론 응답(R)이면 체력 판정.
- 효과(useEffect): 지배인 지목 공지(`callSeen`, 길 안내 문장) · 비켜 달라는 말/마중 대본(`blockSeen`) · 이동 중 시간 흐름(새 인물 보이면 멈춤) · 화면 배율.
- 입력: `step`/`padDown`(십자 패드·WASD·방향키, 옆 인물에 부딪히면 행동 창) · Esc·스페이스(`data-adv` 요소 누름) · `tapMap`(두 번 눌러 출발).
- AI 인계: `npcContext`·`presentLine`·`meLine`·`clueLine`·`evidLine`·`settledLine` → `send`(T 대화·I 끼어들기·P 자유 행동·A 추리) · `applyReply`(증언 끝까지 들었는지) · `answerCall`.
- 휴식 `skipTo`: 공지·사람이 다가옴·사건·전지 1분 전에서 멈춤, **전지 1분 이하면 휴식 거부**(11-29).
- 재판: `trialRight`/`trialWrong`(도장·체력·쟁점 카드 날림 `flyFor`) · `castVote`/`trReel` · `sendRebut` · 단계 화면 `trNonstop`·`trChoice`·`trLogs`·`trTable`·`trDream`/`trDreamSentence`·`trRebut` · 총괄 `trTrialScreen`(무대·인물·공지 `trNews`·카메라 `trLocateCam`·쟁점 줄·체력).
- `trCheckin`: 체크인 4쪽(투숙객·용모 → 복장 → 성향 문진 → 서약·서명).
- **화면 분기 순서**(본체 끝): 상태 없음 → 복원 화면 / `talk` → 1:1 대화 화면 / 체크인 / 재판 중(조사 제외) → 재판 화면 / 그 외 → 탐색 화면(지도·안개·인물·팔찌 띠·HUD·메뉴).

**본체 뒤 모듈 수준(20~22)**: `trStaticLayer`(그림 없을 때 칸 지도) · `trDebugBox`(디버그 도구) · `trGallery`(표정·자세·의상 갤러리) · 팔찌 `trBatPill`·`trFloorMap`·`trDevice` · `trNews`(속보풍 공지) · `trLocateCam`(위치 조회 카메라) · `TrWorldMap`(전체 지도 탭 — ⚠ 대문자 함수, 아래 9절) · `trSheet`(손목 단말 메뉴: 팔찌·지도·수첩·목격·증거·단서·휴식·설정) · `trRest` · `trNotebook`/`trScenes`/`trPortrait`/`trFaceImg`(표정 모음판 칸 자르기).
- **기능 목적 메모**(목적을 들을 때마다 한 줄씩 더한다):
  - 탐색 화면 「+10초」: 플레이어가 인물의 목적지를 막고 서 있을 때, 인물이 먼저 말을 걸고 계속 안 비켜 주면 단계적으로 심해지는지 **제자리에서 시간을 넘겨** 확인하려고 넣은 버튼(한 칸만 움직여도 비켜 준 것이 되고, 휴식으로는 볼 수 없음). 출시 전 디버그 전용화 검토.
  - 디버그 대화(`trDebugTalk`·`trDebugPlay`, 세계 데이터 `debugTalk` = {tests, npcs:{id:{greet}}}, 1장 데이터는 `tools/ch1_debugtalk.py` — 인사는 Claude 초안): 디버그를 켜고 1:1 대화를 열면 **AI 호출 없이** 시험한다. 배치(11-29 사용자 지정): 왼쪽 위 「관계 인사」, 오른쪽 위(탐색 화면 배터리 칸 자리) 세로 줄 「디버그 ▾」(접기)·「직접 재생 켬/끔」·「표정 전부(그 인물 기본 자세의 표정 칸 전부)」·시험 대사, 왼쪽 아래 신뢰·애정 －/＋(한 번에 20점 = 한 단계, 대사 상자 위). **직접 재생**이 켜져 있으면 입력창 「재생」이 AI 대신 화면에 띄운다: `<Troemerei … d='…' />` 태그는 AI 응답과 같은 규칙으로 d만 해석(s·t 등 나머지 속성은 적용 안 하고 알림), 태그 없는 글은 `|`로 줄 나눔·이름 없는 줄은 대화 상대·`(표정) 대사` 가능·`*`는 서술. 화면 상태(`dbgOpen`·`dbgPlay`)는 상태 코드에 안 들어간다. 사용자가 요청한 기능, 출시 후 디버깅용으로 유지.
  - 갤러리 배경(`bgExtra`): 1장 배경이 오기 전까지 갤러리에서 인물을 배경 위에 얹어 보는 미리보기용(체험판 배경 5장).
  - 디버그 상자 「옛 반론 연출(화면 가르기)」: 예전 반론 컷인(화면을 비스듬히 나눠 나와 상대가 맞섬, CSS `tr-split*`)을 다시 쓸지 보려고 남긴 시험 버튼.
  - CSS `tr-slot`·`tr-line2`·`tr-sky`·`tr-bub`: 예전(v1.0~1.8) 꿈 조각 잇기(떠다니는 조각을 순서대로 눌러 칸에 채움)의 모양 — 꿈 조각 방식 확정 전까지 보관.
- **디버그 전용 UI**: `debug` 상태(설정의 "디버그" 체크)가 켜졌을 때만 — 재판 「중단」, 설정의 재판 바로가기·관계/성향 ±·대사 분기 색·세계 제목, 디버그 상자. 새 시험용 UI도 `debug ?` 조건으로 넣는다.

## 7. 재판 단계 종류 (`trials[].phases[].type`)
| type | 주요 필드 |
|---|---|
| talk | `lines[]`: `who`(인물 id·host·me)·`face`·`pose`·`text`·`alt[{if,…}]`·`if`·`here`·`news`·`cam`·`cut`·`fx`·`speed` |
| trans | 쟁점 전환 `issue`·`text` |
| nonstop | `lines`(약점은 `{구절}`)·`answers[{at:[줄,구절], ev:[증거]}]`·`miss{인물:대사}`·`mono`·`win`·`absorb`(말 탄환 회수) |
| rebut | AI 반론: `npc`·`event`/`holdEvent`·`placeholder`·`goal`(판정 기준, 비공개)·`lines`·`answers`·`miss`·`mono`·`monoRb` → 먼저 논스톱으로 약점을 쏘고 자유 입력 |
| choice | `show`·`question`·`options[{t, ok}|{t, miss}]`·`num` / `free:true`면 성향 자유 선택(`pers`, `reply`) |
| table · logs | 시간표 채우기(`cols`·`rows`·`opts`) · 팔찌 기록 대조(`claim`·`logs`·`answer`·`missAt`) |
| route | 동선 재현(`start`·`end`·`via`·`slack`·`pad`) |
| dream | 꿈 조각 잇기(`form`: **'mix'**(1장, 2026-11-29 확정: 두 장면 + ‹ › 돌리기 + 칸 눌러 목록 + 실시간 문장, `trDreamMix`) / 'sentence'(문장 채우기, `trDreamSentence`) / 없음(‹ ›만)·`cast`·`objs`·`ats`·`rooms`·`acts`·`times`·`rounds[{a,b,ask,sa,sb}]`) |
| crystal · vote | 진상 결정(`slots`) · 투표(`options`·`follow`·`beliefs`) |
| investigate | 조사(`grant`·`declare`·`until`) — 사건 대본 J1에서 씀 |
| (삭제됨) debate · pairs · combine | 예전 증거 제시·두 문장 고르기·구절 짝짓기 — 2026-11-29 삭제. 필요하면 git 기록(커밋 "예전 재판 방식 3종")에서 되살린다 |

## 8. 자주 하는 수정은 어디서
- 재판 대사·단계 → `tools/ch1_trial.py` / 발견 장면·자유 선택·소집 설정·일정·기억 → `tools/ch1_schedule.py` / 인물 덮어쓰기(이름·말투 대사·마중) → `tools/build_ch1_map.py`(WOMEN_FIX·MEN).
- 지도 → `maps/ch1/*.txt`(형식 `maps/README.md`) → 그림은 `tools/bake_textmap.py`(타일셋 원본 필요, STATUS 5절).
- 그림 주소 → `src/assets.web.json`(표정 모음판 `poses.default.atlas`, 표시 `disp{s,y}`).
- 새 재판 단계 종류 → `trTrialScreen`의 분기 + `trSheet` 설정의 단계 이름표 + `test/test.cjs`.
- 화면 확인 → `tools/screens/`(Puppeteer, README).

## 9. 알려진 고칠 거리 (2026-11-29 통독 결과 중 남은 것)
- (2026-11-29 정리 끝) 체험판 깃발 5개·NPC `look`은 build_ch1_map.py 끝에서 지움, 브로치 증거 그림은 1장 빌드에서 뺌.
- CSS `tr-spot`·`tr-tbox`: 어디서도 안 쓰임. (12-06 git 기록으로 용도 확인) `tr-tbox` = v1.0 재판 대사 상자, v1.2(12a65cc)에서 `tr-tbox2`로 바뀐 뒤 남은 것. `.tr-card .tr-spot`(점선 원 버튼) = v1.1 「기억 현상」 미니게임의 짚는 점, v1.7(f65c183) 암실 기억 현상으로 바뀐 뒤 남은 것(`tr-spot-light`·`tr-spot-floor`는 별개 — 지금 씀). 지울지는 사용자 확인 뒤.
- 1장 배경 `bg` 비어 있음(그림 대기) · 1장 증거 12개 그림 0개(12-06 확인).
- 남성 5명 `block` 대사가 한 줄뿐(여성 6명은 3줄, 12-06 확인).
- `TrWorldMap`: 대문자 함수 컴포넌트 — 코드 주석상 UUMMAI가 별도 컴포넌트로 볼 수 있음. 실기에서 지도 탭 이상이 있으면 소문자 함수(`trWorldMap(state)`)로 바꾸고, 그 안 `useState`는 본체로 옮긴다.
- K1 화면에 `(초안)` 표시가 일부 그대로 보임(12-06 결과물 JSX에 13곳: 재판 제목, 25~28단계 메이벨·바룬·카림·하지메 줄과 단계 제목, 스즈네·바룬 판결 뒤 줄 — 동업자 대본 확정 때 바뀜). `(대본 자리)`는 12-03 결말 G-04·G-05 반영으로 없어짐.
