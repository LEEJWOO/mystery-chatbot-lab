# npc_topdown — GPT/Codex 개발 규칙

루트 AGENTS.md, 이 폴더 CLAUDE.md, 최신 docs/STATUS.md의 4~5절을 함께 따른다.

- 원본만 수정: src/ui/*.jsx(파일 이름순 결합), src/engine.js, src/codec.js, src/style.css, tools/, maps/. dist/는 생성 결과물로 직접 수정하지 않는다. 세계 데이터는 생성 도구가 정본이다.
- 시작 전 docs/JSX_MAP.md 및 `node tools/jsx_index.cjs <파일 일부>` 활용. 일정·맵 관련 작업은 docs/systems/SCHEDULE_SYSTEM.md와 maps/README.md를 읽는다.
- 실제 코드 변경 전 기준 빌드/테스트를 기록한다. 현재 기준은 STATUS에서 확인하며, 2026-12-01 기록상 npm test 51개, 화면 check.js 46항목이다. 수가 바뀌면 이유·누락 여부를 확인한다.
- 지도·일정·재판 데이터 변경 시 `python3 tools/build_ch1_map.py` → `npm test` → 필요 시 `node build.mjs`. npm test에 포함된 빌드와 자동 테스트의 최신 정의는 package.json을 확인한다.
- 화면에 영향을 주는 변경은 최신 STATUS 5절 및 tools/screens/README.md, .claude/commands/check.md를 참고하여 오프라인 시험본 + Puppeteer check.js를 실행한다. 복사본 check.js는 원본과 일치시킨다. 통과 숫자뿐 아니라 실제 관련 화면 조작을 확인한다.
- 구조만 변경하는 작업은 기존 dist의 바이트/해시를 확보한 후 재빌드하여 비교하고, 차이가 있으면 설명한다. 테스트를 옮기거나 삭제할 때는 기존 검증 의미를 보존하며 필요 시 의도적으로 결함을 넣어 테스트가 실패하는지 격리된 작업 트리에서 검증하고 결함을 되돌린다.
- dist/의 추적되는 JSX·Standalone·기억 로어북 등 변경 결과물을 원본과 함께 커밋한다. 오프라인 HTML, 임시 이미지, 비공개 원본, 환경 파일은 커밋하지 않는다. JSX 변경 시 결과물 및 세계 지문/새 대화방 필요 여부를 알려 준다.
- Windows 실제 환경은 STATUS 0-PC. 줄바꿈 LF·UTF-8, Git Bash npm 셸, python3, Python 격리 모드 의존성, CHROME_PATH를 확인한다. 개인 PC 설정을 임의로 바꾸지 않는다. Codex 클라우드에서는 실제 접근 권한·도구를 확인하고 Windows 경로를 가정하지 않는다.
- 엔진 회귀 테스트 fixture 및 맵 데이터가 Claude의 변경과 겹칠 수 있다. 변경 전에 최신 원격 상태와 담당 파일을 확인하고, 검증 후에도 다시 확인한다. 독립 테스트 검토는 읽기 전용으로 가능하다.
