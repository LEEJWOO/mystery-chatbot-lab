# prototype/npc_topdown — 작업본 전용 규칙

- 고치는 곳: `src/`(화면 조각 `src/ui/*.jsx`는 이름순으로 합쳐짐, `engine.js`, `codec.js`, `style.css`)·`tools/`·`maps/`. `dist/`는 빌드 결과물이라 손으로 고치지 않는다.
- 빌드: `python3 tools/build_ch1_map.py`(지도·일정·재판 → `src/world_ch1.json`) → `npm test`(1장 빌드 + 52개) → 필요하면 `WORLD=ch1 node build.mjs`.
- **`dist/` 결과물(JSX·Standalone)은 git에 들어 있다** — 코드를 고쳤으면 빌드 뒤 함께 커밋한다. 결과물 JSX는 단계마다 사용자에게 전달.
- 커밋 전 화면 점검(check.js 46항목)은 `/check`. 구조만 바꾸는 작업은 바꾸기 전 `dist/`를 복사해 두고 `cmp`로 바이트 비교.
- 오프라인 시험본(`dist/*_Offline.html`, data URI)은 로컬 확인용 — 커밋·전달하지 않는다(.gitignore).
- `src/` 주석은 빌드된 JSX에 그대로 들어간다 — 주석만 바꿔도 dist 바이트가 바뀐다(구조 정리 때 주의). 그래서 `docs/`(DISPLAY_RULES·LINEUP_B.json)는 주석 경로 때문에 이 폴더에 둔다.
- `uummai/`: UUMMAI 제출물 원본(1장 로어북). 체험판 데이터·빌드는 12-01 삭제 — 1장 바탕값은 `tools/ch1_base.json`.
- 지도 테마(`maps/ch1/theme.txt`)를 바꾸면 `TILESET_DIR=../../../troemerei-private/tilesets/parts python3 tools/tile_usage.py`로 타일 사용 목록(`docs/art/TILE_USAGE.md`)과 비공개 미리보기를 다시 만든다(npm test가 낡았는지 검사).
- 그림 브랜치 정리(`tools/pub_layout.py --prune`)는 최근 15개 판의 주소표가 쓰던 그림을 남긴다 — 이전 JSX가 아직 등록돼 있을 수 있다(12-01 지도 안 나옴 사고).
- 그림 도구 입력은 비공개 저장소 `../../../troemerei-private/characters/<id>/…`(구조는 그 README). 도구가 쓰는 JSON은 `newline='\n'`로 저장(Windows CRLF 방지).
- Windows: npm 스크립트는 Git Bash 셸이 필요(`npm config get script-shell`), `python3`는 Python 3.12의 `python3.exe` 복사본, 이미지 도구는 `python3 -I`라 Pillow·numpy·scipy가 Python 본체에 있어야 한다.
