// Unit tests for functions/core.js. Run: node functions/test/core.test.js   (no dependencies)
"use strict";
const assert = require("assert");
const fs = require("fs"), path = require("path");
const C = require("../core");
let n = 0; function t(name, fn) { fn(); n++; console.log("ok -", name); }

// The server's copy of the base-HP maths must match the game's exactly.
t("baseHpAt matches the game", () => {
  const html = fs.readFileSync(path.join(__dirname, "../../test/index.html"), "utf8");
  const consts = html.match(/var BASE_HP_MAX = [^;]+;/)[0];
  const fn = html.match(/function baseHpAt\(rec, t\) \{[\s\S]*?\n\}/)[0];
  const gameHp = new Function(consts + fn + "; return baseHpAt;")();
  const now = 1.8e12;
  for (let i = 0; i < 2000; i++) {
    const rec = Math.random() < 0.1 ? null : { hp: Math.random() * 10000, hpT: now - Math.random() * 4e7, burnLeft: Math.random() < 0.5 ? 0 : Math.random() * 3000 };
    const a = gameHp(rec, now), b = C.baseHpAt(rec, now);
    assert.ok(Math.abs(a.hp - b.hp) < 1e-9 && a.burning === b.burning && Math.abs(a.burnLeft - b.burnLeft) < 1e-9, JSON.stringify({ rec, a, b }));
  }
  ["BASE_HP_MAX = 10000", "BASE_HIT_HP = 1000", "BASE_BURN_MAX = 3000", "BASE_EXTINGUISH_GEMS = 100", "BASE_REPAIR_GEMS = 225", "BASE_REPAIR_HP = 2000"].forEach((s) => assert.ok(html.includes(s), "game constant changed: " + s));
  assert.ok(html.includes("var LEVEL_CLEAR_GEMS = 50") && html.includes("IDLE_LEVELS_PER_CHAPTER = 20"), "level constants changed");
  assert.ok(html.includes("function idleHordeSize() { return Math.min(10, 5 + Math.floor((idleCurveLvl() - 1) / 25)); }") && html.includes("var CURVE_ANCHOR = 100,"), "horde size formula changed");
  assert.ok(html.includes("function idleHordeCount() { return Math.min(8, 4 + Math.floor((idleCurveLvl() - 1) / 30)); }"), "horde count formula changed");
});

t("level floor matches measurements", () => {
  assert.ok(Math.abs(C.levelFloorSec(1) - 4.25) < 0.1);
  assert.ok(Math.abs(C.levelFloorSec(41) - 6.0) < 0.1);
  assert.ok(Math.abs(C.levelFloorSec(100) - 10.2) < 0.1); assert.ok(Math.abs(C.levelFloorSec(181) - 10.2) < 0.1, "v1092: hordes frozen after 5-20");
  assert.strictEqual(C.globalLevel(1, 1), 1); assert.strictEqual(C.globalLevel(10, 1), 181);
});

t("level claims: order, once each, speed", () => {
  let w = null, now = 1e12;
  let r = C.decideLevelClaim(w, 1, now); assert.strictEqual(r.gems, 50); w = r.wallet;
  assert.ok(C.decideLevelClaim(w, 1, now + 1).dup, "same level twice is a no-op");
  assert.throws(() => C.decideLevelClaim(w, 3, now + 60000), /out_of_order/);
  assert.throws(() => C.decideLevelClaim(w, 2, now + 1000), /too_fast/);
  r = C.decideLevelClaim(w, 2, now + 4000); assert.strictEqual(r.gems, 100); w = r.wallet;
  // a cheater claiming nonstop can't beat the floor: simulate 24h of claims as fast as allowed
  let t0 = now + 4000, g = 2, gems = w.gems;
  while (t0 < now + 86400000) { try { const x = C.decideLevelClaim(w, g + 1, t0); w = x.wallet; g++; gems = x.gems; } catch (e) { t0 += e.extra.retryAfterMs || 1000; } }
  console.log("   max gems a cheater could farm in 24h:", gems, "(levels:", g + ")");
  assert.ok(gems < 1e6);
});

t("gem spends", () => {
  const now = 1e12, burning = { hp: 9000, hpT: now - 1000, burnLeft: 3000 };
  const e = C.decideExtinguish(burning, now); assert.strictEqual(e.cost, 100); assert.strictEqual(e.cityPatch.burnLeft, 0);
  assert.strictEqual(C.decideExtinguish(burning, now, { free: true }).cost, 0);
  assert.throws(() => C.decideExtinguish({ hp: 9000, hpT: now, burnLeft: 0 }, now), /not_burning/);
  assert.throws(() => C.needGems({ gems: 99 }, 100), /not_enough_gems/);
  assert.strictEqual(C.needGems({ gems: 300 }, 225), 75);
  const rp = C.decideRepair({ hp: 5000, hpT: now, burnLeft: 0 }, now); assert.strictEqual(rp.cityPatch.hp, 7000);
  assert.throws(() => C.decideRepair({ hp: 10000, hpT: now, burnLeft: 0 }, now), /full_hp/);
});

t("hits", () => {
  const now = 1e12;
  let h = C.decideHit(null === 1 ? null : { hp: 10000, hpT: now, burnLeft: 0 }, now); assert.strictEqual(h.after, 9000); assert.strictEqual(h.cityPatch.burnLeft, 3000);
  h = C.decideHit({ hp: 9000, hpT: now - 3000, burnLeft: 3000 }, now); assert.strictEqual(h.cityPatch.burnLeft, 2999, "no fire reset while burning");
  h = C.decideHit({ hp: 500, hpT: now, burnLeft: 0 }, now); assert.ok(h.zeroed && h.cityPatch.raidedAt === now);
  assert.throws(() => C.checkHitCooldown(now - 1000, now), /hit_cooldown/); C.checkHitCooldown(now - 31000, now);
});

t("paths", () => {
  assert.strictEqual(C.envRoot("test"), "envs/test/"); assert.strictEqual(C.envRoot("live"), "");
  assert.throws(() => C.envRoot("../x"), /bad env/);
  assert.strictEqual(C.cityDocId("12,34"), "12_34"); assert.throws(() => C.cityDocId("1/2"), /bad tile/);
});
const fs2163 = require("fs");
t("ledger + purchases", () => {
  const e = C.ledgerEntry("gems", -100, 50, "extinguish", "12,34", null, 5); assert.deepStrictEqual(e, { item: "gems", delta: -100, balance: 50, reason: "extinguish", at: 5, ref: "12,34" });
  assert.throws(() => C.ledgerEntry("dragons", 1, 1, "x", null, null, 1), /unknown item/);
  assert.strictEqual(C.purchaseId("stripe", "pi_3Nabc.def"), "stripe_pi_3Nabc-def");
  assert.throws(() => C.purchaseId("Stripe!", "x"), /bad provider/);
  const pack = { name: "Pouch", price: 4.99, currency: "NZD", items: { gems: 2500 } };
  const r = C.decidePurchase(null, pack, "pouch", { gems: 10 }, "u1", 9); assert.strictEqual(r.gems, 2510); assert.strictEqual(r.record.status, "delivered");
  assert.ok(C.decidePurchase(r.record, pack, "pouch", { gems: 2510 }, "u1", 10).dup, "same receipt twice is not delivered twice");
  assert.throws(() => C.decidePurchase(null, null, "nope", {}, "u1", 1), /unknown pack/);
});
t("v2163 gem packs: 2X the first time, once per size", () => {
  const PK = require("../packs.json"), html = fs2163.readFileSync(path.join(__dirname, "../../test/index.html"), "utf8"), list = JSON.parse(/var KSS_GEMS = (\[\[.*?\]\]);/.exec(html)[1]);
  assert.deepStrictEqual(Object.keys(PK).filter((k) => /^gems_/.test(k)).map((k) => [k, PK[k].items.gems, PK[k].tier]), list, "game and server sell the same packs");
  const usd = [0.99, 4.99, 9.99, 19.99, 49.99, 99.99], nzd = [1.69, 8.99, 16.99, 34.99, 89.99, 169.99], T = C.normalizeShop({}, null).tiers; list.forEach((g, i) => { assert.strictEqual(T[g[2]].USD, usd[i]); assert.strictEqual(T[g[2]].NZD, nzd[i]); });
  const T0 = new Function("return " + /var KSS_TIER0 = (\{.*?\} \});/.exec(html)[1])(); list.forEach((g) => assert.strictEqual(T0[g[2]].NZD, T[g[2]].NZD));
  assert.strictEqual(C.normalizeShop({ tiers: { 4: { USD: 4.99, NZD: 8.49, MXN: 99, EUR: 4.99, TRY: 224.99 } } }, null).tiers[4].NZD, 8.99, "an old saved price is corrected");
  let w = { gems: 100 }, r = C.decidePurchase(null, PK.gems_2500, "gems_2500", w, "u1", 1); assert.strictEqual(r.gems, 5100); assert.ok(r.first); assert.strictEqual(r.record.bonus, 2500); assert.strictEqual(r.record.items.gems, 5000);
  w = { gems: 5100, gemFirst: { gems_2500: 1 } }; r = C.decidePurchase(null, PK.gems_2500, "gems_2500", w, "u1", 2); assert.strictEqual(r.gems, 7600); assert.ok(!r.first); assert.strictEqual(r.record.bonus, 0);
  r = C.decidePurchase(null, PK.gems_500, "gems_500", w, "u1", 3); assert.strictEqual(r.gems, 6100, "another size still doubles");
});
t("item catalogue + mail", () => {
  const html = fs.readFileSync(path.join(__dirname, "../../test/index.html"), "utf8");
  Object.keys(C.ITEMS).filter((k) => k[0] !== "_").forEach((k) => { const d = C.ITEMS[k]; assert.ok(d.name && (d.kind === "wallet" || d.kind === "save"), k);
    if (d.kind === "save") { const root = d.path.split(".")[0]; assert.ok(new RegExp("\\b" + root + ":").test(html) || /^(heroes|frameDays)\./.test(d.path) /* v2118: frameDays = ksAddAtPath turns it into state.frameTill */, "save field not in game: " + d.path); } });
  const m = C.makeMail("Sorry!", "Compensation", { gems: 50, food: 1000 }, "adm", 7);
  assert.deepStrictEqual(m.items, { gems: 50, food: 1000 }); assert.strictEqual(m.from, "Overlord");
  assert.throws(() => C.makeMail("x", "", { gems: 0 }, "a", 1), /bad amount/);
  assert.throws(() => C.makeMail("x", "", { dragons: 1 }, "a", 1), /unknown item/);
  assert.throws(() => C.makeMail("", "", { gems: 1 }, "a", 1), /title/);
  assert.strictEqual(m.category, "system", "no category = system");
  assert.strictEqual(C.makeMail("x", "", { gems: 1 }, "a", 1, "Wars").category, "wars", "category is case-insensitive");
  C.MAIL_CATEGORIES.forEach((k) => assert.strictEqual(C.makeMail("x", "", { gems: 1 }, "a", 1, k).category, k));
  assert.throws(() => C.makeMail("x", "", { gems: 1 }, "a", 1, "saved"), /unknown mail category/); /* Saved is a player bookmark, never a sent category */
  assert.throws(() => C.makeMail("x", "", { gems: 1 }, "a", 1, "spam"), /unknown mail category/);
  const c1 = C.decideMailClaim(m, 9); assert.ok(!c1.dup); assert.strictEqual(c1.list.length, 2); assert.strictEqual(c1.list[1].path, "resources.food");
  assert.ok(C.decideMailClaim(Object.assign({}, m, { claimedAt: 9 }), 10).dup, "claim twice = no-op");
  /* v943: packs + shop */
  const pk = C.normalizePack({ name: " Starter Pack ", items: { gems: 300, wood: 5000 }, tier: "4", limit: 1, mail: true, icon: "🎁" });
  assert.deepStrictEqual([pk.name, pk.tier, pk.limit, pk.mail, pk.active, pk.icon], ["Starter Pack", 4, 1, true, true, "🎁"]);
  assert.strictEqual(C.packIdFrom("Starter Pack!"), "starter_pack");
  assert.throws(() => C.normalizePack({ name: "", items: { gems: 1 } }), /name/); assert.throws(() => C.normalizePack({ name: "x", items: {} }), /1-20|no items/);
  assert.throws(() => C.normalizePack({ name: "x", items: { gems: 1 }, tier: -1 }), /tier/);
  const sh = C.normalizeShop({ tabs: [{ name: "Deals", icon: "🔥", items: [{ pack: "starter_pack", start: 100, end: 200, badge: "-50%" }] }, { name: "Shop", items: [] }] }, ["starter_pack"]);
  assert.strictEqual(sh.tiers[1].USD, 0.99); assert.strictEqual(sh.tiers[1].NZD, 1.69, "Harley's reference price");
  assert.deepStrictEqual(sh.tabs.map((t) => t.id), ["deals", "shop"]); assert.ok(C.shopEntryLive(sh.tabs[0].items[0], 150) && !C.shopEntryLive(sh.tabs[0].items[0], 250) && !C.shopEntryLive(sh.tabs[0].items[0], 50));
  assert.throws(() => C.normalizeShop({ tabs: [{ name: "Deals", items: [{ pack: "nope" }] }] }, ["starter_pack"]), /unknown pack/);
  assert.throws(() => C.normalizeShop({ tiers: { 1: { USD: -1 } } }, []), /bad price/);
  assert.throws(() => C.normalizeShop({ tabs: [{ name: "D", items: [{ pack: "starter_pack", start: 200, end: 100 }] }] }, ["starter_pack"]), /ends before/);
  assert.strictEqual(C.normalizePack({ name: "b", items: { gems: 1 }, banner: "data:image/jpeg;base64,AAAA" }).banner, "data:image/jpeg;base64,AAAA");
  assert.strictEqual(C.normalizePack({ name: "b", items: { gems: 1 } }).banner, null);
  assert.throws(() => C.normalizePack({ name: "b", items: { gems: 1 }, banner: "javascript:alert(1)" }), /banner/);
  assert.throws(() => C.normalizePack({ name: "b", items: { gems: 1 }, banner: "data:image/jpeg;base64," + "A".repeat(800000) }), /too big/);
  /* v945: top-up points + reward ladders */
  const shT = C.normalizeShop({ topups: [{ name: "Daily Top-up", period: "daily", tiers: [{ points: 2500, items: { gems: 500 } }, { points: 500, items: { wood: 1000 } }] }, { name: "Lifetime", period: "lifetime", tiers: [{ points: 50000, items: { gems: 9999 } }] }] }, []);
  assert.strictEqual(shT.tiers[8].points, 50000, "NZ$169.99 = 50,000 pts"); assert.strictEqual(shT.tiers[1].points, 500);
  assert.deepStrictEqual(shT.topups[0].tiers.map((m) => m.points), [500, 2500], "milestones sorted");
  assert.throws(() => C.normalizeShop({ topups: [{ name: "E", period: "event", tiers: [{ points: 1, items: { gems: 1 } }] }] }, []), /start and an end/);
  const T0 = Date.UTC(2026, 9, 8, 10); let tp = C.addTopup(null, shT.topups, 2500, T0);
  assert.strictEqual(tp.life, 2500); assert.strictEqual(tp.l.daily_top_up.n, 2500);
  const tc1 = C.decideTopupClaim(tp, shT.topups[0], 0, T0); assert.ok(!tc1.dup); assert.deepStrictEqual(tc1.items, { wood: 1000 });
  assert.ok(C.decideTopupClaim(tc1.topup, shT.topups[0], 0, T0).dup, "claim once");
  assert.throws(() => C.decideTopupClaim(tc1.topup, shT.topups[1], 0, T0), /not enough/);
  tp = C.addTopup(tc1.topup, shT.topups, 500, T0 + 86400e3); assert.strictEqual(tp.l.daily_top_up.n, 500, "next day starts again"); assert.deepStrictEqual(tp.l.daily_top_up.c, []);
  assert.strictEqual(tp.l.lifetime.n, 3000, "lifetime keeps counting");
  /* v946: events */
  const evs = C.normalizeEvents([{ name: "Burst of Life", tag: "Beginner", goal: "power", schedule: { type: "newplayer", days: 7 }, milestones: [{ target: 300000, worth: 700, items: { gems: 300 } }, { target: 50000, worth: 300, items: { gems: 100, wood: 100000 } }] }]);
  assert.strictEqual(evs[0].id, "burst_of_life"); assert.deepStrictEqual(evs[0].milestones.map((m) => m.target), [50000, 300000]);
  assert.throws(() => C.normalizeEvents([{ name: "x", schedule: { type: "newplayer", days: 0 }, milestones: [{ target: 1, items: { gems: 1 } }] }]), /days/);
  const W = C.eventWindow(evs[0], 1000); assert.deepStrictEqual(W, { start: 1000, end: 1000 + 7 * 86400000 });
  assert.strictEqual(C.eventProgress("power", { power: 61234 }), 61234); assert.strictEqual(C.eventProgress("townhall", { buildings: { townhall: { level: 7 } } }), 7);
  const ec = C.decideEventClaim(null, evs[0], 0, 61234, W, 5000); assert.ok(!ec.dup); assert.deepStrictEqual(ec.claimed, { k: 1000, c: [0] });
  assert.ok(C.decideEventClaim(ec.claimed, evs[0], 0, 61234, W, 5000).dup);
  assert.throws(() => C.decideEventClaim(ec.claimed, evs[0], 1, 61234, W, 5000), /not reached/);
  assert.throws(() => C.decideEventClaim(null, evs[0], 0, 61234, W, W.end + 1), /isn't running/);
  // v947: daily sign-in - one day per UTC day, in order, no time limit, a missed day just waits
  const si = C.normalizeEvents([{ name: "7-Day Sign-in", goal: "signin", schedule: { type: "newplayer", days: 9 }, milestones: [{ target: 99, items: { gems: 500 } }, { items: { hero_roran: 1 } }, { items: { shards_roran: 30 } }] }])[0];
  assert.deepStrictEqual(si.milestones.map((m) => m.target), [1, 2, 3]); assert.strictEqual(si.schedule.days, 0);
  const D = 86400000, SW = C.eventWindow(si, 5 * D); assert.ok(SW.end > 1e15);
  const s1 = C.decideEventClaim(null, si, 0, 0, SW, 5 * D + 100); assert.strictEqual(s1.claimed.d, 5); assert.strictEqual(s1.items.gems, 500);
  assert.throws(() => C.decideEventClaim(s1.claimed, si, 1, 0, SW, 5 * D + 200), /tomorrow/);
  assert.throws(() => C.decideEventClaim(s1.claimed, si, 2, 0, SW, 9 * D), /in order/);
  const s2 = C.decideEventClaim(s1.claimed, si, 1, 0, SW, 400 * D); assert.deepStrictEqual(s2.claimed.c, [0, 1]); /* a year later still fine */
  assert.strictEqual(C.signinProgress(s2.claimed, SW, 400 * D + 5), 2); assert.strictEqual(C.signinProgress(s2.claimed, SW, 401 * D), 3);
  assert.ok(C.decideEventClaim(s2.claimed, si, 1, 0, SW, 401 * D).dup);
  assert.ok(C.ITEMS.hero_roran && C.ITEMS.hero_roran.path === "heroes.roran.unlock");
  // save import: old save + the current world's parts kept, mail claims merged, gems from the wallet
  const oldS = { buildings: { townhall: { level: 8 } }, heroes: { gareth: { owned: true } }, idle: { chapter: 6, levelNum: 5 }, serverId: "server0", homeTileId: "59,19", marches: [{ id: 1 }], mailApplied: { a: 1 }, gems: 5 };
  const curS = { serverId: "server0", homeTileId: "817,571", worldVersion: 7, marches: [], nextMarchId: 3, mailApplied: { b: 2 } };
  const im = C.prepareImportSave(oldS, curS, 11900);
  assert.strictEqual(im.homeTileId, "817,571"); assert.deepStrictEqual(im.marches, []); assert.strictEqual(im.worldVersion, 7); assert.deepStrictEqual(im.mailApplied, { a: 1, b: 2 }); assert.strictEqual(im.gems, 11900); assert.strictEqual(im.buildings.townhall.level, 8);
  assert.throws(() => C.prepareImportSave({ foo: 1 }, curS, 0), /doesn't look like/);
  const daily = C.normalizePack({ name: "Daily", items: { gems: 10 }, tier: 1, limit: 1, reset: "daily" }); assert.strictEqual(daily.reset, "daily");
  assert.strictEqual(C.normalizePack({ name: "x", items: { gems: 1 }, reset: "weekly" }).reset, "none", "no limit = no reset");
  assert.throws(() => C.normalizePack({ name: "x", items: { gems: 1 }, limit: 1, reset: "hourly" }), /reset/);
  const T = Date.UTC(2026, 9, 8, 15, 30); /* Thu 8 Oct 2026 15:30 UTC */
  assert.strictEqual(C.limitPeriodStart("daily", T), Date.UTC(2026, 9, 8)); assert.strictEqual(C.limitPeriodStart("weekly", T), Date.UTC(2026, 9, 5), "Monday");
  assert.strictEqual(C.limitPeriodStart("monthly", T), Date.UTC(2026, 9, 1)); assert.strictEqual(C.limitPeriodEnd("monthly", T), Date.UTC(2026, 10, 1));
  assert.strictEqual(C.packBuysLeft(daily, [{ at: T - 3600e3, status: "delivered" }], T), 0, "bought today");
  assert.strictEqual(C.packBuysLeft(daily, [{ at: T - 86400e3, status: "delivered" }], T), 1, "yesterday's doesn't count");
  assert.strictEqual(C.packBuysLeft(pk, [{ at: 1, status: "delivered" }], T), 0, "one-time pack stays bought");
  assert.strictEqual(C.packBuysLeft(pk, [{ at: 1, status: "refunded" }], T), 1, "refunded doesn't count");
  const dp = C.decidePurchase(null, pk, "starter_pack", { gems: 10 }, "u1", 5); assert.strictEqual(dp.gems, 310); assert.deepStrictEqual(dp.others, { wood: 5000 }); assert.deepStrictEqual(dp.record.items, { gems: 300, wood: 5000 });
  const dw = C.decidePurchase(null, { name: "Wood", items: { wood: 9 } }, "w", { gems: 10 }, "u1", 5); assert.strictEqual(dw.add, 0); assert.strictEqual(dw.gems, 10, "no-gem pack leaves gems alone");
  /* v939: message-only mail (no items) */
  const mo = C.makeMail("Server news", "Maintenance at 5pm", {}, "adm", 7); assert.deepStrictEqual(mo.items, {}); assert.strictEqual(mo.body, "Maintenance at 5pm");
  assert.deepStrictEqual(C.makeMail("Hi", "", null, "adm", 7).items, {}, "no items given = message only");
  const mc = C.decideMailClaim(mo, 9); assert.ok(!mc.dup); assert.strictEqual(mc.list.length, 0); assert.strictEqual(mc.patch.claimedAt, 9, "opening marks it read");
  assert.throws(() => C.normalizeItems({}), /no items|1-20/, "other callers (purchases) still need items");
  const le = C.ledgerEntry("food", 1000, null, "mail", "m1", null, 3); assert.ok(!("balance" in le));
});
t("anti-cheat: save plausibility", () => {
  const base = () => ({ resources: { food: 5000, wood: 5000, stone: 3000, gold: 1000 }, troops: { infantry: 200, archer: 100, cavalry: 0 }, energon: 50, researchPoints: 10,
    buildings: { townhall: { level: 3 }, farm: { level: 2 } }, tech: { a: 1 }, fortressTech: {}, weaponLevels: {}, heroes: { gareth: { owned: true, level: 5, fragments: 10 } },
    idle: { chapter: 1, levelNum: 5, valor: 100, conquestBooks: 2 } });
  const ok = (b, a, dt, al) => C.checkSave(b, a, dt, al).reasons;
  // normal play: a minute of income, one upgrade, one level
  let b = base(), a = base(); a.resources.gold += 900; a.buildings.farm.level = 3; a.idle.levelNum = 6; a.troops.infantry += 300; a.heroes.gareth.level = 7;
  assert.deepStrictEqual(ok(b, a, 60), []);
  // nothing changed / things went down
  assert.deepStrictEqual(ok(base(), base(), 1), []);
  a = base(); a.resources.food = 0; a.troops.infantry = 0; assert.deepStrictEqual(ok(base(), a, 5), []);
  // Conquest: 1-5 -> 3-1 (36 levels) in 60 s is impossible; 1 level in 10 s is fine
  a = base(); a.idle.chapter = 3; a.idle.levelNum = 1; assert.ok(ok(base(), a, 60).some((r) => /Conquest \+36 levels/.test(r)));
  a = base(); a.idle.levelNum = 6; assert.deepStrictEqual(ok(base(), a, 10), []);
  // a console edit of gold
  a = base(); a.resources.gold = 1e9; let r = C.checkSave(base(), a, 60); assert.ok(r.reasons.some((x) => /^gold \+/.test(x)) && r.mailCouldHelp);
  // ... unless a claimed mail gave it
  assert.deepStrictEqual(ok(base(), a, 60, C.mailAllowance([{ items: { gold: 1e9 } }])), []);
  // broken numbers
  a = base(); a.resources.wood = NaN; assert.ok(ok(base(), a, 60).some((x) => /not a valid amount/.test(x)));
  a = base(); a.resources.wood = -5; assert.ok(ok(base(), a, 60).some((x) => /not a valid amount/.test(x)));
  // buildings maxed in seconds
  a = base(); a.buildings.townhall.level = 30; a.buildings.farm.level = 30; assert.ok(ok(base(), a, 10).some((x) => /building levels/.test(x)));
  // hero level 5 -> 100 in 10 s
  a = base(); a.heroes.gareth.level = 100; assert.ok(ok(base(), a, 10).some((x) => /gareth level/.test(x)));
  // troops from nothing to a million
  a = base(); a.troops.cavalry = 1e6; assert.ok(ok(base(), a, 60).some((x) => /^troops/.test(x)));
  // a long time away is allowed more
  a = base(); a.buildings.farm.level = 12; assert.deepStrictEqual(ok(base(), a, 3600), []);
  // brand-new save: defaults pass, a level-100 or rich new save is flagged
  assert.deepStrictEqual(ok(null, base(), null), []);
  a = base(); a.idle.chapter = 6; assert.ok(ok(null, a, null).some((x) => /new save already at Conquest level/.test(x)));
  a = base(); a.resources.gold = 5e6; assert.ok(ok(null, a, null).some((x) => /new save with/.test(x)));
  // mail allowance only counts save items
  assert.deepStrictEqual(C.mailAllowance([{ items: { gems: 50, food: 10, infantry: 5 } }, { items: { food: 5 } }]), { "resources.food": 15, "troops.infantry": 5 });
});
t("card catalog merge fills only empty slots, keeps Drop Signal in the last free slot", () => {
  const m = C.mergeCardCatalog([{ name: "Kept", effect: "x" }], [{ name: "Old", effect: "no" }, { name: "Two", effect: "b" }, null, { name: "x".repeat(99) }]);
  assert.strictEqual(m.cards.length, C.CARD_SLOTS);
  assert.strictEqual(m.cards[0].name, "Kept"); assert.strictEqual(m.cards[1].name, "Two"); assert.strictEqual(m.cards[3].name.length, 40);
  assert.strictEqual(m.cards[C.CARD_SLOTS - 1].name, "Drop Signal"); assert.strictEqual(m.filled, 2); assert.ok(m.drop);
  const again = C.mergeCardCatalog(m.cards, [{ name: "Late" }]); assert.strictEqual(again.cards.filter((c) => c.name === "Drop Signal").length, 1); assert.strictEqual(again.filled, 0);
});
t("security panel (v995): tunable limits, config, ban state, summary", () => {
  const L = C.mergeLimits({ res: { perSec: 5, base: -1, mult: "x" }, slackSec: 10, bogus: { base: 1 } });
  assert.strictEqual(L.res.perSec, 5); assert.strictEqual(L.res.base, C.AC_DEFAULT.res.base, "bad values ignored"); assert.strictEqual(L.res.mult, C.AC_DEFAULT.res.mult); assert.strictEqual(L.slackSec, 10);
  assert.strictEqual(C.AC_DEFAULT.res.perSec, 200, "defaults untouched"); assert.strictEqual(C.AC, C.AC_DEFAULT);
  const cfg = C.normalizeSecConfig({ autoRevert: "yes", limits: { res: { perSec: 200, base: 7 }, heroLvl: { base: 30 } } });
  assert.strictEqual(cfg.autoRevert, false, "only true turns it on"); assert.deepStrictEqual(cfg.limits, { res: { base: 7 } }, "only changed fields kept");
  assert.strictEqual(C.normalizeSecConfig({ autoRevert: true }).autoRevert, true);
  /* tighter limits flag what the defaults allow */
  const b = { resources: { food: 0, wood: 0, stone: 0, gold: 0 }, idle: { chapter: 1, levelNum: 1 } }, a = JSON.parse(JSON.stringify(b)); a.resources.wood = 50000;
  assert.strictEqual(C.checkSave(b, a, 60).reasons.length, 0); assert.ok(C.checkSave(b, a, 60, {}, { res: { base: 1000 } }).reasons.some((x) => /^wood \+/.test(x)));
  assert.strictEqual(C.reasonKey("wood +5,000 in 3s (limit 1)"), "wood"); assert.strictEqual(C.reasonKey("gareth level +40 in 3s"), "hero level"); assert.strictEqual(C.reasonKey("idle.valor +9 in 3s"), "valor");
  assert.strictEqual(C.reasonKey("Conquest +50 levels (needs 300s, had 30s)"), "Conquest");
  const now = 1e12;
  assert.ok(C.banActive({ kind: "ban" }, now)); assert.ok(C.banActive({ kind: "suspend", untilMs: now + 1 }, now)); assert.ok(!C.banActive({ kind: "suspend", untilMs: now - 1 }, now)); assert.ok(!C.banActive(null, now));
  const rows = [{ uid: "a", count: 4, lastAt: now - 10, status: "open", recent: [{ at: now - 10, reasons: ["wood +1 in 1s"] }, { at: now - 3 * 86400000, reasons: ["gold +1 in 1s"] }] },
    { uid: "b", count: 1, lastAt: now - 9e8, status: "dismissed", restricted: true, reverted: 2, recent: [{ at: now - 9e8, reasons: ["wood +1"] }] }, { uid: "c", count: 5, status: "watch", trusted: true, recent: [] }];
  const S = C.secSummary(rows, [{ kind: "ban" }, { kind: "suspend", untilMs: now + 5 }, { kind: "suspend", untilMs: now - 5 }], now);
  assert.strictEqual(S.flags24h, 1); assert.strictEqual(S.flags7d, 2); assert.strictEqual(S.players24h, 1); assert.strictEqual(S.open, 1); assert.strictEqual(S.watching, 1);
  assert.strictEqual(S.trusted, 1); assert.strictEqual(S.restricted, 1); assert.strictEqual(S.reverted, 2); assert.strictEqual(S.banned, 1); assert.strictEqual(S.suspended, 1);
  assert.deepStrictEqual(S.repeat.map((x) => x.uid), ["c", "a"], "repeat offenders, dismissed left out"); assert.ok(S.topReasons.some((x) => x.what === "wood"));
  assert.ok(C.SEC_ACTIONS.indexOf("rollback") >= 0 && C.SUSPEND_MAX_HOURS > 24);
});
t("v1231 daily tasks gems: 20 per task once a day, 300 chest only after 100 server-paid points, new day resets", () => {
  const T = Date.UTC(2026, 9, 17, 5), ids = Object.keys(C.DAILY_TASK_PTS); let rec = null;
  ids.forEach((id, i) => { const r = C.decideDailyClaim(rec, "task", id, T); assert.strictEqual(r.gems, C.DAILY_TASK_GEMS); rec = r.daily; if (i === 0) assert.strictEqual(C.decideDailyClaim(rec, "task", id, T).dup, true); if (i === 10) assert.throws(() => C.decideDailyClaim(rec, "chest", "", T), /not reached/); });
  const c = C.decideDailyClaim(rec, "chest", "", T); assert.strictEqual(c.gems, C.DAILY_CHEST_GEMS); assert.strictEqual(C.decideDailyClaim(c.daily, "chest", "", T).dup, true);
  assert.strictEqual(C.decideDailyClaim(c.daily, "task", "login", T + 86400000).gems, C.DAILY_TASK_GEMS, "next UTC day: free again");
  assert.throws(() => C.decideDailyClaim(null, "task", "nope", T), /no such task/); assert.throws(() => C.decideDailyClaim(null, "x", "", T), /bad kind/);
  assert.strictEqual(ids.reduce((a, k) => a + C.DAILY_TASK_PTS[k], 0), 120);
});
t("v1593 live events config: clamps, sorts, refuses gems / unknown items", () => {
  const lo = C.normalizeLiveops({ fhw: { hero: "caelum", pts: { kill: 5 }, ms: [{ at: 1600, items: { featured_shards: 10 } }, { at: 100, items: { event_tokens: 10 } }], check: [{ kind: "boss", need: 1, pts: 300, name: "Beat boss" }] },
    shop: { items: [{ item: "item_chest_weapon", qty: 1, price: 200, limit: 2 }] }, wk: { heroes: ["roran"] }, dailyTok: [2, 3] });
  assert.deepStrictEqual(lo.fhw.ms.map((m) => m.at), [100, 1600]); assert.strictEqual(lo.fhw.pts.arena, 0); assert.deepStrictEqual(lo.dailyTok, [2, 3, 0, 0, 0]);
  assert.strictEqual(lo.wk.days, 7); assert.strictEqual(lo.shop.items[0].limit, 2);
  assert.throws(() => C.normalizeLiveops({ shop: { items: [{ item: "gems" }] } }), /can't sell gems/);
  assert.throws(() => C.normalizeLiveops({ fhw: { check: [{ kind: "nope" }] } }), /bad kind/);
  assert.ok(C.ITEMS.event_tokens && C.ITEMS.item_tp_advanced && C.ITEMS.speedup_healing_24h && C.ITEMS.shards_caelum, "new catalogue items"); ["tom", "baelgor"].forEach((k) => { const m = C.makeMail("x", "", { ["shards_" + k]: 100 }, "me", 1); assert.strictEqual(m.items["shards_" + k], 100); assert.strictEqual(C.ITEMS["shards_" + k].path, "heroes." + k + ".fragments"); }); /* v2196 */
});
t("v1594 arena event: defaults, rank rewards, keys", () => {
  const lo = C.normalizeLiveops({}); assert.strictEqual(lo.arena.win, 20); assert.strictEqual(C.arenaRankReward(lo.arena.rankD, 1).arena_medals, 200);
  assert.strictEqual(C.arenaRankReward(lo.arena.rankD, 7).arena_medals, 100); assert.strictEqual(C.arenaRankReward(lo.arena.rankD, 5000).arena_medals, 20);
  const k = C.arenaKeys(Date.UTC(2026, 10, 16, 1)); assert.strictEqual(k.w, C.arenaKeys(Date.UTC(2026, 10, 22, 23)).w, "Mon-Sun same week"); assert.notStrictEqual(k.w, C.arenaKeys(Date.UTC(2026, 10, 15, 23)).w, "Sunday before = previous week");
  assert.throws(() => C.normalizeLiveops({ arena: { shop: { items: [{ item: "gems" }] } } }), /can't sell gems/);
  assert.ok(C.ITEMS.arena_medals);
});
t("v1596 popup deals in the shop config", () => {
  const sh = C.normalizeShop({ popups: [{ pack: "starter", hero: "caelum", value: "800%", end: 2e12 }] }, ["starter"]); assert.strictEqual(sh.popups[0].hero, "caelum"); assert.strictEqual(sh.popups[0].pop, true);
  assert.throws(() => C.normalizeShop({ popups: [{ pack: "nope" }] }, ["starter"]), /unknown pack/); assert.deepStrictEqual(C.normalizeShop({}, []).popups, []);
});
t("v1992 alliance tech + store: chances, bars, coins, flag, level 1 at once, R4 start, timers, Covenant, rally size; the game's tables match", () => {
  const D = 86400000, now = 20000 * D + 3600e3, T = C.atTech;
  assert.strictEqual(C.ALLY_TECH.filter((t) => t.id !== "cov").length, 22); assert.strictEqual(C.ALLY_TECH.filter((t) => t.id !== "cov").reduce((a, t) => a + t.max, 0), 105);
  assert.strictEqual(C.atBar(T("tools1"), 1), 300); assert.strictEqual(C.atBar(T("tools1"), 5), 540); assert.strictEqual(C.atBar(T("aid"), 5), 4320);
  assert.strictEqual(C.atTimerMs(T("tools1"), 1), 0); assert.strictEqual(C.atTimerMs(T("tools1"), 2), 3600e3); assert.strictEqual(C.atTimerMs(T("aid"), 5), 5 * 3600e3);
  assert.strictEqual(C.atFood(T("tools1"), 3), 1500); assert.strictEqual(C.atFood(T("cov"), 1), 2500);
  /* chances: start full, 1 back every 10 min, hold 25 */
  assert.deepStrictEqual(C.atChances(null, now), { n: 25, t: now }); assert.strictEqual(C.atChances({ n: 0, t: now }, now + 25 * 60e3).n, 2); assert.strictEqual(C.atChances({ n: 0, t: now }, now + 9 * 3600e3).n, 25);
  /* donations: coins, the flag, locked techs, the bar */
  const d1 = C.decideAllyDonate(null, null, 0, 0, "tools1", 1, "food", now); assert.strictEqual(d1.add, 30); assert.strictEqual(d1.food, 500); assert.strictEqual(d1.ad.n, 24); assert.strictEqual(d1.tech.pr.tools1, 1);
  assert.throws(() => C.decideAllyDonate(null, null, 0, 0, "mech1", 1, "food", now), /locked/);
  assert.throws(() => C.decideAllyDonate(null, { n: 0, t: now }, 0, 0, "tools1", 1, "food", now), /no_chances/);
  assert.throws(() => C.decideAllyDonate(null, null, 0, 5, "tools1", 1, "gems", now), /not_enough_gems/);
  const g = C.decideAllyDonate({ flag: "tools1" }, null, 100, 50, "tools1", 3, "gems", now); assert.strictEqual(g.gems, 20); assert.strictEqual(g.add, 108, "flagged +20%"); assert.strictEqual(g.coins, 208); assert.strictEqual(g.food, 0);
  /* filling level 1 finishes it at once, +500 */
  const f1 = C.decideAllyDonate({ pr: { tools1: 299 } }, null, 0, 0, "tools1", 5, "food", now); assert.strictEqual(f1.n, 1, "never more than the bar needs"); assert.ok(f1.up && f1.filled); assert.strictEqual(f1.add, 530); assert.strictEqual(f1.tech.lv.tools1, 1); assert.strictEqual(f1.tech.pr.tools1, 0);
  /* level 2: the bar fills, R4 starts the timer, it counts once the time is up */
  const doc = { lv: { tools1: 1 }, pr: { tools1: 359 } }, f2 = C.decideAllyDonate(doc, null, 0, 0, "tools1", 1, "food", now); assert.ok(f2.filled && !f2.up); assert.strictEqual(f2.tech.lv.tools1, 1);
  assert.throws(() => C.decideAllyDonate(f2.tech, null, 0, 0, "tools1", 1, "food", now), /bar_full/);
  assert.throws(() => C.decideAllyTechStart(f2.tech, 3, "tools1", now), /r4_only/);
  const st = C.decideAllyTechStart(f2.tech, 4, "tools1", now); assert.strictEqual(st.tech.run.end, now + 3600e3); assert.throws(() => C.decideAllyTechStart(st.tech, 5, "tools1", now), /busy/);
  assert.throws(() => C.decideAllyDonate(st.tech, null, 0, 0, "tools1", 1, "food", now), /researching/);
  assert.strictEqual(C.atState(st.tech, now + 3599e3).lv.tools1, 1); const af = C.atState(st.tech, now + 3600e3); assert.strictEqual(af.lv.tools1, 2); assert.ok(af.done && !af.run);
  assert.deepStrictEqual(C.atLevels(st.tech, now + 3600e3), { tools1: 2 });
  /* a child opens when its parent has the same level */
  assert.strictEqual(C.atBlock(C.atState({ lv: { tools1: 1 } }, now), T("mech1")), null); assert.strictEqual(C.atBlock(C.atState({ lv: { tools1: 1, mech1: 1 } }, now), T("mech1")), "locked");
  /* Covenant: needs Battle row 4 at Lv 1, endless rounds */
  assert.throws(() => C.decideAllyDonate(null, null, 0, 0, "cov", 1, "food", now), /locked/);
  const cv = C.decideAllyDonate({ lv: { guard: 1, rally3: 1 }, pr: { cov: 2399 } }, null, 0, 0, "cov", 1, "food", now); assert.strictEqual(cv.tech.cov, 1); assert.strictEqual(cv.tech.pr.cov, 0); assert.strictEqual(cv.add, 530); assert.strictEqual(cv.food, 2500);
  assert.strictEqual(C.atRallyBonus({ lv: { rally1: 3, rally2: 3, rally3: 4 } }, now), 10, "15 -> 25 members");
  assert.throws(() => C.decideAllyTechFlag(null, 2, "tools1", now), /r4_only/); assert.strictEqual(C.decideAllyTechFlag(null, 4, "tools1", now).tech.flag, "tools1");
  /* store */
  const b = C.decideAllyStoreBuy(null, 5000, "w", "ess", 3, now); assert.strictEqual(b.cost, 1800); assert.deepStrictEqual(b.items, { essence: 60 }); assert.strictEqual(b.left, 25);
  assert.throws(() => C.decideAllyStoreBuy(b.as, 99999, "d", "c5", 3, now), /sold out for today/); assert.throws(() => C.decideAllyStoreBuy(null, 10, "w", "ess", 1, now), /not_enough_coins/);
  const s1 = C.decideAllyStoreBuy(null, 9999, "d", "s1h", 1, now), s2 = C.decideAllyStoreBuy(null, 9999, "d", "s1h", 1, now + D); assert.notDeepStrictEqual(s1.items, s2.items, "the 1 h speedup of the day changes");
  assert.strictEqual(C.decideAllyStoreBuy(C.decideAllyStoreBuy(null, 9999, "d", "c5", 2, now).as, 9999, "d", "c5", 1, now + D).left, 1, "daily stock refills");
  assert.deepStrictEqual(C.decideAllyStoreBuy(null, 9999, "w", "vip", 1, now).items, { vipXp: 100 });
  ["d", "w"].forEach((tb) => C.ALLY_STORE[tb].forEach((r) => (r.rot || [r.item]).forEach((it) => assert.ok(C.ITEMS[it], "store item exists: " + it))));
  assert.ok(C.WALLET_ITEMS.indexOf("allyCoins") >= 0);
  /* the game's copies */
  const G = fs.readFileSync(path.join(__dirname, "../../test/index.html"), "utf8"), grab = (name) => { const m = new RegExp("var " + name + " = ([\\s\\S]*?);\\n").exec(G); return Function("return " + m[1])(); };
  assert.deepStrictEqual(grab("ATECH_C"), C.ATECH_C); assert.deepStrictEqual(grab("ALLY_TECH"), C.ALLY_TECH); assert.deepStrictEqual(grab("ALLY_STORE"), C.ALLY_STORE);
});

t("v1991 VIP: levels, daily claim streak, store stock by level, buying XP; the game's tables match the server's", () => {
  assert.strictEqual(C.vipLevel(0), 1); assert.strictEqual(C.vipLevel(2499), 1); assert.strictEqual(C.vipLevel(2500), 2); assert.strictEqual(C.vipLevel(4800000), 12); assert.strictEqual(C.vipLevel(9e9), 12);
  const D = 86400000, d0 = 20000 * D + 3600e3;
  const c1 = C.decideVipClaim(null, 0, d0); assert.strictEqual(c1.add, 100); assert.strictEqual(c1.vip.st, 1); assert.deepStrictEqual(c1.items, { conquest_books: 2 });
  assert.throws(() => C.decideVipClaim(c1.vip, c1.xp, d0 + 1000), /claimed_today/);
  let v = c1.vip, xp = c1.xp; for (let i = 1; i < 9; i++) { const c = C.decideVipClaim(v, xp, d0 + i * D); v = c.vip; xp = c.xp; }
  assert.strictEqual(v.st, 9); assert.strictEqual(xp, 100 + 125 + 150 + 175 + 200 + 225 + 250 + 250 + 250, "streak rises to 250 and stays");
  const miss = C.decideVipClaim(v, xp, d0 + 11 * D); assert.strictEqual(miss.vip.st, 1); assert.strictEqual(miss.add, 100, "a missed day starts the streak again");
  const up = C.decideVipClaim(null, 2450, d0); assert.strictEqual(up.level, 2); assert.strictEqual(up.up, true); assert.deepStrictEqual(up.items, { conquest_books: 2, item_ufrag_rare: 1 }, "the chest of the new level");
  /* store: stock grows with the level, weekly, gems checked */
  const g1h = C.VIP_STORE.find((r) => r.id === "g1h"); assert.strictEqual(C.vipStock(g1h, 1), 5); assert.strictEqual(C.vipStock(g1h, 5), 30); assert.strictEqual(C.vipStock(g1h, 12), 50);
  assert.throws(() => C.decideVipBuy(null, 0, "g8h", 1, 1e6, d0), /vip_locked/);
  const b1 = C.decideVipBuy(null, 0, "g1h", 5, 10000, d0); assert.strictEqual(b1.cost, 1750); assert.strictEqual(b1.gems, 8250); assert.strictEqual(b1.left, 0); assert.deepStrictEqual(b1.items, { speedup_general_1h: 5 });
  assert.throws(() => C.decideVipBuy(b1.vs, 0, "g1h", 1, 10000, d0), /sold out/);
  assert.strictEqual(C.decideVipBuy(b1.vs, 2500, "g1h", 10, 1e6, d0).left, 0, "VIP 2 adds 10 more this week");
  assert.strictEqual(C.decideVipBuy(b1.vs, 0, "g1h", 1, 1e6, d0 + 7 * D).left, 4, "next week it refills");
  assert.throws(() => C.decideVipBuy(null, 0, "valor", 1, 399, d0), /not_enough_gems/);
  assert.strictEqual(C.decideVipBuy(null, 0, "gift", 1, 0, d0).cost, 0, "the weekly gift is free");
  assert.deepStrictEqual(C.decideVipBuy(null, 1200000, "arc", 2, 1e6, d0).items, { arcsteel: 500 }); /* v2227: Arcsteel from VIP 10 */
  assert.throws(() => C.decideVipBuy(null, 600000, "arc", 1, 1e6, d0), /vip_locked/, "VIP 9 has no Arcsteel");
  assert.strictEqual(C.decideVipBuy(null, 50000, "eq4", 1, 1e6, d0).left, 0, "VIP 5: one Epic Equipment Chest a week"); assert.throws(() => C.decideVipBuy(null, 20000, "eq4", 1, 1e6, d0), /vip_locked/);
  assert.ok(C.WALLET_ITEMS.indexOf("arcsteel") >= 0 && C.WALLET_ITEMS.indexOf("gearReset") >= 0 && C.WALLET_ITEMS.indexOf("vipXp") >= 0);
  C.VIP_STORE.forEach((r) => assert.ok(C.ITEMS[r.item], "store item exists: " + r.item));
  Object.values(C.VIP_CHEST).forEach((c) => Object.keys(c || {}).forEach((k) => assert.ok(C.ITEMS[k], "chest item exists: " + k)));
  /* the draft's totals (claude/stores-draft.md): buying everything at VIP 1 = 15,180 gems, 50 Essence */
  const all = (L) => C.VIP_STORE.reduce((a, r) => a + r.price * C.vipStock(r, L), 0), ess = (L) => C.VIP_STORE.filter((r) => r.item === "essence").reduce((a, r) => a + r.qty * C.vipStock(r, L), 0);
  assert.strictEqual(all(1), 15180); assert.strictEqual(ess(1), 50); assert.strictEqual(ess(12), 1000);
  /* buying XP */
  const x = C.decideVipXpBuy(0, 1000, 5000); assert.strictEqual(x.cost, 2000); assert.strictEqual(x.xp, 1000);
  assert.throws(() => C.decideVipXpBuy(0, 999, 1e6), /bad amount/); assert.throws(() => C.decideVipXpBuy(0, 10000, 100), /not_enough_gems/); assert.throws(() => C.decideVipXpBuy(4800000, 100, 1e6), /vip_max/);
  /* the game's copies */
  const G = fs.readFileSync(path.join(__dirname, "../../test/index.html"), "utf8"), grab = (name) => { const m = new RegExp("var " + name + " = ([\\s\\S]*?);\\n").exec(G); return Function("return " + m[1])(); };
  const gv = grab("VIP_C"); assert.deepStrictEqual(gv.XP, C.VIP.XP); assert.deepStrictEqual(gv.CLAIM, C.VIP.CLAIM); assert.strictEqual(gv.GEMS_PER_XP, C.VIP.GEMS_PER_XP); assert.deepStrictEqual(gv.BUY, C.VIP.BUY);
  assert.deepStrictEqual(grab("VIP_CHEST"), C.VIP_CHEST); assert.deepStrictEqual(grab("VIP_STORE"), C.VIP_STORE);
});

t("v1988 rallies: travel time, line order, garrison order", () => {
  assert.strictEqual(C.rallyTravelSec("10,10", "40,25", { a: { infantry: 5, cavalry_t4: 3 } }), 60, "30 tiles at infantry speed 6 = 60 s");
  assert.strictEqual(C.rallyTravelSec("10,10", "11,10", { a: { cavalry: 5 } }), C.RALLY.MIN_TRAVEL, "never under the minimum");
  assert.strictEqual(C.rallyWait(60), 60); assert.strictEqual(C.rallyWait(7), 300, "unknown wait -> 5 min");
  const r = { leader: "L", members: { L: 1, a: 1, b: 1, c: 1 }, order: ["c", "a"] };
  assert.deepStrictEqual(C.rallyOrder(r), ["c", "a", "b"], "the leader's order, then anyone missing in join order");
  assert.deepStrictEqual(C.rallyOrder(r, ["b", "a", "c"]), ["b", "a", "c"]); assert.throws(() => C.rallyOrder(r, ["a", "b"]), /every member/);
  assert.deepStrictEqual(C.garOrder({ m: { x: { at: 3 }, y: { at: 1 }, z: { at: 2 } } }), ["y", "z", "x"], "garrison line = arrival order");
  assert.deepStrictEqual(C.garOrder({ m: { x: { at: 3 }, y: { at: 1 } }, order: ["x"] }), ["x", "y"]);
  assert.strictEqual(C.garTotal({ m: { x: { army: { infantry: 5, archer: 2 } }, y: { army: { cavalry: 3 } } } }), 10);
  assert.deepStrictEqual(C.rallyHeroes(["kessa", "bad!", "kessa", "lyra", "tom"], { heroes: { kessa: { owned: true }, lyra: { owned: true }, tom: { owned: false } } }), ["kessa", "lyra"]);
});
t("v1987 kaiju: hpGrow keeps decimals, level 100 at ~1 billion total damage", () => {
  const L = C.normalizeLiveops({}); assert.strictEqual(L.br.hpGrow, 12.6); assert.strictEqual(L.br.hp1, 1000); assert.strictEqual(L.br.dmgGrow, 8);
  assert.strictEqual(L.br.hpEnd, 1e9); assert.strictEqual(L.br.hpPow, 4); assert.deepStrictEqual(L.br.ms.map((m) => m.at), [5, 7, 10, 15, 23]); assert.strictEqual(C.normalizeLiveops({ br: { tries: 2 } }).br.hpEnd, 1e9, "v2112: an older saved setting gets the new levels");
  assert.strictEqual(C.normalizeLiveops({ br: { hpGrow: "12.6" } }).br.hpGrow, 12.6); assert.strictEqual(C.normalizeLiveops({ br: { hpGrow: 12.345 } }).br.hpGrow, 12.35);
  assert.strictEqual(C.normalizeLiveops({ br: { hpGrow: 140 } }).br.hpGrow, 12.6, "out of range -> default"); assert.strictEqual(C.normalizeLiveops({ br: { dmgGrow: 7.5 } }).br.dmgGrow, 7.5);
  let tot = 0; for (let l = 1; l < L.br.maxLv; l++) tot += L.br.hp1 * Math.pow(1 + L.br.hpGrow / 100, l - 1); /* the damage to empty bars 1..99 = reach level 100 */
  assert.ok(tot > 0.95e9 && tot < 1.05e9, "level 100 at ~1B, got " + tot);
});
t("v1599 Boss Rush config", () => {
  const L = C.normalizeLiveops({}); assert.deepStrictEqual(L.br.days, [2, 3, 4]); assert.strictEqual(L.br.tries, 3);
  const b = C.normalizeLiveops({ br: { days: [4, 2, 9, 2], tries: 99, hpGrow: 12, ms: [{ at: 50, items: { featured_shards: 5 } }], rank: [{ to: 0, items: { event_tokens: 3 } }, { to: 1, items: { featured_shards: 2 } }] } }).br;
  assert.deepStrictEqual(b.days, [2, 4]); assert.strictEqual(b.tries, 3, "out of range -> default"); assert.strictEqual(b.hpGrow, 12); assert.strictEqual(L.br.maxLv, 100); assert.strictEqual(b.ms[0].items.featured_shards, 5); assert.strictEqual(b.rank[0].to, 1, "rank rows sorted");
  assert.strictEqual(L.br.rank.length, 6); assert.strictEqual(C.normalizeLiveops({ br: { days: [1] } }).br.ms.length, 5, "missing milestones -> default track");
  const day = (y, m, dd) => Date.UTC(y, m - 1, dd, 12), BR = L.br, wk = C.arenaKeys(day(2026, 11, 18)).w; /* 18 Nov 2026 = Wednesday */
  assert.strictEqual(C.bossRunOpen(BR, day(2026, 11, 18)), true); assert.strictEqual(C.bossRunOpen(BR, day(2026, 11, 20)), false);
  assert.strictEqual(C.bossRunOver(BR, wk, day(2026, 11, 19)), false, "Thursday: still running"); assert.strictEqual(C.bossRunOver(BR, wk, day(2026, 11, 20)), true, "Friday: over");
  assert.strictEqual(C.bossRunOver(BR, wk, day(2026, 11, 23)), true, "next week");
  assert.strictEqual(C.normalizeLiveops({ br: { ms: [{ at: 10, items: { gems: 5 } }] } }).br.ms[0].items.gems, 5, "v1625: gems allowed");
});
t("v1601 featured shards in mail", () => {
  const L = C.normalizeLiveops({}), h = L.fhw.hero, r = C.resolveFeatured({ featured_shards: 10, event_tokens: 5 }, L);
  assert.strictEqual(r["shards_" + h], 10); assert.strictEqual(r.event_tokens, 5); assert.ok(!r.featured_shards);
  assert.ok(C.ITEMS["shards_" + h], "the featured hero has a shard item");
});
t("v1617 New Player Path: defaults, np_shards allowed, bad kinds / gems / duplicate chest days refused", () => {
  const L = C.normalizeLiveops({}); assert.strictEqual(L.np.days, 14); assert.strictEqual(L.np.hero, "roran"); assert.strictEqual(L.np.tasks.length, 42);
  assert.strictEqual(L.np.chests.filter((c) => c.items.np_shards).length, 2);
  const n = C.normalizeLiveops({ np: { days: 7, hero: "kessa", tasks: [{ id: "a", day: 9, kind: "th", need: 3, name: "TH 3", items: { food: 100 } }], chests: [{ day: 3, items: { np_shards: 1 } }] } }).np;
  assert.strictEqual(n.tasks[0].day, 1, "day past the end falls back"); assert.strictEqual(n.hero, "kessa");
  assert.throws(() => C.normalizeLiveops({ np: { tasks: [{ kind: "fly", items: { food: 1 } }] } }), /bad kind/);
  assert.strictEqual(C.normalizeLiveops({ np: { tasks: [{ kind: "th", items: { gems: 1 } }] } }).np.tasks[0].items.gems, 1);
  assert.throws(() => C.normalizeLiveops({ np: { chests: [{ day: 2, items: { food: 1 } }, { day: 2, items: { food: 1 } }] } }), /own day/);
});
t("v1618 Conquest Sprint: defaults, heroup kind, bad kinds / gems refused, needs a final chest", () => {
  const L = C.normalizeLiveops({}); assert.strictEqual(L.cs.tasks.length, 8); assert.strictEqual(L.cs.fin.featured_shards, 3);
  const n = C.normalizeLiveops({ cs: { parity: 0, tasks: [{ kind: "heroup", need: 2, items: { food: 1 } }], fin: { event_tokens: 5 } } }).cs; assert.strictEqual(n.parity, 0); assert.strictEqual(n.tasks[0].kind, "heroup");
  assert.throws(() => C.normalizeLiveops({ cs: { tasks: [{ kind: "nope", items: { food: 1 } }], fin: { food: 1 } } }), /bad kind/);
  assert.strictEqual(C.normalizeLiveops({ cs: { tasks: [], fin: { gems: 5 } } }).cs.fin.gems, 5);
});
t("v1621 Season Pass: defaults (30 levels, 60 premium season-hero shards), sp_shards allowed, gems allowed (v1625)", () => {
  const L = C.normalizeLiveops({}); assert.strictEqual(L.sp.levels.length, 30); assert.strictEqual(L.sp.levels.reduce((a, x) => a + (x.prem.sp_shards || 0), 0), 60);
  const n = C.normalizeLiveops({ sp: { days: 3, xp: 0, hero: "kessa", levels: [{ free: { food: 1 }, prem: { sp_shards: 5 } }] } }).sp; assert.strictEqual(n.days, 28, "too short falls back"); assert.strictEqual(n.xp, 20); assert.strictEqual(n.hero, "kessa");
  assert.strictEqual(C.normalizeLiveops({ sp: { levels: [{ free: { gems: 5 }, prem: { food: 1 } }] } }).sp.levels[0].free.gems, 5);
  assert.throws(() => C.normalizeLiveops({ sp: { levels: [] } }), /at least one level/);
});
t("v1623 Alliance Siege: defaults, tiers, rally share and bonus", () => {
  const L = C.normalizeLiveops({}); assert.strictEqual(L.sg.perWeek, 3); assert.strictEqual(L.sg.mins, 30); assert.ok(L.sg.rank.length >= 3 && L.sg.ms.length >= 5 && L.sg.alliance.length >= 3);
  assert.strictEqual(C.sgTier(L.sg.alliance, 0), null); assert.strictEqual(C.sgTier(L.sg.alliance, 5).dmg, 1, "taking part pays");
  /* v1725: hunt ranking (equal damage = equal place; to: 0 = everyone else) + lifetime milestones */
  const dm = { a: 900, b: 500, c: 500, d: 10 }; assert.strictEqual(C.sgRankOf(dm, "a"), 1); assert.strictEqual(C.sgRankOf(dm, "c"), 2); assert.strictEqual(C.sgRankOf(dm, "d"), 4); assert.strictEqual(C.sgRankOf(dm, "zz"), 0);
  assert.strictEqual(C.sgRankRow(L.sg.rank, 1).to, 1); assert.strictEqual(C.sgRankRow(L.sg.rank, 2).to, 3); assert.strictEqual(C.sgRankRow(L.sg.rank, 25).to, 0); assert.strictEqual(C.sgRankRow(L.sg.rank, 0), null);
  assert.deepStrictEqual(C.normalizeLiveops({ sg: { ms: [{ at: 50, items: { food: 1 } }, { at: 5, items: { food: 2 } }] } }).sg.ms.map((m) => m.at), [5, 50]);
  assert.throws(() => C.normalizeLiveops({ sg: { ms: [{ at: 0, items: { food: 1 } }] } }), /needs a damage amount/);
  assert.ok(C.normalizeLiveops({ sg: { personal: [{ dmg: 5, items: { food: 1 } }] } }).sg.rank.length >= 3, "an old config without rank rows gets the default ranking");
  const SG = C.normalizeLiveops({ sg: { dpp: 1, bonusPer: 0.1, bonusCap: 0.3, alliance: [] } }).sg;
  assert.strictEqual(C.sgShare(SG, 1000, 1, 0.5), 1000); assert.strictEqual(C.sgShare(SG, 1000, 3, 0.5), 1200); assert.strictEqual(C.sgShare(SG, 1000, 10, 0.5), 1300, "bonus capped");
  assert.strictEqual(C.normalizeLiveops({ sg: { alliance: [{ dmg: 5, items: { gems: 1 } }] } }).sg.alliance[0].items.gems, 1);
});
t("v1625 event rewards on the server: gems allowed in rewards, never in shops; item switches; claim plan + period + once-only + gem cap", () => {
  assert.throws(() => C.normalizeLiveops({ shop: { items: [{ item: "gems", qty: 1, price: 5 }] } }), /can't sell gems/);
  assert.throws(() => C.normalizeLiveops({ arena: { shop: { items: [{ item: "gems", qty: 1, price: 5 }] } } }), /can't sell gems/);
  const M = C.normalizeItemModes({ phone: ["gems", "food", "nope", "food"], gemDay: 300 }); assert.deepStrictEqual(M.phone, ["food"]); assert.strictEqual(M.gemDay, 300);
  assert.strictEqual(C.itemServerPaid(M, "food"), false); assert.strictEqual(C.itemServerPaid(M, "wood"), true); assert.strictEqual(C.itemServerPaid({ off: true, phone: [] }, "wood"), false); assert.strictEqual(C.itemServerPaid({ off: true, phone: [] }, "gems"), true);
  const lo = C.normalizeLiveops({ cs: { parity: 1, tasks: [{ id: "a", kind: "kill", need: 5, items: { gems: 100, food: 50 } }], fin: { featured_shards: 2, gems: 400 } }, np: { days: 14, tasks: [{ id: "x", day: 3, kind: "th", items: { gems: 20 } }], chests: [{ day: 1, items: { np_shards: 2 } }] } });
  const day = 20800, wk = (dd) => Math.floor((dd + 3) / 7); let d0 = day; while (wk(d0) % 2 !== 1) d0++; const now = d0 * 86400000 + 3600000, w = wk(d0);
  const p = C.evClaimPlan(lo, "cs", w, "t:a", { now }); assert.deepStrictEqual(p.items, { gems: 100, food: 50 });
  assert.deepStrictEqual(C.evClaimPlan(lo, "cs", w, "fin", { now }).items, { ["shards_" + lo.fhw.hero]: 2, gems: 400 }, "featured shards turned into real shards");
  assert.throws(() => C.evClaimPlan(lo, "cs", w + 1, "t:a", { now }), /not running/); assert.throws(() => C.evClaimPlan(lo, "cs", w, "t:zzz", { now }), /no such reward/);
  assert.throws(() => C.evClaimPlan(lo, "cs", w - 1, "t:a", { now }), /not running/, "an off week is not claimable");
  const nextOff = (wk(d0) + 1) * 7 - 3; assert.ok(C.evClaimPlan(lo, "cs", w, "t:a", { now: (nextOff + 1) * 86400000 }), "a sprint claim still pays a day after it ended");
  const created = (day - 1) * 86400000 + 5000, ctx = (dd) => ({ now: dd * 86400000 + 1000, createdAt: created });
  assert.deepStrictEqual(C.evClaimPlan(lo, "np", 0, "d:1", ctx(day)).items, { shards_roran: 2 });
  assert.throws(() => C.evClaimPlan(lo, "np", 0, "t:x", ctx(day)), /no such reward/, "day 3 task locked on day 2");
  assert.deepStrictEqual(C.evClaimPlan(lo, "np", 0, "t:x", ctx(day + 1)).items, { gems: 20 });
  assert.throws(() => C.evClaimPlan(lo, "np", 0, "t:x", ctx(day + 20)), /not running/);
  const sp = C.normalizeLiveops({}), sd = sp.sp.start + 3, sk = 0;
  assert.ok(C.evClaimPlan(sp, "sp", sk, "1:free", { now: sd * 86400000 })); assert.throws(() => C.evClaimPlan(sp, "sp", sk, "1:prem", { now: sd * 86400000, prem: () => false }), /premium/);
  assert.deepStrictEqual(C.evClaimPlan(sp, "sp", sk, "1:prem", { now: sd * 86400000, prem: (k) => k === 0 }).items, { shards_halo7: 2, gems: 200 });
  const lw = C.normalizeLiveops({ wk: { heroes: ["kessa"], shards: 15 } }); assert.deepStrictEqual(C.evClaimPlan(lw, "wk", wk(sd), "kessa", { now: sd * 86400000 }).items, { shards_kessa: 15 });
  assert.throws(() => C.evClaimPlan(lw, "wk", wk(sd), "roran", { now: sd * 86400000 }), /no such reward/, "only a hero on the list");
  const r1 = C.decideEvClaim(null, p, "t:a", M, null, now); assert.strictEqual(r1.dup, false); assert.strictEqual(r1.gems, 100); assert.deepStrictEqual(r1.save, {}, "food is phone-paid");
  assert.strictEqual(C.decideEvClaim(r1.rec, p, "t:a", M, r1.gd, now).dup, true, "once only");
  const r2 = C.decideEvClaim(null, { items: { gems: 500, wood: 9 } }, "z", M, r1.gd, now); assert.strictEqual(r2.gems, 200); assert.strictEqual(r2.capped, 300); assert.deepStrictEqual(r2.save, { wood: 9 });
  assert.strictEqual(C.decideEvClaim(null, { items: { gems: 500 } }, "z", M, r2.gd, now + 86400000).gems, 300, "cap resets next UTC day");
});
t("v1628 activity gems: defaults, caps per day, switch, daily task gems raised", () => {
  const L = C.normalizeLiveops({}); assert.deepStrictEqual(L.ga.monster, { g: 20, n: 20 }); assert.strictEqual(L.ga.login.n, 1);
  assert.strictEqual(C.normalizeGA({ arena: { g: -5, n: 3 } }).arena.g, 60, "bad number falls back"); assert.strictEqual(C.normalizeGA({ arena: { g: 7, n: 3 } }).arena.n, 3);
  const now = 20800 * 86400000; let rec = null, tot = 0; for (let i = 0; i < 25; i++) { const r = C.decideGemAct(rec, "monster", L.ga, now); rec = r.ga; tot += r.gems; } assert.strictEqual(tot, 400, "20 x 20 then nothing");
  assert.strictEqual(C.decideGemAct(rec, "monster", L.ga, now + 86400000).gems, 20, "new day"); assert.strictEqual(C.decideGemAct(rec, "rally", L.ga, now).gems, 50, "own cap per activity");
  assert.strictEqual(C.decideGemAct(null, "arena", Object.assign({}, L.ga, { on: false }), now).gems, 0); assert.throws(() => C.decideGemAct(null, "nope", L.ga, now), /bad activity/);
  assert.strictEqual(C.DAILY_TASK_GEMS, 40); assert.strictEqual(C.DAILY_CHEST_GEMS, 500);
});
t("v2096 Arena: 5 attacks a day, extras after them, old settings upgraded, ties by who was first", () => {
  const D = C.normalizeLiveops({}), now = 20800 * 86400000 + 3600000; assert.strictEqual(D.arena.tries, 5); assert.deepStrictEqual(D.arena.ms.map((m) => m.at), [20, 40, 60, 100]); assert.deepStrictEqual(D.ga.arena, { g: 60, n: 5 });
  let f = { ax: 2 }, n = 0; for (let i = 0; i < 12; i++) { const u = C.arenaSpend(f, 5, now); if (!u) break; f = Object.assign({}, f, u); n++; } assert.strictEqual(n, 7, "5 + 2 extra"); assert.strictEqual(f.ax, 0);
  assert.strictEqual(C.arenaTries(f, 5, now).left, 0); assert.strictEqual(C.arenaTries(f, 5, now + 86400000).left, 5, "new UTC day");
  const old = JSON.parse(JSON.stringify(D)); delete old.arena.tries; [20, 60, 100, 160].forEach((at, i) => { old.arena.ms[i].at = at; }); old.ga.arena = { g: 30, n: 10 };
  const up = C.normalizeLiveops(old); assert.deepStrictEqual(up.arena.ms.map((m) => m.at), [20, 40, 60, 100]); assert.deepStrictEqual(up.ga.arena, { g: 60, n: 5 });
  old.arena.ms[3].at = 170; old.ga.arena = { g: 25, n: 8 }; const keep = C.normalizeLiveops(old); assert.strictEqual(keep.arena.ms[3].at, 170, "own numbers stay"); assert.deepStrictEqual(keep.ga.arena, { g: 25, n: 8 });
  const a = C.arenaSortKey("d", 20800, 150, now), b = C.arenaSortKey("d", 20800, 150, now + 60000), c = C.arenaSortKey("d", 20800, 160, now + 80000000); assert.ok(a > b && c > a && a < 151);
  const k = C.arenaKeys(now); const w = C.arenaSortKey("w", k.w, 150, now); assert.ok(w >= 150 && w < 151);
});
t("v2100 Arena season: gains, defence loss with a daily cap, bots' attack times, picking five", () => {
  assert.strictEqual(C.arenaGain(1000, 1000), 11); assert.strictEqual(C.arenaGain(1000, 1400), 13); assert.strictEqual(C.arenaGain(1400, 1000), 8);
  const now = 20800 * 86400000 + 5e6, wk = C.arenaKeys(now).w; let a = { pts: 1000, name: "A" }, d = { pts: 1000 }, lost = 0;
  for (let i = 0; i < 8; i++) { const r = C.arenaApply(a, d, true, wk, now + i); a = Object.assign(a, r.att); d = Object.assign(d, r.def); lost += r.lost; } assert.strictEqual(lost, 25); assert.strictEqual(d.pts, 975); assert.strictEqual(d.log.length, 8); assert.strictEqual(a.n, 8); assert.ok(a.pts > 1070);
  const l = C.arenaApply({ pts: 1000, sk: 1000.5 }, { pts: 1000 }, false, wk, now); assert.strictEqual(l.att.pts, 1000); assert.strictEqual(l.att.sk, undefined, "a lost attack keeps the place"); assert.strictEqual(l.def.pts, undefined); assert.strictEqual(l.def.log[0].w, 0);
  assert.strictEqual(C.arenaApply({ pts: 1000 }, { pts: 990 }, true, wk, now, 12).gain, 12, "the promised points"); assert.strictEqual(C.arenaApply({ pts: 1000 }, { pts: 990 }, true, wk, now, 99).gain, 13); assert.strictEqual(C.arenaApply({ pts: 1000 }, null, false, wk, now, 12).gain, 0); assert.strictEqual(C.arenaApply({ pts: 1000 }, { pts: 3 }, true, wk, now).def.pts, 0, "never below 0"); assert.strictEqual(C.arenaApply({ pts: 1000 }, Object.assign({}, d), true, wk, now + 86400000).lost, 5, "new day");
  assert.strictEqual(C.arenaBotDue("bot_a", 20800, 5, 20800 * 86400000 - 1), 0); assert.strictEqual(C.arenaBotDue("bot_a", 20800, 5, 20801 * 86400000 - 1), 5);
  const rows = Array.from({ length: 30 }, (_, i) => ({ o: "x" + i, pts: 1000 + i, pw: i === 7 ? 1 : 100 })); for (let i = 0; i < 40; i++) { const f = C.arenaPickFive(rows, 50, ["x1", "x2"], Math.random); assert.strictEqual(new Set(f.map((r) => r.o)).size, 5); assert.ok(f.some((r) => r.o === "x7")); assert.ok(!f.some((r) => r.o === "x1")); }
  assert.strictEqual(C.arenaBotTarget([{ o: "a", pts: 5, pw: 10 }, { o: "b", pts: 9, pw: 10 }, { o: "c", pts: 99, pw: 100 }], 50).o, "b"); assert.strictEqual(C.arenaBotTarget([{ o: "a", pts: 5, pw: 90 }, { o: "b", pts: 9, pw: 80 }], 50).o, "b");
});
t("v2081 page chests: Event Shop + Boss Rush pay once a UTC day, tunable, own cap each", () => {
  const L = C.normalizeLiveops({}), now = 20800 * 86400000; assert.deepStrictEqual(L.ga.shopchest, { g: 100, n: 1 }); assert.deepStrictEqual(L.ga.bosschest, { g: 100, n: 1 });
  let r = C.decideGemAct(null, "shopchest", L.ga, now); assert.strictEqual(r.gems, 100); assert.strictEqual(r.left, 0);
  assert.strictEqual(C.decideGemAct(r.ga, "shopchest", L.ga, now + 3600000).gems, 0, "once a day"); assert.strictEqual(C.decideGemAct(r.ga, "bosschest", L.ga, now).gems, 100, "own chest");
  assert.strictEqual(C.decideGemAct(r.ga, "shopchest", L.ga, now + 86400000).gems, 100, "back next UTC day");
  assert.strictEqual(C.normalizeGA({ bosschest: { g: 200, n: 1 } }).bosschest.g, 200, "admin can set 50 / 100 / 200"); assert.strictEqual(C.normalizeGA({ monster: { g: 5, n: 5 } }).shopchest.g, 100, "old configs get the default");
});
t("v1629 gems in the starting event rewards: same patch in the game and the admin page, every default event pays gems", () => {
  const html = fs.readFileSync(path.join(__dirname, "../../test/index.html"), "utf8"), adm = fs.readFileSync(path.join(__dirname, "../../admin/index.html"), "utf8");
  const pat = (src) => JSON.parse(src.match(/var LIVE_GEMS_PATCH = (\{.*\});/)[1]);
  assert.deepStrictEqual(pat(html), C.LIVE_GEMS_PATCH, "game patch = server patch"); assert.deepStrictEqual(pat(adm), C.LIVE_GEMS_PATCH, "admin patch = server patch");
  const L = C.normalizeLiveops({}); assert.strictEqual(L.cs.fin.gems, 600); assert.ok(L.cs.tasks.every((t) => t.items.gems === 50)); assert.strictEqual(L.np.chests.reduce((a, c) => a + (c.items.gems || 0), 0), 3200);
  assert.strictEqual(L.sp.levels.reduce((a, l) => a + (l.free.gems || 0), 0), 300); assert.strictEqual(L.sp.levels.reduce((a, l) => a + (l.prem.gems || 0), 0), 6000);
  assert.ok(L.sg.rank.every((t) => t.items.gems > 0) && L.sg.ms.every((t) => t.items.gems > 0) && L.sg.alliance.every((t) => t.items.gems > 0)); assert.strictEqual(L.arena.rankW[0].items.gems, 1000);
  ["arena", "ff", "br"].forEach((k) => assert.ok(L[k].ms.every((m) => m.items.gems > 0), k));
});
t("v1630 hero of your choice (pick_shards) in events: allowed alone or with items, resolved to a Weekly Chest hero only", () => {
  const ev = C.normalizeEvents([{ name: "7-Day Sign-in", goal: "signin", schedule: { type: "newplayer", days: 0 }, milestones: [{ items: { gems: 5 } }, { items: { pick_shards: 30, gems: 1000 } }, { items: { pick_shards: 3 } }] }])[0];
  assert.deepStrictEqual(ev.milestones[1].items, { gems: 1000, pick_shards: 30 }); assert.strictEqual(ev.milestones[2].labels.pick_shards, C.PICK_SHARDS_LABEL);
  assert.deepStrictEqual(C.resolvePickShards(ev.milestones[1].items, "kessa", C.WK_HEROES_DEFAULT), { gems: 1000, shards_kessa: 30 });
  assert.throws(() => C.resolvePickShards(ev.milestones[1].items, "", C.WK_HEROES_DEFAULT), /pick a hero/); assert.throws(() => C.resolvePickShards(ev.milestones[1].items, "gareth", C.WK_HEROES_DEFAULT), /can't be picked/);
  assert.deepStrictEqual(C.resolvePickShards({ gems: 1 }, null, []), { gems: 1 }, "no pick needed");
});
t("v1631 Welcome Back: detected after `away` days, day n opens on the n-th day back, cb_shards = the Welcome Back hero", () => {
  const L = C.normalizeLiveops({}), day = 20800, now = day * 86400000 + 5000;
  assert.deepStrictEqual(C.comebackCheck({ lastSeen: now - 8 * 86400000 }, L.cb, now), { start: day }); assert.strictEqual(C.comebackCheck({ lastSeen: now - 3 * 86400000 }, L.cb, now), null);
  assert.strictEqual(C.comebackCheck({}, L.cb, now), null, "new account"); assert.deepStrictEqual(C.comebackCheck({ lastSeen: now, cb: { start: day - 2 } }, L.cb, now), { start: day - 2 }, "still running");
  assert.strictEqual(C.comebackCheck({ lastSeen: now, cb: { start: day - 9 } }, L.cb, now), null, "over");
  assert.ok(C.evClaimPlan(L, "cb", day, "d:1", { now, createdAt: day })); assert.throws(() => C.evClaimPlan(L, "cb", day, "d:2", { now, createdAt: day }), /no such reward/);
  assert.deepStrictEqual(C.evClaimPlan(L, "cb", day, "d:7", { now: now + 6 * 86400000, createdAt: day }).items, { gems: 1000, shards_kessa: 30, item_chest_weapon: 1 });
  assert.throws(() => C.evClaimPlan(L, "cb", day, "d:1", { now: now + 10 * 86400000, createdAt: day }), /not running/); assert.throws(() => C.evClaimPlan(L, "cb", day, "d:1", { now, createdAt: null }), /not running/);
});
t("v1632 Hero Collection: steps checked against the saved heroes (stars = arms / 5), collection counts, not-yet = retry later (aborted)", () => {
  const L = C.normalizeLiveops({}), save = { heroes: { kessa: { owned: true, stars: 16 }, roran: { owned: true, stars: 2 }, lyra: { owned: true }, gareth: { owned: false, stars: 25 } } }, now = Date.now();
  assert.strictEqual(C.hcStars(save, "kessa"), 3); assert.strictEqual(C.hcStars(save, "gareth"), -1); assert.strictEqual(C.hcOwned(save).length, 3);
  assert.deepStrictEqual(C.evClaimPlan(L, "hc", 0, "h:kessa:1", { now, save }).items, { gems: 300, speedup_general_1h: 2 });
  assert.throws(() => C.evClaimPlan(L, "hc", 0, "h:kessa:2", { now, save }), (e) => e.code === "aborted"); assert.throws(() => C.evClaimPlan(L, "hc", 0, "h:gareth:0", { now, save }), (e) => e.code === "aborted");
  assert.ok(C.evClaimPlan(L, "hc", 0, "c:0", { now, save })); assert.throws(() => C.evClaimPlan(L, "hc", 0, "c:1", { now, save }), (e) => e.code === "aborted");
  assert.throws(() => C.evClaimPlan(L, "hc", 0, "h:nobody:0", { now, save }), /no such reward/); assert.throws(() => C.evClaimPlan(L, "hc", 1, "c:0", { now, save }), /not running/);
});
t("v1633 Seasonal Festivals: dated, no overlaps, claims only while one runs, period = its start day", () => {
  const L = C.normalizeLiveops({}); assert.strictEqual(L.fs.list.length, 2); assert.strictEqual(C.fsAt(L.fs, 20810).name, "Winter Festival"); assert.strictEqual(C.fsAt(L.fs, 20830), null);
  assert.deepStrictEqual(C.evClaimPlan(L, "fs", 20805, "ms:0", { now: 20810 * 86400000 }).items, { gems: 200, speedup_general_1h: 2 });
  assert.ok(C.evClaimPlan(L, "fs", 20805, "ms:0", { now: 20822 * 86400000 + 5 }), "a day after it ends still pays (grace)"); assert.throws(() => C.evClaimPlan(L, "fs", 20805, "ms:0", { now: 20830 * 86400000 }), /not running/);
  assert.throws(() => C.normalizeLiveops({ fs: { list: [{ name: "A", start: 100, end: 110, ms: [] }, { name: "B", start: 105, end: 120, ms: [] }] } }), /overlap/);
  assert.throws(() => C.normalizeLiveops({ fs: { list: [{ name: "A", start: 100, end: 90, ms: [] }] } }), /start and an end/);
});
t("v1635 cards: grants extend from the current end, daily once a day while active, one pick per milestone, pass_sp = this season", () => {
  const L = C.normalizeLiveops({}), day = 20800, now = day * 86400000 + 5, w = Math.floor((day + 3) / 7);
  const g1 = C.applyGrant({}, "card_weekly", L, now); assert.deepStrictEqual(g1.cards.weekly, { from: day, until: day + 7 });
  assert.deepStrictEqual(C.applyGrant(g1, "card_weekly", L, now + 2 * 86400000).cards.weekly, { from: day, until: day + 14 }, "buying again adds days");
  assert.deepStrictEqual(C.applyGrant(g1, "card_monthly", L, now).cards.monthly, { from: day, until: day + 30 });
  assert.ok(C.evClaimPlan(L, "cdd", day, "weekly", { now, cards: g1.cards })); assert.throws(() => C.evClaimPlan(L, "cdd", day, "monthly", { now, cards: g1.cards }), /card not active/);
  assert.throws(() => C.evClaimPlan(L, "cdd", day + 8, "weekly", { now: now + 8 * 86400000, cards: g1.cards }), /card not active/);
  const p = C.evClaimPlan(L, "cdp", w, "2:1", { now, cards: g1.cards }); assert.strictEqual(p.ref, "2"); assert.deepStrictEqual(p.items, { ["shards_" + L.fhw.hero]: 10 });
  const r = C.decideEvClaim(null, p, p.ref, L.items, null, now); assert.strictEqual(C.decideEvClaim(r.rec, C.evClaimPlan(L, "cdp", w, "2:0", { now, cards: g1.cards }), "2", L.items, r.gd, now).dup, true, "other choice of the same milestone = already claimed");
  assert.throws(() => C.evClaimPlan(L, "cdp", w, "0:0", { now, cards: {} }), /card not active/);
  assert.deepStrictEqual(C.applyGrant({}, "pass_sp", L, (L.sp.start + 3) * 86400000), { spPrem: 0 }); assert.strictEqual(C.normalizePack({ name: "x", items: { gems: 1 }, grant: "nope" }).grant, "");
});
t("v1636 Hero Shop: gems taken on the server, weekly stock per player, featured shards resolved, no gems for sale", () => {
  const L = C.normalizeLiveops({}), now = 20800 * 86400000; const r = C.decideHeroShop(null, L.hs, "kessa", 2, 500, L, now);
  assert.strictEqual(r.gems, 300); assert.deepStrictEqual(r.items, { shards_kessa: 2 }); assert.strictEqual(r.left, 18);
  assert.throws(() => C.decideHeroShop(r.hs, L.hs, "kessa", 19, 1e6, L, now), /sold out/); assert.strictEqual(C.decideHeroShop(r.hs, L.hs, "kessa", 19, 1e6, L, now + 7 * 86400000).left, 1, "refills next week");
  assert.throws(() => C.decideHeroShop(null, L.hs, "kessa", 1, 99, L, now), /not_enough_gems/); assert.throws(() => C.normalizeLiveops({ hs: { items: [{ item: "gems", price: 1 }] } }), /can't sell gems/);
  assert.deepStrictEqual(C.decideHeroShop(null, L.hs, "feat", 1, 100, L, now).items, { ["shards_" + L.fhw.hero]: 1 });
});
t("v1842 Overlord gear: costs match the game, upgrade / reset rules", () => {
  const html = fs.readFileSync(path.join(__dirname, "../../test/index.html"), "utf8");
  const gameCost = JSON.parse(html.match(/var GOV_GEAR_COST = (\[[^\]]*\]);/)[1]);
  assert.deepStrictEqual(C.GEAR_COST, gameCost, "server GEAR_COST = game GOV_GEAR_COST");
  assert.ok(/var GOV_GEAR_UNLOCK_TH = 22;/.test(html) && C.GEAR_UNLOCK_TH === 22);
  C.GEAR_PIECES.forEach((k) => assert.ok(new RegExp("\\n  " + k + ":\\s+\\{ label:").test(html), "piece " + k + " exists in the game"));
  assert.throws(() => C.decideGearUpgrade({ arcsteel: 1e9 }, "cannon", 21), /locked/);
  assert.throws(() => C.decideGearUpgrade({ arcsteel: 1e9 }, "nope", 30), /bad_piece/);
  assert.throws(() => C.decideGearUpgrade({ arcsteel: 10 }, "cannon", 22), /not_enough/);
  let w = { arcsteel: 30000 };
  const a = C.decideGearUpgrade(w, "cannon", 22); assert.strictEqual(a.step, 0); assert.strictEqual(a.arcsteel, 30000 - C.GEAR_COST[0]);
  w = { arcsteel: a.arcsteel, govGear: a.govGear }; const b = C.decideGearUpgrade(w, "cannon", 22); assert.strictEqual(b.step, 1); assert.strictEqual(b.govGear.cannon, 1);
  assert.throws(() => C.decideGearUpgrade({ arcsteel: 1e12, govGear: { boss: 39 } }, "boss", 30), /maxed/);
  assert.throws(() => C.decideGearReset({ arcsteel: 0, govGear: { cannon: 1 } }, "cannon"), /no_reset_item/);
  assert.throws(() => C.decideGearReset({ gearReset: 1 }, "cannon"), /nothing_to_reset/);
  const rs = C.decideGearReset({ arcsteel: b.arcsteel, govGear: b.govGear, gearReset: 2 }, "cannon");
  assert.strictEqual(rs.arcsteel, 30000, "full refund"); assert.strictEqual(rs.gearReset, 1); assert.strictEqual(rs.govGear.cannon, undefined);
  assert.strictEqual(C.ITEMS.arcsteel.kind, "wallet"); assert.strictEqual(C.ITEMS.gearReset.kind, "wallet");
});
t("v1965 trade ships: roll, reroll, send, raid, claim", () => {
  let seed = 1; const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const now = 1.9e12, day = C.tradeDay(now);
  // rarity odds: the first roll follows row 0 (~5% Legendary), rerolls get gentler odds up to row 4; never a guaranteed Legendary
  const cnt = (k) => { const c = { c: 0, r: 0, e: 0, l: 0 }; for (let i = 0; i < 20000; i++) c[C.tradePickRarity(k, rng)]++; return c; };
  const c0 = cnt(0), c9 = cnt(9); assert.ok(Math.abs(c0.l / 20000 - 0.05) < 0.01 && Math.abs(c0.c / 20000 - 0.5) < 0.02, JSON.stringify(c0));
  assert.ok(Math.abs(c9.l / 20000 - 0.13) < 0.015 && c9.c > 0, JSON.stringify(c9));
  // cargo: slot count by rarity, every item is a catalogue item, Essence about 1 slot in 4, nothing impossible (no gems / chests on Common)
  let ess = 0, slots = 0;
  C.TRADE_RAR.forEach((r) => { for (let i = 0; i < 400; i++) { const c = C.tradeRollCargo(r, 20, rng); assert.strictEqual(c.length, C.TRADE_SLOTS[r]);
    c.forEach((x) => { assert.ok(C.ITEMS[x.i], "catalogue item " + x.i); assert.ok(x.n >= 1 && Number.isInteger(x.n)); slots++; if (x.i === "essence") ess++;
      if (r === "c") assert.ok(x.i !== "gems" && !/chest/.test(x.i)); }); } });
  assert.ok(Math.abs(ess / slots - 0.25) < 0.04, "essence share " + ess / slots);
  assert.strictEqual(C.ITEMS.essence.kind, "save"); assert.strictEqual(C.ITEMS.essence.path, "training.essence"); assert.strictEqual(C.ITEMS.tradeVoucher.kind, "wallet");
  // roll is kept until sent / rerolled; the first reroll is free, then voucher or 200 gems
  const a = C.decideTradeRoll(null, 20, now, rng); assert.ok(a.trade.roll && a.trade.roll.k === 0 && a.trade.d === day);
  const a2 = C.decideTradeRoll(a.trade, 20, now, rng); assert.deepStrictEqual(a2.trade.roll, a.trade.roll);
  const b = C.decideTradeReroll(a.trade, "gems", { gems: 0 }, 20, now, rng); assert.strictEqual(b.cost, "free"); assert.strictEqual(b.trade.roll.k, 1);
  /* v2080: rolled ahead - the reroll gives exactly the result the game was already shown (nx), and the next one is ready again */
  assert.strictEqual(a.trade.nx.k, 1); assert.strictEqual(a.trade.fs.k, 0); assert.deepStrictEqual(b.trade.roll, a.trade.nx); assert.strictEqual(b.trade.nx.k, 2); assert.deepStrictEqual(b.trade.fs, a.trade.fs);
  assert.throws(() => C.decideTradeReroll(b.trade, "gems", { gems: 199 }, 20, now, rng), /not_enough_gems/);
  assert.throws(() => C.decideTradeReroll(b.trade, "voucher", { gems: 999 }, 20, now, rng), /no_voucher/);
  assert.throws(() => C.decideTradeReroll(b.trade, "", { gems: 999 }, 20, now, rng), /pay_how/);
  const g = C.decideTradeReroll(b.trade, "gems", { gems: 450 }, 20, now, rng); assert.strictEqual(g.gems, 250); assert.strictEqual(g.trade.roll.k, 2);
  const v = C.decideTradeReroll(g.trade, "voucher", { gems: 0, tradeVoucher: 2 }, 20, now, rng); assert.strictEqual(v.tradeVoucher, 1); assert.strictEqual(v.cost, "voucher");
  // send: 2 on the road at once, 4 a day, forts 0-15, neighbouring fort, 3 h
  assert.throws(() => C.decideTradeSend(v.trade, 16, { uid: "a" }, "s0", now, rng), /bad_fort/);
  let tr = v.trade; const ships = [];
  for (let i = 0; i < 2; i++) { if (!tr.roll) tr = C.decideTradeRoll(tr, 20, now, rng).trade; const fs0 = tr.fs; const s = C.decideTradeSend(tr, 15, { uid: "a", name: "Harley<b>", power: 5000, th: 20 }, "s" + i, now, rng); tr = s.trade; ships.push(s.ship);
    assert.deepStrictEqual(tr.roll, fs0, "v2080: the next ship is the one rolled ahead"); assert.strictEqual(tr.nx.k, 1); assert.ok(tr.fs && tr.fs !== fs0);
    assert.ok(s.ship.to === 14 || s.ship.to === 0); assert.strictEqual(s.ship.t1 - s.ship.t0, 3 * 3600 * 1000); assert.strictEqual(s.ship.rn, 0); }
  tr = C.decideTradeRoll(tr, 20, now, rng).trade;
  assert.throws(() => C.decideTradeSend(tr, 1, { uid: "a" }, "s2", now + 1000, rng), /road_full/);
  const later = now + 3 * 3600 * 1000 + 1;
  /* v2080: arrived ships keep their slots until collected */
  assert.throws(() => C.decideTradeSend(tr, 1, { uid: "a" }, "s2", later, rng), /collect_first/);
  tr = C.decideTradeClaim(ships[0], tr, "a", "s0", later).trade; assert.strictEqual(tr.out.length, 1); /* collecting one frees its slot */
  let s3 = C.decideTradeSend(tr, 1, { uid: "a" }, "s2", later, rng); assert.strictEqual(s3.trade.sent, 3);
  assert.throws(() => C.decideTradeSend(s3.trade, 1, { uid: "a" }, "s3", later, rng), /collect_first/); /* s1 arrived but not collected, s2 sailing */
  let tr4 = C.decideTradeClaim(ships[1], s3.trade, "a", "s1", later).trade; tr4 = C.decideTradeSend(tr4, 1, { uid: "a" }, "s3", later, rng).trade;
  assert.ok(tr4.roll && tr4.roll.k === 0, "v2080: tomorrow's first ship is ready already");
  assert.throws(() => C.decideTradeRoll(tr4, 20, later, rng), /no_ships_left/);
  assert.strictEqual(C.decideTradeRoll(tr4, 20, later + 86400000, rng).trade.sent, 0, "new day, new ships");
  /* v2113: a ship's formation (and its heroes) can't be on two ships at sea at once */
  const sv = { heroes: { gareth: { owned: true }, lyra: { owned: true }, kessa: { owned: false } } }, T0 = C.tradeTeam({ fm: 0, fn: "A<b>", heroes: ["gareth", "kessa", "zzz"], fort: 2 }, sv), T1 = C.tradeTeam({ fm: 1, heroes: ["lyra"], fort: 9 }, sv);
  assert.deepStrictEqual(T0, { fm: 0, fn: "Ab", fh: ["gareth"], ff: 2 }); assert.deepStrictEqual(T1, { fm: 1, fn: "Formation 2", fh: ["lyra"], ff: 0 }); assert.strictEqual(C.tradeTeam({ heroes: ["gareth"] }, sv), null);
  const q1 = C.decideTradeSend(C.decideTradeRoll({}, 20, now, rng).trade, 1, { uid: "a", team: T0 }, "q1", now, rng); assert.deepStrictEqual([q1.ship.fm, q1.ship.fh, q1.ship.ff, q1.trade.out[0].fm], [0, ["gareth"], 2, 0]);
  assert.throws(() => C.decideTradeSend(q1.trade, 1, { uid: "a", team: T0 }, "q2", now, rng), /formation_at_sea/);
  assert.throws(() => C.decideTradeSend(q1.trade, 1, { uid: "a", team: Object.assign({}, T1, { fh: ["lyra", "gareth"] }) }, "q2", now, rng), /hero_at_sea/);
  assert.strictEqual(C.decideTradeSend(q1.trade, 1, { uid: "a", team: T1 }, "q2", now, rng).trade.out.length, 2);
  assert.strictEqual(C.decideTradeSend(q1.trade, 1, { uid: "a", team: T0 }, "q2", later, rng).trade.out.length, 2, "free again once it has arrived");
  // raids: not your own, not your alliance, not after arrival, once per raider per ship, 2 wins per ship, 4 wins a day
  const ship = ships[0];
  assert.throws(() => C.decideTradeRaid(ship, null, { uid: "a" }, true, false, now + 5, rng), /own_ship/);
  assert.throws(() => C.decideTradeRaid(ship, null, { uid: "b" }, true, true, now + 5, rng), /ally_ship/);
  assert.throws(() => C.decideTradeRaid(ship, null, { uid: "b" }, true, false, ship.t1, rng), /arrived/);
  const lose = C.decideTradeRaid(ship, null, { uid: "b" }, false, false, now + 5, rng); assert.strictEqual(lose.took.length, 0); assert.strictEqual(lose.shipPatch.rn, undefined);
  assert.throws(() => C.decideTradeRaid(Object.assign({}, ship, lose.shipPatch), null, { uid: "b" }, true, false, now + 6, rng), /tried/);
  const w1 = C.decideTradeRaid(ship, null, { uid: "c" }, true, false, now + 5, rng), s1 = Object.assign({}, ship, w1.shipPatch);
  assert.strictEqual(s1.rn, 1); assert.ok(w1.entry.p >= 10 && w1.entry.p <= 40);
  ship.c.forEach((x, i) => { const took = (w1.took.find((y) => y.i === x.i && y.n === x.n - s1.c[i].n) || { n: 0 }).n; assert.strictEqual(s1.c[i].n + took, x.n); assert.ok(took <= Math.floor(x.n * 0.4)); });
  const w2 = C.decideTradeRaid(s1, null, { uid: "d" }, true, false, now + 7, rng), s2 = Object.assign({}, s1, w2.shipPatch);
  assert.throws(() => C.decideTradeRaid(s2, null, { uid: "e" }, true, false, now + 8, rng), /raided_out/);
  assert.ok(s2.c.every((x, i) => x.n >= Math.ceil(ship.c[i].n * 0.36) - 1), "the owner keeps at least ~36%");
  assert.throws(() => C.decideTradeRaid(ships[1], { d: day, raids: 4 }, { uid: "c" }, true, false, now + 9, rng), /no_raids_left/);
  // claim: owner only, after arrival, items = what's left; the ship leaves my list
  assert.throws(() => C.decideTradeClaim(s2, tr, "a", "s0", now + 5), /not_arrived/);
  assert.throws(() => C.decideTradeClaim(s2, tr, "b", "s0", ship.t1), /not_yours/);
  const cl = C.decideTradeClaim(s2, s3.trade, "a", "s0", ship.t1); assert.deepStrictEqual(cl.items, C.tradeTotals(s2.c)); assert.ok(!cl.trade.out.some((x) => x.id === "s0"));
  assert.strictEqual(cl.trade.h[0].k, "claim"); assert.strictEqual(cl.trade.h[0].raids.length, 2);
  /* v1986: History keeps 15 reports, each raid with the server's fight (cleaned) for the full battle report */
  const fr = C.decideTradeRaid(ship, null, { uid: "z", name: "Zed", tag: "ZZ" }, true, false, now + 5, rng, { ap: 9000, dp: 4000, aLeft: 5000.6, dLeft: 0, ah: [["gareth", 40], ["<b>", 9]], dh: [["lyra", 7]], ar: 2, dr: 0.12 });
  assert.deepStrictEqual(fr.trade.w[0].f, { ap: 9000, dp: 4000, al: 5001, dl: 0, ah: [["gareth", 40]], dh: [["lyra", 7]], ar: 0.95, dr: 0.12 });
  assert.strictEqual(fr.trade.w[0].o, ship.o); assert.ok(fr.trade.w[0].c0.length > 0);
  let ht = null; for (let i = 0; i < 20; i++) ht = C.decideTradeRaid(Object.assign({}, ship, { rd: [], rn: 0 }), ht, { uid: "q" + i }, false, false, now + 5, rng).trade; assert.strictEqual(ht.w.length, 15);
  /* v1990: two report types - raids go to Warfare (w), not the trade Reports (h); the ship's owner gets a Defense entry at once; each side's power snapshot is kept, cleaned */
  assert.strictEqual(fr.trade.h.length, 0, "a raid is not a trade report"); assert.strictEqual(fr.entry.f, undefined, "the fight is no longer stored on the ship");
  const od = fr.ownerTrade.w[0]; assert.strictEqual(od.k, "def"); assert.strictEqual(od.w, false, "the raider won -> Defense Defeat"); assert.strictEqual(od.o, "z"); assert.strictEqual(od.on, "Zed"); assert.strictEqual(od.ot, "ZZ"); assert.strictEqual(od.f.ap, 9000); assert.deepStrictEqual(od.took, fr.took);
  const lo = C.decideTradeRaid(ship, null, { uid: "y" }, false, false, now + 5, rng, null, { d: 0, h: [{ t: 1, k: "claim" }] }); assert.strictEqual(lo.ownerTrade.w[0].w, true, "raider lost -> Defense Victory"); assert.strictEqual(lo.ownerTrade.h.length, 1, "the owner's reports are kept");
  const inf = C.decideTradeRaid(ship, null, { uid: "x" }, true, false, now + 5, rng, { ap: 1, dp: 1, ai: { pw: 123456.7, pb: { heroes: 50, evil: 9 }, heroes: [["kessa", 70, 12], ["<i>", 1, 1]], weapons: [["railgun", 30]], cards: ["<b>Keen Edge</b>"], equip: [[1, 2, 3.33, 4, 5, 6, 7]], gear: { troop: 5, "x y": 2 }, esper: "volt", bonus: { atk: 12.345 }, junk: "x".repeat(9999) } }).trade.w[0].f;
  assert.strictEqual(inf.ai.pw, 123457); assert.strictEqual(inf.ai.pb.evil, undefined); assert.deepStrictEqual(inf.ai.heroes, [["kessa", 70, 12]]); assert.strictEqual(inf.ai.cards[0], "bKeen Edge/b"); assert.strictEqual(inf.ai.equip[0].length, 6);
  assert.deepStrictEqual(inf.ai.gear, { troop: 5 }); assert.strictEqual(inf.ai.bonus.atk, 12.3); assert.strictEqual(inf.ai.junk, undefined); assert.strictEqual(inf.di, undefined);
  assert.strictEqual(C.decideTradeRaid(ship, null, { uid: "w" }, true, false, now + 5, rng, { ap: 1, dp: 1, arena: true }).trade.w[0].f.v, 2, "v1993: an Arena fight is marked"); assert.strictEqual(inf.v, undefined);
  assert.deepStrictEqual(C.TRADE_WALLET_ITEMS.filter((k) => C.ITEMS[k].kind === "wallet"), C.TRADE_WALLET_ITEMS);
});

t("v1969 Alliance Siege: claims wait for the last rallies, then lock", () => {
  const end = 1.9e12, h = { end, busy: { a: "r1", b: "r1" } }, S = C.SG_SETTLE_MS;
  assert.strictEqual(C.sgClaimState(h, end - 1), "early");
  assert.strictEqual(C.sgClaimState(h, end + 1000), "counting", "a rally is still marching");
  assert.strictEqual(C.sgClaimState({ end, busy: {} }, end + 1000), "open", "everything settled");
  assert.strictEqual(C.sgClaimState(h, end + S + 1), "open", "settle time is over - unsettled rallies count for nothing");
  assert.strictEqual(C.sgHitTooLate(h, end + S - 1), false); assert.strictEqual(C.sgHitTooLate(h, end + S + 1), true);
  assert.ok(S >= 5 * 60000 && S <= 30 * 60000);
});

t("v1970 daily task gems need the task done in the saved game today (Arena: + 3 server fight tickets)", () => {
  const now = 1.9e12, day = Math.floor(now / 86400000), sv = (p, d) => ({ daily: { day: d == null ? day : d, p } });
  assert.strictEqual(C.dailyTaskDone(null, "login", now), false);
  assert.strictEqual(C.dailyTaskDone(sv({ login: 1 }), "login", now), true);
  assert.strictEqual(C.dailyTaskDone(sv({ login: 1 }, day - 1), "login", now), false, "yesterday's progress doesn't count");
  assert.strictEqual(C.dailyTaskDone(sv({ tickets: 14 }), "tickets", now), false); assert.strictEqual(C.dailyTaskDone(sv({ tickets: 15 }), "tickets", now), true);
  assert.strictEqual(C.dailyTaskDone(sv({ arena: 3 }), "arena", now, 2), false, "the save says 3 fights but the server gave 2 tickets");
  assert.strictEqual(C.dailyTaskDone(sv({ arena: 3 }), "arena", now, 3), true);
  Object.keys(C.DAILY_TASK_NEED).forEach((k) => assert.ok(C.DAILY_TASK_NEED[k] >= 1));
  /* v2182: gather / train count amounts; a record without v: 2 (an older game) still counts trips / batches */
  const v2 = (p) => ({ daily: { day, v: 2, p } });
  assert.strictEqual(C.dailyTaskDone(v2({ gather: 199999 }), "gather", now), false); assert.strictEqual(C.dailyTaskDone(v2({ gather: 200000 }), "gather", now), true);
  assert.strictEqual(C.dailyTaskDone(v2({ train: 299 }), "train", now), false); assert.strictEqual(C.dailyTaskDone(v2({ train: 300 }), "train", now), true);
  assert.strictEqual(C.dailyTaskDone(sv({ gather: 2 }), "gather", now), true); assert.strictEqual(C.dailyTaskDone(sv({ gather: 1 }), "gather", now), false); assert.strictEqual(C.dailyTaskDone(sv({ train: 1 }), "train", now), true);
});
t("v1971 bots: resources refill and a raid takes 10%; fixed shares of the four levels; ships about half the days", () => {
  const now = 1.9e12, sv = { stashCap: { food: 1000, wood: 1000, stone: 200, gold: 50 }, stash: { food: 1000, wood: 1000, stone: 200, gold: 50 }, stashT: now };
  const a = C.decideBotLoot(sv, now); assert.deepStrictEqual(a.loot, { food: 100, wood: 100, stone: 20, gold: 5 });
  const s2 = Object.assign({}, sv, a.patch); assert.strictEqual(C.botStashAt(s2, now + C.BOT_STASH_FULL_MS).food, 1000, "full again after 8 h");
  assert.ok(C.botStashAt(s2, now + C.BOT_STASH_FULL_MS / 10).food > 900);
  { const n = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) { const t2 = C.botTierOf("bot_" + i); assert.strictEqual(t2, C.botTierOf("bot_" + i)); n[t2]++; } [0.3, 0.3, 0.25, 0.15].forEach((m, i) => assert.ok(Math.abs(n[i] / 4000 - m) < 0.03, "share " + n)); }
  { const L = C.botTierList(80); assert.deepStrictEqual([0, 1, 2, 3].map((x) => L.filter((y) => y === x).length), [24, 24, 20, 12]); }
  let go = 0; for (let d = 0; d < 2000; d++) { const p2 = C.botShipPlan("bot_x", 20000 + d); if (p2) { go++; assert.ok(p2.at >= (20000 + d) * 86400000 && p2.at < (20001 + d) * 86400000); } }
  assert.ok(go > 850 && go < 1150, "about half the days: " + go);
  assert.strictEqual(C.botDay({ startAt: now }, now), 1); assert.strictEqual(C.botDay({ startAt: now }, now + 6.5 * 86400000), 7); assert.strictEqual(C.botDay({ startAt: now }, now + 400 * 86400000), C.BOT_GROW_END); assert.strictEqual(C.botDay({}, now), 1);
});
t("v1972 base names: trimmed, no tags / control characters, max 20", () => {
  assert.strictEqual(C.baseName("  Nessa   Frost "), "Nessa Frost"); assert.strictEqual(C.baseName("<b>Bob</b>"), "bBob/b"); assert.strictEqual(C.baseName("x".repeat(40)).length, 20); assert.strictEqual(C.baseName(null), "");
  assert.deepStrictEqual(C.patchEntry({ owner: "u1", pn: "Bob", sk: "castle" }), { o: "u1", sk: "castle", pn: "Bob" });
});
t("v2087 mailbox cap: 50 per category, oldest first, unclaimed rewards exempt", () => {
  const mk = (id, cat, sentAt, items, claimedAt) => ({ id: id, category: cat, sentAt: sentAt, items: items || {}, claimedAt: claimedAt });
  // 60 plain war reports -> newest 50 kept, oldest 10 deleted
  let mails = []; for (let i = 0; i < 60; i++) mails.push(mk("w" + i, "wars", 1000 + i));
  let del = C.trimMail(mails, 50);
  assert.strictEqual(del.length, 10, "10 oldest wars trimmed");
  assert.deepStrictEqual(del.slice().sort(), ["w0", "w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8", "w9"].sort(), "the 10 OLDEST go");
  // caps are per category: 60 wars + 60 system -> 10 + 10 deleted, each category independent
  for (let i = 0; i < 60; i++) mails.push(mk("s" + i, "system", 1000 + i));
  assert.strictEqual(C.trimMail(mails, 50).length, 20, "per-category: 10 wars + 10 system");
  // unclaimed rewards are exempt and not counted; claimed rewards and message-only ARE counted
  mails = [];
  for (let i = 0; i < 70; i++) mails.push(mk("r" + i, "alliance", 2000 + i, { gems: 100 })); // all rewards, all UNCLAIMED
  assert.strictEqual(C.trimMail(mails, 50).length, 0, "unclaimed rewards never deleted, even past the cap");
  mails.forEach((m, i) => { if (i < 70) m.claimedAt = 3000 + i; }); // now all claimed
  assert.strictEqual(C.trimMail(mails, 50).length, 20, "claimed rewards are trimmable: 70 - 50 = 20");
  // a mix: 50 unclaimed rewards (exempt) + 55 claimed -> only the claimed get capped to 50, so 5 deleted; exempt untouched
  mails = [];
  for (let i = 0; i < 50; i++) mails.push(mk("u" + i, "wars", 5000 + i, { gems: 10 })); // exempt
  for (let i = 0; i < 55; i++) mails.push(mk("c" + i, "wars", 4000 + i, { gems: 10 }, 9000 + i)); // claimed, older
  del = C.trimMail(mails, 50);
  assert.strictEqual(del.length, 5, "only the claimed overflow (55-50) is cut");
  assert.ok(del.every((id) => /^c/.test(id)), "never an exempt (unclaimed) mail");
  assert.strictEqual(C.MAIL_CAP, 50);
});
t("v2088 unclaimed daily tasks / chests are mailed at the day change", () => {
  const day = 20000, now = (day + 1) * 86400000 + 3600000, ok = () => undefined, hero = (h) => h === "kessa";
  // nothing unclaimed -> null; current or future day -> null
  assert.strictEqual(C.decideDailyMissed({ day, p: { login: 1 }, c: ["login"], ch: [] }, {}, now, ok, hero), null);
  assert.strictEqual(C.decideDailyMissed({ day: day + 1, p: { login: 1 }, c: [] }, {}, now, ok, hero), null);
  // 2 done-but-unclaimed tasks (login, build) + 1 unfinished (monster 1/3): only the 2 done are mailed
  let r = C.decideDailyMissed({ day, p: { login: 1, build: 1, monster: 1 }, c: [], ch: [] }, {}, now, ok, hero);
  assert.deepStrictEqual(r.tasks.sort(), ["build", "login"]);
  assert.strictEqual(r.items.gems, 80); assert.strictEqual(r.items.valor, 200); assert.strictEqual(r.items.weapon_tickets, 1, "10 new tickets = 1 old");
  assert.deepStrictEqual(r.chests, [], "chests count CLAIMED points only");
  // already mailed that day -> null (a day mails once)
  assert.strictEqual(C.decideDailyMissed({ day, p: { login: 1 }, c: [] }, { dmail: day }, now, ok, hero), null);
  // gems the server already paid for a task are not paid again (the rest of the task reward still comes)
  r = C.decideDailyMissed({ day, p: { build: 1 }, c: [] }, { daily: { d: day, t: ["build"], c: false } }, now, ok, hero);
  assert.ok(!r.items.gems); assert.strictEqual(r.items.valor, 100);
  // claimed tasks worth 100 points, no chest opened -> all 5 chests mailed with their rewards
  const all = ["arena", "monster", "gather", "train", "build", "research", "levelup", "speedup", "login", "chest", "recon", "tickets"];
  r = C.decideDailyMissed({ day, p: {}, c: all, ch: [], res: { food: 12345, wood: 9e9 }, sh: "kessa", tok: [5, 5, 5, 5, 500] }, {}, now, ok, hero);
  assert.deepStrictEqual(r.chests, [0, 1, 2, 3, 4]);
  assert.strictEqual(r.items.speedup_general_5m, 4); assert.strictEqual(r.items.speedup_healing_5m, 10, "v2166: 1 + 1 + 2 + 2 + 4 Healing"); assert.strictEqual(r.items.weapon_tickets, 2, "chest 1: 20 tickets = 2 old");
  assert.strictEqual(r.items.conquest_books, 1); assert.strictEqual(r.items.shards_kessa, 3);
  assert.strictEqual(r.items.food, 12345); assert.strictEqual(r.items.wood, 2e6, "resource amount capped");
  assert.strictEqual(r.items.gems, 500); assert.strictEqual(r.items.item_ufrag_epic, 1); assert.strictEqual(r.items.event_tokens, 120, "tokens capped per chest");
  // the 100-point chest's gems already paid -> no gems again; a hero the player can't get shards for is skipped
  r = C.decideDailyMissed({ day, p: {}, c: all, ch: [0, 1, 2, 3], sh: "nobody" }, { daily: { d: day, t: [], c: true } }, now, ok, hero);
  assert.deepStrictEqual(r.chests, [4]); assert.ok(!r.items.gems); assert.strictEqual(r.items.item_ufrag_epic, 1);
  // the Arena task needs its server fight tickets when the server can still tell
  r = C.decideDailyMissed({ day, p: { arena: 3 }, c: [] }, {}, now, () => false, hero);
  assert.strictEqual(r, null, "Arena without server fights is not mailed");
  // every mailed item id is in the catalogue (normalizeItems would throw otherwise)
  r = C.decideDailyMissed({ day, p: { login: 1 }, c: all.filter((x) => x !== "login"), ch: [], res: {}, sh: "kessa", tok: [1, 1, 1, 1, 1] }, {}, now, ok, hero);
  assert.ok(C.makeMail("x", "y", r.items, "server", now, "system"));
});
t("v2176 resource packs: opening a pile is no jump, inventing one is, extras follow the level", () => {
  const base = () => ({ resources: { food: 1000, wood: 1000, stone: 1000, gold: 1000 }, items: {} }), bad = (b, a, dt) => C.checkSave(b, a, dt || 60).reasons.filter((x) => /^(food|wood|stone|gold) \+/.test(x));
  let b = base(), a = base(); b.items = { res_gold_1000000: 900, res_food_1000000: 900 }; a.items = {}; a.resources.gold += 9e8; a.resources.food += 9e8; assert.deepStrictEqual(bad(b, a), [], "opened 900M of each");
  a = base(); a.items = { res_gold_1000000: 900 }; assert.ok(bad(base(), a).length, "900M gold in packs out of nowhere");
  b = base(); b.items = { supply_100000: 5000 }; a = base(); a.items = {}; a.resources.wood += 5e8; assert.deepStrictEqual(bad(b, a), [], "5,000 supply chests opened");
  const mail = (lv) => C.decideDailyMissed({ day: C.utcDay(Date.now() - 864e5), p: {}, c: ["arena", "monster", "gather", "train", "build", "research", "levelup", "speedup", "login", "chest", "recon", "tickets"], ch: [], xl: 30 }, {}, Date.now(), () => true, () => true, lv);
  const lo = mail(5), hi = mail(20); if (lo && hi) { assert.ok(hi.items.stone > lo.items.stone && lo.items.stone > 0, "missed chests mail the packs of that level"); C.makeMail("x", "y", hi.items, "server", Date.now(), "system"); }
});
t("v2177 all-time top-up ladders count purchases from before the ladder; lifetime totals", () => {
  const T = Date.UTC(2026, 9, 8, 10), life = { id: "lf", period: "lifetime", tiers: [{ points: 1000, items: { gems: 5 } }, { points: 9000, items: { gems: 9 } }] }, day = { id: "dd", period: "daily", tiers: [{ points: 100, items: { gems: 1 } }] };
  let t0 = C.addTopup(null, [], 5000, T); assert.strictEqual(t0.life, 5000);
  let r = C.decideTopupClaim(t0, life, 0, T); assert.deepStrictEqual(r.items, { gems: 5 }); assert.ok(C.decideTopupClaim(r.topup, life, 0, T).dup, "once"); assert.throws(() => C.decideTopupClaim(r.topup, life, 1, T), /not enough/);
  t0 = C.addTopup(r.topup, [life, day], 4000, T); assert.strictEqual(t0.l.lf.n, 9000); assert.deepStrictEqual(t0.l.lf.c, [0]); assert.strictEqual(t0.l.dd.n, 4000, "daily only counts today"); assert.ok(!C.decideTopupClaim(t0, life, 1, T).dup);
  assert.throws(() => C.decideTopupClaim({ life: 5000, l: {} }, day, 0, T), /not enough/, "other ladders start at zero");
  const L = C.lifetimeTotals([{ item: "gems", delta: -300, reason: "x" }, { item: "gems", delta: -50, reason: "admin_set" }, { item: "arcsteel", delta: -5, reason: "gear_a" }, { item: "arcsteel", delta: 5, reason: "gear_reset_a" }], []); assert.deepStrictEqual(L.used, { gems: 300 });
});
console.log(n + " tests passed");
/* v1966: build the server's fight engine from test/index.html (the emulator tests and the deploy need functions/engine/test.js) and test the referee */
require("child_process").execFileSync(process.execPath, [path.join(__dirname, "../../tools/build-server-engine.js")], { stdio: "inherit" });
require("./referee.test.js");
