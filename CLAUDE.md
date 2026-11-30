# 《몽환의 트로이메라이》 — Claude Code 시작 안내

UUMMAI용 추리 데스게임 챗봇(JSX 탐색 화면 + AI 대화 + 재판 미니게임). 정본은 **docs/STATUS.md**다. 대화 기억·모델 메모리를 기록으로 믿지 않는다.

## 시작 순서
1. `docs/STATUS.md`를 처음부터 끝까지 읽는다. PC에서는 0절의 **0-PC** 순서로 준비한다(작업 브랜치 `troemerei/v2.0`).
2. 0-1절 표의 '진행 중' 줄이 지금 할 일이다. 없으면 9절.
3. **JSX(`dist/*.jsx`, 48만 자)는 통독하지 않는다.** `docs/JSX_MAP.md` → `node tools/jsx_index.cjs <파일 일부>`로 줄 번호 → 그 함수만 읽는다. 고치는 곳은 `prototype/npc_topdown/src/`·`tools/` 원본.
4. 일정·인물 이동은 `docs/systems/SCHEDULE_SYSTEM.md`, 지도는 `prototype/npc_topdown/maps/README.md`.

## 사용자와 일하는 방식 (claude.ai 메모리는 여기서 안 보이므로 옮겨 둠)
- 한국어로 답한다. 잘한 점이 있으면 칭찬한다.
- 컨텍스트 압축(`/compact`, 자동 압축) 전에 반드시 사용자에게 먼저 말한다. 그 전에 STATUS 0-1·9절 인수인계를 갱신한다.
- 파일·코드·설정 변경은 미리 알린 뒤에 한다. 검증하지 않은 것을 성공이라 말하지 않는다.
- 질문은 모아서 한 번에, 질문마다 보기(추천 표시)를 바로 아래에 붙인다. "n번 참고"처럼 떨어진 곳을 가리키지 않는다. 질문 번호는 답변마다 Q1부터.
- 앞의 내용을 근거로 물을 때는 그 내용을 질문에 다시 적는다(주로 모바일로 봄).
- 사용자가 정하지 않고 Claude가 채운 값은 임시로 다루고, 정해 둔 규칙과 다르게 해야 하면 먼저 상의한다.
- 사소한 건 Claude가 정하고 큰 결정만 묻는다. 매 대화 끝에 업무 효율을 위한 건의가 있으면 말한다.
- 사용자 지시 원문은 받자마자 STATUS 0-1 표에 적고 커밋한다.

## 절대 규칙 (자세한 건 STATUS 2·3절)
- 진행자의 정체·되감는 존재를 화면·대본·대사에 쓰지 않는다(표기는 「지배인」).
- 그림(맵 포함)을 base64·암호화로 JSX에 넣지 않는다. 그림은 공개 그림 브랜치 `troemerei/prototype-v0.2`의 `assets/pub/`(이름 = sha1 앞 12자).
- 잠긴 메모·목격 장면에 힌트 문구를 넣지 않는다(??? 만).
- 맵: 걸을 수 있는 칸에 장애물처럼 보이는 그림 금지. 지도 그림을 바꾸면 이전 버전을 되돌릴 수 있게 기록.
- 비공개 저장소 `LEEJWOO/troemerei-private`의 원본(알만툴 타일셋·인물 원본·노출 그림 등)은 공개 저장소·그림 브랜치에 원본 그대로 올리지 않는다(가공한 배포본만). PC에서는 이 저장소 옆 `../troemerei-private`, 구조는 그 README(`characters/<id>/poses/default/full·faceless·faces`, `sprites`, `sd`, `received`, `tilesets/parts`).
- 작업 단계가 끝날 때마다 PR을 만들어 main에 병합한다(막히면 PR 링크를 알림). 단, **그림을 바꾸는 작업(지도·타일·인물 그림)은 사용자가 브라우저로 시험본을 확인하고 승인한 뒤** 병합한다.

## 확인
- `cd prototype/npc_topdown && npm test` (53개)
- 화면 점검: STATUS 5절 — `tools/screens/check.js`(46항목, 크롬 경로는 `CHROME_PATH`)
- 구조만 바꾸는 작업은 바꾸기 전후 `dist/` 결과물을 바이트 비교한다.
- `dist/` 결과물(JSX·Standalone)은 git에 들어 있다 — 빌드 뒤 함께 커밋. 결과물 JSX는 단계마다 사용자에게 전달.
- 단축 명령(`.claude/commands/`): `/check` 커밋 전 확인(테스트·시험본·화면 점검), `/handoff` 인수인계 갱신, `/merge-step` 푸시·PR·병합. (기본 명령 `/ship`과 겹치지 않게 이름을 다르게 함)
