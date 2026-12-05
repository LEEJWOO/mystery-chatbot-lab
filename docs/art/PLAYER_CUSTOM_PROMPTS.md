# 주인공 맞춤 초상 — 머리 프롬프트와 작업 순서 (2026-12-05, 여성부터)

결정(STATUS 8절): 바탕 832×1216(NPC 전신과 같음), 입은 바탕에 포함, 머리·눈은 흰색/회색으로 그려 화면에서 색을 입힘, 옷 색은 그려진 그대로.
저장 폴더(비공개 저장소): `C:\Work\Troemerei\troemerei-private\player\custom\female\` (머리는 그 안의 `hair\`).

## 앞머리·뒷머리의 경계 (지금 게임 파츠와 같은 방식)
- **앞머리 부품** = 정수리부터 머리 윗부분 전체 + 이마를 덮는 앞머리 + 얼굴 옆으로 내려온 옆머리.
- **뒷머리 부품** = 머리 뒤로 늘어진 부분(귀 아래로 목·어깨 뒤, 등 쪽). 포니테일·양갈래 묶음도 여기.
- 겹치는 순서: 뒷머리 → 바탕(몸·얼굴·입) → 하의 → 상의 → 눈 → 앞머리.

## 작업 순서 (사용자 제안 방식 — 앞뒤 세트 → 뒷머리만 바꾸기 → 비교로 떼어 내기)
0. **바탕** `base.png`: 대머리·눈 없음·입 있음·속옷(프롬프트는 아래).
1. **세트 머리**: `base.png`를 열고 **머리 둘레 전체**(정수리 위 빈 공간, 얼굴 옆, 귀 아래 목·어깨 뒤까지 넉넉히)를 칠해 인페인트 → `hair\S1.png`처럼 저장.
   - 이때 프롬프트에서 바탕용 `bald, -2::hair::`는 **빼고**, 아래 세트 태그를 넣는다(나머지 바탕 프롬프트는 그대로).
2. **뒷머리만 바꾸기**: 1에서 고른 `S1.png`를 열고 **귀 아래 · 목과 어깨 뒤 · 등 쪽만** 칠해 인페인트(얼굴 옆 옆머리와 머리 윗부분은 칠하지 않음) → `hair\S1_포니테일.png`처럼 저장.
3. **Claude**: `base.png` ↔ `S1.png` 차이 = 머리 전체, `S1.png` ↔ `S1_포니테일.png` 차이가 난 자리 = 뒷머리 영역 → 머리 전체에서 뒷머리를 빼면 앞머리. 회색조로 바꿔 부품으로 만든다.
- 지켜 줄 것: 모두 **인페인트로만**(img2img·다시 생성·자르기 금지 — 바탕 전체가 조금씩 바뀌면 차이로 떼어 내기 어려움), **그림 전체를 그대로 저장**(832×1216).
- 1단계 그림 몇 장 중 괜찮은 것만 남기면 된다. 파일은 채팅에 첨부하거나 위 폴더에 넣고 알려 주면 Claude가 확인한다.

## 공통으로 붙일 것
- 앞: NPC 전신에 쓴 작가·퀄리티 블록 + 바탕 프롬프트(아래)에서 `bald, -2::hair::`만 뺀 것.
- 머리 공통(세트·뒷머리 모두):
  `white hair, -2::hair ornament, hairclip, hair ribbon, hairband, hat, headwear::, -1.5::streaked hair, colored inner hair, gradient hair, multicolored hair::`
  (장신구는 따로 부품이라 머리에 붙어 나오면 안 되고, 머리 색은 한 가지 흰색이어야 색 입히기가 고르게 된다)

## 바탕 프롬프트 (0단계)
`1girl, solo, adult, full body, standing, front view, arms at sides, bald, no eyes, closed mouth, white underwear, simple white bra, white panties, plain light gray background, -2::hair::`

## 1단계 — 세트 머리 (범용 5종, 시작값)
| 이름 | 느낌 | 세트 태그 |
|---|---|---|
| S1 | 단발 + 일자 앞머리 | `bob cut, short hair, blunt bangs` |
| S2 | 어깨 길이 + 옆으로 넘긴 앞머리 | `medium hair, shoulder-length hair, swept bangs` |
| S3 | 긴 생머리 + 눈 사이로 내려온 앞머리 | `long hair, straight hair, hair between eyes` |
| S4 | 긴 머리 + 가운데 가르마 | `long hair, parted bangs, forehead` |
| S5 | 짧은 숏컷 | `short hair, side-swept bangs, sidelocks` |

## 2단계 — 뒷머리만 바꾸기 (어느 세트에나, 시작값)
| 이름 | 태그 |
|---|---|
| 포니테일 | `ponytail, high ponytail` |
| 낮은 양갈래 | `low twintails` |
| 긴 머리(등까지) | `long hair, straight hair` |
| 어깨 길이 | `medium hair, shoulder-length hair` |
| 짧게(뒷머리 거의 없음) | `short hair` — 이건 칠한 자리를 머리 없이 목·어깨로 되돌리는 셈 |

## 다른 의견(Claude)
- 사용자 방식이 맞다고 본다 — 대머리에서 앞/뒤만 따로 그리면 머리 모양이 어색하게 나올 가능성이 크다. 다만 **1단계는 반드시 `base.png` 위에서 인페인트**해야 「바탕 ↔ 세트」 차이로 머리 전체를 떼어 낼 수 있다(새로 생성하면 몸 위치가 달라짐).
- 첫 시험은 **S1 하나 + 포니테일 하나**만 만들어 Claude가 떼어 내기를 먼저 해 보고, 잘 되면 나머지를 늘리는 편이 헛수고가 적다.
- 이 태그들은 생성 시험 전 시작값이다. 이상하게 나오면 그림을 보여 주면 고친다.
