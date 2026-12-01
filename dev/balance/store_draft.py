"""Store draft v1 (2 Dec 2026, Harley: "vip store and guild store rewards are weekly ... Lord Rush has a weekly and daily guild store.
Use all of this information to find a happy medium for all our items"). Reference screenshots: dev/plans/refs/stores/.
VIP = levels 1-12 only, everyone starts at VIP 1 (Harley, 2 Dec: no VIP time). Prints the VIP store (gems, weekly, more rows at higher VIP) and the alliance store (coins: a Daily tab + a Weekly tab) as markdown tables,
plus what buying everything costs at each VIP level and how much Essence each store gives. Nothing here is in the game yet.
  python3 dev/balance/store_draft.py            (markdown to stdout)
Rules used:
- Prices: the middle of High Seas Hero (HSH) and Lord Rush (LR) where both sell the item; hero items match our own Hero Shop prices
  (both reference games price hero shards ~25x higher than our Hero Shop does); Advanced Teleport anchors on our own 2,000-gem teleport.
- Stock: ~70% of the references' stock (Harley's "stingy first, buff later"), rounded.
- Essence: more than the reference stores sell, because our stores replace HSH's events (Daily Hotlist, Windy Market, Minefield ...)."""

# (name, qty, price, [(vip_level, stock_added), ...], reference)
VIP = [
    ("Free weekly gift: Supply Chest 10K", 1, 0, [(1, 1)], "HSH: free 10K silver (-100%)"),
    # speedups (General only here - the typed ones are in the alliance store)
    ("5 min General speedup", 1, 30, [(1, 30), (3, 30), (6, 30)], "HSH 20 x200 / LR 40 x60"),
    ("1 h General speedup", 1, 350, [(1, 5), (2, 10), (5, 15), (8, 20)], "HSH 220 x60 / LR 500 x20"),
    ("3 h General speedup", 1, 1000, [(4, 2), (9, 2)], "LR 1,500 x2"),
    ("8 h General speedup", 1, 2500, [(6, 2), (10, 2)], "HSH 1,500 x10 / LR 4,000 x2"),
    ("24 h General speedup", 1, 7000, [(12, 1)], "none (our call)"),
    # map and war
    ("Stamina +10", 1, 100, [(1, 7)], "LR stamina x10: 100 x10"),
    ("Stamina +50", 1, 400, [(3, 2), (7, 2)], "HSH stamina 50: 275 x5"),
    ("Advanced Teleport", 1, 1600, [(2, 1), (8, 1)], "HSH ~2,000 (-45%) / LR 1,500 x2; ours 2,000 direct"),
    ("8h Peace Shield", 1, 1500, [(2, 1), (7, 1)], "HSH blue shield 2,000 (-45%) x1"),
    ("24h Peace Shield", 1, 3500, [(6, 1)], "none in VIP stores (HSH guild 10,000 coins)"),
    ("3-day Peace Shield", 1, 8000, [(11, 1)], "none in VIP stores (HSH guild 20,000 coins)"),
    ("March Speedup", 1, 150, [(1, 5), (6, 5)], "none (our call)"),
    ("Recall", 1, 150, [(3, 3), (8, 3)], "none (our call)"),
    # heroes
    ("Universal Rare Fragment", 1, 20, [(1, 14)], "LR blue shard 200 x20 (priced like our Hero Shop)"),
    ("Universal Epic Fragment", 1, 40, [(3, 7)], "LR purple shard 500 x10; our Hero Shop 40"),
    ("Universal Legendary Fragment", 1, 80, [(6, 3), (10, 4)], "LR orange shard 2,500 x10; our Hero Shop 80"),
    ("Hero Selector Chest", 1, 500, [(9, 1), (12, 1)], "none in VIP stores; our Hero Shop 500 x3"),
    ("Valor x1,000", 1, 400, [(1, 10), (5, 10)], "LR EXP 75-150 x30 / HSH EXP potion 300 x10"),
    ("Conquest Books x10", 1, 200, [(1, 14), (5, 14)], "LR skill books 50-500 x20-40"),
    # weapons
    ("Weapon draw ticket", 1, 50, [(1, 10)], "none in VIP stores; our Hero Shop 50 x20"),
    ("Weapon Fragment Selector (half price)", 1, 625, [(4, 1)], "HSH red drone part x10: 500 (-75%) x1"),
    ("Weapon Fragment Selector", 1, 1250, [(8, 2)], "HSH red drone part x10: 1,250 x10"),
    # gear
    ("Arcsteel x250", 1, 500, [(6, 4), (9, 6)], "HSH cannon / helmet x30: 600 x10 each; Kingshot gear parts VIP 8+"),
    ("Gear Reset", 1, 5000, [(10, 1)], "none (our call)"),
    ("Elite Equipment Chest", 1, 300, [(2, 10), (5, 10)], "HSH red chest 350 x30"),
    ("Super Rare Equipment Chest", 1, 750, [(5, 3), (9, 4)], "HSH pink chest 750 x10"),
    ("Epic Equipment Chest", 1, 4000, [(10, 1), (12, 1)], "LR equipment chest (VIP 12); HSH pink gear 5,000 x1"),
    # resources
    ("Custom Resource Chest Lv 1", 1, 50, [(1, 50)], "HSH meat/iron/fuel chest 120 x100 each / LR 10K resources 2-40 x200 each"),
    ("Custom Resource Chest Lv 2", 1, 400, [(4, 10)], "as above"),
    ("Custom Resource Chest Lv 3", 1, 3000, [(8, 3)], "as above"),
    # Essence: a half-price slot, then more full-price stock at higher VIP
    ("Essence x10 (half price)", 10, 200, [(1, 5)], "HSH Drone Blueprint x10: 800 x10"),
    ("Essence x10", 10, 400, [(3, 10), (5, 10), (8, 25)], "HSH Drone Blueprint x10: 800 x10"),
    ("Essence x50", 50, 2000, [(10, 5), (12, 5)], "HSH Drone Blueprint x10: 800 x10"),
]

# alliance store: (name, qty, price in alliance coins, stock, reference)
ALLY_DAILY = [
    ("5 min Construction speedup", 1, 70, 2, "LR 5 min speedups 670 (-70%) - 2,200, x4"),
    ("5 min Research speedup", 1, 70, 2, "LR 5 min research 1,300 (-40%) x4"),
    ("5 min Training speedup", 1, 70, 2, "as above"),
    ("5 min Healing speedup", 1, 70, 2, "LR 5 min healing 670 (-70%) x4, 2,200 x4"),
    ("1 h speedup of the day (one kind, changes daily, half price)", 1, 450, 1, "LR 1 h construction (-70%) x1 / 1 h training 26,000 x1"),
    ("Teleport of the day (Random or Alliance, alternate days)", 1, 800, 1, "LR Random 33,000 x1 / Alliance 20,000 (-70%) x1"),
]
ALLY_WEEKLY = [
    ("Essence x20", 20, 600, 28, "HSH Drone Blueprint x5: 1,000 x15"),
    ("1 h Construction speedup", 1, 900, 7, "HSH 1 h (4 kinds) 900 x10 each / LR weekly 1 h 8,000 x4"),
    ("1 h Research speedup", 1, 900, 7, "as above"),
    ("1 h Training speedup", 1, 900, 7, "as above"),
    ("1 h Healing speedup", 1, 900, 7, "as above"),
    ("8 h Construction speedup", 1, 6000, 3, "HSH 8 h (4 kinds) 6,000 x5 each (x3 for one)"),
    ("8 h Research speedup", 1, 6000, 3, "as above"),
    ("8 h Training speedup", 1, 6000, 3, "as above"),
    ("8 h Healing speedup", 1, 6000, 2, "as above"),
    ("8h Peace Shield", 1, 5000, 5, "HSH blue 7,500 x7 / LR weekly 8,000 x1"),
    ("24h Peace Shield", 1, 9000, 1, "HSH purple 10,000 x2"),
    ("3-day Peace Shield", 1, 18000, 2, "HSH orange 20,000 x3"),
    ("Advanced Teleport", 1, 6000, 1, "LR castle teleport 40,000 (-40%) / 67,000, x1"),
    ("Universal Epic Fragment", 1, 1000, 10, "HSH hero shard 1,000 x30"),
    ("Universal Legendary Fragment", 1, 2500, 2, "LR weekly hero shard 10,000 x2"),
    ("Stamina +10", 1, 150, 14, "HSH green energy x20: 160 x100"),
    ("Arcsteel x100", 1, 400, 20, "HSH cannon / helmet tiles x10: 400 x75 each"),
    ("March Speedup", 1, 300, 5, "none (our call)"),
    ("Recall", 1, 300, 3, "none (our call)"),
    ("Supply Chest 10K", 1, 1500, 7, "HSH gold 50K: 1,500 x10"),
    ("Supply Chest 100K", 1, 10000, 2, "HSH gold 500K: 10,000 x3"),
    ("Custom Resource Chest Lv 2", 1, 4000, 5, "HSH resource choice chest 12,000 x50"),
]
COINS_PER_DAY = 4000   # ASSUMPTION: coins come from donating resources to alliance tech (Harley, 2 Dec; alliance tech not built yet) - set this when it is
GEMS_PER_WEEK = 20000  # active free player today: daily tasks 980 + gem activities up to ~1,700 a day + level clears / events


def stock_at(st, v): return sum(n for lv, n in st if lv <= v)


def fmt(n): return "{:,}".format(n)


def gates(st): return ", ".join(("VIP %d: %d" % (lv, n)) if i == 0 else ("VIP %d: +%d" % (lv, n)) for i, (lv, n) in enumerate(st))


out = []
out.append("### VIP store (gems, weekly stock)\n")
out.append("| Item | Price (gems) | Weekly stock by VIP level | Reference (price x stock) |\n|---|---|---|---|")
for name, q, p, st, ref in VIP:
    out.append("| %s | %s | %s | %s |" % (name, fmt(p) if p else "free", gates(st), ref))
out.append("\nBuying everything (and the Essence in it), per VIP level:\n")
out.append("| VIP | Rows open | Cost of everything (gems) | Weeks of a free player's gems (~%s) | Essence a week | Essence cost (gems) |\n|---|---|---|---|---|---|" % fmt(GEMS_PER_WEEK))
for v in [1, 3, 5, 8, 10, 12]:
    rows = [r for r in VIP if stock_at(r[3], v) > 0]
    cost = sum(stock_at(r[3], v) * r[2] for r in rows)
    ess = sum(stock_at(r[3], v) * r[1] for r in rows if r[0].startswith("Essence"))
    ecost = sum(stock_at(r[3], v) * r[2] for r in rows if r[0].startswith("Essence"))
    out.append("| %d | %d | %s | %.1f | %s (~%d a day) | %s |" % (v, len(rows), fmt(cost), cost / GEMS_PER_WEEK, fmt(ess), round(ess / 7), fmt(ecost)))

out.append("\n### Alliance store - Daily tab (alliance coins, refreshes every day)\n")
out.append("| Item | Price (coins) | Stock a day | Reference |\n|---|---|---|---|")
for name, q, p, n, ref in ALLY_DAILY:
    out.append("| %s | %s | %d | %s |" % (name, fmt(p), n, ref))
dcost = sum(p * n for _, _, p, n, _ in ALLY_DAILY)
out.append("\n### Alliance store - Weekly tab (alliance coins, refreshes Monday)\n")
out.append("| Item | Price (coins) | Stock a week | Reference |\n|---|---|---|---|")
for name, q, p, n, ref in ALLY_WEEKLY:
    out.append("| %s | %s | %d | %s |" % (name, fmt(p), n, ref))
wcost = sum(p * n for _, _, p, n, _ in ALLY_WEEKLY)
ess_w = sum(q * n for name, q, p, n, _ in ALLY_WEEKLY if name.startswith("Essence"))
ess_c = sum(p * n for name, q, p, n, _ in ALLY_WEEKLY if name.startswith("Essence"))
inc = COINS_PER_DAY * 7
out.append("\nAssumed income: ~%s coins a day (%s a week) for an active member. Daily tab, everything: %s a day (%s a week). Weekly tab, everything: %s. "
           "All of it: %s a week = %.1f weeks of coins, so players pick. All the Essence: %s a week (~%d a day) for %s coins = %d%% of a week's coins."
           % (fmt(COINS_PER_DAY), fmt(inc), fmt(dcost), fmt(dcost * 7), fmt(wcost), fmt(dcost * 7 + wcost), (dcost * 7 + wcost) / inc, fmt(ess_w), round(ess_w / 7), fmt(ess_c), round(100 * ess_c / inc)))
print("\n".join(out))
