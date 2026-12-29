# Sword of Power (was "Training Grounds") - plan

The ATK / HP / DEF bonus screen. BUILT in TEST v1093; burning-sword redesign v1096 (see dev/NOTES.md). Mockup: dev/plans/bonus-screen-mockup.html
(artifact https://claude.ai/artifact/73VLDxpy8Ac76eXRHupAaY).

## Decided so far (Harley)
- Lives in one of the slots near the backpack icon.
- Three lanes: ATK, HP, DEF. Each level adds a flat amount to the game's global ATK / HP / DEF Bonus
  (the same total Equipment adds to: heroBonusTotal). Account-wide, so bots pick it up automatically (botBonusFrom).
- One item levels all three (working name "Essence"). Screen shows owned vs needed per lane.
- Milestones: when ALL three lanes reach a milestone level, an extra bonus to all three + a reward (gold Claim button). Spacing: see below.
- Look: ruby (ATK), emerald (HP), sapphire (DEF); very basic 3D gems, upright, slowly spinning, translucent, shiny,
  little shake on upgrade. Solid borders (no dashed/dotted) on this screen. Smaller bonus number font (numbers get big).
- Late game is around Lv 240 per lane, about +3,500% (mockup: +10% per level, +50% per milestone).
- Keep item numbers small (cost about 5 + 4 x level in the mockup); small costs just mean sources give fewer.
- Pacing comes from how much Essence players earn: a free player should NOT reach Lv 10 in week 1; paying is the way to rush.
- Cost shape (Harley: yes): High Seas Hero style sawtooth - every 10 levels starts cheap, the 10th level is very expensive, then resets;
  each block starts a bit higher than the last. The 10th level gives the SAME bonus as any other level (Harley: no bigger bonus).
- Milestones get further apart as you go (Harley: "20, then 40, then 120... you get the idea"). Proposal: all lanes at
  Lv 20, 40, 70, 110, 160, 220 with a growing stat bonus (+50, +100, +150, +200, +250, +300 % = +1,050% total) and a chest that grows too.
- Phone view: Full (Harley, v1108) - the admin Full/Close switch is gone.
- Level cap by Town Hall / chapter: "maybe" - build it as a switch, off by default.

## Where Essence comes from
Harley's first picks:
- Chapter completions (no chapter-complete reward exists today).
- Gauntlet milestones (every 10th floor).
Other ideas on the table: Arena wins / seasons, Fortress Defense daily runs, Idle Chest drop, world map (rare node / gathering chance),
events and shop (the big amounts, for payers).

## Open
- Item name (screen name = Sword of Power, Harley v1095).
- Milestone rewards (chest? Essence back? gems? a card?).
- Essence amounts (Harley: go with these; he'll watch them on the tomhector account): chapter complete 10 + 2 x chapter; Gauntlet every 10th floor 20 + floor / 2.
- Achievement #1 (all lanes Lv 20) ties in: dev/plans/achievements.md

## High Seas Hero drone components - blueprint costs (Harley's screenshots, 2 Dec 2026)
Saved in dev/plans/refs/high_seas_hero_drones/ (Hydraulic Pump = ATK, High-Energy Battery = Durability, Propeller = DEF; their Sword of Power).
- Cost to go from level N to N+1 (the bar's total, e.g. "758/1424" = 1,424 needed, 758 already put in): Lv 135 -> 136 = 687 (pump and propeller);
  Lv 159 -> 160 = 1,424; Lv 160 -> 161 = 90; Lv 161 -> 162 = 135.
- Harley: the cost rises for 10 levels, then starts again.
- Pattern that fits all four exactly, if every block of 10 is the same: start at 90, x1.5 per level for 5 levels, then x1.2 per level for 4 (rounded each step):
  90, 135, 203, 305, 458, 687, 824, 989, 1,187, 1,424 = 6,302 a block per component. Only positions 0, 1, 5 and 9 are seen; the rest are inferred.
  Levels 130-160 look the same block to block (no growth) - unknown for low levels.
- Bonus: +300% per level, flat; the level ending in 1 (141, 151, 161) gives +3,000% instead (the cheap first step of a block carries the milestone).
- Harley's account (no money on blueprints): 135 / 159 / 135 after ~1 year very active + 9 months lazy = ~266K Bp if every block costs the same (~415 a day).
  Heavy spenders: 120 / 120 / 120 after ~10 months (~227K, ~750 a day).
- Where Drone Blueprints come from (IMG_5323): Guild Store, Daily Hotlist, Featured Packs, Sorcerer's Wheel, Windy Market, Trade, Amethyst Minefield
  (the list may go on below the screenshot). No campaign / stage-progress source in that list.

## v2142 (30 Dec 2026): High Seas Hero's real pattern is in
Starting price per ten levels: 1 (flat), 2, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90 (cap). Inside a ten: x1.5 five times, x1.2 four times, rounded half up each step. Totals for one part from level 0: Lv 10 = 10, 20 = 174, 30 = 549, 40 = 1,280, 50 = 2,686, 60 = 4,794, 70 = 7,591, 80 = 11,105, 90 = 15,308, 100 = 20,209, 110 = 25,790, 120 = 32,092. Screenshots: refs/high_seas_hero_drones/ (mid_level_a / b = the mid-level account).
