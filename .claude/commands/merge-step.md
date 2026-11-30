---
description: 작업 단계 마무리 — 푸시 + PR 만들기 + main 병합(막히면 PR 링크만 알림)
---
작업 단계가 끝났을 때(STATUS 2절 6번) main에 병합한다.

1. `git status`가 깨끗한지, 커밋 전 확인(/check)을 했는지 확인한다. 안 했으면 먼저 한다.
2. **그림을 바꾸는 작업(지도·타일·인물 그림)이면 병합하지 않는다** — 사용자가 브라우저로 시험본을 확인하고 승인한 뒤에만(CLAUDE.md).
3. `git push -q origin troemerei/v2.0` — 거절되면 `git fetch` 후 무엇이 올라왔는지 보고 rebase한다(다른 방이 커밋했을 수 있음).
4. 열린 PR이 있는지 `gh api 'repos/LEEJWOO/mystery-chatbot-lab/pulls?head=LEEJWOO:troemerei/v2.0&state=open' --jq '.[].number'`로 보고, 없으면
   `gh api repos/LEEJWOO/mystery-chatbot-lab/pulls -f title=… -f head=troemerei/v2.0 -f base=main -f body=…`(gh GraphQL은 막혀 있음).
5. 병합: `gh api -X PUT repos/LEEJWOO/mystery-chatbot-lab/pulls/<번호>/merge -f merge_method=merge`.
   자동 승인에서 막히면 우회하지 말고 PR 링크를 사용자에게 알린다.
6. 결과물 JSX(`prototype/npc_topdown/dist/Troemerei_ch1.jsx`)가 바뀐 단계면 사용자에게 파일로 전달하고, 새 대화방에서 시작해야 하는 버전인지(세계 지문 변경) 함께 알린다.
