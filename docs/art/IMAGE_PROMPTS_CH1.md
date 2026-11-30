# 1장 배경·증거 이미지 프롬프트 (2026-11-28, NovelAI 기준)

완성본 = **[작가·퀄리티 블록] + [공통 블록] + [장소/물건 태그]** 를 그대로 이어 붙인다. 제외 프롬프트(UC)는 배경용·증거용 하나씩.
- 배경: 세로 **832×1216**, 낮. 인물 없음. 특정 소품을 강조하지 않는다(사건 물건은 증거 이미지로). 장소 이름 옆 ☾ 표시는 창 없는 곳 — 공통 블록에서 `day, natural light,` 를 빼고 붙인다.
- 증거: 정사각 **1024×1024**, 물건 하나 가운데. 글자 없이(화면이 얹음). 「장면형」 2장은 단색 배경 대신 근접 장면.
- 객실 12개·복도는 1장씩 공용. 숨긴 전지 3곳은 「전지」 1장 공용. 지하 계단참(12-01 새 방)은 「지하 복도」 배경을 같이 쓴다.
- **완성본(이어 붙인 전문)과 증거별 한글 설명은 [IMAGE_PROMPTS_CH1_FULL.md](IMAGE_PROMPTS_CH1_FULL.md)** — 이 문서의 블록을 고친 뒤 스크립트로 다시 만든다(12-01).

## 작가·퀄리티 블록 (배경·증거 공통)
```
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::,
```

## 배경 공통 블록
```
hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light,
```
## 배경 제외 프롬프트(UC)
```
1girl, 1boy, person, people, character, crowd, silhouette, hands, text, sign, signboard, logo, watermark, signature, letters, numbers, lowres, blurry, jpeg artifacts, bad perspective, distorted architecture, warped lines, floating objects, cropped, frame, border, split screen, multiple views
```

## 증거 공통 블록
```
no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed,
```
## 증거 제외 프롬프트(UC)
```
1girl, 1boy, person, people, hands, fingers, holding, text, letters, numbers, logo, watermark, signature, multiple views, cluttered, busy background, frame, border, cropped, out of frame, lowres, blurry, jpeg artifacts, deformed
```

## 배경 30곳 — 장소 태그
### 외부
01. **앞마당**
```
outdoors, hotel exterior, building facade, front entrance, glass door, courtyard, stone pavement, palm tree, bush, blue sky, cloud, island,
```
02. **정원**
```
outdoors, garden, fountain, stone path, hedge, flower bed, bench, palm tree, grass, blue sky, cloud, overgrown,
```
03. **수영장**
```
outdoors, swimming pool, poolside, pool deck, diving board, high diving platform, ladder, deck chair, parasol, palm tree, ocean, horizon, blue sky, water,
```
04. **탈의실**
```
indoors, locker room, lockers, bench, mirror, tile floor, tile wall, towel, shower curtain, ceiling light,
```
05. **해변**
```
outdoors, beach, sand, ocean, waves, horizon, blue sky, cloud, rock, palm tree, seashell, shore,
```
06. **해안 산책로**
```
outdoors, seaside promenade, coastal path, stone path, wooden bench, railing, rocky shore, ocean, palm tree, blue sky, cloud,
```
07. **바위 해안**
```
outdoors, rocky shore, rocks, boulders, pebbles, tide pool, seaweed, waves, ocean, cliff, blue sky, cloud,
```
08. **이끼 비탈**
```
outdoors, slope, moss, mossy rocks, rough stone steps, fern, overgrown, trees, cliff path, shade,
```
09. **전망 바위**
```
outdoors, cliff top, rock plateau, grass, ruins of observation deck, broken railing, ocean view, horizon, high place, blue sky, cloud, wind,
```
10. **선착장**
```
outdoors, pier, wooden pier, dock, mooring post, rope, ocean, horizon, blue sky, cloud, empty, seagull,
```
11. **갯바위**
```
outdoors, tidal flat, wet rocks, flat rocks, low tide, tide pool, seaweed, barnacle, cliff face, ocean, waves,
```
### 1층
12. **로비**
```
indoors, hotel lobby, reception desk, glass door, entrance hall, marble floor, chandelier, potted plant, sofa, symmetrical, wide shot,
```
13. **라운지 바**
```
indoors, hotel bar, lounge, grand piano, bar counter, liquor bottles, shelves, bar stool, armchair, carpet, large window, ocean view, wooden interior, warm lighting,
```
14. **연회장**
```
indoors, banquet hall, long table, tablecloth, chairs, chandelier, high ceiling, tall windows, curtains, carpet, symmetrical, wide shot,
```
15. **주방**
```
indoors, kitchen, commercial kitchen, stainless steel counter, stove, range hood, pots, pans, hanging utensils, shelves, refrigerator, tile floor, tile wall,
```
16. **1층 복도**
```
indoors, hallway, hotel corridor, wide corridor, carpet, wall lamp, wooden doors, window, potted plant, one-point perspective,
```
17. **계단홀**
```
indoors, stairwell, staircase, stairs, stairs going up, stairs going down, landing, handrail, marble floor, wall lamp, window,
```
18. **화장실** ☾
```
indoors, restroom, sinks, mirror, toilet stall, tile floor, tile wall, ceiling light,
```
19. **지배인실** ☾
```
indoors, office, desk, leather chair, bookshelf, filing cabinet, desk lamp, curtains, carpet, wooden interior,
```
### 2층·옥상
20. **2층 복도**
```
indoors, hotel corridor, long hallway, row of doors, doors on both sides, carpet, wall lamp, ceiling light, one-point perspective, window at end of hallway,
```
21. **객실**
```
indoors, hotel room, bedroom, bed, white bed sheet, pillow, nightstand, lamp, desk, chair, curtains, window, ocean view, carpet, wardrobe,
```
22. **리넨실** ☾
```
indoors, storage room, linen room, shelves, folded towels, stacked sheets, laundry cart, cardboard box, narrow room, ceiling light, cramped,
```
23. **휴게 코너**
```
indoors, lounge, sitting area, sofa, coffee table, vending machine, magazine rack, potted plant, large window, ocean view, carpet,
```
24. **옥상**
```
outdoors, rooftop, water tank, antenna, railing, concrete floor, ventilation duct, ocean view, horizon, blue sky, cloud,
```
### 지하
25. **식료품 창고** ☾
```
indoors, pantry, storage room, shelves, canned food, sack, wooden crate, jar, narrow room, dim lighting,
```
26. **기관실** ☾
```
indoors, basement, machine room, generator, pipes, control panel, valve, metal floor, industrial, dim lighting,
```
27. **와인 저장고** ☾
```
indoors, underground, wine cellar, wine rack, wine bottle, barrel, brick wall, arched ceiling, dim lighting,
```
28. **지하 복도** ☾
```
indoors, underground, basement corridor, concrete wall, pipes on ceiling, fluorescent light, metal door, dim lighting, one-point perspective,
```
29. **재판장 앞** ☾
```
indoors, underground, antechamber, large double doors, ornate door, stone floor, wall sconce, bench, dark, dramatic lighting, symmetrical,
```
30. **재판장** ☾
```
indoors, underground, courtroom, podiums arranged in a circle, lectern, dark, spotlight, dramatic lighting, stone wall, high ceiling, red carpet, symmetrical, wide shot,
```

## 증거 14장 — 물건 태그
01. **팔찌** (`band`)
```
black smart bracelet, matte black wristband, small rectangular screen, thin silver frame, screen off
```
02. **팔찌 — 전지 슬롯 열림** (`band_open`)
```
black smart bracelet, matte black wristband, small rectangular screen, thin silver frame, side tray ejected, open battery slot, small drawer sticking out of the side
```
03. **전지 (숨긴 전지 3곳 공용)** (`battery`)
```
small flat rectangular battery, silver metal casing, gold contacts, single battery
```
04. **빈 진열장** (`case_empty`)
```
glass display case, small glass cabinet, empty battery holder inside, row of empty slots, wooden base
```
05. **조 편성표** (`roster`)
```
single sheet of paper, blank table grid, faint lines, no writing, slightly creased
```
06. **지배인 규칙 안내 카드** (`rule_card`)
```
thick luxury hotel card, cream paper, gold foil border, embossed, blank, no writing
```
07. **저스틴의 팔찌 기록** (`band_log`)
```
black smart bracelet, matte black wristband, small rectangular screen, thin silver frame, screen on, glowing screen, list of blank lines on screen, user interface
```
08. **프레디의 팔찌 기록(위치 조회)** (`freddie_log`)
```
black smart bracelet, matte black wristband, small rectangular screen, thin silver frame, screen on, small map on screen, island map, glowing red dot
```
09. **저스틴의 팔찌와 전지 5개** (`justin_band`)
```
black smart bracelet, matte black wristband, small rectangular screen, thin silver frame, unfastened, four small flat batteries beside it, wet, water droplets, seawater
```
10. **물때 표지판** (`tide_chart`)
```
weathered wooden sign board on a post, tide chart, wave pictograms, faded paint, rust, blank panels, no letters
```
11. **스즈네의 시각 적힌 그림** (`suzune_sketch`)
```
open sketchbook, pencil drawing of rocky seashore, graphite sketch, spiral binding, pencil
```
12. **밧줄 사다리** (`ladder`)
```
rope ladder, coiled rope ladder, wooden rungs, thick hemp rope, frayed
```
13. **비탈 입구의 왕복 자국 (장면형)** (`slope_prints`)
```
close-up, footprints, shoe prints on mud and moss, going up and down, night, flashlight beam, ground level view
```
14. **바위 끝에서 본 바위틈 (장면형)** (`body_spot`)
```
close-up, narrow rock crevice, dark seawater pooling inside, night, flashlight beam from above, looking down, wet rocks
```

## 받은 뒤
Claude가 세로로 자르고 webp로 줄여 공개 그림 브랜치에 올린 뒤, 배경은 방 이름에, 증거는 증거 id에 연결한다. 파일 이름은 위 번호나 장소·물건 이름이면 된다.
