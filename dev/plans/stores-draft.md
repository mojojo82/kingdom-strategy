# VIP store + alliance store - draft v1 (2 Dec 2026)

Harley (2 Dec): "vip store and guild store rewards are weekly" - "Lord Rush has a weekly and daily guild store. Use all of this information to find a happy medium for all our items" - "for items that we have no match, just note it down that 'we may need to add something later'".

- References: 11 screenshots of the High Seas Hero (HSH) guild + VIP stores and the Lord Rush (LR) alliance (Today / Week) + VIP stores, in the game repo at dev/plans/refs/stores/.
- Numbers come from dev/balance/store_draft.py (edit the lists there and re-run; it prints these tables and the totals).
- Nothing is in the game yet. There is no VIP system and no alliance store today.

**Decided (Harley, 2 Dec, after draft v1):**
- **Essence level: start at ~60% of HSH** (this draft) - "I'll know if this is good or not once I see and play with it in game".
- **Alliance coins come from donating resources to alliance tech.** Alliance tech isn't built yet; the coin amounts (this draft assumes ~4,000 a day for an active member) get set when it is.
- **VIP = levels 1-12 only** (no Kingshot-style VIP time). Everyone starts at VIP 1. What each level holds is decided later; the VIP gates below are placeholders.

## How the numbers were picked
- **Price:** the middle of HSH and LR where both sell the item.
  - Hero items match our own Hero Shop instead: both games price a hero shard ~25x higher than our Hero Shop (LR Legendary shard 2,500 gems; ours 100).
  - The Advanced Teleport anchors on our own 2,000-gem teleport.
- **Stock:** ~70% of the references' stock, rounded (stingy first, buff later).
- **VIP store:** General speedups only (the flexible, premium kind). Grows with VIP level 1-12, like LR (rows locked at VIP 11 / 12) and Kingshot.
- **Alliance store:** a Daily tab of small things (LR "Today") and a Weekly tab of the big things (HSH guild store and LR "Week"). The typed speedups (Construction / Research / Training / Healing) live here, as in HSH's guild store.
- **Essence:** our stores carry more than the reference stores, because they replace HSH's free event sources (Daily Hotlist, Windy Market, Amethyst Minefield and so on). HSH's VIP store sells 100 Bp a week (800 gems per 10); its guild store sells 75.
- Like the references, nobody can buy everything. Players pick:
  - everything at VIP 5 = ~3 weeks of a free player's gems;
  - the alliance store = ~10 weeks of coins.
- **Gem income assumed:** an active free player gets ~20,000 gems a week today (daily tasks 980 a day, plus gem activities up to ~1,700 a day, plus level clears and events).

### VIP store (gems, weekly stock)

| Item | Price (gems) | Weekly stock by VIP level | Reference (price x stock) |
|---|---|---|---|
| Free weekly gift: Supply Chest 10K | free | VIP 1: 1 | HSH: free 10K silver (-100%) |
| 5 min General speedup | 30 | VIP 1: 30, VIP 3: +30, VIP 6: +30 | HSH 20 x200 / LR 40 x60 |
| 1 h General speedup | 350 | VIP 1: 5, VIP 2: +10, VIP 5: +15, VIP 8: +20 | HSH 220 x60 / LR 500 x20 |
| 3 h General speedup | 1,000 | VIP 4: 2, VIP 9: +2 | LR 1,500 x2 |
| 8 h General speedup | 2,500 | VIP 6: 2, VIP 10: +2 | HSH 1,500 x10 / LR 4,000 x2 |
| 24 h General speedup | 7,000 | VIP 12: 1 | none (our call) |
| Stamina +10 | 100 | VIP 1: 7 | LR stamina x10: 100 x10 |
| Stamina +50 | 400 | VIP 3: 2, VIP 7: +2 | HSH stamina 50: 275 x5 |
| Advanced Teleport | 1,600 | VIP 2: 1, VIP 8: +1 | HSH ~2,000 (-45%) / LR 1,500 x2; ours 2,000 direct |
| 8h Peace Shield | 1,500 | VIP 2: 1, VIP 7: +1 | HSH blue shield 2,000 (-45%) x1 |
| 24h Peace Shield | 3,500 | VIP 6: 1 | none in VIP stores (HSH guild 10,000 coins) |
| 3-day Peace Shield | 8,000 | VIP 11: 1 | none in VIP stores (HSH guild 20,000 coins) |
| March Speedup | 150 | VIP 1: 5, VIP 6: +5 | none (our call) |
| Recall | 150 | VIP 3: 3, VIP 8: +3 | none (our call) |
| Universal Rare Fragment | 20 | VIP 1: 14 | LR blue shard 200 x20 (priced like our Hero Shop) |
| Universal Epic Fragment | 40 | VIP 3: 7 | LR purple shard 500 x10; our Hero Shop 40 |
| Universal Legendary Fragment | 80 | VIP 6: 3, VIP 10: +4 | LR orange shard 2,500 x10; our Hero Shop 80 |
| Hero Selector Chest | 500 | VIP 9: 1, VIP 12: +1 | none in VIP stores; our Hero Shop 500 x3 |
| Valor x1,000 | 400 | VIP 1: 10, VIP 5: +10 | LR EXP 75-150 x30 / HSH EXP potion 300 x10 |
| Conquest Books x10 | 200 | VIP 1: 14, VIP 5: +14 | LR skill books 50-500 x20-40 |
| Weapon draw ticket | 50 | VIP 1: 10 | none in VIP stores; our Hero Shop 50 x20 |
| Weapon Fragment Selector (half price) | 625 | VIP 4: 1 | HSH red drone part x10: 500 (-75%) x1 |
| Weapon Fragment Selector | 1,250 | VIP 8: 2 | HSH red drone part x10: 1,250 x10 |
| Arcsteel x250 | 500 | VIP 6: 4, VIP 9: +6 | HSH cannon / helmet x30: 600 x10 each; Kingshot gear parts VIP 8+ |
| Gear Reset | 5,000 | VIP 10: 1 | none (our call) |
| Elite Equipment Chest | 300 | VIP 2: 10, VIP 5: +10 | HSH red chest 350 x30 |
| Super Rare Equipment Chest | 750 | VIP 5: 3, VIP 9: +4 | HSH pink chest 750 x10 |
| Epic Equipment Chest | 4,000 | VIP 10: 1, VIP 12: +1 | LR equipment chest (VIP 12); HSH pink gear 5,000 x1 |
| Custom Resource Chest Lv 1 | 50 | VIP 1: 50 | HSH meat/iron/fuel chest 120 x100 each / LR 10K resources 2-40 x200 each |
| Custom Resource Chest Lv 2 | 400 | VIP 4: 10 | as above |
| Custom Resource Chest Lv 3 | 3,000 | VIP 8: 3 | as above |
| Essence x10 (half price) | 200 | VIP 1: 5 | HSH Drone Blueprint x10: 800 x10 |
| Essence x10 | 400 | VIP 3: 10, VIP 5: +10, VIP 8: +25 | HSH Drone Blueprint x10: 800 x10 |
| Essence x50 | 2,000 | VIP 10: 5, VIP 12: +5 | HSH Drone Blueprint x10: 800 x10 |

Buying everything (and the Essence in it), per VIP level:

| VIP | Rows open | Cost of everything (gems) | Weeks of a free player's gems (~20,000) | Essence a week | Essence cost (gems) |
|---|---|---|---|---|---|
| 1 | 11 | 15,180 | 0.8 | 50 (~7 a day) | 1,000 |
| 3 | 18 | 31,210 | 1.6 | 150 (~21 a day) | 5,000 |
| 5 | 22 | 59,135 | 3.0 | 250 (~36 a day) | 9,000 |
| 8 | 28 | 104,375 | 5.2 | 500 (~71 a day) | 19,000 |
| 10 | 32 | 137,195 | 6.9 | 750 (~107 a day) | 29,000 |
| 12 | 34 | 166,695 | 8.3 | 1,000 (~143 a day) | 39,000 |

### Alliance store - Daily tab (alliance coins, refreshes every day)

| Item | Price (coins) | Stock a day | Reference |
|---|---|---|---|
| 5 min Construction speedup | 70 | 2 | LR 5 min speedups 670 (-70%) - 2,200, x4 |
| 5 min Research speedup | 70 | 2 | LR 5 min research 1,300 (-40%) x4 |
| 5 min Training speedup | 70 | 2 | as above |
| 5 min Healing speedup | 70 | 2 | LR 5 min healing 670 (-70%) x4, 2,200 x4 |
| 1 h speedup of the day (one kind, changes daily, half price) | 450 | 1 | LR 1 h construction (-70%) x1 / 1 h training 26,000 x1 |
| Teleport of the day (Random or Alliance, alternate days) | 800 | 1 | LR Random 33,000 x1 / Alliance 20,000 (-70%) x1 |

### Alliance store - Weekly tab (alliance coins, refreshes Monday)

| Item | Price (coins) | Stock a week | Reference |
|---|---|---|---|
| Essence x20 | 600 | 28 | HSH Drone Blueprint x5: 1,000 x15 |
| 1 h Construction speedup | 900 | 7 | HSH 1 h (4 kinds) 900 x10 each / LR weekly 1 h 8,000 x4 |
| 1 h Research speedup | 900 | 7 | as above |
| 1 h Training speedup | 900 | 7 | as above |
| 1 h Healing speedup | 900 | 7 | as above |
| 8 h Construction speedup | 6,000 | 3 | HSH 8 h (4 kinds) 6,000 x5 each (x3 for one) |
| 8 h Research speedup | 6,000 | 3 | as above |
| 8 h Training speedup | 6,000 | 3 | as above |
| 8 h Healing speedup | 6,000 | 2 | as above |
| 8h Peace Shield | 5,000 | 5 | HSH blue 7,500 x7 / LR weekly 8,000 x1 |
| 24h Peace Shield | 9,000 | 1 | HSH purple 10,000 x2 |
| 3-day Peace Shield | 18,000 | 2 | HSH orange 20,000 x3 |
| Advanced Teleport | 6,000 | 1 | LR castle teleport 40,000 (-40%) / 67,000, x1 |
| Universal Epic Fragment | 1,000 | 10 | HSH hero shard 1,000 x30 |
| Universal Legendary Fragment | 2,500 | 2 | LR weekly hero shard 10,000 x2 |
| Stamina +10 | 150 | 14 | HSH green energy x20: 160 x100 |
| Arcsteel x100 | 400 | 20 | HSH cannon / helmet tiles x10: 400 x75 each |
| March Speedup | 300 | 5 | none (our call) |
| Recall | 300 | 3 | none (our call) |
| Supply Chest 10K | 1,500 | 7 | HSH gold 50K: 1,500 x10 |
| Supply Chest 100K | 10,000 | 2 | HSH gold 500K: 10,000 x3 |
| Custom Resource Chest Lv 2 | 4,000 | 5 | HSH resource choice chest 12,000 x50 |

Assumed income: ~4,000 coins a day (28,000 a week) for an active member. Daily tab, everything: 1,810 a day (12,670 a week). Weekly tab, everything: 262,000. All of it: 274,670 a week = 9.8 weeks of coins, so players pick. All the Essence: 560 a week (~80 a day) for 16,800 coins = 60% of a week's coins.

## Essence: where a player's daily Essence comes from (split v3, replaces v2 in claude/vip-shop-design.md)

| Source | Free player (VIP ~3-5, raids daily) | Heavy spender (VIP 12) |
|---|---|---|
| Trade ships | ~140 | ~210 (more rerolls) |
| Alliance store | ~80 (all of it = ~60% of a week's coins) | ~80 |
| VIP store | ~20-35 (5,000-9,000 gems a week) | ~143 (39,000 gems a week) |
| **Total a day** | **~240-255** | **~430**, plus any paid packs |
| HSH (Harley's numbers) | ~415 | ~750 |

- That is **~60% of HSH**: a little under the 70% line, because the reference stores themselves sell very little of this item. v2 had the VIP store giving a free player ~60 a day, which would have cost nearly all their gems.
- **The knob for buffing later:** the alliance Weekly tab's Essence stock (28 packs of 20). +10 packs = about +29 a day for everyone. The VIP store's Essence rows are the spender knob.
- Same costs as HSH, all 3 lanes, at ~250 a day: Lv 10 in ~76 days, Lv 20 ~150, Lv 40 ~300. Two open questions change that:
  - keep the chapter / Gauntlet Essence?
  - scale the HSH costs down?

## Reference items with no match in our game - "we may need to add something later"
- **HSH guild store:**
  - gold / purple / green tickets;
  - the 1 h flask (a buff);
  - ship shard;
  - gear piece;
  - hex badge.
- **HSH VIP store:**
  - chocolate;
  - pink building shard;
  - radar tower;
  - spyglass x10 (scouting);
  - hex badge.
  - The red drone part and pink gear are only partly matched, by the Weapon Fragment Selector and the Epic Equipment Chest.
- **LR alliance store:**
  - pet food and pet chest;
  - knight swap;
  - kingdom transfer (purple castle);
  - VIP points 100 (4,000 coins, x5). Add this to the alliance Weekly tab once VIP points exist; Kingshot sells them in its alliance shop too.
- **LR VIP store:**
  - protected (raid-proof) resources;
  - gold key;
  - rune stone;
  - scrolls (incl. seal scroll and diamond scroll at VIP 11);
  - thread, leather, gold ore (extra gear materials);
  - forgehammer (VIP 11);
  - gold book (VIP 12).

## Our items left out on purpose
- **Beginner Teleport:** a new-player item, not sold.
- **Not usable yet:** Anti-Scout (until scouting exists), Enhance Stone (until enhancing exists), Custom Card Chest (until cards can be collected). They go in later. Anti-Scout fits next to the shields.
- **Supply Chest 1K:** too small to be worth a row.

## VIP gates - pointers for when the levels get decided
- Lord Rush keeps its best items at the top: VIP 11 = diamond scroll + forgehammer, VIP 12 = gold book + equipment chest (top skill / gear materials and the equipment chest).
- High Seas Hero (VIP 1-18): its cog item (purple, 1 a week for 5,000 gems - the priciest row in its VIP store) unlocks around VIP 10-11 (Harley, from memory). On our 1-12 scale that's about VIP 7.
- This draft already follows that shape: the 24 h speedup, 3-day shield, Gear Reset, Epic Equipment Chest, 2nd Hero Selector Chest and the big Essence packs sit at VIP 10-12.

## Still open
1. **Alliance tech** (donate resources -> alliance coins) has to be designed before the alliance store can work. It sets the real coin income.
2. **Resource chest sizes:** Custom Lv 1 = 10K food / wood, 2K stone or 500 gold. Check these against Town Hall costs before the prices are final.
3. **Arcsteel amounts:** check them against the trade-ship Arcsteel in step 3.
4. **Hero Shop prices:** ours are far below both reference games. This draft matches the Hero Shop, so nothing changes there unless Harley wants it to.
5. **What each VIP level unlocks** (store rows and any perks) - later.
