# 주인공 맞춤 초상 — 머리 부품 만들기 (2026-12-05, 여성부터)

결정(STATUS 8절): 여성 바탕 **1024×1024**(여성 NPC와 같은 캔버스), 입은 바탕에 포함, 머리·눈은 흰색/회색으로 그려 화면에서 색을 입힘, 옷 색은 그려진 그대로.
앞·뒷머리는 **지금 게임과 같은 구조**(사용자 12-05): 앞머리 = 짧은 머리 한 벌 전체(정수리·옆머리·턱선 길이까지), 뒷머리 = 그 뒤에 덧붙는 부분(긴 머리·포니테일·양갈래), 「짧게」는 뒷머리 없음.
저장 폴더(비공개 저장소): `C:\Work\Troemerei\troemerei-private\player\custom\female\` — 바탕 `base.png`, 머리 그림 `hair\`, 떼어 낸 부품 `parts\`, 시험 결과 `extract_test\`.
겹치는 순서: 뒷머리 → 바탕(몸·얼굴·입) → 하의 → 상의 → 눈 → 앞머리.

## 지금까지 (12-05)
- 앞머리 부품 6종: `bob1`·`bob2`(단발 일자), `short_swept1`·`short_swept2`(숏컷 옆으로 넘김), `swept1`·`swept2`(어깨 위 길이 옆으로 넘김) → `parts\front_*.png`
- 뒷머리 부품 20종(모두 `short_swept1` 위에 덧붙임, 12-05 사용자 생성): 포니테일 3 · 높은 양갈래 4 · 가는 높은 양갈래 3 · 낮은 양갈래 3 · 어깨 길이 4 · 긴 생머리 3 → `parts\back_*.png`
- 뒷머리 미리보기: 전부 `extract_test\결과6_뒷머리_전부.png`, 다른 앞머리와 섞기 `결과7_뒷머리_다른앞머리와.png`, 확대 `결과8_섞기_확대.png`
- 남은 흠: 넘긴 앞머리 머리선의 부스러기 테두리, 오른쪽 어깨 위 옅은 그림자 얼룩(게임 크기에선 작게 보임 — 연결할 때 다시 봄)
- 미리보기(색 세 가지·조합): `extract_test\결과5_부품_색입히기.png`
- 도구: `prototype/npc_topdown/tools/avatar_custom/make_parts.py`(부품 만들기), `extract_hair.py`(머리 층 떼어 내기 — 머리로 둘러싸인 안쪽은 채우고, 살색 칸은 뺌)
- 긴 머리 그림(`long_blunt`·`long_swept`·`parted_…`)은 이 구조에선 앞머리로 쓰지 않음(길이가 붙어 있음). 긴 뒷머리 재료로 쓰려면 아래로 늘어진 길이만 지운 「짧게 만든 판」이 따로 필요 — 지금은 보류.

## 다음에 만들 것 — 뒷머리 3종 (사용자)
기준 앞머리는 포니테일과 같은 **`hair\short_swept1.png`** 하나로 통일한다(같은 기준 위에 덧붙여야 서로 바꿔 끼우기 좋다).
1. `hair\short_swept1.png`를 열고 **귀 아래 · 목과 어깨 뒤 · 등 쪽**만 칠한다. 머리 윗부분과 얼굴 옆 옆머리는 칠하지 않는다. 길게 늘어질 자리(긴 머리는 등 아래까지)는 넉넉히.
2. 프롬프트: 작가·퀄리티 블록 + 바탕 프롬프트에서 `bald, -2::hair::`를 뺀 것 + 머리 공통 + `short_swept1` 세트 태그 + 아래 뒷머리 태그.
3. 저장: `hair\short_swept1_<이름>.png` (예: `short_swept1_twin1.png`), 그림 전체 1024×1024 그대로. 마음에 드는 것 1~3장.

| 이름 | 파일 예 | 뒷머리 태그(시작값) | 칠할 자리 |
|---|---|---|---|
| 낮은 양갈래 | `short_swept1_twin1.png` | `low twintails` | 귀 아래 양옆 · 어깨 뒤 |
| 긴 머리(등까지) | `short_swept1_long1.png` | `long hair, straight hair` | 귀 아래 · 어깨 뒤 · 등 쪽 아래까지 |
| 어깨 길이 | `short_swept1_mid1.png` | `medium hair, shoulder-length hair` | 귀 아래 · 어깨 위까지 |

- 지켜 줄 것: **인페인트로만**(img2img·다시 생성·자르기 금지), **그림 전체를 그대로 저장**.
- 이 태그들은 생성 시험 전 시작값이다. 이상하게 나오면 그림을 보여 주면 고친다.

## 다음에 만들 것 — 얼굴·눈 (사용자, 12-05 요청서)
바탕 `base.png`는 눈·눈썹·코·입이 모두 없는 얼굴이다(입은 바탕에 넣기로 했으나 생성된 바탕엔 없음). 그래서 얼굴을 한 번에 그린 뒤 나눈다.
- 눈썹은 눈 부품에 함께 넣는다(눈+눈썹 한 묶음). 눈썹은 머리와 같은 색을 입히려고 **흰 눈썹**, 눈동자는 **회색 눈**으로 그린다. 흰자는 흰색, 속눈썹·윤곽선은 검게 — 밝기로 흰자·눈동자·선을 나눈다.
- 저장 폴더: `C:\Work\Troemerei\troemerei-private\player\custom\female\eyes\` (만들어 둠)

**1단계 — 얼굴 전체 한 번에** (`base.png` 위에서)
1. `base.png`를 열고 **얼굴 안쪽 전체**(이마 가운데부터 턱 위까지, 양쪽 귀 사이)를 칠한다. 머리 둘레·귀·목은 칠하지 않는다.
2. 프롬프트: 작가·퀄리티 블록 + 바탕 프롬프트에서 `no eyes, closed mouth`를 빼고 아래를 넣는다(`bald, -2::hair::`는 그대로 둔다 — 머리가 생기면 안 되므로).
   `grey eyes, white eyebrows, eyelashes, small nose, closed mouth, neutral expression, looking at viewer, -2::heterochromia, makeup, eyeshadow, lipstick, blush::`
3. 저장: `eyes\face1.png` (마음에 드는 것 1~3장: `face1.png`, `face2.png` …)
4. Claude: 고른 얼굴에서 **코·입은 바탕에 합치고**(새 바탕 `base_face.png`), **눈·눈썹은 눈 부품 1번**으로 떼어 낸다.

**2단계 — 눈 모양 바꾸기** (1단계에서 고른 `face1.png` 위에서)
1. `face1.png`를 열고 **눈과 눈썹 자리만**(눈썹 위 조금부터 눈 밑 볼 위까지, 양쪽 눈 모두) 칠한다. 코·입은 칠하지 않는다.
2. 프롬프트: 1단계와 같게 두고 아래 모양 태그만 덧붙인다.
3. 저장: `eyes\face1_<모양>.png` (예: `face1_tsuri1.png`), 모양마다 마음에 드는 것 1~2장. 1~2가지 모양만 해도 된다(처음 계획은 눈 1~2종).

| 모양 | 파일 예 | 모양 태그(시작값) |
|---|---|---|
| 둥근 눈 | `face1_round1.png` | `round eyes, large eyes` |
| 올라간 눈 | `face1_tsuri1.png` | `tsurime, upturned eyes` |
| 처진 눈 | `face1_tare1.png` | `tareme, droopy eyes` |
| 가는 눈 | `face1_narrow1.png` | `narrow eyes` |

- 지켜 줄 것: **인페인트로만**, **그림 전체 1024×1024 그대로 저장**. 이 태그들은 생성 시험 전 시작값이다.

## 공통으로 붙일 것
- 머리 공통: `white hair, -2::hair ornament, hairclip, hair ribbon, hairband, hat, headwear::, -1.5::streaked hair, colored inner hair, gradient hair, multicolored hair::`
  (장신구는 따로 부품이라 머리에 붙어 나오면 안 되고, 머리 색은 한 가지 흰색이어야 색 입히기가 고르게 된다)
- 바탕 프롬프트(참고): `1girl, solo, adult, full body, standing, front view, arms at sides, bald, no eyes, closed mouth, white underwear, simple white bra, white panties, plain light gray background, -2::hair::`
- 세트 머리 태그(참고, 12-05 첫 안): 단발 `bob cut, short hair, blunt bangs` · 어깨 길이 `medium hair, shoulder-length hair, swept bangs` · 숏컷 `short hair, side-swept bangs, sidelocks` · 긴 생머리 `long hair, straight hair, hair between eyes` · 가르마 `long hair, parted bangs, forehead`

## 떼어 내기 방식 (Claude)
- 앞머리 = `base.png` ↔ 앞머리 그림의 차이. 머리로 둘러싸인 정수리는 꽉 채우고, 경계와 살색 칸은 채도로 판정(흰 머리는 채도가 거의 없고 그림자는 보라·파란 기, 살은 R>G>B).
- 뒷머리 = 기준 앞머리 그림 ↔ 덧붙인 그림의 차이가 난 자리.
- 시험 기록(12-05): 귀 높이로 위아래를 자르는 방식은 섞으면 이음새가 보여 버림. 덧붙인 차이 방식은 단발·가르마·숏컷 앞머리와 섞어도 자연스러움.
