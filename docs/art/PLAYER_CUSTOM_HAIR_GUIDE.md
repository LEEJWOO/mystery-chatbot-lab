# 주인공 맞춤 초상 — 머리 그림 다시 만들 때 안내서 (2026-12-05 정리, 여성 시험판에서 배운 것)

**다음에 「플레이어 맞춤 머리」를 다시 만들 때는 이 문서부터 읽는다.** 자세한 진행 기록은 [PLAYER_CUSTOM_PROMPTS.md](PLAYER_CUSTOM_PROMPTS.md).
12-05 상태: 앞머리 3차(F01~F12)까지 깨끗하게 분리됐지만, 사용자가 머리 디자인 일부가 마음에 들지 않아 보류. 시험 JSX는 브랜치 `troemerei/avatar-test`(main 병합 안 함).

## 1. 정해진 것 (사용자 결정)
- **캔버스**: 여성 1024×1024(여성 NPC와 같음, DISPLAY_RULES). 남성은 아직 안 함.
- **구조(지금 게임과 같이)**: 앞머리 = 짧은 머리 한 벌 전체(정수리·옆머리·턱선~어깨 위), 뒷머리 = 뒤에 **덧붙는** 부분(포니테일·양갈래·긴 머리), 「짧게」 = 뒷머리 없음.
- **겹치는 순서**: 뒷머리 → 바탕(몸·얼굴·눈·코·입) → 옷 → 앞머리.
- **기준 얼굴**: `C:\Work\Troemerei\troemerei-private\player\custom\female\eyes\face_8.png`(흰 눈동자, NPC 6명과 비교해 고름). 모든 머리는 **이 그림 위에서** 인페인트한다.
- **눈**: 흰 눈동자(`white pupils`) 넣음 — NPC 화풍과 같음.
- **머리색**: 흰 머리로 그리고 화면에서 색을 입힌다(회색조 + 그라데이션 맵).

## 2. 이번에 생긴 실수와 원인 — 다시 하지 않을 것
| 실수 | 원인 | 다음엔 |
|---|---|---|
| 앞머리가 눈을 31~60% 덮음 | 눈이 없는 대머리 바탕 위에서 앞머리를 그림 | **눈이 있는 기준 얼굴(face_8) 위에서** 그린다 |
| 눈가 살색 얼룩·잘린 앞머리 끝 | 인페인트 범위에 눈·눈썹이 들어가 눈이 다시 그려짐 | **눈썹·눈·코·입은 절대 칠하지 않는다** |
| 앞머리 위의 흰 점선 | `white eyebrows` 태그 → 눈썹이 흰 획 | 머리 그릴 때 `white eyebrows`를 넣지 않는다 |
| 귀가 머리색으로 물듦 | 귀까지 칠해 귀가 다시 그려짐 | 귀가 드러나는 머리면 **귀도 칠하지 않는다** |
| 정수리·앞머리에 구멍 | 따뜻한 흰색·분홍빛 흰 머리가 「살색」으로 판정 | 도구에서 고침(아래 4절). 머리가 분홍빛으로 나오면 다시 뽑는 편이 낫다 |
| 속눈썹이 흰색 | `white eyebrows`가 속눈썹까지 번짐 | 눈 그릴 때 `black eyelashes`를 넣는다 |
| 윤곽선이 갈색(NPC는 검정) | 그라데이션 맵이 선까지 머리색으로 칠함 | 맨 아래 단계를 거의 검정으로(도구·화면 둘 다, 4절) |
- 참고: NovelAI 인페인트에는 「원본 이미지 겹치기」 항목이 **없다**(사용자 확인). 그래도 칠하지 않은 곳은 거의 그대로 남는다(몸 차이 0, 코·입 1.5~6 정도).

## 3. 그리는 법 (사용자)
**인페인트 범위 — 앞머리(세트 머리)**
- 칠한다: 머리 둘레 전체(정수리 위 빈 공간, 얼굴 옆, 귀 위·뒤, 목 옆), 이마는 **눈썹 바로 위까지**.
- 칠하지 않는다: 눈썹·눈·코·입·볼, **귀(드러나는 경우)**, 목 아래 몸.
- 예외: 한쪽 눈 가림처럼 일부러 눈을 덮는 디자인은 가려지는 눈까지 칠한다.

**인페인트 범위 — 뒷머리**: 기준 앞머리 그림(지금은 `hair\short_swept1.png` — 다음엔 face_8 위 새 기준 앞머리로 바꿀 것) 위에서 귀 아래·목과 어깨 뒤·등 쪽만. 머리 윗부분·얼굴 옆 옆머리는 칠하지 않는다.

**프롬프트 짜는 법**
- 앞: NPC 전신에 쓴 작가·퀄리티 블록 + 기준 얼굴을 만들 때 쓴 얼굴 태그(얼굴이 바뀌지 않게) — 단 `white eyebrows`는 뺀다.
- 머리 공통: `white hair, -2::hair ornament, hairclip, hair ribbon, hairband, hat, headwear::, -1.5::streaked hair, colored inner hair, gradient hair, multicolored hair::`
- 태그는 하나보다 **여러 개로 자세히**(수식어를 길게가 아니라 태그 개수) — 품질이 오른다(사용자 확인).
- 시험할 만한 것: `grey hair`(중간 회색)로 그리면 명암 폭이 넓어 색을 입혔을 때 덜 밋밋할 수 있음 — 아직 시험 안 함.

**앞머리 태그 세트 (사용자 최종본, 12-05)**
| 번호 | 느낌 | 태그 |
|---|---|---|
| F01 | 일자 단발 | `short hair, bob cut, blunt bangs, blunt ends, straight hair, sidelocks` |
| F02 | 짧은 일자 앞머리 단발(이마 조금 보임) | `short hair, bob cut, short bangs, blunt bangs, straight hair, sidelocks` |
| F03 | 가르마 단발 | `short hair, bob cut, hair intakes, straight hair, sidelocks` (사용자: `parted bangs`·`curtained hair`는 보기 안 좋아서 뺌) |
| F04 | 옆으로 넘긴 숏컷 | `short hair, swept bangs, asymmetrical bangs, sidelocks, hair intakes` |
| F05 | 한쪽 눈을 가리는 비대칭 숏컷 | `short hair, asymmetrical bangs, long bangs, hair over one eye, sidelocks` |
| F06 | 눈 사이로 흐르는 가벼운 앞머리(어깨 위 길이) | `medium hair, hair between eyes, wispy bangs, straight hair, sidelocks` |
| F07 | 결이 살아 있는 가벼운 숏컷 | `short hair, choppy bangs, messy hair, sidelocks, hair intakes` |
| F08 | 웨이브 단발 | `short hair, bob cut, wavy hair, swept bangs, sidelocks` |
| F09 | 히메컷(긴 옆머리) | `medium hair, hime cut, blunt bangs, straight hair, sidelocks` |
| F10 | 엇갈린 앞머리 + 바보털 | `short hair, crossed bangs, ahoge, sidelocks, hair intakes` |
| F11 | 이마를 드러낸 넘긴 머리 | `short hair, swept bangs, forehead, parted hair, sidelocks` |
| F12 | 뒤가 짧은 비대칭 단발(인버티드 밥) | `short hair, inverted bob, asymmetrical bangs, sidelocks, straight hair` |

**뒷머리 태그(시작값)**: 포니테일 `ponytail, high ponytail` · 높은 양갈래 `high twintails` · 낮은 양갈래 `low twintails` · 긴 머리 `long hair, straight hair` · 어깨 길이 `medium hair, shoulder-length hair`.

**눈 모양 바꾸기(시험 대기)**: face_8을 열고 양쪽 눈만(눈썹에 닿지 않게, 아랫속눈썹·눈 밑 점까지) 칠함. 프롬프트는 face_8 것 그대로 + `black eyelashes`, `white eyebrows` 뺌, 모양 태그 하나(`tsurime, upturned eyes` / `tareme, droopy eyes`). 저장 `eyes\face_8_<모양>1.png`.

**저장·이름**: 그림 전체 1024×1024 그대로(자르지 않음, img2img 금지). 폴더는 Claude가 먼저 만든다. 받은 파일은 Claude가 세트별 이름으로 정리하고 원래 이름·시드는 `이름표.txt`에 남긴다.

## 3-1. 옷 차분 (12-05 첫 안 — 시작값)
- **바탕**: 대머리 기준 얼굴 `eyes\face_8.png`(머리가 없어야 옷 어깨·목둘레가 머리에 가리지 않음). 저장 폴더 `C:\Work\Troemerei\troemerei-private\player\custom\female\outfit\`(만들어 둠), 이름 `O01_1.png`처럼.
- **인페인트 범위**: 쇄골 위 목둘레부터 그림 아래 끝까지 몸통 전체 + 소매가 닿는 팔. 속옷이 하나도 남지 않게. **칠하지 않는다**: 얼굴·귀·목 위쪽·손(소매 끝 아래).
- **색**: 옷 색은 그려진 그대로 쓴다(11-29 결정). 머리처럼 흰색에서 칠하면 살과 구분이 어려우므로, **살과 비슷한 색(크림·베이지·연분홍)은 피한다** — 떼어 내기가 깨끗해진다.
- **나중에 도트를 GPT가 만든다**(사용자 12-05): 무늬·글자·작은 장식이 적고, 색 덩어리가 분명한 옷이 도트로 옮기기 쉽다.
- 공통 덧붙임: `-2::text, logo, print, jewelry, necklace, bag, hat, gloves::`, 자세는 바탕 그대로(`arms at sides`).

| 번호 | 느낌 | 태그(시작값) |
|---|---|---|
| O01 | 셔츠 + 슬랙스(단정) | `white collared shirt, short sleeves, tucked in shirt, black slacks, belt` |
| O02 | 후드티 + 청바지(편안) | `grey hoodie, hood down, long sleeves, blue jeans` |
| O03 | 니트 + 플레어 스커트 | `navy sweater, ribbed sweater, long sleeves, dark green flared skirt, knee-length skirt` |
| O04 | 원피스 | `dark blue dress, collared dress, short sleeves, knee-length dress, buttons` |
| O05 | 블라우스 + 플리츠 스커트 | `white blouse, long sleeves, black pleated skirt` |
| O06 | 카디건 + 반바지 | `dark grey cardigan, open cardigan, white t-shirt, denim shorts` |
| O07 | 트레이닝복 | `grey track jacket, partially unzipped, white t-shirt, black track pants` |
- 바룬(빨간 트랙 재킷)·서하(검은 트렌치코트)·카림(조리복)처럼 NPC 대표 옷과 겹치는 색·종류는 피했다.

## 3-2. 떼어 내기가 깨끗하지 않은 근본 원인과 다른 방법 (12-05)
- 시험 JSX 2판에서도 관자놀이 흰 조각·귀 둘레 얼룩·머리 가장자리 밝은 테두리가 남음. 눈 덮개 둘레 살을 지우는 것은 **원래 눈이 비쳐 나와 더 나빠짐**(결과21), 앞머리 가장자리 밝은 칸 지우기도 효과 작음(결과20).
- 근본 원인: **흰 머리를 밝은 살 위에 그려서** 머리와 살의 경계(반투명 칸)를 정확히 가를 수 없다. 앞머리를 그릴 때 그 밑의 이마·관자놀이·귀 살도 조금씩 다시 그려져, face_8 살과 맞붙는 곳에 티가 난다.
- 제안(미시험): **크로마키 바탕** — face_8의 살을 순수한 초록(또는 파랑)으로 바꾼 그림을 Claude가 만들고, 그 위에서 머리를 인페인트한다. 흰 머리와 초록은 대비가 커서 경계 투명도를 정확히 구할 수 있고, 머리가 살에 드리운 그림자(어두운 초록)도 깨끗이 빠진다. 눈은 「눈을 지운 바탕」을 따로 만들어 눈 덮개 밑에서 원래 눈이 비치지 않게.

## 폴더 이름 (12-06 정리 — 아래 글의 옛 이름은 이렇게 바뀜)
eyes→눈_원본 · parts4→얼굴_부품 · front4→앞머리_원본 · parts8→앞머리_부품 · parts3→앞머리_범위본 · back4→뒷머리_원본 · backparts→뒷머리_부품 · parts→옛_뒷머리_부품 · hair→옛_머리그림 · masks→칠할범위 · extract_test→결과표 · parts5→도우미_견본. 자세한 안내는 비공개 폴더의 `폴더_안내.txt`.

## 3-3. 새 원칙 — 부품은 자기 윤곽선대로, 구멍을 뚫지 않는다 (12-05 사용자 지시, 참고 게임 파츠 비교)
- 참고 게임 파츠: 부품마다 자기 윤곽선대로 완성된 그림, 눈에는 살이 없음, 얼굴이 보이는 틈은 머리카락 끝 모양 그대로. 서로 잘라 내지 않고 겹쳐 쌓기만 함. 결합 순서는 우리와 같음.
- 우리 3차까지의 잘못: 「얼굴 그림과 다른 곳 = 머리」로 떼어 얼굴 모양 구멍·네모 구역 직선 자국이 생기고, 눈 조각에 살이 붙어 앞머리가 덮어 줘야만 자연스러웠음. **다시 하지 않는다.**
- **눈 = 살 없이 눈만**: 빈 얼굴 `C:\Work\Troemerei\troemerei-private\player\custom\female\base.png`(이목구비 없음)과 `eyes\face_8*.png`의 차이로 뗀다. 새로 그릴 필요 없음.
- **눈썹은 따로 부품**(사용자: 표정·머리에 따라 없애도 되는 경우가 많음 — Claude 판단에 맡김): 앞머리 밑에 깔리므로 두꺼운 앞머리는 저절로 가리고, 필요하면 머리·표정별로 끈다. **코·입**도 따로 부품(face_nm).
- **머리 = 초록 바탕 위에서**: `green_base.png` — 살·귀·목·바탕은 밝은 초록, 윤곽선은 어두운 초록, 눈·눈썹·코·입은 face_8 그대로(앞머리가 눈을 덮어 버리지 않게 하려고 남김). 떼어 낼 때 초록 기운으로 투명도를 구하고, 칠하지 않아 그대로인 눈·코·입 자리는 빈칸으로 본다.
- 도구: `prototype/npc_topdown/tools/avatar_custom/chroma.py`(base·key·selftest·eyes). 계산 시험(알고 있는 부품을 초록에 얹었다 빼기): 투명도 차이 평균 0.0012(결과22). 눈만 떼기: 결과23, 출력 `parts4\`(eye_*·brow_*·face_nm).
- **시험 결과(12-05, `front3\` F01·F04·F06·F08·F10·F11·F12, NovelAI 인페인트)**: 초록 물듦 없이 흰 머리가 그려지고, 머리가 자기 윤곽선대로 깨끗이 떨어짐(결과24, 출력 `parts5\`). 칠하지 않은 몸은 바탕과 완전히 같음.
  - NovelAI는 칠하지 않은 눈 자리도 살짝 다시 그림(평균 차이 0.11) → 눈 자리에서는 「밖의 머리에서 이어져 들어온 밝은 머리 칸」만 머리로 남기게 고침. 머리 밖 이마에 그려진 어두운 선 조각도 버림.
  - 바탕 1판(`green_base_v1.png`)의 눈썹이 앞머리 밑으로 비쳐 머리 부품에 검은 호가 남음(F01·F12) → **2판 `green_base.png`는 눈썹 없음**, 머리 그릴 때 눈썹 빼는 태그를 넣는다. 눈썹은 따로 부품(brow_*)으로 앞머리 밑에 깐다.
- **머리 채색이 NPC와 다른 이유(12-05 사용자 지적, 실측)**: ① 잔결 — 흰 머리 그림의 가는 줄무늬·빗금이 색을 입히면 드러남(3칸 표준편차 NPC 0.006~0.018, 우리 0.03~0.14. F11은 0.027로 적음 — 뽑을 때마다 다름) ② 밝기 폭 — 우리 회색은 0.15~0.96으로 넓고 NPC(루오시)는 0.33~0.61로 좁고 매끈 ③ 그림자 — NPC는 어두운 쪽 채도가 더 높은데(0.47~0.67) 지금 칠하는 표는 맨 아래가 거의 검정이라 칙칙함. 제안(미적용): 잔결 줄이기 + NPC 머리 밝기 분포·색 곡선에 맞춤(결과25).

## 4. 떼어 내는 법 (Claude — 도구 `prototype/npc_topdown/tools/avatar_custom/`)
- **앞머리**: `make_fronts3.py` — 앞머리 = 기준 얼굴(face_8) ↔ 그림의 차이(`extract_hair.layer`). 눈 특별 처리 없음(눈을 안 칠했으면 필요 없음).
  - 머리로 둘러싸인 안쪽은 채우고, 경계는 채도로 투명도.
  - **살 판정**: R>G>B·채도>0.05 **그리고** 바탕 살과 밝기 차이 0.06 미만 **그리고** 얼굴 살(볼)과 이어진 칸만 뺀다 — 따뜻한 흰색 하이라이트·분홍빛 흰 머리가 구멍 나지 않게.
  - **face_8 우선 구역**: 코·입(y252~320, x470~560), 귀(바탕 귀 +4칸 — 귀를 덮는 흰 머리만 남김).
  - 떨어진 60칸 미만 조각 지움, 회색조로 저장 → `parts3\`.
- **뒷머리**: `make_parts.py` — 기준 앞머리 ↔ 덧붙인 그림의 차이가 난 자리.
- **눈을 칠해 버린 그림(옛 2차)**: `make_fronts2.py`가 다시 그려진 눈을 빼지만 흔적(눈가 얼룩)이 남는다 — 그런 그림은 쓰지 말고 다시 뽑는 편이 낫다(사용자: 모래가 0.5%라도 낼 수 없음).
- **색 입히기**: 회색조 → 그라데이션 맵. 맨 아래 단계를 거의 검정(#0f0d0f)으로 해 윤곽선을 NPC처럼 검게(결과18 비교). 시험 JSX의 화면 칠하기(`trTintDefs`)도 이 방식으로 바꿀 것.
- **모음판·게임 연결**: `pack_custom.py`(모음판 + 주소표 `custom`), 화면은 `src/ui/01_avatar.jsx`의 `trCustomImg`·`trCustomActor`(재판 무대는 NPC와 같은 배율·바닥선, `TR_CUSTOM_DISP`) — 지금은 브랜치 `troemerei/avatar-test`에만 있음.
- **확인**: 원본과 다시 겹쳤을 때 차이, 색 3가지(갈·흑·분홍) 미리보기, **휴대폰 해상도(2배)로 게임 화면 찍기**(`tools/screens/custom_shot.js`) — 작은 미리보기에선 안 보이던 흠이 보인다.
