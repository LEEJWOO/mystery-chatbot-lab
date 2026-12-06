---
description: 커밋 전 확인 — npm test(57) + 오프라인 시험본 빌드 + 화면 점검 check.js(48) + dist 상태
---
커밋 전 확인을 이 순서로 하고, 단계마다 결과(통과 수·실패 항목)를 짧게 보고한다. 실패하면 거기서 멈추고 원인을 말한다.

PC 배치(STATUS 0-PC 7번): 이 저장소 옆에 `../troemerei-private`, `../troemerei-pub`(그림 브랜치), `../screen-tools`(puppeteer-core + check.js 복사본 + 경로 고친 local_extra.json).

1. `cd prototype/npc_topdown && npm test` — 57/57이어야 한다.
2. 오프라인 시험본:
   `WORLD=ch1 OFFLINE_DIR="$(cd ../../../troemerei-pub/assets/pub && pwd -W)" LOCAL_EXTRA="$(cd ../../../screen-tools && pwd -W)/local_extra.json" node build.mjs`
3. 화면 점검: `tools/screens/check.js`가 `../screen-tools/check.js`와 다르면 먼저 복사해 맞춘다. 그다음
   `cd ../../../screen-tools && CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" node check.js <저장소>/prototype/npc_topdown/dist/Troemerei_ch1_Offline.html <저장소>/prototype/npc_topdown/src/world_ch1.json`
   — 48/48이어야 한다. 실패 그림은 `C:\tmp\pt\check_k1_N.png`.
4. `git status --short prototype/npc_topdown/dist` — 코드를 안 고쳤는데 dist가 바뀌었으면 줄바꿈(CRLF) 문제부터 의심한다. 코드를 고쳤으면 dist도 함께 커밋한다.
5. 구조만 바꾼 작업이면 바꾸기 전 dist 복사본과 `cmp`로 바이트 비교한 결과도 보고한다.
