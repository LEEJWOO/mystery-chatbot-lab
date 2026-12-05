# 1장 배경·증거 이미지 프롬프트 (2026-11-28, NovelAI 기준)

완성본 = **[작가·퀄리티 블록] + [공통 블록] + [장소/물건 태그]** 를 그대로 이어 붙인다. 제외 프롬프트(UC)는 배경용·증거용 하나씩.
- 배경: 세로 **832×1216**, 낮. 인물 없음. 특정 소품을 강조하지 않는다(사건 물건은 증거 이미지로).
- **(12-02 다시 씀) 태그는 구운 1장 지도에서 그 방에 실제로 있는 것만** — 지도에 없는 것(수영장 파라솔·다이빙대, 연회장 샹들리에 등)은 넣지 않고 필요하면 `-3::…::`로 뺀다. 공통 블록의 `resort hotel, luxury, abandoned`는 지웠다(정원·수영장에 호텔 건물이 화면을 차지함). 실내는 `eye level`·`-3::ceiling::`로 천장이 화면을 차지하지 않게. 정원·수영장은 사용자가 NovelAI로 시험한 태그 그대로(수영장 시험본은 작가 블록 yoneyama mai 0.4, `broad shadow shapes` 없음). 창이 없는 방(지도에 창문 그림이 없는 방)은 ☾ — 로비·라운지 바·연회장·복도·휴게 코너도 ☾로 바꿈. 장소 이름 옆 ☾ 표시는 창 없는 곳 — 공통 블록에서 `day, natural light,` 를 빼고 붙인다.
- 증거: 정사각 **1024×1024**, 물건 하나 가운데. 글자 없이(화면이 얹음). 「장면형」 2장은 단색 배경 대신 근접 장면.
- 객실 12개·복도는 1장씩 공용. 숨긴 전지 3곳은 「전지」 1장 공용. 지하 계단참(12-01 새 방)은 「지하 복도」 배경을 같이 쓴다.
- **완성본(이어 붙인 전문)과 증거별 한글 설명은 [IMAGE_PROMPTS_CH1_FULL.md](IMAGE_PROMPTS_CH1_FULL.md)** — 이 문서의 블록을 고친 뒤 스크립트로 다시 만든다(12-01).

## 작가·퀄리티 블록 (배경·증거 공통)
```
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::,
```

## 배경 공통 블록
```
hand-painted anime background, broad shadow shapes, no humans, scenery, empty, quiet, slightly dusty, day, natural light,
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
outdoors, building facade, wooden double door, front entrance, cobblestone plaza, potted flowers, street lamp, palm tree, sandy path, blue sky, cloud, wide shot, -3::glass door::,
```
02. **정원**
```
outdoors, garden, fountain, stone path, palm tree, grass, blue sky, cloud, ocean, wide shot,
```
03. **수영장**
```
1.9::fewer cloud::, outdoors, grey floor, square swimming pool, 9.9::wide pool::, poolside, horizon, blue sky, water, -9.9::tree::,
```
04. **탈의실**
```
indoors, small changing room, green metal lockers, checkered tile floor, white wall, wooden bench, folded towel, -3::shower::,
```
05. **해변**
```
outdoors, beach, white sand, beach umbrella, striped deck chair, palm tree, wooden pier, ocean, shore, horizon, blue sky, cloud, wide shot, -3::building::, -3::rock::,
```
06. **해안 산책로**
```
outdoors, seaside promenade, paved path, street lamp, wooden bench, low stone wall, grass, ocean, blue sky, cloud, wide shot, -3::building::, -3::railing::,
```
07. **바위 해안**
```
outdoors, rocky shore, flat grey rock, stepping stones, scattered boulders, low rock ledge, tide pool, ocean, waves, blue sky, cloud, wide shot, -3::sand::, -3::palm tree::, -3::building::,
```
08. **이끼 비탈**
```
outdoors, 1.5::mossy slope::, moss-covered stones, steep rocky path, brown rock wall, grass, ocean, blue sky, from below, -3::stairs::, -3::building::,
```
09. **전망 바위**
```
outdoors, cliff top, grassy rock plateau, rock edge, tall grass, bush, small wooden fence, ocean view, horizon, blue sky, cloud, high place, wide shot, -9.9::tree::, -3::building::,
```
10. **선착장**
```
outdoors, 1.5::wooden pier::, wooden planks, mooring post, deep blue sea, ocean, horizon, blue sky, cloud, wide shot, -9.9::boat::, -3::building::,
```
11. **갯바위**
```
outdoors, tidal rocks, wet rocks, seaweed, algae, low tide, shallow water, rock cliff, ocean, waves, blue sky, -3::sand::, -3::building::,
```
### 1층
12. **로비** ☾
```
indoors, hotel lobby, beige wall, framed picture, patterned tile floor, carpet, sofa, potted plant, glass display case, warm indoor lighting, eye level, wide shot, -3::ceiling::, -3::chandelier::,
```
13. **라운지 바** ☾
```
indoors, lounge bar, dark wooden floor, grand piano, bar counter, sofa, carpet, framed picture, potted plant, dim warm light, eye level, wide shot, -3::ceiling::,
```
14. **연회장** ☾
```
indoors, banquet hall, 1.5::long dining table::, round wooden stools, patterned carpet, framed painting, potted plant, beige wall, warm indoor lighting, eye level, wide shot, -3::chandelier::, -3::ceiling::,
```
15. **주방**
```
indoors, commercial kitchen, stainless steel counter, stove, kitchen island, shelf, grey tile floor, window, eye level, wide shot,
```
16. **1층 복도** ☾
```
indoors, long corridor, beige wall, framed picture, carpet runner, wooden door, warm indoor lighting, one-point perspective, -3::window::,
```
17. **계단홀**
```
indoors, stair hall, wooden staircase, staircase going up, staircase going down, arched window, cream floor, potted plant, beige wall, wide shot,
```
18. **화장실** ☾
```
indoors, restroom, white toilets, diamond tile floor, beige wall, sink, fluorescent light, -3::window::,
```
19. **지배인실** ☾
```
indoors, office, wooden desk, bookshelf, brown patterned carpet, beige wall, desk lamp, dim light, -3::window::,
```
### 2층·옥상
20. **2층 복도** ☾
```
indoors, long hallway, row of doors, beige wall, carpet runner, framed picture, warm indoor lighting, one-point perspective, -3::window::,
```
21. **객실**
```
indoors, bedroom, white bed frame, light blue bedding, nightstand, floor lamp, wooden wardrobe, armchair, round rug, small round table, light wooden floor, window,
```
22. **리넨실** ☾
```
indoors, linen room, storage room, wooden cabinets, shelves, folded towels, folded sheets, green rug, cream floor, dim light, -3::window::,
```
23. **휴게 코너** ☾
```
indoors, small lounge, sofa, green rug, brown carpet, potted plant, beige wall, warm indoor lighting, -3::window::, -3::ceiling::,
```
24. **옥상**
```
outdoors, rooftop, grey concrete floor, water tank, antenna, street lamp, bench, potted plant, stairwell entrance, railing, ocean, blue sky, cloud, wide shot,
```
### 지하
25. **식료품 창고** ☾
```
indoors, storeroom, pantry, grey brick wall, stone floor, wooden barrel, wooden crate, dim light, -3::window::,
```
26. **기관실** ☾
```
indoors, machine room, generator, control panel, pipes, dark concrete floor, metal wall, ceiling lights, dim, -3::window::,
```
27. **와인 저장고** ☾
```
indoors, wine cellar, wine rack, wine bottle, wooden barrel, grey brick wall, stone floor, dim warm light, -3::window::,
```
28. **지하 복도** ☾
```
indoors, basement corridor, long hallway, grey brick wall, dark concrete floor, dim ceiling light, one-point perspective, -3::window::,
```
29. **재판장 앞** ☾
```
indoors, antechamber, dark stone wall, row of wall lamps, dark floor, long carpet runner, ornate double door, dim, -3::window::,
```
30. **재판장** ☾
```
indoors, courtroom, two rows of wooden lecterns, podium, dark stone wall, row of wall lamps, dark floor, dramatic lighting, dim, -3::window::,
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
1.2::a single tightly rolled-up rope ladder with flat wooden rungs::, three-quarter side view, spiral visible at the near end, overlapping rungs visible around the outside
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
