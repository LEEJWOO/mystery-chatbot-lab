# 화면 확인 스크립트 (Puppeteer, 시험용)

2026-11-29까지 대화 세션의 /tmp/pt에서 쓰던 일회성 스크립트를 그대로 옮겨 둔 것. 정식 도구가 아니다. 장기 휴식 작업 ②(화면 자동 점검 도구)를 만들 때 바탕으로 쓴다.

준비(저장소 안에 패키지 설치가 막힐 수 있으므로 임시 폴더에 설치):
```
mkdir -p /tmp/pt && cd /tmp/pt && npm i puppeteer-core
cp <저장소>/prototype/npc_topdown/tools/screens/*.js /tmp/pt/
# 크롬: /usr/bin/google-chrome (스크립트에 고정)
```
시험 대상은 오프라인 시험본 HTML(그림이 data URI로 들어간 로컬 전용 파일):
```
WORLD=ch1 OFFLINE_DIR=/tmp/wt/assets/pub LOCAL_EXTRA=<local_extra.json> node build.mjs
# OFFLINE_DIR = 공개 그림 브랜치 troemerei/prototype-v0.2 작업 트리의 assets/pub (하위 폴더째)
# local_extra.json = 비공개 저장소 local_only/ (안의 file 경로를 실제 위치로 고칠 것)
```

| 스크립트 | 하는 일 |
|---|---|
| **check.js** | **정식 점검 도구(1차)**: `node check.js <Troemerei_ch1_Offline.html> <src/world_ch1.json>` — 체크인, 단말 앱 8개, 디버그 숨김, K1 전 단계(엇갈린 증언·반론은 정답을 실제로 쏘고, 고르기·전환은 눌러 넘김, **2차(11-29): 면담표·팔찌 기록 대조·동선 재현·꿈 조각 결합형·진상 결정·투표도 세계 데이터 정답대로 실제로 풀어 다음 단계로 가는지**), 페이지 오류. 2차는 일부러 고장 낸 시험본(기록 대조·진상·꿈 조각 판정을 깨뜨림)으로 실패를 잡는 것까지 확인했다. 실패 시 종료 코드 1, 실패 화면은 /tmp/pt/check_k1_N.png. **코드를 고치면 커밋 전에 돌린다.** |
| ckhelp.js | 체크인 흐름 도우미(다음×3 → 서명 그리기 → 체크인 → 3.2초 대기). 다른 스크립트가 require |
| gather.js | 재판장 소집·마중·지배인 지목 공지 확인 |
| cam.js, camapp.js | 위치 조회 카메라 SVG(재판 장면·팔찌 앱) |
| news.js | 지배인 공지(속보풍) |
| nsov.js, ovf.js | 엇갈린 증언 탄창·대사 넘침 확인 |
| dbg.js | 대사 분기 색 표식 |

결과 PNG는 /tmp/pt에 저장된다(저장소에 올리지 않음).

2026-12-01: 일회성 확인 스크립트 20개(ck·g·j1·k1·k1all·mexp·miss·rb·shot·solve·ui·z 등)는 지웠다 — check.js가 대신하고, 필요하면 git 기록(커밋 18cde7e 이전)에서 되살린다.
