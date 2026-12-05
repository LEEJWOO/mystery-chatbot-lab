#!/usr/bin/env bash
# GPT(Codex CLI)를 Claude Code의 하위 작업자로 한 번 부른다. 규칙·기록: docs/partner/GPT_SUBAGENT.md
#
# 쓰는 법:  tools/gpt/run.sh <지시문 파일> [이름표]
#   환경 변수(모두 선택):
#     GPT_MODEL    모델(기본 gpt-6.2-astra — ~/.codex/config.toml 기본값과 같음)
#     GPT_EFFORT   생각 깊이 low|medium|high (기본 high — 12-05 사용자 지정)
#     GPT_SANDBOX  read-only(기본) | workspace-write(파일을 고치게 할 때만 — 반드시 GPT_WORKTREE=1과 함께)
#     GPT_WORKTREE 1이면 Codex가 새 git 작업 트리에서 일함(Claude 작업 파일과 겹치지 않게)
#     GPT_TIMEOUT  초(기본 900)
#     CODEX_BIN    codex.exe 경로(기본: Codex 앱 안에서 가장 새 판을 찾음)
# 결과: 마지막 답을 표준 출력에 찍고, 전체 기록은 $GPT_RUN_DIR/<시각>-<이름표>/ 에 남긴다.
set -u
PROMPT_FILE="${1:?지시문 파일 경로가 필요합니다}"
TAG="${2:-task}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
MODEL="${GPT_MODEL:-gpt-6.2-astra}"
EFFORT="${GPT_EFFORT:-high}"
SANDBOX="${GPT_SANDBOX:-read-only}"
LIMIT="${GPT_TIMEOUT:-900}"

if [ -z "${CODEX_BIN:-}" ]; then
  # 앱이 업데이트되면 폴더 이름(판 번호)이 바뀌므로 매번 설치 위치를 Windows에 묻는다(WindowsApps는 목록 보기 권한이 없어 패턴으로 못 찾음)
  LOC="$(powershell.exe -NoProfile -Command "(Get-AppxPackage -Name OpenAI.Codex).InstallLocation" 2>/dev/null | tr -d '\r')"
  [ -n "$LOC" ] && CODEX_BIN="$(cygpath -u "$LOC")/app/resources/codex.exe"
fi
[ -x "$CODEX_BIN" ] || { echo "codex.exe를 찾지 못함(CODEX_BIN으로 지정)" >&2; exit 2; }
if [ "$SANDBOX" != "read-only" ] && [ "${GPT_WORKTREE:-0}" != "1" ]; then
  echo "쓰기 허용(GPT_SANDBOX=$SANDBOX)은 GPT_WORKTREE=1과 함께만 — Claude 작업 파일과 겹치지 않게" >&2; exit 2
fi

RUN_DIR="${GPT_RUN_DIR:-${TEMP:-/tmp}/gpt-runs}/$(date +%m%d%H%M%S)-$TAG"
mkdir -p "$RUN_DIR"
cp "$PROMPT_FILE" "$RUN_DIR/prompt.md"
EXTRA=()
[ "${GPT_WORKTREE:-0}" = "1" ] && EXTRA+=(--worktree)

T0=$(date +%s)
timeout "$LIMIT" "$CODEX_BIN" exec -m "$MODEL" -c model_reasoning_effort="\"$EFFORT\"" \
  -s "$SANDBOX" -C "$ROOT" --ephemeral --color never --json "${EXTRA[@]}" \
  -o "$RUN_DIR/answer.md" - < "$RUN_DIR/prompt.md" > "$RUN_DIR/events.jsonl" 2> "$RUN_DIR/stderr.txt"
CODE=$?
SECS=$(( $(date +%s) - T0 ))
echo "모델 $MODEL · 깊이 $EFFORT · 권한 $SANDBOX · ${SECS}초 · 종료 코드 $CODE · 기록 $RUN_DIR" > "$RUN_DIR/meta.txt"

echo "=== GPT 답 ($(cat "$RUN_DIR/meta.txt")) ==="
if [ -s "$RUN_DIR/answer.md" ]; then cat "$RUN_DIR/answer.md"; else echo "(답 없음 — stderr 끝부분)"; tail -20 "$RUN_DIR/stderr.txt"; fi
[ "$CODE" = 124 ] && echo "(시간 초과 ${LIMIT}초 — GPT_TIMEOUT으로 늘릴 수 있음)"
exit "$CODE"
