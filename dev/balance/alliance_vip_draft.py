"""Alliance tech + VIP levels - draft v1 (3 Dec 2026). Harley: "Look at kingshot alliance tech and draft up a plan that uses tech and numbers
that work with our game. For vip levels look at kingshots vip levels and what each gives then make a plan of how to translate that into
something workable." Nothing here is in the game yet. Plan doc: Overlord project claude/alliance-tech-vip-plan.md.
  python3 dev/balance/alliance_vip_draft.py        (markdown to stdout)

Kingshot reference (web guides, Dec 2026):
- Alliance tech: 60 techs / 279 levels in 3 trees (Growth, Territory, Battle). Most techs 5 levels at +1% a level; the bar fills from member
  donations, then R4/R5 start a timer (Lv1 instant, Lv2-5 1h-2h30). Donation chances refill 1 per 10 min, hold 25. 120-600 alliance coins a
  donation; finishing a level gives the last donor 2,000. Help = 20 coins (max 2,000 a day). Covenant-Making never finishes (coins forever).
- VIP: 12 levels, 4.8M VIP XP in total; perks need paid VIP time (24 h 1,000 gems ... 30 days 10,000). Free ~200 VIP XP a day.
Ours: same effect types the game already has (techBonusSum: buildSpeedMult, trainSpeedMult, healSpeedMult, marchSpeedMult, gatherBonusMult,
resourceMult, troopAtkMult, lossReductionMult; researchSpeedMult is an empty hook today). VIP levels are permanent (no VIP time, Harley 2 Dec)."""

# ---------------- ALLIANCE TECH ----------------
# (branch, name, levels, effect per level text, our effect type, depth, parent, donate resource, Kingshot twin)
TECH = [
    ("Growth", "Adaptive Tools I", 5, "+1% Construction Speed", "buildSpeedMult", 1, None, "wood", "Adaptive Tools I"),
    ("Growth", "Mechanisms I", 5, "+1% Research Speed", "researchSpeedMult (hook)", 2, "Adaptive Tools I", "wood", "Mechanisms I"),
    ("Growth", "Advanced Training I", 5, "+1% Training Speed", "trainSpeedMult", 2, "Adaptive Tools I", "food", "Advanced Training I"),
    ("Growth", "Adaptive Tools II", 5, "+1% Construction Speed", "buildSpeedMult", 3, "Mechanisms I", "stone", "Adaptive Tools II"),
    ("Growth", "Mechanisms II", 5, "+1% Research Speed", "researchSpeedMult (hook)", 3, "Adaptive Tools II", "stone", "Mechanisms II"),
    ("Growth", "Advanced Training II", 5, "+1% Training Speed", "trainSpeedMult", 3, "Advanced Training I", "stone", "Advanced Training II"),
    ("Growth", "First Aid", 5, "+4% Healing Speed", "healSpeedMult", 4, "Advanced Training II", "gold", "First Aid Techniques I"),
    ("Economy", "Gathering I", 5, "+1% Gathering Yield", "gatherBonusMult", 1, None, "food", "Food / Wood / Stone / Iron Gathering I"),
    ("Economy", "Food Production", 5, "+2% Food Production", "resourceMult food", 2, "Gathering I", "wood", "(Kingshot: gathering per resource)"),
    ("Economy", "Wood Production", 5, "+2% Wood Production", "resourceMult wood", 2, "Gathering I", "food", "(Kingshot: gathering per resource)"),
    ("Economy", "Stone Production", 5, "+2% Stone Production", "resourceMult stone", 3, "Food Production", "food", "(Kingshot: gathering per resource)"),
    ("Economy", "Gold Production", 5, "+2% Gold Production", "resourceMult gold", 3, "Wood Production", "food", "(Kingshot: gathering per resource)"),
    ("Economy", "Gathering II", 5, "+1% Gathering Yield", "gatherBonusMult", 4, "Stone Production", "stone", "Food / Wood / Stone / Iron Gathering II"),
    ("Battle", "Rapid Deployment", 5, "+1% March Speed", "marchSpeedMult", 1, None, "food", "Rapid Deployment I"),
    ("Battle", "Rally Expansion I", 3, "+1 Alliance Siege rally member", "sg maxRally (+1)", 1, None, "food", "Rally Expansion I"),
    ("Battle", "Infantry Attack", 5, "+1% Infantry Attack", "troopAtkMult infantry", 2, "Rally Expansion I", "food", "Infantry Attack I"),
    ("Battle", "Caster Attack", 5, "+1% Caster Attack", "troopAtkMult archer", 2, "Rally Expansion I", "wood", "Archer Attack I"),
    ("Battle", "Ranged Attack", 5, "+1% Ranged Attack", "troopAtkMult cavalry", 2, "Rally Expansion I", "wood", "Cavalry Attack I"),
    ("Battle", "Rally Expansion II", 3, "+1 Alliance Siege rally member", "sg maxRally (+1)", 3, "Infantry Attack", "stone", "Rally Expansion II"),
    ("Battle", "Squads' Attack", 5, "+1% All Troop Attack", "troopAtkMult all", 3, "Caster Attack", "gold", "Squads' Attack I"),
    ("Battle", "Squads' Guard", 5, "-1% Troop Losses", "lossReductionMult (unused today)", 4, "Squads' Attack", "gold", "Squads' Defense / Health I"),
    ("Battle", "Rally Expansion III", 4, "+1 Alliance Siege rally member", "sg maxRally (+1)", 4, "Rally Expansion II", "gold", "Rally Expansion III"),
]
COVENANT = ("Battle", "Covenant", "never finishes - donations keep paying coins once everything else is maxed", "Covenant-Making I")

BAR_BASE = {1: 300, 2: 600, 3: 1200, 4: 2400}         # donations to fill level 1 of a tech at this depth (whole tree ~1.5 months for a 30-active alliance)
BAR_STEP = 0.20                                        # each level +20% of level 1 (Kingshot bars: 123K, 148K, 172K, 197K, 222K)
TIMER_H = {1: 0, 2: 1, 3: 1.5, 4: 2, 5: 2.5}           # research timer once the bar is full (Kingshot Lv1 instant, Lv2-5 1h-2h30)
TIMER_DEPTH = {1: 1.0, 2: 1.0, 3: 1.5, 4: 2.0}         # deeper techs take longer (Kingshot's last row: 1h-4h)
DON_COST = {"food": 500, "wood": 500, "stone": 200, "gold": 100}   # resource per donation x tech level (our production ratio 5:5:2:1)
DON_GEMS = 10                                          # or pay a donation with gems
REFILL_MIN, HOLD = 10, 25                              # Kingshot: 1 chance per 10 min, hold 25
COINS, FLAG_BONUS, FINISH_BONUS = 30, 0.20, 500        # coins a donation; +20% on the tech R4/R5 flagged; last donor of a level
PLAYERS = [("Casual (2 check-ins a day)", 2 * HOLD), ("Active (5 check-ins: 07:30 11:00 14:30 18:00 21:30)", 4 * 21 + HOLD), ("Max (every 4 h, day and night)", 24 * 60 // REFILL_MIN)]


def bar(depth, lv): return round(BAR_BASE[depth] * (1 + BAR_STEP * (lv - 1)))
def timer(depth, lv): return TIMER_H[lv] * TIMER_DEPTH[depth]
def fmt(n): return f"{n:,.0f}"


def tech_tables():
    out = [f"### The tree ({len(TECH)} techs, {sum(t[2] for t in TECH)} levels, plus Covenant)", "",
           "| Branch | Tech | Levels | Each level | Full | Bonus in the game today | Opens when | Donate | Kingshot twin |", "|---|---|---|---|---|---|---|---|---|"]
    for br, name, lv, eff, typ, d, par, res, ks in TECH:
        import re
        m = re.match(r"([+-])(\d+)(%?) (.*)", eff)
        full = f"{m.group(1)}{int(m.group(2)) * lv}{m.group(3)} {m.group(4)}" if m else eff
        if "member" in full and lv > 1: full = full.replace("member", "members")
        have = "empty slot, never used (" + typ.split(" ")[0] + ")" if "hook" in typ else "exists, unused since v794 (" + typ.split(" ")[0] + ")" if "unused" in typ else "Alliance Siege rally cap (admin, 15)" if "maxRally" in typ else "yes (" + typ + ")"
        out.append(f"| {br} | {name} | {lv} | {eff} | {full} | {have} | {('row ' + str(d) + ': ' + par + ' at the same level') if par else 'row 1: open from the start'} | {res} | {ks} |")
    out.append(f"| {COVENANT[0]} | {COVENANT[1]} | endless | - | - | no bonus: {COVENANT[2]} | all of Battle row 4 at level 1 | food | {COVENANT[3]} |")
    out += ["", "### Bars and timers (donations to fill a level, then the research timer)", "", "| Row | Lv 1 | Lv 2 | Lv 3 | Lv 4 | Lv 5 | Timers |", "|---|---|---|---|---|---|---|"]
    for d in (1, 2, 3, 4):
        out.append(f"| {d} | " + " | ".join(fmt(bar(d, l)) for l in range(1, 6)) + " | " + ", ".join(("instant" if timer(d, l) == 0 else f"{timer(d, l):g} h") for l in range(1, 6)) + " |")
    total = sum(bar(d, l) for _, _, lv, _, _, d, _, _, _ in TECH for l in range(1, lv + 1))
    hours = sum(timer(d, l) for _, _, lv, _, _, d, _, _, _ in TECH for l in range(1, lv + 1))
    row1 = sum(bar(d, l) for _, _, lv, _, _, d, _, _, _ in TECH if d == 1 for l in range(1, lv + 1))
    out += ["", f"Everything: {fmt(total)} donations + {hours:g} h of timers (one research at a time). Row 1 alone: {fmt(row1)} donations.", "",
            "| Alliance | Donations a day | Row 1 done | Everything done |", "|---|---|---|---|"]
    for label, act, cas in [("10 active + 10 casual", 10, 10), ("30 active + 20 casual", 30, 20), ("60 active + 30 casual", 60, 30)]:
        per = act * PLAYERS[1][1] + cas * PLAYERS[0][1]
        out.append(f"| {label} | {fmt(per)} | ~{row1 / per:.1f} days | ~{total / per + hours / 24:.0f} days |")
    out += ["", "### Coins (alliance store currency)", "", f"Donation chances: 1 every {REFILL_MIN} min, hold {HOLD}. {COINS} coins a donation, +{FLAG_BONUS:.0%} on the flagged tech, last donor of a level +{FINISH_BONUS}.", "",
            "| Player | Donations a day | Coins a day (flagged tech) | Coins a week | Resources a day at tech level 3 (food or wood) |", "|---|---|---|---|---|"]
    for label, n in PLAYERS:
        c = n * COINS * (1 + FLAG_BONUS)
        out.append(f"| {label} | {n} | {fmt(c)} | {fmt(c * 7)} | {fmt(n * DON_COST['food'] * 3)} |")
    out += ["", f"Donation cost: food or wood {DON_COST['food']} x tech level, stone {DON_COST['stone']} x level, gold {DON_COST['gold']} x level (level 1-5), or {DON_GEMS} gems."]
    return out


# ---------------- VIP ----------------
KS_STEP = [0, 2500, 5000, 12500, 30000, 40000, 60000, 100000, 350000, 600000, 1200000, 2400000]   # XP to reach VIP 1..12 from the level below
# Kingshot perks (totals at each level): production %, storehouse, construction %, formations, march queue, squads atk/def/hp/leth %
KS = {1: (2, "100K", 0, 0, 0, ""), 2: (4, "150K", 0, 0, 0, ""), 3: (6, "200K", 0, 0, 0, ""), 4: (8, "300K", 10, 0, 0, ""), 5: (10, "400K", 10, 1, 0, ""),
      6: (12, "500K", 10, 1, 1, ""), 7: (14, "600K", 10, 1, 1, ""), 8: (16, "700K", 10, 2, 1, ""), 9: (18, "800K", 20, 2, 1, "Def 10"),
      10: (20, "900K", 20, 2, 1, "Atk 12, Def 12"), 11: (22, "1M", 20, 2, 1, "Atk 14, Def 14, HP 14"), 12: (24, "1.1M", 20, 2, 1, "Atk 16, Def 16, HP 16, Leth 16")}
KS_CHEST = {1: "Rare skill book + Rare manual", 2: "+ Rare hero shard", 3: "Epic hero shard, Rare books", 4: "Epic shard, Epic books", 5: "Epic shard, 2 + 2 Epic books",
            6: "2 Epic shards, 2 + 2 Epic books", 7: "Mythic hero shard, 2 + 2 Epic books", 8: "Mythic shard, Mythic books", 9: "2 Mythic shards, Mythic books",
            10: "2 Mythic shards, 2 + 2 Mythic books", 11: "3 Mythic shards, 2 + 2 Mythic books", 12: "3 Mythic shards, 2 + 2 Mythic books, 3 Lucky Hero Gear Chests"}
# ours: production %, Protected Reserve +, construction %, presets +, marches +, troop attack %, troop losses -%, daily chest
OURS = {1: (2, 500, 0, 0, 0, 0, 0, "2 Conquest Books"), 2: (4, 1000, 0, 0, 0, 0, 0, "2 Books, 1 Universal Rare Fragment"),
        3: (6, 1500, 0, 0, 0, 0, 0, "2 Books, 1 Universal Epic Fragment"), 4: (8, 2000, 10, 0, 0, 0, 0, "5 Books, 1 Epic Fragment"),
        5: (10, 2500, 10, 1, 0, 0, 0, "10 Books, 1 Epic Fragment"), 6: (12, 3000, 10, 1, 1, 0, 0, "10 Books, 2 Epic Fragments"),
        7: (14, 3500, 10, 1, 1, 0, 0, "10 Books, 1 Universal Legendary Fragment"), 8: (16, 4000, 10, 2, 1, 0, 0, "20 Books, 1 Legendary Fragment"),
        9: (18, 4500, 20, 2, 1, 0, 5, "20 Books, 2 Legendary Fragments"), 10: (20, 5000, 20, 2, 1, 6, 6, "30 Books, 2 Legendary Fragments"),
        11: (22, 5500, 20, 2, 1, 7, 7, "30 Books, 3 Legendary Fragments"), 12: (24, 6000, 20, 2, 1, 8, 8, "30 Books, 3 Legendary Fragments, 3 Elite Equipment Chests")}
CHEST_GEMS = {"Books": 25, "Universal Rare Fragment": 20, "Rare Fragment": 20, "Universal Epic Fragment": 40, "Epic Fragment": 40, "Epic Fragments": 40,
              "Universal Legendary Fragment": 80, "Legendary Fragment": 80, "Legendary Fragments": 80, "Elite Equipment Chests": 300}
LOGIN = [100, 125, 150, 175, 200, 225, 250]           # daily VIP claim by streak day (day 7+ stays 250; a missed day starts again at 100)
ALLY_VIP, ALLY_VIP_PRICE = 5 * 100, 600                # alliance store Weekly tab: VIP XP x100 for 600 coins, 5 a week
GEMS_PER_XP, XP_PER_USD = 2, 300                       # Kingshot: 2 gems per VIP XP; ~200-500 VIP XP per $ in packs


def chest_value(s):
    v = 0
    for part in s.split(", "):
        n, what = part.split(" ", 1)
        v += int(n) * CHEST_GEMS.get(what.replace("Conquest ", ""), 0)
    return v


def vip_tables():
    cum, c = [], 0
    for s in KS_STEP: c += s; cum.append(c)
    free_day = sum(LOGIN) / len(LOGIN) * 0 + LOGIN[-1]  # a daily player sits on day 7+ after the first week
    free = free_day + ALLY_VIP / 7
    out = ["### Kingshot VIP (reference; perks only while paid VIP time is on)", "",
           "| VIP | XP from the level below | Total XP | Production | Storehouse | Construction | Formations | March queue | Squads' | Daily free bundle |", "|---|---|---|---|---|---|---|---|---|---|"]
    for v in range(1, 13):
        p, sh, cs, fo, mq, sq = KS[v]
        out.append(f"| {v} | {fmt(KS_STEP[v - 1])} | {fmt(cum[v - 1])} | +{p}% | +{sh} | {('+' + str(cs) + '%') if cs else '-'} | {('+' + str(fo)) if fo else '-'} | {('+' + str(mq)) if mq else '-'} | {sq or '-'} | {KS_CHEST[v]} |")
    out += ["", "### Ours (permanent - no VIP time)", "",
            "| VIP | Total XP | Production (all 4) | Protected Reserve | Construction | Formation presets | Marches | Troop Attack | Troop Losses | Daily chest | Chest value (gems) | Free player reaches it |",
            "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for v in range(1, 13):
        p, pr, cs, ps, mq, ta, tl, ch = OURS[v]
        days = cum[v - 1] / free
        when = "day 1" if v == 1 else (f"~day {days:.0f}" if days < 365 else f"~{days / 365:.1f} years")
        out.append(f"| {v} | {fmt(cum[v - 1])} | +{p}% | +{fmt(pr)} | {('+' + str(cs) + '%') if cs else '-'} | {('+' + str(ps)) if ps else '-'} | {('+' + str(mq)) if mq else '-'} | {('+' + str(ta) + '%') if ta else '-'} | {('-' + str(tl) + '%') if tl else '-'} | {ch} | {chest_value(ch)} | {when} |")
    out += ["", f"Free VIP XP: daily claim {', '.join(map(str, LOGIN))} (streak days 1-7, then {LOGIN[-1]} a day) + alliance store {ALLY_VIP} a week ({ALLY_VIP // 100} x 100 for {ALLY_VIP_PRICE} coins each) = ~{free:.0f} a day.",
            f"Paid: ~{XP_PER_USD} VIP XP per $ in packs (Kingshot 200-500), or {GEMS_PER_XP} gems per VIP XP. VIP 12 = {fmt(cum[-1])} XP = ~${cum[-1] / XP_PER_USD:,.0f} of packs.", "",
            "| VIP | Total XP | $ of packs at ~300 XP per $ | Gems at 2 per XP |", "|---|---|---|---|"]
    for v in (4, 6, 8, 10, 12):
        out.append(f"| {v} | {fmt(cum[v - 1])} | ~${cum[v - 1] / XP_PER_USD:,.0f} | {fmt(cum[v - 1] * GEMS_PER_XP)} |")
    return out


if __name__ == "__main__":
    print("\n".join(["## Alliance tech (numbers)", ""] + tech_tables() + ["", "## VIP levels (numbers)", ""] + vip_tables()))
