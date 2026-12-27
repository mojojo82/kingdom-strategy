# Juice pass - plan and progress

Started 20 Oct 2026 (Harley), outline agreed 20 Dec 2026. Harley will do these **out of order, one area at a time, over time** - some areas may only get 1 or 2 items for now. Update this file every time a step is done (tick it, add the version).

## What "juice" means here
Harley's measuring stick: "does this game look good / how does it compare to the top of the genre in the app stores". Top games feel "poppy" and bubbly - buttons squash, panels bounce in, rewards burst and fly to the top bar, numbers count up. Ours "just appear and disappear". Juice = motion, not a restyle.

## Rules (from Harley + what we learned)
- **One step at a time:** build one item, show Harley (headless capture / clip), wait for his OK, then the next ("isolate each of those into stages... one at a time").
- **No shimmer sweeps** (v1399: "Im not fond of these sweeps") and **no gold flashes** (v1406: "get rid of the flashes").
- **Performance:** transform / opacity animations only (compositor), never per-frame layout or style recalculation (perf work v1318-v1320). Everything off under prefers-reduced-motion.
- **Look:** keep each screen's current look. New UI follows the City > Research page style (2 Dec). The gold gradient is for reward moments only.
- **Unity:** the same motion must work in the Unity port (sync the engine after each step; check it there when it can't be checked headless).
- Testing is headless only - never claim it was checked on Harley's phone.
- **Shared pieces (step 0)** are built the first time an area needs them, then reused - so any order works without rework.

## Already done
- [x] Stats window on Conquest - panel pop-in and small motion (v1335)
- [x] Heroes screen (v1394-v1406):
  - [x] card cascade (v1394)
  - [x] tap squash (v1397)
  - ~~idle shimmer~~ (v1398, removed v1399)
  - [x] red dot pulse (v1399)
  - [x] opening a hero (v1402)
  - [x] Level Up / Star Up pop, star stamp, green "+N" (v1405; flashes removed v1406)

## 0. Shared pieces (build once, reuse everywhere)
- [ ] Button squash - every standard blue button, tab and icon button
- [x] Popups pop in with a small overshoot, .16 s (v2091, from High Seas Hero) - shrink-away on close not done yet
- [ ] Reward flight - claimed items fly to their top-bar counter, the counter bumps
- [ ] Count-up - changing numbers roll to the new value (resources, power, stats)
- [ ] Red dots pulse everywhere (same as Heroes)

## 1. Top bar and bottom tabs
- [ ] Switching tabs slides the new screen in gently (no hard cut)
- [ ] The selected tab's icon lifts and bounces
- [ ] Power counts up when it rises, with a small "+N" that floats away

## 2. Conquest
- [ ] Victory / Defeat banner drops in; rewards appear one by one and fly to the top bar
- [ ] Idle rewards ("welcome back") popup counts up the amounts
- [ ] Stage progress bar fills smoothly; new chapter title slides in

## 3. City
- [ ] Finished upgrade: the building bounces with "Lv N" popping above it
- [ ] Queue timer bars fill smoothly; a finished row bumps
- [ ] Collecting resources sends them flying to the top bar
- [ ] Research page: a levelled node pops, the next node lights up

## 4. World map
- [ ] Tile card slides up from the bottom
- [x] Target lock: sending a march slams four arrows onto the target, a ring closes with a small flash (v2091, from High Seas Hero; web map only - Unity map copy to do)
- [x] March trail: already there (lime route chevrons, v856 / v1710)
- [ ] Sending a march: the button squashes, the march badge pops onto the map
- [ ] Gathering / battle results arrive as a banner that slides in and out

## 5. Shop, Deals and Chests
- [ ] Chest opening: chest shakes, lid pops, items come out one by one and fly to the backpack / top bar
- [ ] Buying: price button squashes, a tick stamps on when the buy goes through

## 6. Weapons and Cards (draws)
- [ ] Draw cards flip over one at a time; rarer pulls get a bigger reveal (Super Rare ring burst, Epic bigger stamp)
- [ ] x10 / x100 draws cascade in a grid (like Heroes)
- [ ] Upgrades: "Lv N" pops, the bonus line counts up

## 7. Backpack and Mail
- [ ] Items cascade in when the page opens
- [ ] Using an item: it bounces, then flies to whatever it fills
- [ ] Mail "Claim all": rewards fly, letters fold away one after another

## 8. Events, Daily tasks and VIP
- [ ] A ticked task stamps its tick; progress bar fills smoothly
- [ ] An earned daily chest wobbles until claimed, then opens with the reward flight
- [ ] VIP level-up: the new number pops into the VIP badge

## 9. Arena and Gauntlet
- [ ] After a fight the rank rolls to the new value; your row slides to its new place
- [ ] Gauntlet: a cleared floor stamps "Cleared", the next floor slides into view

## 10. Alliance, Rallies and Chat
- [ ] New chat messages slide in from the bottom
- [ ] Rally card fills as members join; joining bumps it
- [ ] Alliance tech: same as the City Research page

## 11. Overlord Profile and Gear
- [ ] Gear tiles cascade in when the profile opens
- [ ] Arcsteel upgrade: the tile changes colour with a small stamp and a ring burst
- [ ] Power Details bars grow in when the page opens

## 12. Options, Reports and the smaller More pages
- [ ] Only the shared pieces from step 0 - nothing new

## Log
(newest at the bottom: date, version, what was done, Harley's verdict)
- 21 Dec 2026, v2091: popups pop in + target lock on the World map (Harley circled them in a High Seas Hero video). Unity copy checked 27 Dec (target lock on the 3D map, popup pop on re-open). Verdict: waiting.
