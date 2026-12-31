/* v2081 Free-player POWER timeline (Harley, 9 Dec 2026: "free to play player with maximum effort, how many days/weeks/months to reach certain
   milestones in power 30m, 100m, 200m"). A brand-new account in the real TEST engine (same base as f2p_timeline.js: 5 check-ins a day, Conquest
   fights ~3 h a day, everything else runs on the clock) PLUS every free reward a max-effort player can collect, at the default live-ops numbers
   (test/index.html LIVEOPS_DEFAULT + functions/core.js): daily tasks + chests, gem tasks (monsters / camps / Arena / rallies / login), Conquest
   level gems, Arena (bottom rank bracket) + Arena shop, VIP login XP + VIP chest + VIP store, Hero Shop, Event Shop, Featured Hero Week, Boss Rush,
   Forge Frenzy, Conquest Sprint, Season Pass free track, New Player Path, festivals, Hero Collection, Weekly Chest, trade ships (4 a day, raids
   assumed to even out), alliance (Siege 3 a week, mid tier + bottom rank; donations -> alliance store), Sword of Power (Essence), Overlord Gear
   (Arcsteel), troops (all 3 buildings kept training at their best tier with spare resources).
   Gems are spent every day on the best power per gem first (VIP Valor, Essence, universal fragments, hero chests, books, featured shards ...).
   Fortress Defense (3 full runs a day). NOT counted (so a real player can be a bit faster): Gauntlet (one-off, small), World-map gathering / monster + camp loot, paid anything, gem rerolls.
   Output: daily power + breakdown, and the day each power milestone was reached. node dev/balance/f2p_power.js [days=365] */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../.."), DAYS = +process.argv[2] || 365, MILESTONES = [10e6, 30e6, 50e6, 100e6, 150e6, 200e6];
const C = require(path.join(ROOT, "functions/core.js"));
(async () => {
  const { chromium } = require(process.env.PW_PATH || "/opt/npm-tools/node_modules/playwright");
  const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
  const GAME = fs.readFileSync(process.env.GAMEFILE || path.join(ROOT, "test/index.html"), "utf8"), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
  const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
  const b = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(__dirname, "../tests/siteroute.js"))(GAME));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => process.stderr.write("PAGEERR " + e.message + "\n"));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/"); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  const START = Date.UTC(2026, 11, 9, 0, 0, 0), U0 = Math.floor(START / 86400000);
  await P.evaluate((START) => {
    let simTime = START; const realNow = Date.now;
    window.__simNow = (fn) => { Date.now = () => simTime; try { return fn(); } finally { Date.now = realNow; } };
    const g = window.__f2p = window.__simNow(() => createGame({ now: () => simTime, mapSize: 5, seed: 1, combatSeed: 777 })), s = g.state;
    window.__f2pClock = { get: () => simTime, add: (ms) => { simTime += ms; }, start: START };
    s.idle.fortressCannonEnabled = true; s.idle.fortressCannonTargetMode = "front"; setEquipBonus({});
    if (typeof heroBonusTotal === "function") window.heroBonusTotal = function (k) { var st = g.state, tb = 0, wb = 0; if (k === "atk" || k === "hp" || k === "def") { if (st.training) tb = tgBonusOf(st)[k]; if (typeof weaponBonusOf === "function") wb = weaponBonusOf(st); } return (heroBonus[k] || 0) + (equipBonus[k] || 0) + tb + wb; };
    /* wallet the server holds in the real game (gems, tokens, medals, coins, Arcsteel, VIP) + this sim's bookkeeping */
    window.__W = { gems: 0, tok: 0, medals: 0, coins: 0, arc: 0, vipXp: 0, vipSt: 0, spXp: 0, spSeason: -1, spGot: 0, hc: {}, hcN: {}, wk: {}, lastLvl: 1,
      earned: { gems: 0, tok: 0, medals: 0, coins: 0, arc: 0, essence: 0 }, spent: {}, gemsBy: {} };
    window.__f2pLog = { reached: {}, days: [] };
  }, START);

  /* EVT=1 (28 Dec 2026, claude/strongest-overlord-event-plan.md): what the player SPENDS every day, for the event's points (dev/balance/event_points.js reads it) */
  if (process.env.EVT) await P.evaluate(() => { const g = window.__f2p, s = g.state, H = HERO_DEFS, E = window.__E = {}, add = window.__Eadd = (k, n) => { if (n > 0) E[k] = (E[k] || 0) + n; };
    const wrap = (fn, before, after) => { const o = g[fn]; if (!o) throw new Error("no " + fn); g[fn] = function () { const b = before ? before.apply(null, arguments) : 0, r = o.apply(g, arguments); if (r && r.ok !== false) after(b, r, arguments); return r; }; };
    wrap("useSpeedup", null, (b, r, a) => add("sp_" + a[1], (g.SPEEDUP_SEC[a[0]] || 0) / 60));
    wrap("startUpgrade", (k) => { try { return Object.assign({}, g.costFor(k, s.buildings[k].level + 1)); } catch (e) { return {}; } }, (c) => { ["food", "wood", "stone", "gold"].forEach((x) => add("b_" + x, c[x])); });
    wrap("levelUpHero", () => s.idle.valor, (b) => add("valor", b - s.idle.valor));
    wrap("starUpHero", (k) => s.heroes[k].fragments, (b, r, a) => add("sh_" + H[a[0]].rarity, b - s.heroes[a[0]].fragments));
    wrap("levelUpHeroSkill", () => s.idle.conquestBooks, (b) => add("books", b - s.idle.conquestBooks));
    wrap("weaponDraw", () => s.weaponTickets, (b) => add("tickets", b - s.weaponTickets));
    wrap("trainUpgrade", () => s.training.essence, (b) => add("essence", b - s.training.essence));
    wrap("forgeOnce", null, () => add("forge", 1));
    wrap("queueTraining", null, (b, r, a) => add("t" + (a[2] || 1), a[1])); });

  /* ---------- in-page helpers (defined once) ---------- */
  await P.evaluate(() => {
    const g = window.__f2p, s = g.state, W = window.__W, H = HERO_DEFS;
    const FEAT = ["caelum", "roran", "kessa", "halo7", "ironlily", "baelgor", "zarek", "tom"];
    window.__feat = (w) => { LIVEOPS.fhw.hero = FEAT[((w % FEAT.length) + FEAT.length) % FEAT.length]; };
    const fragsNeed = (k) => { try { return g.heroFragsToMax(k); } catch (e) { return 0; } };
    /* grant a reward list; gems / tokens / medals / coins / Arcsteel / VIP XP go to the wallet */
    const grant = window.__grant = (items, src) => { Object.keys(items || {}).forEach((id) => { let q = Math.floor(items[id] || 0); if (q <= 0) return; if (window.__CAS) { const f = window.__casF = window.__casF || {}; f[id] = (f[id] || 0) + q * 0.4; q = Math.floor(f[id]); f[id] -= q; if (q <= 0) return; }
      if (id === "gems") { W.gems += q; W.earned.gems += q; W.gemsBy[src || "?"] = (W.gemsBy[src || "?"] || 0) + q; return; }
      if (id === "event_tokens") { W.tok += q; W.spXp += q; W.earned.tok += q; return; }
      if (id === "arena_medals") { W.medals += q; W.earned.medals += q; return; }
      if (id === "arcsteel") { W.arc += q; W.earned.arc += q; return; }
      if (id === "vipXp") { W.vipXp += q; return; }
      if (id === "tradeVoucher" || id === "coins") { if (id === "coins") { W.coins += q; W.earned.coins += q; } return; }
      if (id === "essence") W.earned.essence += q;
      g.grantCat(id, q); }); };
    /* use bag items: universal fragments, hero / weapon selectors, equipment chests */
    window.__useItems = () => {
      const roster = s.conquestRoster || [];
      const pickHero = (list) => { list = list.filter((k) => fragsNeed(k) > 0); if (!list.length) return null; list.sort((a, b) => ((roster.indexOf(b) >= 0) - (roster.indexOf(a) >= 0)) || ((s.heroes[a].stars | 0) - (s.heroes[b].stars | 0))); return list[0]; };
      [["ufrag_rare", "Rare"], ["ufrag_epic", "Epic"], ["ufrag_legendary", "Legendary"]].forEach(([id, tier]) => { for (let n = 0; n < 200 && g.giCount(id) > 0; n++) { const k = pickHero(g.ufragHeroes ? g.ufragHeroes(tier) : Object.keys(H).filter((x) => H[x].rarity === tier && !H[x].vipOnly && s.heroes[x].owned)); if (!k || !g.useGear(id, Math.min(g.giCount(id), fragsNeed(k)), k).ok) break; } });
      for (let n = 0; n < 50 && g.giCount("chest_hero") > 0; n++) { const k = pickHero(g.giSelectHeroes()); if (!k || !g.useGear("chest_hero", 1, k).ok) break; }
      const RANK = { "Legendary": 4, "Epic": 3, "Super Rare": 2, "Elite": 1 };
      for (let n = 0; n < 50 && g.giCount("chest_weapon") > 0; n++) {
        const ws = WEAPON_DEFS.filter((w) => !w.visualOnly && w.rarity).sort((a, b) => (RANK[b.rarity] - RANK[a.rarity]) || ((((s.weaponFrags || {})[a.id] || 0) > 0) - (((s.weaponFrags || {})[b.id] || 0) > 0)));
        if (!g.useGear("chest_weapon", 1, ws[0].id).ok) break; }
      ["chest_eq_4", "chest_eq_3", "chest_eq_2"].forEach((id) => { for (let n = 0; n < 50 && g.giCount(id) > 0; n++) { const r = g.useGear(id, 1); if (!r.ok) { if (r.reason === "inventory_full") { g.equipBest(); g.dismantleUpTo(2); if (!g.useGear(id, 1).ok) break; } else break; } } });
    };
    /* buy from a weekly-stock shop in the given order: rows = [{ key, price, stock, grant: items, ok: () => bool }] */
    window.__shop = (rows, cur, wk) => { rows.forEach((r) => { if (r.ok && !r.ok()) return; const k = wk + ":" + r.key; W.spent[k] = W.spent[k] || 0;
      while (W.spent[k] < r.stock && W[cur] >= r.price && (!r.ok || r.ok())) { W[cur] -= r.price; W.spent[k]++; grant(r.grant, "shop"); } }); };
    window.__fragsNeed = fragsNeed;
  });

  /* CASUAL=1 (Dec 2026, bot levels): 2 check-ins a day, 15 min of Conquest each, 40% of the free rewards, half the daily tasks - an ESTIMATE of an ordinary player.
     SNAP=dir: the account's saved game after every check-in of day 1 and at the end of days 2-60, for dev/balance/bots_vs_player.js */
  const CASUAL = !!process.env.CASUAL, SNAP = process.env.SNAP, SESSIONS = CASUAL ? [8, 20] : [7.5, 11, 14.5, 18, 21.5], ONLINE_MIN = +(process.env.ONLINE_MIN || (CASUAL ? 15 : 36));
  await P.evaluate((c) => { window.__CAS = c; }, CASUAL); await P.evaluate((g) => { window.__GATHER = g; }, +(process.env.GATHER || 0)); await P.evaluate((g) => { window.__POL = g; }, +(process.env.POL || 0));
  /* DEDI=1 (with EVT=1): a free player who goes all in on the event's Gathering and Troop Days (days 7 / 10 of every 14): marches sent again every 90 min from 7:00 to 23:30, general and
     training speedups kept from day 7 on and all used on training on Troop Day, no resources held back for the Town Hall that day */
  const DEDI = !!process.env.DEDI, evDay = (day) => { const x = (day + 1 - 6) % 14; return DEDI && day >= 5 ? x : -1; };
  const snapTo = async (n) => { if (!SNAP) return; fs.mkdirSync(SNAP, { recursive: true }); fs.writeFileSync(path.join(SNAP, n + ".json"), await P.evaluate(() => window.__simNow(() => JSON.stringify(window.__f2p.state)))); };
  /* the normal check-in: same as f2p_timeline.js, plus troops, Sword, gear, every hero (not only the 5 in Conquest), all skills, all speedups */
  const act = () => window.__simNow(() => {
    const g = window.__f2p, s = g.state, H = HERO_DEFS, W = window.__W;
    try { g.collectBucket && g.collectBucket(); } catch (e) {}
    try { g.reconSync(); (s.recon.missions || []).forEach((m) => { if (g.reconIsReady(m)) g.reconClaim(m.id); }); (s.recon.missions || []).forEach((m) => { if (m.status === "available") g.reconStart(m.id); }); } catch (e) {}
    Object.keys(H).forEach((k) => { if (!s.heroes[k].owned && !H[k].vipOnly && H[k].class !== "governor") g.recruitHero(k); });
    window.__useItems();
    const fighters = Object.keys(s.heroes).filter((k) => s.heroes[k].owned && H[k].class !== "governor");
    fighters.sort((a, b) => (s.heroes[b].level + 10 * (s.heroes[b].stars || 0)) - (s.heroes[a].level + 10 * (s.heroes[a].stars || 0)));
    s.conquestRoster = fighters.slice(0, 5);
    /* Valor: the 5 in Conquest first (lowest first), then everyone (power counts every hero) */
    for (let n = 0; n < 5000; n++) { const lo = s.conquestRoster.filter((k) => s.heroes[k].level < H[k].maxLevel).sort((a, b) => s.heroes[a].level - s.heroes[b].level)[0]; if (!lo || !g.levelUpHero(lo).ok) break; }
    for (let n = 0; n < 5000; n++) { const lo = fighters.filter((k) => s.heroes[k].level < H[k].maxLevel).sort((a, b) => s.heroes[a].level - s.heroes[b].level)[0]; if (!lo || !g.levelUpHero(lo).ok) break; }
    fighters.forEach((k) => { for (let n = 0; n < 30; n++) if (!g.starUpHero(k).ok) break; });
    /* Books: Conquest skills of the 5 first, then every skill (Conquest + Expedition both count for power), cheapest first */
    const skills = (list, groups) => { for (let n = 0; n < 400; n++) { let best = null; list.forEach((k) => groups.forEach((grp) => { const lv = s.heroes[k].skillLevels && s.heroes[k].skillLevels[grp]; if (!lv) return; const nmax = grp === "conquest" && H[k].conquestSkills ? H[k].conquestSkills.length : lv.length;
      for (let i = 0; i < nmax; i++) { if (lv[i] >= 5 || (g.heroSkillLocked && g.heroSkillLocked(k, lv[i]))) continue; const c = g.heroSkillCost(lv[i]); if (!best || c < best.c) best = { k, grp, i, c }; } })); if (!best || !g.levelUpHeroSkill(best.k, best.grp, best.i).ok) break; } };
    skills(s.conquestRoster, ["conquest"]); skills(fighters, ["conquest", "expedition"]);
    if ((s.weaponTickets || 0) > 0) g.weaponDraw(s.weaponTickets);
    WEAPON_DEFS.forEach((w) => { for (let n = 0; n < 60; n++) if (!g.levelUpWeapon(w.id).ok) break; });
    const wl = WEAPON_DEFS.filter((w) => !w.visualOnly && g.weaponLevel(w.id) > 0).sort((a, b) => g.weaponLevel(b.id) - g.weaponLevel(a.id));
    s.equippedWeapons = wl.slice(0, 3).map((w) => w.id);
    for (let n = 0; n < 20000; n++) { const r = g.forgeOnce(); if (!r.ok) { if (r.reason === "inventory_full") { g.equipBest(); g.dismantleUpTo(2); continue; } break; } }
    g.equipBest(); g.dismantleUpTo(2);
    /* Sword of Power: lowest lane first, claim milestones */
    if (s.training) { for (let n = 0; n < 2000; n++) { const t = s.training, k = ["atk", "hp", "def"].sort((a, b) => t[a] - t[b])[0]; if (!g.trainUpgrade(k).ok) break; try { if (g.trainInfo().msReady) g.trainClaimMilestone(); } catch (e) {} } }
    /* Overlord Gear (Town Hall 22+): the cheapest next step */
    if (s.buildings.townhall.level >= 22) { if (!s.govGear) s.govGear = {}; for (let n = 0; n < 500; n++) { const pc = Object.keys(GOV_GEAR_PIECES).map((k) => ({ k, st: typeof s.govGear[k] === "number" ? s.govGear[k] : -1 })).filter((x) => x.st + 1 < GOV_GEAR_COST.length).sort((a, b) => a.st - b.st)[0];
      if (!pc) break; const c = GOV_GEAR_COST[pc.st + 1]; if (W.arc < c) break; W.arc -= c; if (window.__Eadd) window.__Eadd("arc", c); s.govGear[pc.k] = pc.st + 1; } }
    const trainTroops = () => {
    const few = window.__GATHER && Object.keys(s.troops).reduce((a, k) => a + (s.troops[k] || 0), 0) < 3 * g.marchCapacity(s.conquestRoster); /* gathering: three full marches come before the Town Hall */
    /* troops: every training building busy at its best tier, with resources beyond the next Town Hall level */
    const th = s.buildings.townhall.level, thc = few || window.__ED === 4 ? {} : th >= BUILDING_DEFS.townhall.maxLevel ? {} : (() => { try { return g.costFor("townhall", th + 1) || {}; } catch (e) { return {}; } })(); /* maxed Town Hall: no reserve */
    ["barracks", "archery", "stable"].forEach((bk) => { const bd = s.buildings[bk]; if (!bd || bd.level < 1 || (bd.queue && bd.queue.length)) return;
      const tier = g.maxTrainableTier(bk); if (tier < 1) return; const type = BUILDING_DEFS[bk].trains, key = tier > 1 ? type + "_t" + tier : type, unit = g.troopCost(key, 1) || {};
      let n = g.trainCap(bk); Object.keys(unit).forEach((r) => { if (unit[r] > 0) n = Math.min(n, Math.floor(Math.max(0, (s.resources[r] || 0) - (thc[r] || 0)) / unit[r])); });
      if (n >= 1) g.queueTraining(bk, n, tier); });
    };
    if (window.__GATHER) trainTroops();
    /* buildings (one build queue): Town Hall first. While saving for it, only cheap catch-up upgrades of the others (lowest level first, at most 15% of
       the next Town Hall's cost) - a max-effort player saves for the Town Hall (it gates troop tiers and Overlord Gear at 22) */
    const BLD = ["academy", "farm", "sawmill", "barracks", "archery", "stable", "quarry", "goldmine", "warehouse", "wall", "infirmary", "commandcenter"];
    const sumC = (c) => Object.keys(c || {}).reduce((a, r) => a + (c[r] || 0), 0);
    /* POL=1: one build queue - the Academy stays within 4 levels of the Town Hall, the training camps within 6 (else a rich player only ever builds the Town Hall) */
    if (window.__POL && !Object.keys(s.buildings).some((k) => s.buildings[k].upgrading)) { const T = s.buildings.townhall.level; for (const [k, gap] of [["academy", 4], ["barracks", 6], ["archery", 6], ["stable", 6], ["commandcenter", 6]]) if (s.buildings[k] && s.buildings[k].level < T - gap && g.startUpgrade(k).ok) break; }
    if (window.__ED !== 4 && !g.startUpgrade("townhall").ok && !Object.keys(s.buildings).some((k) => s.buildings[k].upgrading)) {
      const thl = s.buildings.townhall.level, thSum = thl < BUILDING_DEFS.townhall.maxLevel ? sumC(g.costFor("townhall", thl + 1)) : Infinity;
      const c = BLD.filter((k) => s.buildings[k] && s.buildings[k].level < BUILDING_DEFS[k].maxLevel).sort((a, b) => s.buildings[a].level - s.buildings[b].level);
      for (const k of c) { if (sumC(g.costFor(k, s.buildings[k].level + 1)) > 0.15 * thSum) continue; if (g.startUpgrade(k).ok) break; }
    }
    if (!s.researchQueue) {
      const fk = Object.keys(FORTRESS1_TREE).map((k) => ({ k, lv: ((s.fortressTech || {})[k] || 0) + 1 })).filter((x) => x.lv <= FORTRESS1_TREE[x.k].maxLevel).sort((a, b) => fortressNodeCost(a.k, a.lv) - fortressNodeCost(b.k, b.lv));
      let ok = false; for (const x of fk) { if (g.researchFortress(x.k).ok) { ok = true; break; } }
      if (!ok) { const tk = Object.keys(TECH_DEFS).map((k) => ({ k, lv: ((s.tech || {})[k] || 0) + 1 })).filter((x) => x.lv <= TECH_DEFS[x.k].maxLevel).sort((a, b) => g.techCostFor(a.k, a.lv) - g.techCostFor(b.k, b.lv)); for (const x of tk) { if (g.researchTech(x.k).ok) break; } }
    }
    trainTroops();
    /* speedups: research ones on research, construction on buildings, training on troops; general ones on research while Research Points wait, else buildings */
    const sp = s.speedups || {}, fam = (k) => k.split("_")[0];
    const rpWaiting = () => { if (!s.researchQueue) return false; const fk = Object.keys(FORTRESS1_TREE).map((k) => ({ k, lv: ((s.fortressTech || {})[k] || 0) + 1 })).filter((x) => x.lv <= FORTRESS1_TREE[x.k].maxLevel).map((x) => fortressNodeCost(x.k, x.lv)).sort((a, b) => a - b)[0]; return fk != null && s.researchPoints >= fk; };
    Object.keys(sp).sort((a, b) => (g.SPEEDUP_SEC[b] || 0) - (g.SPEEDUP_SEC[a] || 0)).forEach((k) => { const f = fam(k); if (window.__ED >= 1 && window.__ED <= 4 && (f === "general" || f === "training")) return;
      for (let n = 0; n < 500 && (sp[k] || 0) > 0; n++) { let r = { ok: false };
        if ((f === "research" || (f === "general" && rpWaiting())) && s.researchQueue) r = g.useSpeedup(k, "research");
        if (!r.ok && (f === "construction" || f === "general")) { const bk = Object.keys(s.buildings).filter((x) => s.buildings[x].upgrading).sort((a, b) => (a === "townhall" ? -1 : b === "townhall" ? 1 : 0))[0]; if (bk) r = g.useSpeedup(k, "build", bk); }
        if (!r.ok && f === "training") { const bk = ["barracks", "archery", "stable"].filter((x) => s.buildings[x].queue && s.buildings[x].queue.length)[0]; if (bk) r = g.useSpeedup(k, "train", bk); }
        if (!r.ok) break; } });
    if (window.__ED === 4) for (let n = 0; n < 4000; n++) { const bk = ["barracks", "archery", "stable"].filter((x) => s.buildings[x].queue && s.buildings[x].queue.length)[0]; if (!bk) { trainTroops(); if (!["barracks", "archery", "stable"].some((x) => s.buildings[x].queue && s.buildings[x].queue.length)) break; continue; }
      const k = Object.keys(sp).filter((x) => (sp[x] || 0) > 0 && (fam(x) === "general" || fam(x) === "training")).sort((a, b) => (g.SPEEDUP_SEC[a] || 0) - (g.SPEEDUP_SEC[b] || 0))[0]; if (!k || !g.useSpeedup(k, "train", bk).ok) break; g.tick(); trainTroops(); }
  });

  /* ---------- once a day: every free reward source ---------- */
  const dailyRewards = (info) => window.__simNow(() => {
    const g = window.__f2p, s = g.state, W = window.__W, L = LIVEOPS, grant = window.__grant, { d, U, wd, w, trade, power } = info;
    const lvl = (s.idle.chapter - 1) * 20 + s.idle.levelNum;
    window.__feat(w);
    /* daily tasks: all 12 + all 5 chests (the engine pays Valor / tickets / speedups / shards / books / Universal Epic; gems + tokens here) */
    try { const D = g.dailySync(); g.dailyList().forEach((t, i) => { if (!window.__CAS || i % 2 === 0) D.p[t.id] = t.need; }); g.dailyList().forEach((t) => { if (g.dailyClaimTask(t.id).ok) grant({ gems: 40 }, "daily tasks"); }); [0, 1, 2, 3, 4].forEach((i) => { const r = g.dailyClaimChest(i); if (r.ok && i === 4) grant({ gems: 500 }, "daily tasks"); }); } catch (e) { W.err = "daily " + e.message; }
    grant({ event_tokens: (L.dailyTok || []).reduce((a, x) => a + x, 0) }, "daily");
    /* gem tasks (monsters 20, camps 20, Arena wins 10, rallies 10, login) */
    const GA = { monster: { g: 20, n: 20 }, camp: { g: 10, n: 20 }, arena: { g: 30, n: 10 }, rally: { g: 50, n: 10 }, login: { g: 300, n: 1 } };
    Object.keys(GA).forEach((k) => grant({ gems: GA[k].g * GA[k].n }, "gem tasks"));
    /* Fortress Defense: 3 runs a day, all 12 waves cleared (per wave: 500 x wave x (1 + 0.4 x (Town Hall - 1)) food + wood, 40% stone, 15% gold) */
    if (!window.__NO_TD) { const b = 3 * 500 * 78 * (1 + 0.4 * (s.buildings.townhall.level - 1)); g.grantResources({ food: Math.round(b), wood: Math.round(b), stone: Math.round(b * 0.4), gold: Math.round(b * 0.15) }); }
    /* Conquest level gems (50 a new level) */
    if (lvl > W.lastLvl) { grant({ gems: 50 * (lvl - W.lastLvl) }, "conquest levels"); W.lastLvl = lvl; }
    /* Arena: 10 wins = all 4 milestones; bottom bracket daily rank */
    L.arena.ms.forEach((m) => grant(m.items, "arena")); grant(L.arena.rankD[L.arena.rankD.length - 1].items, "arena");
    if (wd === 1 && d > 0) grant(Object.assign({ item_ufrag_legendary: 3 }, L.arena.rankW[L.arena.rankW.length - 1].items), "arena");
    /* VIP: login streak XP + the VIP chest of the new level */
    W.vipSt++; W.vipXp += C_VIP.CLAIM[Math.min(W.vipSt, C_VIP.CLAIM.length) - 1]; const vipL = (() => { let l = 1; for (let i = 2; i <= C_VIP.MAX; i++) if (W.vipXp >= C_VIP.XP[i]) l = i; return l; })(); W.vipL = vipL;
    grant(C_VIP_CHEST[vipL] || {}, "vip");
    /* alliance: donations (~105 a day, 30 coins each) */
    grant({ coins: 3150 }, "alliance");
    /* Alliance Siege 3 a week (Mon / Wed / Fri): alliance tier 25M + bottom rank */
    if (wd === 1 || wd === 3 || wd === 5) { grant(L.sg.alliance[2].items, "siege"); grant(L.sg.rank[L.sg.rank.length - 1].items, "siege"); }
    /* trade ships (4 a day; raids taken and made assumed to even out) */
    (trade || []).forEach((c) => grant(c, "trade"));
    /* Featured Hero Week (all 5 milestones; paid on Sunday) */
    if (wd === 0) L.fhw.ms.forEach((m) => grant(m.items, "featured week"));
    /* Boss Rush (Tue-Thu, paid Thursday): milestones up to the level this power reaches + bottom rank */
    if (wd === 4) { const top = power > 8e6 ? 50 : power > 3e6 ? 35 : power > 1e6 ? 20 : 10; L.br.ms.filter((m) => m.at <= top).forEach((m) => grant(m.items, "boss rush")); grant(L.br.rank[L.br.rank.length - 1].items, "boss rush"); }
    /* Forge Frenzy (every 2nd weekend) + Conquest Sprint (the other weeks), paid Sunday */
    if (wd === 0 && w % 2 === L.ff.parity && L.ff.on) L.ff.ms.forEach((m) => grant(m.items, "forge frenzy"));
    if (wd === 0 && w % 2 === L.cs.parity && L.cs.on) { L.cs.tasks.forEach((t) => grant(t.items, "conquest sprint")); grant(L.cs.fin, "conquest sprint"); }
    /* New Player Path (account days 1-14) */
    if (d < L.np.days) { L.np.tasks.filter((t) => t.day === d + 1).forEach((t) => grant(t.items, "new player")); (L.np.chests || []).filter((c) => c.day === d + 1).forEach((c) => grant(c.items, "new player")); }
    /* festivals: every milestone, paid on the last day */
    (L.fs.list || []).forEach((f) => { if (U === f.end - 1) f.ms.forEach((m) => grant(m.items, "festival")); });
    /* DRAWS=n (29 Dec 2026, Hero Draw plan, not in the game): n draws a day at the Lord Rush based odds (dev/balance/hero_draw_sim.py run2; items not counted) */
    for (let i = 0; i < (window.__DRAWS || 0); i++) { const ST = W.hd = W.hd || { x: 12345, e: 0 }, rnd = () => { ST.x = (ST.x * 1103515245 + 12345) % 2147483648; return ST.x / 2147483648; }, EP = ["gareth", "lyra", "sera", "bram", "juno", "vesper", "aurek", "seraphine"], RA = ["pip", "torvald"]; let r = rnd() * 100, t, wh = r < 2; ST.e++;
      t = r < 0.5 ? "L" : r < 1.5 ? "E" : r < 2 ? "R" : r < 17 ? "L" : r < 37 ? "E" : r < 66 ? "R" : "I"; if (ST.e >= 10 && (t === "R" || t === "I")) { t = "E"; wh = false; } if (t === "L" || t === "E") ST.e = 0; if (t === "I") continue;
      const L2 = t === "E" ? EP : RA, k = t === "L" ? "roran" : L2[Math.floor(rnd() * L2.length)]; grant({ ["shards_" + k]: wh ? 10 : t === "L" ? 1 : 2 }, "hero draw"); }
    /* Weekly Chest (7 days of daily tasks): 10 shards of one of 4 heroes */
    if (wd === 0 && d >= 6) { const k = L.wk.heroes.filter((x) => window.__fragsNeed(x) > 0).sort((a, b) => (s.heroes[a].stars | 0) - (s.heroes[b].stars | 0))[0]; if (k) grant({ ["shards_" + k]: L.wk.shards }, "weekly chest"); }
    /* Season Pass free track (XP = event tokens earned this season) */
    const si = Math.floor((U - L.sp.start) / L.sp.days); if (si !== W.spSeason) { W.spSeason = si; W.spXp = 0; W.spGot = 0; }
    const spl = Math.min(L.sp.levels.length, Math.floor(W.spXp / L.sp.xp)); for (; W.spGot < spl; W.spGot++) grant(L.sp.levels[W.spGot].free, "season pass");
    /* Hero Collection (once per hero at 0 / 3 / 5 stars + owned counts) */
    const hk = Object.keys(HERO_DEFS).filter((k) => !HERO_DEFS[k].vipOnly && HERO_DEFS[k].class !== "governor"), owned = hk.filter((k) => s.heroes[k].owned);
    owned.forEach((k) => { const st = Math.floor(Math.min(25, s.heroes[k].stars | 0) / 5); L.hc.steps.forEach((x, i) => { const id = k + i; if (st >= x.stars && !W.hc[id]) { W.hc[id] = 1; grant(x.items, "hero collection"); } }); });
    L.hc.counts.forEach((x) => { if (owned.length >= x.n && !W.hcN[x.n]) { W.hcN[x.n] = 1; grant(x.items, "hero collection"); } });

    /* ---- spending (weekly stock, best power per currency first) ---- */
    const need = (tier) => Object.keys(HERO_DEFS).some((k) => HERO_DEFS[k].rarity === tier && !HERO_DEFS[k].vipOnly && s.heroes[k].owned && window.__fragsNeed(k) > 0);
    const needK = (k) => () => s.heroes[k] && window.__fragsNeed(k) > 0, anyNeed = () => need("Legendary") || need("Epic") || need("Rare");
    const featNeed = () => window.__fragsNeed(LIVEOPS.fhw.hero) > 0, th = s.buildings.townhall.level;
    const vs = (id) => { const r = C_VIP_STORE.find((x) => x.id === id); return { key: "v" + id, price: r.price, stock: r.g.reduce((a, x) => a + (vipL >= x[0] ? x[1] : 0), 0), grant: { [r.item]: r.qty } }; };
    const hs = (id, ok) => { const r = L.hs.items.find((x) => x.id === id); return { key: "h" + id, price: r.price, stock: r.stock, grant: { [r.item]: r.qty }, ok }; };
    window.__shop([vs("valor"), vs("essh"), Object.assign(vs("ufr"), { ok: () => need("Rare") }), Object.assign(hs("uepic"), { ok: () => need("Epic") }), Object.assign(vs("ufe"), { ok: () => need("Epic") }),
      hs("hchest", anyNeed), vs("books"), hs("feat", featNeed), hs("ulegend", () => need("Legendary")), Object.assign(vs("ufl"), { ok: () => need("Legendary") }), vs("ess"), vs("hchest"),
      hs("kessa", needK("kessa")), hs("roran", needK("roran")), hs("halo7", needK("halo7")), hs("pip", needK("pip")), hs("ironlily", needK("ironlily")), Object.assign(vs("arc"), { ok: () => th >= 20 }), vs("eq2"), vs("eq3"), hs("tix"), vs("tix")], "gems", w);
    if (W.gems > 30000 && vipL < C_VIP.MAX) { W.gems -= 20000; W.vipXp += 10000; W.spent.vipXp = (W.spent.vipXp || 0) + 20000; }
    const as = (id, ok) => { const r = L.arena.shop.items.find((x) => x.id === id); return { key: "a" + id, price: r.price, stock: r.limit, grant: { [r.item]: r.qty }, ok }; };
    window.__shop([as("kessa", needK("kessa")), as("roran", needK("roran")), as("wsel"), as("eq2"), as("tix"), as("su1h")], "medals", w);
    const es = (id, ok) => { const r = L.shop.items.find((x) => x.id === id); return { key: "e" + id, price: r.price, stock: r.limit, grant: { [r.item]: r.qty }, ok }; };
    window.__shop([es("ulegend", () => need("Legendary")), es("feat", featNeed), es("halo7", needK("halo7")), es("roran", needK("roran")), es("books"), es("wsel"), es("eq3"), es("tix"), es("su1h")], "tok", w);
    const al = (id, ok) => { const r = C_ALLY_STORE.w.find((x) => x.id === id); return { key: "c" + id, price: r.price, stock: r.stock, grant: { [r.item]: r.qty }, ok }; };
    window.__shop([al("ess"), al("arc"), al("ufe", () => need("Epic")), al("ufl", () => need("Legendary")), al("r1h"), al("c1h")], "coins", w);
    window.__useItems();
  });

  /* GATHER=1 (28 Dec 2026, claude/kingshot-gathering.md): World-map gathering at the game's own numbers (v2108; the 28 Dec runs in results/gathering_*.log used 885K / 442K an hour and assumed research). 3 marches, sent when a check-in starts (back before it
     ends) and again when it ends (back at the next one). A march takes what its troops carry (Whiteout Survival's load per tier), from the best node open on
     that server day; speed = GATHER_FOOD_HR x GSPEED x (own gathering research + the
     bonuses the game has). Stone 1/5, gold 1/20 of the food amount. Each march goes to the resource the next Town Hall level is shortest of. GTECH=0: no research */
  const GATHER = +(process.env.GATHER || 0), GSPEED = +(process.env.GSPEED || 1), GTECH = +(process.env.GTECH || 1), GAMT = +(process.env.GAMT || 1);
  await P.evaluate(([GSPEED, GTECH, GAMT]) => { const NODE = RES_NODE_FOOD, LOAD = TROOP_LOAD, RATIO = GATHER_RATIO; /* v2108: the game's own numbers */
    window.__gather = (hours, day) => window.__simNow(() => { const g = window.__f2p, s = g.state, H = HERO_DEFS, W = window.__W; if (!s.homeTileId && !1) {} const G = W.gather = W.gather || { food: 0, wood: 0, stone: 0, gold: 0, full: 0, trips: 0 };
      
      const cap = Math.min(RES_NODE_MAX, day >= 50 ? 10 : day >= 35 ? 9 : day >= 12 ? 7 : 4), hk = Object.keys(s.heroes).filter((k) => s.heroes[k].owned && H[k].class !== "governor").sort((a, b) => s.heroes[b].level - s.heroes[a].level);
      /* best troops first */ const tr = Object.keys(s.troops).filter((k) => s.troops[k] > 0 && TROOP_DEFS[k]).map((k) => ({ n: Math.floor(s.troops[k]), t: TROOP_DEFS[k].tier || 1 })).sort((a, b) => b.t - a.t);
      const th = s.buildings.townhall.level, need = th < 30 ? g.costFor("townhall", th + 1) : g.troopCost("infantry_t10", 1), got = {};
      for (let m = 0; m < 3; m++) { let room = g.marchCapacity(hk.slice(m * 5, m * 5 + 5)), load = 0; tr.forEach((x) => { const n = Math.min(room, x.n); x.n -= n; room -= n; load += n * LOAD[x.t - 1]; }); if (load < 1000) continue;
        const res = Object.keys(RATIO).filter((k) => need[k] > 0).sort((a, b) => ((s.resources[a] + (got[a] || 0)) / need[a]) - ((s.resources[b] + (got[b] || 0)) / need[b]))[0] || (m % 2 ? "wood" : "food");
        const q = Math.min(load, NODE[cap - 1], Math.max(0, hours - 0.17) * GATHER_FOOD_HR * GSPEED * (GTECH ? g.gatherResMult(res) : g.gatherBonusMult())) * GAMT * RATIO[res]; got[res] = (got[res] || 0) + q; G[res] += q; G.trips++; if (load >= NODE[cap - 1]) G.full++; }
      return got; }); window.__gGive = (o) => window.__simNow(() => { const s = window.__f2p.state; Object.keys(o || {}).forEach((k) => { if (window.__Eadd) window.__Eadd("g_" + k, o[k]); s.resources[k] += o[k]; }); }); }, [GSPEED, GTECH, GAMT]);
  let away = null;

  /* constants the page needs from core.js */
  await P.evaluate((k) => { window.C_VIP = k.VIP; window.C_VIP_CHEST = k.VIP_CHEST; window.C_VIP_STORE = k.VIP_STORE; window.C_ALLY_STORE = k.ALLY_STORE; window.DAILY_TASKS_IDS = []; },
    { VIP: C.VIP, VIP_CHEST: C.VIP_CHEST, VIP_STORE: C.VIP_STORE, ALLY_STORE: C.ALLY_STORE });

  let seed = 12345; const rng = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
  const t0 = Date.now(), reached = {};
  for (let day = 0; day < DAYS; day++) {
    const U = U0 + day, wd = (U + 4) % 7, w = Math.floor((U + 3) / 7);
    if (day === 0 && process.env.DRAWS) await P.evaluate((n) => { window.__DRAWS = n; }, +process.env.DRAWS);
    const SS = evDay(day) === 1 ? [7, 8.5, 10, 11.5, 13, 14.5, 16, 17.5, 19, 20.5, 22, 23.4] : SESSIONS, ON = SS === SESSIONS ? ONLINE_MIN : Math.max(5, Math.round(ONLINE_MIN * SESSIONS.length / SS.length));
    if (DEDI) await P.evaluate((x) => { window.__ED = x; }, evDay(day));
    for (let si = 0; si < SS.length; si++) {
      const hr = SS[si];
      await P.evaluate(([day, hr]) => window.__simNow(() => { const C = window.__f2pClock, g = window.__f2p, target = C.start + (day * 24 + hr) * 3600000; if (target > C.get()) { C.add(target - C.get()); g.tick(); } }), [day, hr]);
      if (si === 0) {
        const th = await P.evaluate(() => window.__f2p.state.buildings.townhall.level), power = await P.evaluate(() => window.__f2p.governorPower());
        const trade = []; for (let i = 0; i < C.TRADE.SHIPS_DAY; i++) { const sh = { c: C.tradeRollCargo(C.tradePickRarity(0, rng), th, rng) }, it = {}; sh.c.forEach((x) => { it[x.i] = (it[x.i] || 0) + x.n; }); trade.push(it); }
        await P.evaluate(dailyRewards, { d: day, U, wd, w, trade, power });
      }
      if (GATHER) { await P.evaluate((o) => window.__gGive(o), away); away = await P.evaluate(([h, d]) => window.__gather(h, d), [ON / 60, day]); }
      await P.evaluate(act);
      await P.evaluate((mins) => window.__simNow(() => { const g = window.__f2p, s = g.state, C = window.__f2pClock, L = window.__f2pLog;
        for (let i = 0; i < mins * 6; i++) { C.add(10000); g.tick(); const gl = (s.idle.chapter - 1) * 20 + s.idle.levelNum; if (!L.reached[gl]) L.reached[gl] = (C.get() - C.start) / 86400000; } }), ON);
      if (GATHER) { await P.evaluate((o) => window.__gGive(o), away); const nx = si + 1 < SS.length ? SS[si + 1] : 24 + SESSIONS[0]; away = await P.evaluate(([h, d]) => window.__gather(h, d), [nx - hr - ON / 60, day]); }
      await P.evaluate(act); if (day === 0) await snapTo("d1_" + si);
    }
    if ([1, 2, 3, 5, 7, 10, 14, 20, 25, 30, 40, 50, 60].indexOf(day + 1) >= 0) await snapTo("d" + String(day + 1).padStart(2, "0"));
    const snap = await P.evaluate((day) => window.__simNow(() => {
      const g = window.__f2p, s = g.state, W = window.__W, pb = g.powerBreakdown(), pw = g.governorPower(), r = s.conquestRoster, H = HERO_DEFS, M = (x) => Math.round((x || 0) / 1e4) / 100;
      const hk = Object.keys(s.heroes).filter((k) => s.heroes[k].owned && H[k].class !== "governor");
      const troops = Object.keys(s.troops || {}).reduce((a, k) => a + (s.troops[k] || 0), 0);
      return { day: day + 1, books: s.idle.conquestBooks | 0, hs: Object.fromEntries(hk.map((k) => [k, [s.heroes[k].level, s.heroes[k].stars | 0, s.heroes[k].fragments | 0]])), power: M(pw), b: { bld: M(pb.buildings), res: M(pb.research), fort: M(pb.fortress), hero: M(pb.heroes), troop: M(pb.troops), wpn: M(pb.weapons), eq: M(pb.equipment), sword: M(pb.sword), gear: M(pb.gear) },
        level: (s.idle.chapter - 1) * 20 + s.idle.levelNum, th: s.buildings.townhall.level, heroes: hk.length, hLv: Math.round(hk.reduce((a, k) => a + s.heroes[k].level, 0) / hk.length), hStars: Math.round(hk.reduce((a, k) => a + (s.heroes[k].stars | 0), 0) / hk.length * 10) / 10,
        fort: Object.keys(s.fortressTech || {}).filter((k) => k[0] !== "_").reduce((a, k) => a + s.fortressTech[k], 0), sword: s.training ? s.training.atk + s.training.hp + s.training.def : 0, troops,
        gear: s.govGear ? Object.values(s.govGear).join("/") : "", food: M(s.resources.food), wood: M(s.resources.wood), stone: M(s.resources.stone), gold: M(s.resources.gold), res2: Object.keys(s.tech || {}).reduce((a, k) => a + (s.tech[k] || 0), 0), busy: [Object.keys(s.buildings).some((k) => s.buildings[k].upgrading) ? 1 : 0, s.researchQueue ? 1 : 0, ["barracks", "archery", "stable"].filter((k) => s.buildings[k] && s.buildings[k].queue && s.buildings[k].queue.length).length], gath: W.gather ? { f: M(W.gather.food), w: M(W.gather.wood), s: M(W.gather.stone), g: M(W.gather.gold) } : null, blds: Object.keys(s.buildings).map((k) => s.buildings[k].level).join(","), vip: W.vipL, gems: W.gems, arc: W.arc, rp: Math.round(s.researchPoints), valor: Math.round(s.idle.valor), ess: s.training ? s.training.essence : 0, err: W.err };
    }), day);
    if (process.env.EVT) snap.evt = await P.evaluate(() => { const o = {}; Object.keys(window.__E).forEach((k) => { o[k] = Math.round(window.__E[k]); delete window.__E[k]; }); return o; });
    MILESTONES.forEach((m) => { if (reached[m] == null && snap.power * 1e6 >= m) reached[m] = day + 1; });
    console.log(JSON.stringify(snap) + "  (" + Math.round((Date.now() - t0) / 1000) + "s)");
    if (!process.env.FULL && MILESTONES.every((m) => reached[m] != null)) break;
  }
  const W = await P.evaluate(() => window.__W);
  console.log("\nDay each power milestone was reached:");
  MILESTONES.forEach((m) => console.log("  " + (m / 1e6 + "M").padEnd(6) + (reached[m] != null ? "day " + reached[m] + " (week " + Math.ceil(reached[m] / 7) + ", month " + (reached[m] / 30.4).toFixed(1) + ")" : "not reached in " + DAYS + " days")));
  console.log("Gems earned by source: " + JSON.stringify(W.gemsBy));
  console.log("Earned: " + JSON.stringify(W.earned));
  fs.mkdirSync(path.join(__dirname, "results"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "results", (process.env.OUT || "f2p_power") + ".json"), JSON.stringify({ when: new Date().toISOString(), days: DAYS, reached, wallet: W }, null, 1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
