# 타일 사용 목록 (자동 생성 — 손으로 고치지 않는다)

`prototype/npc_topdown/tools/tile_usage.py`가 `maps/ch1/theme.txt`에서 만든다. 테마를 바꾸면 다시 돌린다(`npm test`가 낡았는지 검사).
좌표는 48px 칸 단위(시트 왼쪽 위 0,0). 시트 내용 설명은 [TILE_CATALOG.md](TILE_CATALOG.md), 원본은 비공개 저장소 `tilesets/parts/`, 쓰는 조각 미리보기는 비공개 `tilesets/USED_PIECES.png`.

## 지금 1장 지도가 쓰는 시트 28장

### `AQ_fsm_C_Inside01_A4`
- (4, 10) 자동 타일(가장자리까지) — walltop 지하
- (4, 13) 벽면 — wall 지하

### `Ilmare_Inside_A2`
- (6, 0) 자동 타일 속칸 — floor 로비
- (10, 0) 자동 타일(가장자리까지) — rug 로비 4 3 10 5
- (10, 0) 자동 타일(가장자리까지) — rug 재판장 앞 0 3 30 2
- (0, 3) 자동 타일 속칸 — floor 탈의실
- (0, 3) 자동 타일 속칸 — floor 화장실
- (2, 3) 자동 타일 속칸 — floor 식료품 창고
- (2, 3) 자동 타일 속칸 — floor 와인 저장고
- (4, 3) 자동 타일 속칸 — floor *
- (4, 3) 자동 타일 속칸 — floor 1층 복도
- (4, 3) 자동 타일 속칸 — floor 2층 복도
- (6, 3) 자동 타일 속칸 — floor 연회장
- (8, 3) 자동 타일(가장자리까지) — rug 1층 복도 0 0 53 3
- (8, 3) 자동 타일(가장자리까지) — rug 2층 복도 3 0 50 4
- (10, 3) 자동 타일(가장자리까지) — rug 라운지 바 2 5 12 5
- (10, 3) 자동 타일(가장자리까지) — rug 연회장 1 3 15 6
- (0, 6) 자동 타일 속칸 — floor 주방
- (2, 6) 자동 타일 속칸 — floor 계단홀
- (6, 6) 자동 타일 속칸 — floor 지배인실
- (6, 6) 자동 타일 속칸 — floor 휴게 코너
- (8, 6) 자동 타일(가장자리까지) — rug 리넨실 2 3 6 3
- (8, 6) 자동 타일(가장자리까지) — rug 휴게 코너 2 1 7 4
- (2, 9) 자동 타일 속칸 — floor 기관실
- (2, 9) 자동 타일 속칸 — floor 지하 복도
- (6, 9) 자동 타일 속칸 — floor 리넨실
- (12, 9) 자동 타일 속칸 — floor 재판장
- (12, 9) 자동 타일 속칸 — floor 재판장 앞
- (14, 9) 자동 타일 속칸 — floor 객실

### `Ilmare_Inside_A4`
- (0, 3) 벽면 — wall *
- (2, 5) 자동 타일(가장자리까지) — wall_top
- (8, 8) 2×2 그대로 — guard court

### `Ilmare_Inside_A5`
- (0, 8) 그대로 — link 계단

### `Ilmare_Inside_B`
- (0, 2) 3×1 그대로 — object bar
- (14, 3) 1×2 그대로 — object plant
- (1, 4) 그대로 — object front

### `Ilmare_Inside_C`
- (2, 2) 2×2 그대로 — object desk
- (0, 4) 3×2 그대로 — object table
- (9, 4) 2×2 그대로 — object rug_round
- (0, 6) 그대로 — object round_table
- (0, 6) 그대로 — object roundtable
- (2, 6) 1×2 그대로 — object armchair
- (0, 8) 3×2 그대로 — object sofa
- (8, 8) 1×2 그대로 — object floor_lamp
- (9, 9) 그대로 — object nightstand
- (0, 13) 그대로 — object chair

### `Ilmare_Inside_D`
- (9, 5) 그대로 — object sink
- (10, 5) 그대로 — object toilet
- (2, 6) 1×2 그대로 — object wine_rack
- (6, 6) 1×2 그대로 — object bookshelf
- (2, 8) 1×2 그대로 — object wardrobe
- (4, 8) 1×2 그대로 — object linen_shelf
- (4, 8) 1×2 그대로 — object shelf

### `Ilmare_Inside_E`
- (0, 0) 2×3 그대로 — object bed
- (8, 2) 2×1 그대로 — object counter
- (12, 3) 2×1 그대로 — object stove
- (5, 8) 그대로 — object case
- (0, 12) 2×2 그대로 — wallart 계단홀 6
- (6, 12) 그대로 — wallart 1층 복도 6
- (6, 12) 그대로 — wallart 라운지 바 4
- (6, 13) 그대로 — wallart 2층 복도 6
- (6, 13) 그대로 — wallin 객실 5
- (0, 14) 1×2 그대로 — wallart 객실 5
- (4, 14) 1×2 그대로 — wallart 주방 5
- (6, 14) 1×2 그대로 — wallart 로비 4
- (7, 14) 1×2 그대로 — wallart 연회장 4

### `Ilmare_Outside_A1`
- (8, 9) 자동 타일(가장자리까지) — terrain %

### `Ilmare_Outside_A2`
- (2, 0) 자동 타일 속칸 — floor 선착장
- (6, 0) 자동 타일 속칸 — floor 해변
- (6, 0) 자동 타일 속칸 — ground 외부
- (0, 3) 자동 타일(가장자리까지) — floor 앞마당
- (8, 3) 자동 타일(가장자리까지) — floor 정원
- (12, 3) 자동 타일(가장자리까지) — patch 바위 해안 0.25 2 7
- (0, 6) 자동 타일(가장자리까지) — floor 해안 산책로
- (2, 6) 자동 타일(가장자리까지) — floor 바위 해안
- (2, 6) 자동 타일 속칸 — floor 옥상
- (8, 6) 자동 타일(가장자리까지) — patch 전망 바위 0.4 2 13
- (8, 6) 자동 타일(가장자리까지) — patch 정원 0.3 3 11
- (10, 6) 자동 타일 속칸 — floor 수영장

### `Ilmare_Outside_A3`
- (2, 0) 지붕 자동 타일 — terrain

### `Ilmare_Outside_A4`
- (0, 3) 벽면 — building_face
- (4, 3) 벽면 — building_upper
- (4, 3) 벽면 — wall 외부
- (10, 3) 벽면 — building_lower
- (12, 8) 벽면 — object hedge

### `Ilmare_Outside_B`
- (8, 13) 2×3 그대로 — object palm

### `Ilmare_Outside_C`
- (8, 0) 2×1 그대로 — object view_site
- (6, 6) 1×2 그대로 — object lamp
- (14, 8) 2×3 그대로 — object parasol
- (4, 9) 2×1 그대로 — object bench
- (0, 11) 그대로 — object tide_sign
- (12, 12) 1×2 그대로 — object sunbed

### `Ilmare_Outside_E`
- (8, 0) 그대로 — object barrel
- (10, 1) 그대로 — object crate
- (13, 2) 3×2 그대로 — building_door
- (0, 12) 그대로 — object flowers

### `RF_Inside_B`
- (0, 1) 그대로 — object chair_n
- (0, 1) 그대로 — object chair_s

### `RF_Inside_D2`
- (0, 9) 3×5 그대로 — object stairs_up

### `SF_Inside_A4`
- (0, 3) 벽면 — wall 재판장
- (0, 3) 벽면 — wall 재판장 앞
- (8, 3) 벽면 — wall 기관실

### `SF_Inside_B`
- (12, 6) 1×2 그대로 — object lockers

### `SF_Inside_C`
- (11, 3) 3×2 그대로 — object piano
- (2, 12) 2×2 그대로 — object panel
- (12, 14) 4×2 그대로 — object generator

### `Troemerei_custom_A5`
- (0, 0) 그대로 — floor 라운지 바

### `Troemerei_custom_B`
- (0, 0) 3×5 그대로 — object stairs_down
- (0, 2) 3×3 그대로 — object stairs_down3

### `Tuscan_B`
- (8, 11) 4×3 그대로 — object fountain

### `World_A1`
- (0, 3) 자동 타일(가장자리까지) — terrain ~

### `fsm_Dungeon01_B`
- (2, 1) 그대로 — object boulder
- (15, 8) 1×4 그대로 — overlay 밧줄 사다리

### `fsm_Forest01_A2`
- (4, 3) 자동 타일 속칸 — floor 이끼 비탈
- (6, 9) 자동 타일 속칸 — floor 갯바위
- (6, 9) 자동 타일 속칸 — rug 바위 해안 10 6 3 1
- (6, 9) 자동 타일 속칸 — rug 바위 해안 9 7 5 1

### `fsm_Forest01_A4`
- (2, 0) 자동 타일 속칸 — floor 전망 바위
- (2, 0) 벼랑 — terrain ^
- (2, 0) 벼랑 — terrain |

### `fsm_Forest01_B`
- (1, 0) 그대로 — dots 정원 0.05 4
- (3, 0) 그대로 — dots 전망 바위 0.08 6
- (3, 0) 그대로 — dots 정원 0.08 3
- (5, 0) 그대로 — dots 정원 0.03 9

## 안 쓰는 시트 126장

`AQ_DarkTown_Hotel_A2`, `AQ_DarkTown_Hotel_B`, `AQ_Station_Restaurant_E`, `AQ_Store_A2`, `AQ_Store_B`, `AQ_beach`, `AQ_beach_sand`, `AQ_beach_set`, `AQ_church_floor`, `AQ_fsm_C_Inside01_A1`, `AQ_fsm_C_Inside01_A2_1`, `AQ_fsm_C_Inside01_A5_1`, `AQ_fsm_C_Inside01_B1`, `AQ_fsm_C_Inside01_C`, `AQ_fsm_C_Inside01_D1`, `AQ_fsm_C_Inside01_E`, `AQ_fsm_Castle01_A1`, `AQ_fsm_Castle01_A2`, `AQ_fsm_Castle01_A4`, `AQ_fsm_Castle01_A5`, `AQ_fsm_Castle01_B`, `AQ_fsm_Castle01_C`, `AQ_fsm_Castle01_D`, `AQ_fsm_Castle01_E`, `AQ_library_floor`, `AQ_mansion_tile`, `AQ_room_floor`, `AQ_room_wall`, `Ilmare_Inside_hotel_E`, `Ilmare_Outside_A5`, `Ilmare_Outside_D`, `Outside_C`, `Outside_E`, `RF_Asylum_A2_dirty`, `RF_Asylum_A4`, `RF_Dungeon2_A2`, `RF_Dungeon2_A4`, `RF_Dungeon2_A5`, `RF_Dungeon3_A4`, `RF_Dungeon4_A2`, `RF_Dungeon4_A4`, `RF_Dungeon_A1`, `RF_Dungeon_A2`, `RF_Dungeon_A3`, `RF_Dungeon_A4`, `RF_Dungeon_A5`, `RF_Dungeon_B`, `RF_Dungeon_C`, `RF_Fantasy_Dungeon_A1`, `RF_Fantasy_Dungeon_A2`, `RF_Fantasy_Dungeon_A4`, `RF_Fantasy_Dungeon_A5`, `RF_Fantasy_Dungeon_B`, `RF_Fantasy_Dungeon_C`, `RF_Fantasy_Dungeon_D`, `RF_Fantasy_Dungeon_E`, `RF_Fantasy_Outside_A5`, `RF_Inside_A2`, `RF_Inside_A22`, `RF_Inside_A4`, `RF_Inside_A42`, `RF_Inside_B2`, `RF_Inside_B3`, `RF_Inside_C`, `RF_Inside_C2`, `RF_Inside_D`, `RF_Inside_E`, `RF_Inside_E2`, `RF_Outside_A1`, `RF_Outside_A2`, `RF_Outside_A3`, `RF_Outside_A4`, `RF_Outside_A5`, `RF_Outside_B`, `RF_Outside_D`, `RF_Outside_Town_A2`, `RF_Outside_Town_A3`, `RF_Outside_Town_A4`, `RF_Outside_Town_A5`, `RF_Outside_Town_B`, `RF_Outside_Town_C`, `RF_Outside_Town_D`, `RF_Outside_Town_E`, `RF_SF_Outside_A3`, `RF_SF_Outside_A4`, `RF_SF_Outside_A5`, `RF_SF_Outside_B`, `RF_SF_Outside_C`, `RF_Tileset_Laboratory_C`, `RF_Tileset_Laboratory_D`, `RF_World_A2`, `RF_World_B`, `RF_World_C`, `RF_deepocean_B_deep`, `RF_deepocean_C_deep`, `RF_deepocean_D_deep`, `RF_deepocean_E_deep`, `RF_kraken_B`, `RF_lab_A2`, `RF_lab_A4`, `RF_lab_Inside_A1`, `RF_lab_capsel`, `RF_mermaid_B`, `RF_parallaxes_A2`, `Tileset_Hotel_C`, `Tileset_Hotel_D`, `Tileset_Interior_D`, `bloodtile`, `fsm_Dungeon01_A1`, `fsm_Dungeon01_A2`, `fsm_Dungeon01_A4`, `fsm_Dungeon01_A5`, `fsm_Dungeon01_C`, `fsm_Dungeon01_D`, `fsm_Forest01_A1`, `fsm_Forest01_A3`, `fsm_Forest01_A5`, `fsm_Forest01_C`, `fsm_Forest01_D`, `fsm_Forest01_E`, `fsm_Forest01n_A2`, `fsm_Forest01n_A4`, `fsm_Forest01n_A5`, `fsm_Forest01n_B`, `fsm_Forest01n_D`, `fsm_Town01_B`

<!-- 전체 시트: AQ_DarkTown_Hotel_A2,AQ_DarkTown_Hotel_B,AQ_Station_Restaurant_E,AQ_Store_A2,AQ_Store_B,AQ_beach,AQ_beach_sand,AQ_beach_set,AQ_church_floor,AQ_fsm_C_Inside01_A1,AQ_fsm_C_Inside01_A2_1,AQ_fsm_C_Inside01_A4,AQ_fsm_C_Inside01_A5_1,AQ_fsm_C_Inside01_B1,AQ_fsm_C_Inside01_C,AQ_fsm_C_Inside01_D1,AQ_fsm_C_Inside01_E,AQ_fsm_Castle01_A1,AQ_fsm_Castle01_A2,AQ_fsm_Castle01_A4,AQ_fsm_Castle01_A5,AQ_fsm_Castle01_B,AQ_fsm_Castle01_C,AQ_fsm_Castle01_D,AQ_fsm_Castle01_E,AQ_library_floor,AQ_mansion_tile,AQ_room_floor,AQ_room_wall,Ilmare_Inside_A2,Ilmare_Inside_A4,Ilmare_Inside_A5,Ilmare_Inside_B,Ilmare_Inside_C,Ilmare_Inside_D,Ilmare_Inside_E,Ilmare_Inside_hotel_E,Ilmare_Outside_A1,Ilmare_Outside_A2,Ilmare_Outside_A3,Ilmare_Outside_A4,Ilmare_Outside_A5,Ilmare_Outside_B,Ilmare_Outside_C,Ilmare_Outside_D,Ilmare_Outside_E,Outside_C,Outside_E,RF_Asylum_A2_dirty,RF_Asylum_A4,RF_Dungeon2_A2,RF_Dungeon2_A4,RF_Dungeon2_A5,RF_Dungeon3_A4,RF_Dungeon4_A2,RF_Dungeon4_A4,RF_Dungeon_A1,RF_Dungeon_A2,RF_Dungeon_A3,RF_Dungeon_A4,RF_Dungeon_A5,RF_Dungeon_B,RF_Dungeon_C,RF_Fantasy_Dungeon_A1,RF_Fantasy_Dungeon_A2,RF_Fantasy_Dungeon_A4,RF_Fantasy_Dungeon_A5,RF_Fantasy_Dungeon_B,RF_Fantasy_Dungeon_C,RF_Fantasy_Dungeon_D,RF_Fantasy_Dungeon_E,RF_Fantasy_Outside_A5,RF_Inside_A2,RF_Inside_A22,RF_Inside_A4,RF_Inside_A42,RF_Inside_B,RF_Inside_B2,RF_Inside_B3,RF_Inside_C,RF_Inside_C2,RF_Inside_D,RF_Inside_D2,RF_Inside_E,RF_Inside_E2,RF_Outside_A1,RF_Outside_A2,RF_Outside_A3,RF_Outside_A4,RF_Outside_A5,RF_Outside_B,RF_Outside_D,RF_Outside_Town_A2,RF_Outside_Town_A3,RF_Outside_Town_A4,RF_Outside_Town_A5,RF_Outside_Town_B,RF_Outside_Town_C,RF_Outside_Town_D,RF_Outside_Town_E,RF_SF_Outside_A3,RF_SF_Outside_A4,RF_SF_Outside_A5,RF_SF_Outside_B,RF_SF_Outside_C,RF_Tileset_Laboratory_C,RF_Tileset_Laboratory_D,RF_World_A2,RF_World_B,RF_World_C,RF_deepocean_B_deep,RF_deepocean_C_deep,RF_deepocean_D_deep,RF_deepocean_E_deep,RF_kraken_B,RF_lab_A2,RF_lab_A4,RF_lab_Inside_A1,RF_lab_capsel,RF_mermaid_B,RF_parallaxes_A2,SF_Inside_A4,SF_Inside_B,SF_Inside_C,Tileset_Hotel_C,Tileset_Hotel_D,Tileset_Interior_D,Troemerei_custom_A5,Troemerei_custom_B,Tuscan_B,World_A1,bloodtile,fsm_Dungeon01_A1,fsm_Dungeon01_A2,fsm_Dungeon01_A4,fsm_Dungeon01_A5,fsm_Dungeon01_B,fsm_Dungeon01_C,fsm_Dungeon01_D,fsm_Forest01_A1,fsm_Forest01_A2,fsm_Forest01_A3,fsm_Forest01_A4,fsm_Forest01_A5,fsm_Forest01_B,fsm_Forest01_C,fsm_Forest01_D,fsm_Forest01_E,fsm_Forest01n_A2,fsm_Forest01n_A4,fsm_Forest01n_A5,fsm_Forest01n_B,fsm_Forest01n_D,fsm_Town01_B -->
