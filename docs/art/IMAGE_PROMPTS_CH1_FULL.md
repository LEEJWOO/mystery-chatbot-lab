# 1장 배경·증거 프롬프트 완성본 (자동 생성 — 손으로 고치지 않는다)

`prototype/npc_topdown/tools/image_prompts.py`가 [IMAGE_PROMPTS_CH1.md](IMAGE_PROMPTS_CH1.md)의 블록을 이어 붙여 만든다. 블록·태그를 고치려면 그 문서를 고치고 다시 돌린다.

- **배경 30장**: 세로 832×1216, 낮(☾ 창 없는 곳은 `day, natural light,` 뺌), 인물 없음. 객실 12개 1장 공용, 지하 계단참은 지하 복도 공용.
- **증거 14장**: 정사각 1024×1024, 물건 하나 가운데, 글자 없음. 게임에 이미 있는 것 10장(전지 1장은 3곳 공용) + 사건 전 장면용 4장. 그중 「프레디의 팔찌 기록」은 보류.
- 대화 배경은 그 장소에 있다는 분위기용 — 특정 소품을 강조하거나 위치를 지시하지 않는다(사건 물건은 증거 그림으로).

## 배경 제외 프롬프트(UC)
```
1girl, 1boy, person, people, character, crowd, silhouette, hands, text, sign, signboard, logo, watermark, signature, letters, numbers, lowres, blurry, jpeg artifacts, bad perspective, distorted architecture, warped lines, floating objects, cropped, frame, border, split screen, multiple views
```

## 증거 제외 프롬프트(UC)
```
1girl, 1boy, person, people, hands, fingers, holding, text, letters, numbers, logo, watermark, signature, multiple views, cluttered, busy background, frame, border, cropped, out of frame, lowres, blurry, jpeg artifacts, deformed
```

==================================================================
배경 01 앞마당
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, hotel exterior, building facade, front entrance, glass door, courtyard, stone pavement, palm tree, bush, blue sky, cloud, island,

==================================================================
배경 02 정원
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, garden, fountain, stone path, hedge, flower bed, bench, palm tree, grass, blue sky, cloud, overgrown,

==================================================================
배경 03 수영장
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, swimming pool, poolside, pool deck, diving board, high diving platform, ladder, deck chair, parasol, palm tree, ocean, horizon, blue sky, water,

==================================================================
배경 04 탈의실
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, locker room, lockers, bench, mirror, tile floor, tile wall, towel, shower curtain, ceiling light,

==================================================================
배경 05 해변
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, beach, sand, ocean, waves, horizon, blue sky, cloud, rock, palm tree, seashell, shore,

==================================================================
배경 06 해안 산책로
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, seaside promenade, coastal path, stone path, wooden bench, railing, rocky shore, ocean, palm tree, blue sky, cloud,

==================================================================
배경 07 바위 해안
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, rocky shore, rocks, boulders, pebbles, tide pool, seaweed, waves, ocean, cliff, blue sky, cloud,

==================================================================
배경 08 이끼 비탈
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, slope, moss, mossy rocks, rough stone steps, fern, overgrown, trees, cliff path, shade,

==================================================================
배경 09 전망 바위
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, cliff top, rock plateau, grass, ruins of observation deck, broken railing, ocean view, horizon, high place, blue sky, cloud, wind,

==================================================================
배경 10 선착장
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, pier, wooden pier, dock, mooring post, rope, ocean, horizon, blue sky, cloud, empty, seagull,

==================================================================
배경 11 갯바위
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, tidal flat, wet rocks, flat rocks, low tide, tide pool, seaweed, barnacle, cliff face, ocean, waves,

==================================================================
배경 12 로비
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, hotel lobby, reception desk, glass door, entrance hall, marble floor, chandelier, potted plant, sofa, symmetrical, wide shot,

==================================================================
배경 13 라운지 바
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, hotel bar, lounge, grand piano, bar counter, liquor bottles, shelves, bar stool, armchair, carpet, large window, ocean view, wooden interior, warm lighting,

==================================================================
배경 14 연회장
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, banquet hall, long table, tablecloth, chairs, chandelier, high ceiling, tall windows, curtains, carpet, symmetrical, wide shot,

==================================================================
배경 15 주방
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, kitchen, commercial kitchen, stainless steel counter, stove, range hood, pots, pans, hanging utensils, shelves, refrigerator, tile floor, tile wall,

==================================================================
배경 16 1층 복도
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, hallway, hotel corridor, wide corridor, carpet, wall lamp, wooden doors, window, potted plant, one-point perspective,

==================================================================
배경 17 계단홀
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, stairwell, staircase, stairs, stairs going up, stairs going down, landing, handrail, marble floor, wall lamp, window,

==================================================================
배경 18 화장실 (창 없음)
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, indoors, restroom, sinks, mirror, toilet stall, tile floor, tile wall, ceiling light,

==================================================================
배경 19 지배인실 (창 없음)
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, indoors, office, desk, leather chair, bookshelf, filing cabinet, desk lamp, curtains, carpet, wooden interior,

==================================================================
배경 20 2층 복도
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, hotel corridor, long hallway, row of doors, doors on both sides, carpet, wall lamp, ceiling light, one-point perspective, window at end of hallway,

==================================================================
배경 21 객실
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, hotel room, bedroom, bed, white bed sheet, pillow, nightstand, lamp, desk, chair, curtains, window, ocean view, carpet, wardrobe,

==================================================================
배경 22 리넨실 (창 없음)
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, indoors, storage room, linen room, shelves, folded towels, stacked sheets, laundry cart, cardboard box, narrow room, ceiling light, cramped,

==================================================================
배경 23 휴게 코너
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, indoors, lounge, sitting area, sofa, coffee table, vending machine, magazine rack, potted plant, large window, ocean view, carpet,

==================================================================
배경 24 옥상
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, day, natural light, outdoors, rooftop, water tank, antenna, railing, concrete floor, ventilation duct, ocean view, horizon, blue sky, cloud,

==================================================================
배경 25 식료품 창고 (창 없음)
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, indoors, pantry, storage room, shelves, canned food, sack, wooden crate, jar, narrow room, dim lighting,

==================================================================
배경 26 기관실 (창 없음)
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, indoors, basement, machine room, generator, pipes, control panel, valve, metal floor, industrial, dim lighting,

==================================================================
배경 27 와인 저장고 (창 없음)
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, indoors, underground, wine cellar, wine rack, wine bottle, barrel, brick wall, arched ceiling, dim lighting,

==================================================================
배경 28 지하 복도 (창 없음)
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, indoors, underground, basement corridor, concrete wall, pipes on ceiling, fluorescent light, metal door, dim lighting, one-point perspective,

==================================================================
배경 29 재판장 앞 (창 없음)
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, indoors, underground, antechamber, large double doors, ornate door, stone floor, wall sconce, bench, dark, dramatic lighting, symmetrical,

==================================================================
배경 30 재판장 (창 없음)
==================================================================
0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, hand-painted anime background, broad shadow shapes, no humans, scenery, resort hotel, luxury, abandoned, empty, quiet, slightly dusty, indoors, underground, courtroom, podiums arranged in a circle, lectern, dark, spotlight, dramatic lighting, stone wall, high ceiling, red carpet, symmetrical, wide shot,

==================================================================
증거 01 팔찌 (`band`) — 사건 전 장면(18:30 규칙 공지·전지 분배)용 — 지금 게임엔 아직 없음
==================================================================
- 생김새: 검은 무광 손목 팔찌. 작은 직사각형 화면, 얇은 은색 테두리. 화면은 꺼짐.
- 들어가야 할 것: 모든 참가자가 차는 같은 팔찌라는 느낌(장식 없음).
- 들어가면 안 되는 것: 글자·숫자·로고, 사람 손·팔.

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, black smart bracelet, matte black wristband, small rectangular screen, thin silver frame, screen off,

==================================================================
증거 02 팔찌 — 전지 슬롯 열림 (`band_open`) — 사건 전 장면용 — 지금 게임엔 아직 없음
==================================================================
- 생김새: 위 팔찌의 옆면에서 전지 서랍이 튀어나온 모습. 서랍 안은 비어 있음.
- 들어가야 할 것: 옆면 서랍(전지 칸)이 열려 있음이 한눈에 보일 것.
- 들어가면 안 되는 것: 전지가 들어 있는 모습, 글자, 손.

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, black smart bracelet, matte black wristband, small rectangular screen, thin silver frame, side tray ejected, open battery slot, small drawer sticking out of the side,

==================================================================
증거 03 전지 (숨긴 전지 3곳 공용) (`battery`) — 게임에 있음 — 숨긴 전지 3곳(전망 바위·리넨실 틈·와인 저장고 틈) 공용
==================================================================
- 생김새: 작고 납작한 직사각형 전지 1개. 은색 금속 몸체, 금색 접점.
- 들어가야 할 것: 딱 1개.
- 들어가면 안 되는 것: 여러 개, 상표·글자·숫자, 손.

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, small flat rectangular battery, silver metal casing, gold contacts, single battery,

==================================================================
증거 04 빈 진열장 (`case_empty`) — 게임에 있음
==================================================================
- 생김새: 작은 유리 진열장. 안쪽에 전지를 꽂는 빈 홈이 한 줄(4칸).
- 들어가야 할 것: 홈이 비어 있음(전지 4개가 사라진 상태), 나무 받침.
- 들어가면 안 되는 것: 전지, 깨진 유리, 글자·가격표.

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, glass display case, small glass cabinet, empty battery holder inside, row of empty slots, wooden base,

==================================================================
증거 05 조 편성표 (`roster`) — 사건 전 장면용 — 지금 게임엔 아직 없음
==================================================================
- 생김새: 종이 한 장. 표 칸만 흐리게 그려진 빈 양식, 살짝 구겨짐.
- 들어가야 할 것: 빈 표.
- 들어가면 안 되는 것: 글자·이름·숫자(화면이 얹음).

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, single sheet of paper, blank table grid, faint lines, no writing, slightly creased,

==================================================================
증거 06 지배인 규칙 안내 카드 (`rule_card`) — 사건 전 장면용 — 지금 게임엔 아직 없음
==================================================================
- 생김새: 두꺼운 고급 호텔 카드. 크림색 종이, 금박 테두리, 돋을새김.
- 들어가야 할 것: 아무것도 안 적힌 카드.
- 들어가면 안 되는 것: 글자·문장·로고, 진행자 정체를 떠올리게 하는 문양(맥·꿈 상징 등).

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, thick luxury hotel card, cream paper, gold foil border, embossed, blank, no writing,

==================================================================
증거 07 저스틴의 팔찌 기록 (`band_log`) — 게임에 있음
==================================================================
- 생김새: 저스틴의 팔찌. 화면이 켜져 기록 목록 줄이 빛남(내용은 빈 줄).
- 들어가야 할 것: 켜진 화면, 목록처럼 보이는 빈 줄.
- 들어가면 안 되는 것: 읽히는 글자·시각·숫자(화면이 기록을 얹음), 손.

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, black smart bracelet, matte black wristband, small rectangular screen, thin silver frame, screen on, glowing screen, list of blank lines on screen, user interface,

==================================================================
증거 08 프레디의 팔찌 기록(위치 조회) (`freddie_log`) — **보류**(12-01 동업자 GPT: 지금 요청서대로 붉은 위치 점을 그리면 GPT가 찾은 모순이 원화에 굳어짐 — 모순 내용 확정 뒤 다시 정함)
==================================================================
- 생김새: 프레디의 팔찌. 화면에 섬 지도와 위치 점.
- 들어가야 할 것: —
- 들어가면 안 되는 것: —

(보류 — 프롬프트는 모순 정리 뒤 다시 씀)

==================================================================
증거 09 저스틴의 팔찌와 전지 5개 (`justin_band`) — 게임에 있음(바위 해안 물가 바위턱에서 발견)
==================================================================
- 생김새: 잠금이 풀린 팔찌와 그 옆의 작은 전지 4개(팔찌 안의 1개와 합쳐 5개). 바닷물에 젖어 물방울.
- 들어가야 할 것: 풀린 팔찌, 옆 전지 정확히 4개, 젖은 느낌.
- 들어가면 안 되는 것: 피·시신·손, 5개를 넘는 전지, 글자.

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, black smart bracelet, matte black wristband, small rectangular screen, thin silver frame, unfastened, four small flat batteries beside it, wet, water droplets, seawater,

==================================================================
증거 10 물때 표지판 (`tide_chart`) — 게임에 있음(바위 해안)
==================================================================
- 생김새: 비바람에 바랜 나무 표지판. 물결 그림 칸만 있고 글자는 없음.
- 들어가야 할 것: 물때를 알리는 표지판이라는 느낌(물결 그림).
- 들어가면 안 되는 것: 읽히는 글자·숫자(시각은 화면이 얹음 — 관찰하면 내용이 뜸).

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, weathered wooden sign board on a post, tide chart, wave pictograms, faded paint, rust, blank panels, no letters,

==================================================================
증거 11 스즈네의 시각 적힌 그림 (`suzune_sketch`) — 게임에 있음
==================================================================
- 생김새: 펼친 스케치북에 연필로 그린 바위 해안 풍경. 스프링 제본, 연필.
- 들어가야 할 것: 바위 해안 풍경만.
- 들어가면 안 되는 것: 사람·저스틴의 모습(힌트가 되면 안 됨), 읽히는 글자·시각(화면이 얹음).

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, open sketchbook, pencil drawing of rocky seashore, graphite sketch, spiral binding, pencil,

==================================================================
증거 12 밧줄 사다리 (`ladder`) — 게임에 있음
==================================================================
- 생김새: 둘둘 말린 밧줄 사다리. 나무 발판, 굵은 삼끈, 끝이 해짐.
- 들어가야 할 것: 걷어 올려 말아 둔 모습.
- 들어가면 안 되는 것: 사람·손, 끊어진 칼자국처럼 단정하는 표현.

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, still life, object focus, single object, centered, simple background, plain light gray background, soft studio lighting, detailed, rope ladder, coiled rope ladder, wooden rungs, thick hemp rope, frayed,

==================================================================
증거 13 비탈 입구의 왕복 자국 (장면형) (`slope_prints`) — 게임에 있음(장면형 — 단색 배경 대신 근접 장면)
==================================================================
- 생김새: 밤, 손전등 불빛 아래 이끼·진흙 비탈의 신발 자국. 올라간 자국과 내려온 자국.
- 들어가야 할 것: 오르내린 방향이 다른 자국, 한 사람 분량.
- 들어가면 안 되는 것: 사람·발, 여러 사람의 자국, 피.

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, scenery, detailed, close-up, footprints, shoe prints on mud and moss, going up and down, night, flashlight beam, ground level view,

==================================================================
증거 14 바위 끝에서 본 바위틈 (장면형) (`body_spot`) — 게임에 있음(장면형)
==================================================================
- 생김새: 밤, 바위 끝에서 손전등으로 내려다본 좁은 바위틈. 안에 검은 바닷물이 고임.
- 들어가야 할 것: 위에서 내려다보는 시점, 손전등 빛, 젖은 바위.
- 들어가면 안 되는 것: 시신·피·사람의 몸(고어·노출 그림은 공개 금지 규칙). 물속에 무엇이 있는지 보이지 않게.

0.7::artist:tokiame ::, 1.3::artist:kimhiro ::, 0.7::ssambatea ::, 0.2::yoneyama mai ::, 0.3::artist:deaver ::, 0.7::artist:k-suwabe ::, 0.3::artist:try (lsc) ::, 0.4::artist:re0n ::, 0.5::artist:nanahara fuyuki ::, 0.7::artist:null (nyanpyoun) ::, 0.9::artist:nakayama miyuki ::, year 2026, year 2025, -3::artist collaboration ::, 2::redrawn ::, -1::blender (medium) ::, 1.5::black outline, thick outline ::, depth of field, -3::simple illustration, rough sketch, production art , minimalism, aliasing, official art, official style, variant set, text ::, 1.8::highres, absurdres, high detail, masterpiece, amazing quality, novel illustration, best illustration ::, no humans, scenery, detailed, close-up, narrow rock crevice, dark seawater pooling inside, night, flashlight beam from above, looking down, wet rocks,

