# 타일셋 목록 (2026-12-01)

타일셋 원본은 비공개 저장소 `troemerei-private/tilesets/parts/`(152장 + 직접 가공 1장, 48px 칸). 여기는 **무엇이 어디 있나**만 적는다 — 다음부터는 그림을 다시 보지 않고 이 목록으로 고른다.
**실제로 1장 지도에 쓰이는 시트·조각은 [TILE_USAGE.md](TILE_USAGE.md)**(theme.txt에서 자동 생성, npm test가 최신인지 검사). 쓰는 조각 미리보기: 비공개 `tilesets/USED_PIECES.png`.
직접 가공한 시트: `Troemerei_custom_A5`(0,0 = Ilmare_Inside_A2 2,0 나무 바닥을 짙게 — 라운지 바).
좌표는 `x,y` = 48px 칸 단위(시트 왼쪽 위 0,0). theme.txt 쓰는 법은 `prototype/npc_topdown/maps/ch1/theme.txt` 맨 위.
시트 종류: **A2** 바닥(자동 타일, 2×3칸 블록 — `in 시트 x y`로 속칸), **A4** 벽(윗면+벽면), **A5** 바닥·벽 낱칸(`tile`), **B~E** 가구·물건(`tile 시트 x y w h`).

출처 접두어: (없음) 처음 받은 묶음 · `RF_` = `tilesets/zips/RPG-Files.zip`에서 12-01 풂 · `AQ_` = `AquaKingdom_fsm_C_Inside01.zip`에서 12-01 풂(일본어 이름은 영어로 바꿈: beach·beach_set·beach_sand·library_floor·mansion_tile·church_floor·room_wall·room_floor).

## 지금 1장 지도가 쓰는 것 (theme.txt)
실내 바닥 `Ilmare_Inside_A2`, 벽 `Ilmare_Inside_A4`·`SF_Inside_A4`(재판장), 가구 `Ilmare_Inside_B·C·D·E`, 야외 `Ilmare_Outside_A1~E`, 바위·숲 `fsm_Forest01_*`, 지하 `Ilmare_Inside_A4`(지하 벽).

## 맵 확대·계단에 바로 쓸 후보
| 쓰임 | 시트 · 좌표(대략) | 메모 |
|---|---|---|
| **큰 계단(빨간 카펫, 난간)** | `RF_Inside_D` 오른쪽 절반(8~15, 0~10) | 넓은 나무 계단 여러 모양(곧은·꺾인·양갈래). 호텔 로비·계단홀에 가장 어울림 |
| 곧은 나무 계단(1~2칸 폭) | `RF_Inside_D2` (0~1, 4~7), `RF_Inside_E2` (0~1, 6~8) | 좁은 계단·지하로 내려가는 계단 |
| 대리석 계단·난간(금색 기둥) | `AQ_fsm_C_Inside01_B1` (4~7, 0~7) | 계단 + 금색 난간 조각, 아래로 내려가는 계단(4~6, 7) |
| 지금 쓰는 계단 칸 | `Ilmare_Inside_A5` (0~7, 8~10) 나무 계단 조각 | 지금은 한 칸만 씀 |
| 야외 돌계단 | `Ilmare_Outside_A5` (1~3, 14~15) | 앞마당·해안 산책로의 높낮이 |
| **가로 바 카운터(짙은 나무)** | `Ilmare_Inside_B` (1~6, 3~4) | 라운지 바용. 지금은 수납장(1,4)을 칸마다 반복 |
| 긴 식탁 + 빨간 의자 세트 | `RF_Inside_B` (4~7, 0~1) | 연회장 식탁. 의자 방향별 낱장도 같은 줄 |
| 긴 연회 탁자·의자 | `AQ_Station_Restaurant_E` (4~5, 0) 긴 탁자, (4, 2~6) 의자들 | 음식 접시 조각도 많음(1~3, 2~7) |
| 의자(앞·뒤·옆) | `Ilmare_Inside_C` (0~3, 13~15) | 지금 연회장 의자(0,13), 앞보기(0,14) |
| 짙은 나무 바닥 | `AQ_DarkTown_Hotel_A2` (1~2, 0) 갈색 헤링본 / `Ilmare_Inside_A5` (1, 8) 붉은 원목 / `Ilmare_Inside_A2` (4, 6) 어두운 판자 | 라운지 바 바닥 후보 |
| 고급 카펫·러그 | `AQ_church_floor`·`AQ_library_floor` (0~3, 3~5) 무늬 카펫, `RF_Inside_A2` (0~1, 0~3)·(5~7, 4~5) 붉은 카펫 | 로비·연회장 바닥 덧깔기 |
| 체크·대리석 바닥 | `AQ_room_floor`·`AQ_DarkTown_Hotel_A2` (1, 4) 흑백 체크, `AQ_fsm_C_Inside01_A2_1` (2, 2) | 계단홀·지배인실 |
| 호텔 가구(침대·소파·욕조) | `Tileset_Hotel_C`·`Tileset_Hotel_D`, `Ilmare_Inside_hotel_E` | 객실 |
| 커튼·창 | `AQ_fsm_C_Inside01_B1` (0~3, 0~3), `RF_Inside_D` (0~4, 0~5), `Ilmare_Inside_E` (0~3, 6~7) | 벽 장식 |
| 정면 창(2칸 높이, 완전한 것) | `Ilmare_Outside_E` (10~13, 10~13) | 앞마당 정면에 다시 창을 넣을 때(12-01엔 없앰) |
| 야외 벼랑·높은 땅 | `RF_Outside_B` (0~3, 0~7) 풀 언덕 벼랑 자동 조각, `fsm_Forest01_A4` | 전망 바위를 높은 땅처럼 |
| 해변·야자수 | `AQ_beach_set` 야자수(1~7, 0~2)·벤치(2~3, 6)·파라솔, `Ilmare_Outside_B` (0~7, 6~7) 야자수 | 해변·수영장 |

## 시트별 한 줄 요약 (실내, 12-01 직접 확인)
- `Ilmare_Inside_A2` 바닥 32종(나무·타일·대리석·카펫 덧깔기) · `_A4` 벽(베이지·흰 벽·나무 벽) · `_A5` 낱칸 바닥(나무 판자 8~10줄 = 계단 조각) · `_B` 괘종시계·장식장·창문·소파·화분 · `_C` 탁자·긴 의자·샹들리에·촛대·의자·커튼 · `_D` 책장·벽난로·욕조·피아노 주변 소품 · `_E` 흰 가구·창·커튼 · `_hotel_E` 호텔 침대·커튼·조명
- `Tileset_Hotel_C/D` 호텔 소파·욕실·침대·쿠션 · `Tileset_Interior_D` 나무 가구·조명·러그 · `Tuscan_B` 가로등·분수·발코니 난간 · `SF_Inside_A4/B/C` 현대·기계(재판장 벽, 기관실)
- `RF_Inside_A2/A22` 나무·돌·카펫 바닥 · `RF_Inside_A4/A42` 나무 벽·문틀 · `RF_Inside_B/B3` 식탁 세트·책장·주방·침대 · `RF_Inside_B2` 상점 진열·무기 · `RF_Inside_C/C2` 박제·초상화·왕좌·조각상 · `RF_Inside_D/D2` 창·커튼·**큰 계단** · `RF_Inside_E/E2` 침대·옷장·러그·책장·나무 계단
- `AQ_DarkTown_Hotel_A2` 바닥 32종(헤링본·체크·카펫) · `AQ_DarkTown_Hotel_B` 침대·문·욕실 · `AQ_room_floor/room_wall` 방 바닥·벽(나무·무늬 벽지) · `AQ_church_floor/library_floor/mansion_tile` 대리석·무늬 카펫·정원 타일 · `AQ_Store_A2/B` 편의점(쓸 일 적음) · `AQ_Station_Restaurant_E` 식당 탁자·의자·음식 · `AQ_fsm_C_Inside01_A1~E` 궁전 실내(물·벽·커튼·**계단과 금색 난간**·장식장·침대)

## 시트별 한 줄 요약 (야외, 12-01 직접 확인)
- `Ilmare_Outside_A1~A5` 바다·모래·풀·호텔 외벽·돌길 · `_B` 화분·야자수·상점 차양 · `_C` 가로등·시계·파라솔·튜브 · `_D` 덩굴·깃발·벤치·난간 · `_E` 화분·통·창문·문
- `AQ_beach/beach_set/beach_sand` 해변 물·모래·야자수·벤치·파라솔 · `AQ_fsm_Castle01_A1/A2/A4` 성 정원·물·돌벽 · `RF_Outside_A4/A5/B/D` 나무 벽·풀밭·**벼랑 언덕**·나무·성문 · `Outside_C/E` 농가 소품·고딕 창

## 미검토 (이름으로만 분류 — 필요할 때 본다)
`AQ_fsm_Castle01_A5~E`, `RF_Outside_A1~A3`, `RF_Outside_Town_*`, `RF_SF_Outside_*`, `RF_World_*`, `RF_Fantasy_Outside_A5`, `World_A1`, `fsm_Forest01*`(지금 일부 사용), `fsm_Town01_B`, 던전 계열(`RF_Dungeon*`, `RF_Fantasy_Dungeon_*`, `fsm_Dungeon01_*`, `RF_Asylum_*` — 지하·기관실 후보), 실험실·심해(`RF_lab*`, `RF_Tileset_Laboratory_*`, `RF_deepocean_*`, `RF_kraken_B`, `RF_mermaid_B`, `RF_parallaxes_A2`), `bloodtile`(혈흔).
