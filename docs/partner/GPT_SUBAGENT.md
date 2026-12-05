# GPT를 Claude Code의 하위 작업자로 쓰기 (2026-12-05~)

목적: Claude가 사용자 지시를 더 잘 수행하도록 GPT(OpenAI Codex CLI)를 독립 검토자·조사자로 부른다. 부를 때마다 아래 기록 표에 결과를 적고, 잘 된 방법·안 된 방법을 「잘 쓰는 법」에 모은다. Claude 메모리(`gpt-subagent-usage`)에는 이 문서의 요약만 둔다.

## 구성
| 것 | 위치 | 하는 일 |
|---|---|---|
| 실행 도구 | `tools/gpt/run.sh <지시문 파일> [이름표]` | Codex 앱 안의 `codex.exe`를 찾아(`Get-AppxPackage OpenAI.Codex`) `codex exec`로 한 번 실행. 기본 읽기 전용·저장소 루트·기록 안 남기는 세션(--ephemeral). 마지막 답은 표준 출력, 전체 기록(지시문·이벤트·stderr·메타)은 `%TEMP%\gpt-runs\<시각>-<이름표>\` |
| 서브 에이전트 | `.claude/agents/gpt.md` (Agent 도구 `subagent_type: gpt`) | Haiku가 중계만 함 — 지시문을 그대로 보내고 답을 그대로 가져옴. 오래 걸리는 과제를 뒤에서 돌리고 Claude 컨텍스트를 아낄 때 |
| GPT 쪽 규칙 | 루트 `AGENTS.md` 「Claude 하위 작업자로 불렸을 때」 | `[Claude 하위 작업]`으로 시작하는 지시는 세션 시작 절차 없이 과제만 |
| 설정 | 환경 변수 `GPT_MODEL`(기본 gpt-6.2-astra) · `GPT_EFFORT`(low/medium/high, 기본 medium) · `GPT_SANDBOX`(read-only 기본 / workspace-write) · `GPT_WORKTREE=1` · `GPT_TIMEOUT`(초, 기본 900) · `CODEX_BIN` | |

쓸 수 있는 모델(2026-12-05 `~/.codex/models_cache.json`): gpt-6.2-sol, gpt-6.2-astra, gpt-6.1-terra, gpt-6.1-sol, gpt-6-astra, gpt-6-sol, gpt-6-luna, gpt-5.6-sol/terra/luna. **gpt-6.1-astra는 목록에 없다.**

## 안전 규칙
- 기본은 **읽기 전용**. 파일을 고치게 할 때는 `GPT_SANDBOX=workspace-write GPT_WORKTREE=1`(별도 작업 트리)만 — Claude가 작업 중인 파일과 겹치지 않게. 결과는 Claude가 diff를 읽고 검증한 뒤에만 가져온다.
- GPT에게 커밋·푸시·PR·병합·삭제를 시키지 않는다. 그림 변경·대사 작성·결정은 맡기지 않는다(대사는 동업자·사용자 몫, 결정은 사용자 몫).
- 비밀(토큰·비밀번호)·비공개 저장소 원본을 지시문에 넣지 않는다.
- GPT의 답은 **근거가 아니라 의견**이다. 사용자에게 전할 때는 Claude가 직접 확인한 것과 GPT 의견을 구분해 말한다.

## 지시문 틀
```
[Claude 하위 작업] 너는 Claude Code가 부른 하위 작업자다. 저장소 AGENTS.md의 「Claude 하위 작업자로 불렸을 때」를 따른다. 파일을 고치거나 커밋하지 않는다. 한국어로 짧게 답한다.

과제: (한 문장으로 무엇을 확인·조사·검토할지)
읽을 파일: (전체 경로 또는 저장소 기준 경로 — 이것만 읽게. 큰 JSON·dist JSX는 읽지 말라고 적기)
배경: (꼭 필요한 사실만 — 정본 문서 경로)
답 형식: (번호 목록·표 등 — Claude가 바로 대조할 수 있게)
확신이 낮은 부분은 따로 적어라.
```

## 잘 쓰는 법 (부를 때마다 갱신)
1. 읽을 파일을 콕 집어 주면 빠르고 정확하다 — 파일 2개·질문 4개짜리 대조가 49초(medium)였다.
2. 답 형식을 번호로 정해 주면 표로 정리해 오고, 확신이 낮은 부분도 따로 적어 준다 — Claude가 바로 대조할 수 있다.
3. AGENTS.md의 세션 시작 절차를 건너뛰라고 맨 앞에 적어야 한다(안 적으면 STATUS 통독부터 시작해 느려질 수 있음 — 아직 확인 안 함).
4. 코드 검토를 맡기면 읽기 전용에서도 작은 예제를 직접 돌려 확인해 온다(55초). 지적은 정확했지만 심각도는 Claude가 다시 매겨야 한다 — 「시간 제한 느슨함」은 맞지만 멈춤 감지라는 목적에는 영향이 작았다.
5. Claude가 만든 코드를 검토시키면 Claude가 놓친 경계 사례(거짓 값 throw, 0개 선택)를 잡는다 — 자기 코드 검토용으로 쓸 만하다.
6. 새 서브 에이전트(`.claude/agents/gpt.md`)는 Claude Code를 다시 시작해야 Agent 도구 목록에 나타난다. 그전에는 `tools/gpt/run.sh`를 Bash(뒤에서 실행)로 부른다.

## 기록
| 날짜 | 이름표 | 과제 | 모델·깊이·권한 | 시간 | 결과(Claude 검증) | 배운 점 |
|---|---|---|---|---|---|---|
| 12-05 | pairs-check | 1일 저녁 조 편성 대사 ↔ 일정 PAIRS·PAIR_HANG 대조 | 6.2-astra · medium · 읽기 | 49초 | 정확 — 12-03 Claude 대조 결과와 같음. 대사에 행선지가 없는 두 조(루오시·서하, 메이벨·프레디)가 임시 배정이라는 것도 스스로 짚음 | 파일·답 형식을 정해 주면 표로 깔끔하게 옴 |
| 12-05 | runner-review | 테스트 실행기(감시 스레드) 코드 검토 | 6.2-astra · medium · 읽기 | 55초 | 지적 3개 모두 맞음: 거짓 값 throw를 통과로 셈·0개 선택이 성공 종료(→ Claude가 고침, 56/56), 시간 제한이 감시 스레드가 늦게 깬 만큼 느슨함(영향 작아 그대로). 축소 예제를 직접 돌려 확인함 | 심각도는 Claude가 다시 매김. 자기 코드 검토에 유용 |
