# Simple UI style - the three options (Harley, 30 Dec 2026)
"most mobile games just use simple shapes and rounded rectangles for the entire ui". Flat colours, rounded blocks, a darker lip (3 - 6 px) under anything you can tap, no banner, no gold frames, no double outlines.
**In use: COCOA** (Harley ticked it, 30 Dec 2026: "Record all 3 down as options ... For now tho lets transition into the ones i attached"). Blue and sand stay as options.
Pictures: art/originals/ui/simple_style/option_blue.webp, option_cocoa.webp, option_sand.webp.

| Part | Blue | **Cocoa** (Kingshot's Backpack) | Sand (Kingshot's ranking window) |
|---|---|---|---|
| Surround | #3d86e8 | **#725a45** | #d3b78d |
| Closed tab | #2a63bd | **#966e50** | #b6966b |
| Lip / dark accent | #2a63bd | **#503d2d** | #8a6a43 |
| Page | #e9f1fb | **#dccab7** | #f6eae0 |
| Card | #ffffff | **#f8f0ea** | #ffffff |
| Card lip, empty track | #c3d3ea | **#bfa891** | #e0cbb5 |
| Quiet button, slot | #d3e2f6 | **#e9dccf** | #f0e3d7 |
| Text | #2b3a57 | **#4b3728** | #523c2a |
| Small text | #6b7c9c | **#8b7460** | #98806a |

The same in all three: open tab white; green #2fc25b (lip #1f8c40) = do it; blue #46a8f5 (lip #2a75bd) = select / small controls; orange #ffa632 (lip #cf7412) = second action; yellow #ffcf3f = "Ready"; red #f2584d (lip #b93430) = close.
Rules: don't alter the inventory icons (item tiles stay as they are); don't change the bottom nav bar (the grey one). If sand is ever used, make the text on its tabs and title dark brown.
Draw the mockups: `node dev/mockups/backpack_simple.js OUT`, `COL=blue,ksd,ksl node dev/mockups/simple_screens.js OUT`.

## In the game (TEST, v2160)
Cocoa is on Backpack, Troops, Formations, Research (cards, trees, research popup), Infirmary (shares the Troops frame) and the City tabs. The CSS block starts with "v2160: THE SIMPLE STYLE"; the colours are the one `:root` line of `--kc-*` there (change that line to try blue or sand). Shared pieces: `.kc-card`, `.kc-btn` (green; `b` blue, `q` quiet, `o` orange), `.kc-sl` slider (+ `slFill`), `.kc-n` number box, `simpleHead(title, onClose)` = window header with the red X.
Conquest and the Arena keep their blue UI (Harley, 30 Dec: "Dont change the blue ui on conquest or arena"). Test: `OLD=older/index.html node dev/tests/simple_style.js OUT`.

v2161: Mail (`#mailPanel.sk-d`) and its full-screen reports (`#repFull`) too. Test: `node dev/tests/mail_ui.js OUT`.

v2162: the Forge's buttons too (page frame unchanged). The button before this style is saved as the **classic button style**: CLASSIC_BUTTONS.md - Harley may switch back.

v2163 Shop, v2165 Events + Strongest Overlord, v2168 VIP (`#vipWin`, `#vipBuy`) + Choose a Hero (`#hpg`). Test: `node dev/tests/vip_ui.js OUT`. **Item squares:** use the Backpack's rounder ones (corner 19%, 4 px frame, thin brown line, 3 px lip: the "Backpack's item squares" rules in the v2168 block). Still with the older squarer ones: Events, Strongest Overlord, Trade Route, Alliance Tech + Store, reports, deal pop-up.

v2169: every pop-up window that had the painted title banner (Trade Route, Hero Draw, Rallies + troop picker, Alliance Tech + Store, Forge page, Members, Avatar, trade reports) and the Alliance page. The painted banner is only left in the Arena. More pages = plain title + Back arrow on brown; Heroes = no title. Tests: windows_ui.js, titles_ui.js. The rounder item squares are now also in Trade Route, Alliance Store and the reports; the squarer ones are left in Events, Strongest Overlord and the deal pop-up. Pages whose content is still old: Weapons, Espers, Recon, Stats, Fortress, Fortress Defense, Gauntlet, Skins, Options, Presets, Daily Tasks.

## Added 31 Dec 2026 (v2170 - v2175)
- Members list: rank colours (`.mb-*`), Skins (`.skn-*`), Weapons + Weapon Info (`.wpc`, `.wdr`, `.wx-*`), alliance banner maker (`.bnw-*`).
- Avatars: a picture WITHOUT a frame has a white border (3.5 - 5 px, plus a 1 px brown hairline so it shows on cream) everywhere; a framed one has none. New screens that show a picture must do the same.
- Avatar frames: thin line, flat matte - dev/frames/PROMPTS.md "START HERE".

## Added 2 Jan 2027
- v2209: World map Search (`#monSearchSheet`, `.mq-*`). Test: `node dev/tests/map_search_ui.js OUT`. What is still old (30 screens, pictures): dev/mockups/old_ui_scan.
- v2210: World map cards, Bookmarks, Idle Chest (`.mk*`). Chat stays old (Harley said no to that mockup for now). Test: `node dev/tests/map_cards_ui.js OUT`.
- 2 Jan 2027, Harley: "Exclude more entirely. It may not be in the final game" - do NOT restyle the More tab or its pages. The Buildings List view "is probably getting removed" - leave it. City mockups (rig, room card, requirements, Presets): dev/mockups/city_rig, waiting on him.
- v2211: City > Buildings (queue pill, room labels, room card, `#bldPop` needs window, `.rq-*` rows - also in the research pop-up) and Presets (`#presetSheet`, `.ps-*`). Buildings List view removed. Test: `node dev/tests/city_rig_ui.js OUT`.
