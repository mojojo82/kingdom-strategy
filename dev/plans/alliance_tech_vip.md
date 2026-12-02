# Alliance tech + VIP levels - plan v1 (3 Dec 2026) - built in TEST v1991 (VIP) and v1992 (alliance tech + store)

Harley (3 Dec): "Look at kingshot alliance tech and draft up a plan that uses tech and numbers that work with our game. For vip levels look at kingshots vip levels and what each gives then make a plan of how to translate that into something workable."

- Built in TEST: VIP v1991, alliance tech + Alliance Store v1992 (see "Decisions" near the end for what changed from this draft).
- Every number comes from `dev/balance/alliance_vip_draft.py`. Change a number there and re-run it; it prints all the tables.
- Goes with the store plans: claude/stores-draft.md (what the VIP store and alliance store sell) and claude/vip-shop-design.md.
- Found online: all of Kingshot's alliance tech list (60 techs, every level), its donation rules, and the full VIP table. Not found: the exact daily VIP login amounts (guides say "up to ~200 a day") and alliance shop prices. Nothing below depends on those, so no screenshots needed for now.

---

## Part 1 - Alliance tech

### What Kingshot does
- **60 techs, 279 levels, in 3 trees:**
  - **Growth (24):** construction, research, training and healing speed; gathering for each resource; alliance member cap; help.
  - **Territory (16):** alliance banners and buildings, the alliance storehouse, march speed.
  - **Battle (20):** attack, defense, health and lethality for each troop type and for all troops ("Squads'"); rally size; Covenant.
- **Size:** most techs have 5 levels at +1% a level. Many come in tiers (I, II, III), so construction I + II together give +10%. Healing is +20%.
- **How a level gets done:**
  - R4 / R5 flag the tech they want.
  - Members donate resources until its bar is full.
  - R4 / R5 start the research timer. Level 1 is instant, levels 2-5 take 1 h to 2 h 30, and the last row takes up to 4 h. One research runs at a time.
- **Donations:**
  - **Chances:** you get 1 chance every 10 minutes and can store 25, so at most 144 a day.
  - **Cost:** each donation costs 1,000-5,000 bread or wood (rising with the tech's level), or 250-1,000 stone, 50-250 iron, or gems.
- **Alliance coins:**
  - 120-600 for each donation.
  - The member who fills a level gets 2,000.
  - Helping someone gives 20 (max 2,000 a day).
  - Covenant never finishes, so donations keep paying coins after everything else is maxed.
- **Alliance resources:** Kingshot's research also costs the alliance its own stock of resources, which comes from alliance territory. We have no territory, so this part is left out.
- **Whole tree:** 17 days of timers on top of the donations.

### What carries over to our game

| Kingshot | Ours | Why |
|---|---|---|
| Construction, research, training, healing speed | Yes | All four bonuses already exist. Research speed has an empty slot in the game waiting for a bonus. |
| Gathering for each resource | Gathering Yield (all resources) + Food / Wood / Stone / Gold Production | We have one gathering bonus for all resources, plus production per resource. |
| March speed | Yes | Exists. |
| Attack per troop type + all troops | Yes | Exists (troop attack bonus, world battles only - not Arena or Conquest). |
| Defense / health | **Troop Losses -%** | No defense or health bonus exists for troops. The game does have an unused "fewer troops lost" bonus that world battles still read - see question 1. |
| Lethality | No | Nothing like it in our game. |
| Rally size | Rally members (every rally, like Kingshot) | Today only Alliance Siege has rallies (15 members, admin setting). Player-vs-player rallies were designed on 19 Nov (claude/rally-design.md) but not built yet; the tech covers them too once they are. Up to +10. |
| Member cap (Regimentation) | No | We already allow 100 members; starting lower would shrink existing alliances. |
| Help (Cooperative Protocols, Treaties) | No - we may need to add something later | We have no Alliance Help. |
| Territory (banners, alliance buildings, storehouse, durability, sanctuary teleport) | No - we may need to add something later | We have no alliance territory. |
| Covenant (endless) | Yes | Keeps coins coming once the tree is done. |

### How it works in our game
1. **Picking the tech:** R4 / R5 flag a tech. Donations to the flagged tech give +20% coins (Kingshot gives a 20% bonus reward chance there), so members follow the flag.
2. **Donating:**
   - **Chances:** 1 every 10 minutes, store up to 25 (same as Kingshot).
   - **Cost:** the tech says which resource it wants. Food or wood = 500 x the level being researched (500-2,500), stone = 200 x level, gold = 100 x level - the same 5 : 5 : 2 : 1 mix our buildings produce. Or 10 gems instead.
3. **Researching:** when the bar is full, an R4 / R5 starts the timer. One research runs at a time. A level opens when its parent tech has reached the same level (Kingshot's rule).
4. **Rewards:**
   - Every member of the alliance gets the bonus as soon as the level finishes.
   - Members who join later get it too.
   - Leaving the alliance loses it.
5. **Coins:**
   - 30 a donation, 36 on the flagged tech.
   - The member who fills a level gets +500.
   - Coins are yours: they stay with you if you leave (Kingshot does the same).
6. **Server:** donations, chances and coins are checked on the server like gems, so they can't be cheated.
7. **Bots:** they get the same kit. Bot alliances get tech levels to match their tier, the same way bots get research.
8. **Screen:** a Tech tab on the Alliance screen in the City > Research look (the three branches like Research's Growth / Economy / Battle, cream cards, a progress bar for the donations, the blue Donate button).

### The tree (22 techs, 105 levels, plus Covenant)

| Branch | Tech | Levels | Each level | Full | Bonus in the game today | Opens when | Donate | Kingshot twin |
|---|---|---|---|---|---|---|---|---|
| Growth | Adaptive Tools I | 5 | +1% Construction Speed | +5% Construction Speed | yes (buildSpeedMult) | row 1: open from the start | wood | Adaptive Tools I |
| Growth | Mechanisms I | 5 | +1% Research Speed | +5% Research Speed | empty slot, never used (researchSpeedMult) | row 2: Adaptive Tools I at the same level | wood | Mechanisms I |
| Growth | Advanced Training I | 5 | +1% Training Speed | +5% Training Speed | yes (trainSpeedMult) | row 2: Adaptive Tools I at the same level | food | Advanced Training I |
| Growth | Adaptive Tools II | 5 | +1% Construction Speed | +5% Construction Speed | yes (buildSpeedMult) | row 3: Mechanisms I at the same level | stone | Adaptive Tools II |
| Growth | Mechanisms II | 5 | +1% Research Speed | +5% Research Speed | empty slot, never used (researchSpeedMult) | row 3: Adaptive Tools II at the same level | stone | Mechanisms II |
| Growth | Advanced Training II | 5 | +1% Training Speed | +5% Training Speed | yes (trainSpeedMult) | row 3: Advanced Training I at the same level | stone | Advanced Training II |
| Growth | First Aid | 5 | +4% Healing Speed | +20% Healing Speed | yes (healSpeedMult) | row 4: Advanced Training II at the same level | gold | First Aid Techniques I |
| Economy | Gathering I | 5 | +1% Gathering Yield | +5% Gathering Yield | yes (gatherBonusMult) | row 1: open from the start | food | Food / Wood / Stone / Iron Gathering I |
| Economy | Food Production | 5 | +2% Food Production | +10% Food Production | yes (resourceMult food) | row 2: Gathering I at the same level | wood | (Kingshot: gathering per resource) |
| Economy | Wood Production | 5 | +2% Wood Production | +10% Wood Production | yes (resourceMult wood) | row 2: Gathering I at the same level | food | (Kingshot: gathering per resource) |
| Economy | Stone Production | 5 | +2% Stone Production | +10% Stone Production | yes (resourceMult stone) | row 3: Food Production at the same level | food | (Kingshot: gathering per resource) |
| Economy | Gold Production | 5 | +2% Gold Production | +10% Gold Production | yes (resourceMult gold) | row 3: Wood Production at the same level | food | (Kingshot: gathering per resource) |
| Economy | Gathering II | 5 | +1% Gathering Yield | +5% Gathering Yield | yes (gatherBonusMult) | row 4: Stone Production at the same level | stone | Food / Wood / Stone / Iron Gathering II |
| Battle | Rapid Deployment | 5 | +1% March Speed | +5% March Speed | yes (marchSpeedMult) | row 1: open from the start | food | Rapid Deployment I |
| Battle | Rally Expansion I | 3 | +1 rally member | +3 rally members | rally cap (admin, 15) - Alliance Siege now, player rallies once built | row 1: open from the start | food | Rally Expansion I |
| Battle | Infantry Attack | 5 | +1% Infantry Attack | +5% Infantry Attack | yes (troopAtkMult infantry) | row 2: Rally Expansion I at the same level | food | Infantry Attack I |
| Battle | Caster Attack | 5 | +1% Caster Attack | +5% Caster Attack | yes (troopAtkMult archer) | row 2: Rally Expansion I at the same level | wood | Archer Attack I |
| Battle | Ranged Attack | 5 | +1% Ranged Attack | +5% Ranged Attack | yes (troopAtkMult cavalry) | row 2: Rally Expansion I at the same level | wood | Cavalry Attack I |
| Battle | Rally Expansion II | 3 | +1 rally member | +3 rally members | rally cap (admin, 15) - Alliance Siege now, player rallies once built | row 3: Infantry Attack at the same level | stone | Rally Expansion II |
| Battle | Squads' Attack | 5 | +1% All Troop Attack | +5% All Troop Attack | yes (troopAtkMult all) | row 3: Caster Attack at the same level | gold | Squads' Attack I |
| Battle | Squads' Guard | 5 | -1% Troop Losses | -5% Troop Losses | exists, unused since v794 (lossReductionMult) | row 4: Squads' Attack at the same level | gold | Squads' Defense / Health I |
| Battle | Rally Expansion III | 4 | +1 rally member | +4 rally members | rally cap (admin, 15) - Alliance Siege now, player rallies once built | row 4: Rally Expansion II at the same level | gold | Rally Expansion III |
| Battle | Covenant | endless | - | - | no bonus: never finishes - donations keep paying coins once everything else is maxed | all of Battle row 4 at level 1 | food | Covenant-Making I |

### Bars and timers (donations to fill a level, then the research timer)

| Row | Lv 1 | Lv 2 | Lv 3 | Lv 4 | Lv 5 | Timers |
|---|---|---|---|---|---|---|
| 1 | 300 | 360 | 420 | 480 | 540 | instant, 1 h, 1.5 h, 2 h, 2.5 h |
| 2 | 600 | 720 | 840 | 960 | 1,080 | instant, 1 h, 1.5 h, 2 h, 2.5 h |
| 3 | 1,200 | 1,440 | 1,680 | 1,920 | 2,160 | instant, 1.5 h, 2.25 h, 3 h, 3.75 h |
| 4 | 2,400 | 2,880 | 3,360 | 3,840 | 4,320 | instant, 2 h, 3 h, 4 h, 5 h |

Everything: 154,380 donations + 190.25 h of timers (one research at a time). Row 1 alone: 7,380 donations.

| Alliance | Donations a day | Row 1 done | Everything done |
|---|---|---|---|
| 10 active + 10 casual | 1,590 | ~4.6 days | ~105 days |
| 30 active + 20 casual | 4,270 | ~1.7 days | ~44 days |
| 60 active + 30 casual | 8,040 | ~0.9 days | ~27 days |

### Coins (alliance store currency)

Donation chances: 1 every 10 min, hold 25. 30 coins a donation, +20% on the flagged tech, last donor of a level +500.

| Player | Donations a day | Coins a day (flagged tech) | Coins a week | Resources a day at tech level 3 (food or wood) |
|---|---|---|---|---|
| Casual (2 check-ins a day) | 50 | 1,800 | 12,600 | 75,000 |
| Active (5 check-ins: 07:30 11:00 14:30 18:00 21:30) | 109 | 3,924 | 27,468 | 163,500 |
| Max (every 4 h, day and night) | 144 | 5,184 | 36,288 | 216,000 |

Donation cost: food or wood 500 x tech level, stone 200 x level, gold 100 x level (level 1-5), or 10 gems.

### Everything maxed, for every member
- **Speeds:** construction +10%, research +10%, training +10%, healing +20%.
- **Resources:** food, wood, stone and gold production +10% each; gathering yield +10%.
- **Troops and marches:** march speed +5%; attack +5% for each troop type plus +5% for all troops (= +10%); troop losses -5%.
- **Rallies:** +10 rally members (15 -> 25), for Alliance Siege now and player rallies once they're built.
- **For comparison:** a player's own Research gives +25% construction, +30% production per resource and +15% attack per type. So alliance tech is a real but smaller layer, the same as in Kingshot.

### How the coins fit the store plan
- **Income:** the store draft assumed ~4,000 coins a day for an active member. With these numbers an active member (5 check-ins a day) gets ~3,900, a casual one ~1,800, and someone who donates every 4 hours day and night ~5,200.
- **Cost to the player:** an active member donating at tech level 3 spends ~164K food or wood a day.
  - That is ~25% of a day-3 free player's food (~650K a day at Town Hall 10) and ~3% by day 20 (~6M a day at Town Hall 16), from the free-player economy run (dev/balance/results/economy_daily.json).
  - Early on, players will donate less or pay with gems. See question 4.


---

## Part 2 - VIP levels

### What Kingshot does
- **Levels:** 12, earned with VIP XP. VIP 12 takes 4.8 million XP in total.
- **Earning XP:**
  - a free daily claim that grows with your login streak (guides: up to ~200 a day);
  - VIP XP in the alliance shop;
  - events;
  - purchases (the one-time VIP packs give 200-500 XP per $);
  - buying it with gems (2 gems per XP, which guides say is poor value).
- **Perks need VIP time:** VIP time is paid for separately (24 h = 1,000 gems, 7 days = 3,000, 30 days = 10,000). When it runs out, the perks, the daily bundle and the VIP shop switch off, but the level stays.
- **Perks by level:** production +2% a level, a bigger storehouse, construction +10% (VIP 4) / +20% (VIP 9), +1 formation (VIP 5) / +2 (VIP 8), +1 march (VIP 6 - "the big one"), and troop attack / defense / health / lethality +10-16% at VIP 9-12.
- **Daily free bundle:** skill books and hero shards (Rare -> Epic -> Mythic), plus hero gear chests at VIP 12.
- **VIP shop:** more rows at higher levels. Our version is already drafted in claude/stores-draft.md.

### The big difference: ours is permanent
Harley decided on 2 Dec: VIP levels only, no VIP time. That means every perk is always on once you reach it, for free players too. So:
- **XP ladder:** kept exactly. Our gems are worth the same as Kingshot's (2,500 gems = $4.99 in both), so the same numbers work.
- **Economy perks** (production, construction, presets, the 4th march): kept at Kingshot's levels. A free player only reaches VIP 5-6 after months, the same as in Kingshot.
- **Combat perks** (VIP 9-12): halved. Kingshot's +16% only works while a whale pays for VIP time; ours would never switch off. Defense / health become the "troop losses" bonus (question 1). Lethality has no match.
- **Storehouse:** becomes our Protected Reserve, +500 a level. Kingshot's +100K-1.1M is far bigger than our whole reserve (1,000 + 500 per Warehouse level, ~17,500 at the top).
- **Daily chest:** in our items. Kingshot skill books -> Conquest Books; Rare / Epic / Mythic hero shards -> Universal Rare / Epic / Legendary Fragments; hero gear chests -> Elite Equipment Chests.
- **Bots:** VIP levels to match their tier, so they keep the same kit.

### Kingshot VIP (reference; perks only while paid VIP time is on)

| VIP | XP from the level below | Total XP | Production | Storehouse | Construction | Formations | March queue | Squads' | Daily free bundle |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | +2% | +100K | - | - | - | - | Rare skill book + Rare manual |
| 2 | 2,500 | 2,500 | +4% | +150K | - | - | - | - | + Rare hero shard |
| 3 | 5,000 | 7,500 | +6% | +200K | - | - | - | - | Epic hero shard, Rare books |
| 4 | 12,500 | 20,000 | +8% | +300K | +10% | - | - | - | Epic shard, Epic books |
| 5 | 30,000 | 50,000 | +10% | +400K | +10% | +1 | - | - | Epic shard, 2 + 2 Epic books |
| 6 | 40,000 | 90,000 | +12% | +500K | +10% | +1 | +1 | - | 2 Epic shards, 2 + 2 Epic books |
| 7 | 60,000 | 150,000 | +14% | +600K | +10% | +1 | +1 | - | Mythic hero shard, 2 + 2 Epic books |
| 8 | 100,000 | 250,000 | +16% | +700K | +10% | +2 | +1 | - | Mythic shard, Mythic books |
| 9 | 350,000 | 600,000 | +18% | +800K | +20% | +2 | +1 | Def 10 | 2 Mythic shards, Mythic books |
| 10 | 600,000 | 1,200,000 | +20% | +900K | +20% | +2 | +1 | Atk 12, Def 12 | 2 Mythic shards, 2 + 2 Mythic books |
| 11 | 1,200,000 | 2,400,000 | +22% | +1M | +20% | +2 | +1 | Atk 14, Def 14, HP 14 | 3 Mythic shards, 2 + 2 Mythic books |
| 12 | 2,400,000 | 4,800,000 | +24% | +1.1M | +20% | +2 | +1 | Atk 16, Def 16, HP 16, Leth 16 | 3 Mythic shards, 2 + 2 Mythic books, 3 Lucky Hero Gear Chests |

### Ours (permanent - no VIP time)

| VIP | Total XP | Production (all 4) | Protected Reserve | Construction | Formation presets | Marches | Troop Attack | Troop Losses | Daily chest | Chest value (gems) | Free player reaches it |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | +2% | +500 | - | - | - | - | - | 2 Conquest Books | 50 | day 1 |
| 2 | 2,500 | +4% | +1,000 | - | - | - | - | - | 2 Books, 1 Universal Rare Fragment | 70 | ~day 8 |
| 3 | 7,500 | +6% | +1,500 | - | - | - | - | - | 2 Books, 1 Universal Epic Fragment | 90 | ~day 23 |
| 4 | 20,000 | +8% | +2,000 | +10% | - | - | - | - | 5 Books, 1 Epic Fragment | 165 | ~day 62 |
| 5 | 50,000 | +10% | +2,500 | +10% | +1 | - | - | - | 10 Books, 1 Epic Fragment | 290 | ~day 156 |
| 6 | 90,000 | +12% | +3,000 | +10% | +1 | +1 | - | - | 10 Books, 2 Epic Fragments | 330 | ~day 280 |
| 7 | 150,000 | +14% | +3,500 | +10% | +1 | +1 | - | - | 10 Books, 1 Universal Legendary Fragment | 330 | ~1.3 years |
| 8 | 250,000 | +16% | +4,000 | +10% | +2 | +1 | - | - | 20 Books, 1 Legendary Fragment | 580 | ~2.1 years |
| 9 | 600,000 | +18% | +4,500 | +20% | +2 | +1 | - | -5% | 20 Books, 2 Legendary Fragments | 660 | ~5.1 years |
| 10 | 1,200,000 | +20% | +5,000 | +20% | +2 | +1 | +6% | -6% | 30 Books, 2 Legendary Fragments | 910 | ~10.2 years |
| 11 | 2,400,000 | +22% | +5,500 | +20% | +2 | +1 | +7% | -7% | 30 Books, 3 Legendary Fragments | 990 | ~20.5 years |
| 12 | 4,800,000 | +24% | +6,000 | +20% | +2 | +1 | +8% | -8% | 30 Books, 3 Legendary Fragments, 3 Elite Equipment Chests | 1890 | ~40.9 years |

Free VIP XP: daily claim 100, 125, 150, 175, 200, 225, 250 (streak days 1-7, then 250 a day) + alliance store 500 a week (5 x 100 for 600 coins each) = ~321 a day.
Paid: ~300 VIP XP per $ in packs (Kingshot 200-500), or 2 gems per VIP XP. VIP 12 = 4,800,000 XP = ~$16,000 of packs.

| VIP | Total XP | $ of packs at ~300 XP per $ | Gems at 2 per XP |
|---|---|---|---|
| 4 | 20,000 | ~$67 | 40,000 |
| 6 | 90,000 | ~$300 | 180,000 |
| 8 | 250,000 | ~$833 | 500,000 |
| 10 | 1,200,000 | ~$4,000 | 2,400,000 |
| 12 | 4,800,000 | ~$16,000 | 9,600,000 |

### Notes on the VIP table
- **"Free player reaches it":** a player who claims every day and buys the alliance store's VIP XP. VIP 9+ is really for spenders, as in Kingshot.
- **Formation presets:** the saved presets (5 today -> 6 at VIP 5, 7 at VIP 8). **Marches:** a 4th march at VIP 6 (3 today, plus the City Guard).
- **Daily claim:** the 100 -> 250 streak is our call (guides only say "up to ~200 a day"). Missing a day starts it again at 100.
- **Alliance store:** add a row to its Weekly tab: VIP XP x100 for 600 coins, 5 a week.
- **Purchases:** the one-time VIP pack for each level (Kingshot) and XP from gem packs come later, when payments are on.
- **Left out:** VIP time; Kingshot's avatar perks.

---

## Decisions (Harley, 3 Dec 2026) - and what got built
- **Built:** VIP levels + VIP Store in TEST **v1991**; alliance tech + Alliance Store in TEST **v1992** (Harley: "Both, VIP first").
1. **Defense / health:** "Last i recall our troops had those stats alrdy" - so they are bonuses on the troops' own DEF and HP (world battles), not the unused troop-losses bonus. VIP: troop DEF +5 / 6 / 7 / 8% (VIP 9-12), troop HP +7 / 8% (VIP 11-12). Alliance tech: Squads' Guard = +1% troop DEF **and** HP a level.
2. **VIP battle perks halved:** yes ("As planned") - troop ATK +6 / 7 / 8% at VIP 10-12.
3. **4th march at VIP 6:** **no** ("As planned, but no 4th march").
4. **Donation cost:** "Kingshots way. Use the rss that is the easiest to obtain currently" - fixed by the tech's level, and all donations are **food**: 500 x the level being researched (Covenant 2,500), or 10 gems. Food comes in as fast as wood, but early buildings cost mostly wood (all buildings to Town Hall 10: 5.6M wood vs 0.9M food), so food piles up first.
5. **Lucky donations:** not asked - kept flat (30 coins, 36 on the flagged tech, +500 for filling a bar).
6. **Alliance Help:** not built (later, as its own system).
7. **Tree length:** not asked - as drafted.
- Also built: VIP XP x100 in the alliance store's Weekly tab (5 a week, 600 coins); Rally Expansion raises player rallies' max players (Alliance Siege's rally cap not yet); research speed (Mechanisms I / II) is wired into the game's research timers.

## Sources
- [Alliance Tech - kingshotdata.com](https://kingshotdata.com/alliance-tech/) (every tech, level, cost, bar and timer)
- [Kingshot Alliance Tech totals - kingshotoptimizer.com](https://kingshotoptimizer.com/data/alliance-tech/) (60 techs, 279 levels, 17d 9h)
- [Kingshot Data - g2384.github.io](https://g2384.github.io/Kingshot-Data/) (donations 1 per 10 min, hold 25; help 20 coins, max 2,000 a day; 2,000 for finishing a level)
- [Alliance coin guide - altema.jp](https://altema.jp/kingshot/doumeicoin) (120-600 coins a donation; what the alliance shop sells)
- [Kingshot Alliance Technology - kingshot.wiki](https://www.kingshot.wiki/alliance/technology) (tech list)
- [Kingshot alliance guide - u7buy.com](https://www.u7buy.com/blog/kingshot-alliance-guide/) (R4+ start research; flagged tech bonus; Covenant has no max)
- [VIP Calculator - kingshot.net](https://kingshot.net/vip-calculator) (XP per level, perks, daily free bundle)
- [Kingshot VIP guide - kingshotmastery.com](https://kingshotmastery.com/guides/kingshot-vip-guide) (perks, VIP time prices, 2 gems per XP)
- [Kingshot VIP special packs - kingshotmastery.com](https://kingshotmastery.com/blog/kingshot-vip-special-packs-guide) (VIP XP per pack)
- [VIP points calculator - kingshothandbook.com](https://kingshothandbook.com/calculators/vip-points) (free claim up to 200 a day)
- [Kingshot shop guide - kingshotmastery.com](https://kingshotmastery.com/guides/kingshot-shop-guide) (alliance shop tabs)
