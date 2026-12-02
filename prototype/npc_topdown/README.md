# prototype/npc_topdown — 《몽환의 트로이메라이》 작업본

UUMMAI에 올리는 1장 JSX(탐색 화면 + AI 대화 + 재판 미니게임)의 원본.
처음이라면 저장소 맨 위 `CLAUDE.md` → `docs/STATUS.md` → 이 폴더의 `CLAUDE.md` 순서로 읽는다.

| 곳 | 내용 |
|---|---|
| `src/ui/*.jsx`, `src/engine.js`, `src/codec.js`, `src/style.css` | 화면·엔진·상태 코드(빌드 때 하나로 합쳐짐). 기능 위치는 `docs/JSX_MAP.md` |
| `src/world_ch1.json` | 1장 세계 데이터 — 손으로 고치지 않고 `tools/build_ch1_map.py`로 만든다(바탕값 `tools/ch1_base.json`) |
| `src/assets.web.json` | 그림 주소표(그림 브랜치 `assets/pub/<종류>/<해시>.webp`) |
| `maps/ch1/` | 글자 지도(형식은 `maps/README.md`) |
| `tools/` | 세계·일정·재판 데이터 도구, 그림 가공 도구, `pub_layout.py`(그림 브랜치 정리), `screens/check.js`(화면 점검) |
| `uummai/` | UUMMAI 제출물 원본(1장 로어북) |
| `dist/` | 빌드 결과물: `Troemerei_ch1.jsx`(UUMMAI 등록본), `Troemerei_ch1_Standalone.html`(브라우저 시험), `MEMORY_LOREBOOK_ch1.txt` |
| `test/` | 자동 테스트(`npm test`, 56개) |

```
python3 tools/build_ch1_map.py   # 지도·일정·재판 → src/world_ch1.json
npm test                         # 1장 빌드 + 테스트 56개
```

예전 체험판(시험 세계 「라운지의 사라진 브로치」) 시절의 README·실기 계획은 `docs/archive/`에 있다(2026-12-01 체험판 삭제).
