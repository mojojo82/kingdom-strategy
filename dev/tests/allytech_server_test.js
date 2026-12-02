// v1992: alliance tech + the alliance store on the local fake server - donations (food / gems, chances, coins, flag), level 1 at once, R4 / R5 start the
// research, the finished research written down, the store (daily / weekly, coins, VIP XP), the rally size from Rally Expansion, and a fight using the
// alliance's REAL tech (never the save's own copy). The fight is the real referee (run node tools/build-server-engine.js first).
// node dev/tests/allytech_server_test.js
const store = {}; const call = require(__dirname + "/fnrunner.js")(store);
const C = require(__dirname + "/../../functions/core.js"), Ref = require(__dirname + "/../../functions/referee.js"); const R = C.envRoot("test");
const A = (u) => JSON.stringify({ uid: u, token: { firebase: { sign_in_provider: "password" } } });
const go = async (fn, uid, data) => JSON.parse(await call(fn, JSON.stringify(Object.assign({ env: "test", srv: "server0" }, data)), A(uid)));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
const plain = (v) => JSON.parse(JSON.stringify(v));
(async () => {
  const W = (u) => store[R + "players/" + u + "/wallet/main"] || {}, setW = (u, p) => { store[R + "players/" + u + "/wallet/main"] = Object.assign({}, W(u), p); };
  const no = await go("allyDonate", "lone0001", { tech: "tools1" }); ok(/not in an alliance/.test(no.error.message), "no alliance, no donations");
  const KP = R; /* server0 lives at the env root */
  [["lead0001", 5], ["memb0001", 1]].forEach(([u, rk]) => { store[KP + "allyindex/" + u] = { aid: "a1", tag: "A1", rank: rk }; });
  store[KP + "allyindex/enem0001"] = { aid: "b1", tag: "B1", rank: 5 };
  setW("memb0001", { gems: 100 });
  /* ---- donations ---- */
  const d1 = await go("allyDonate", "memb0001", { tech: "tools1", pay: "food", name: "M1" });
  ok(d1.data && d1.data.add === 30 && d1.data.food === 500 && d1.data.ad.n === 24 && W("memb0001").allyCoins === 30, "food donation: +30 coins, 500 food for the game to take, 24 chances left");
  ok(store[KP + "allytech/a1"] && store[KP + "allytech/a1"].pr.tools1 === 1, "the alliance's bar moved (1 / 300)");
  const d2 = await go("allyDonate", "memb0001", { tech: "tools1", pay: "gems", name: "M1" }); ok(d2.data && W("memb0001").gems === 90 && d2.data.gems === 90, "gem donation: 10 gems");
  ok(/locked/.test((await go("allyDonate", "memb0001", { tech: "mech1" })).error.message), "Mechanisms I is locked until Adaptive Tools I Lv 1");
  ok(/r4_only/.test((await go("allyTechFlag", "memb0001", { tech: "tools1" })).error.message), "only R4 / R5 flag");
  ok((await go("allyTechFlag", "lead0001", { tech: "tools1" })).data.tech.flag === "tools1", "the leader flagged Adaptive Tools I");
  const d3 = await go("allyDonate", "memb0001", { tech: "tools1", pay: "food" }); ok(d3.data && d3.data.add === 36, "flagged: 36 coins");
  /* fill level 1 -> done at once */
  store[KP + "allytech/a1"].pr.tools1 = 299;
  const d4 = await go("allyDonate", "memb0001", { tech: "tools1", pay: "food" }); ok(d4.data && d4.data.up && d4.data.add === 536 && store[KP + "allytech/a1"].lv.tools1 === 1, "filling Lv 1 finishes it at once, +500 for the last donor");
  ok(Object.keys(store).some((k) => k.indexOf("alliances/a1/chat/") >= 0 && /reached Lv 1/.test(store[k].text)), "the alliance chat hears about it");
  /* level 2 needs R4 / R5 to start, then the timer */
  store[KP + "allytech/a1"].pr.tools1 = 359;
  const d5 = await go("allyDonate", "memb0001", { tech: "tools1", pay: "food" }); ok(d5.data && d5.data.filled && !d5.data.up, "Lv 2 bar full - waiting for an R4 / R5");
  ok(/r4_only/.test((await go("allyTechStart", "memb0001", { tech: "tools1" })).error.message), "a member can't start research");
  const s1 = await go("allyTechStart", "lead0001", { tech: "tools1" }); ok(s1.data && s1.data.tech.run && s1.data.tech.run.end > Date.now() + 3500e3, "the leader started a 1 h research");
  store[KP + "allytech/a1"].run.end = Date.now() - 1000;
  const dn = await go("allyTechDone", "memb0001", {}); ok(dn.data && dn.data.done && store[KP + "allytech/a1"].lv.tools1 === 2 && !store[KP + "allytech/a1"].run, "a finished research is written down (Lv 2)");
  /* chances run out */
  setW("memb0001", { ad: { n: 0, t: Date.now() } }); ok(/no_chances/.test((await go("allyDonate", "memb0001", { tech: "tools1" })).error.message), "no chances left");
  /* ---- store ---- */
  setW("memb0001", { allyCoins: 5000 });
  const b1 = await go("allyStoreBuy", "memb0001", { tab: "w", id: "vip", n: 2 }); ok(b1.data && W("memb0001").vipXp === 200 && W("memb0001").allyCoins === 3800 && (store[R + "players/memb0001/pub/vip"] || {}).v === 1, "200 VIP XP for 1,200 coins (wallet + pub/vip)");
  const b2 = await go("allyStoreBuy", "memb0001", { tab: "d", id: "c5", n: 2 }); ok(b2.data && b2.data.items.speedup_construction_5m === 2 && !!b2.data.rcpt, "2 x 5 min construction speedups (daily tab), with a receipt");
  ok(/sold out for today/.test((await go("allyStoreBuy", "memb0001", { tab: "d", id: "c5", n: 1 })).error.message), "daily stock used up");
  ok(/not in an alliance/.test((await go("allyStoreBuy", "lone0001", { tab: "w", id: "ess", n: 1 })).error.message), "the store needs an alliance");
  /* ---- rally size from Rally Expansion ---- */
  store[KP + "allytech/a1"].lv = Object.assign({}, store[KP + "allytech/a1"].lv, { rally1: 3, rally2: 1 });
  const home = { lead0001: "100,100", enem0001: "130,110" };
  const mk = (seed) => { const s = plain(Ref.botSave(R, 2, { seed })); delete s.isBot; s.troops = { infantry: 20000, archer: 20000, cavalry: 20000 }; s.shieldUntil = 0; return s; };
  Object.keys(home).forEach((u, i) => { store[R + "cities/" + C.cityDocId(home[u])] = { owner: u, hp: 1000, hpT: Date.now() }; store[R + "players/" + u + "/save/main"] = mk("t" + i); });
  const rs = await go("rallyStart", "lead0001", { home: home.lead0001, tileId: home.enem0001, army: { infantry: 100, archer: 100, cavalry: 100 }, heroes: (store[R + "players/lead0001/save/main"].conquestRoster || []).slice(0, 2), wait: 60 });
  const rdoc = rs.data && store[KP + "rallies/a1/r/" + rs.data.rid]; ok(rdoc && rdoc.maxP === 19, "the rally holds 15 + 4 players (Rally Expansion I Lv 3 + II Lv 1): " + (rdoc && rdoc.maxP));
  await go("rallyCancel", "lead0001", { rid: rs.data && rs.data.rid });
  /* ---- a fight uses the alliance's real tech ---- */
  const att = store[R + "players/lead0001/save/main"]; att.allyTech = { guard: 5, squad: 5 }; /* a faked copy in the save must not count */
  const fight = async (mid) => { att.marches = [{ id: mid, tileId: home.enem0001, action: "attack", army: { infantry: 8000, archer: 8000, cavalry: 8000 }, heroKeys: (att.conquestRoster || []).slice(0, 3), arriveAt: Date.now() - 500 }];
    const r = await go("hitBase", "lead0001", { home: home.lead0001, tileId: home.enem0001, mid }); store[R + "cities/" + C.cityDocId(home.enem0001)].hp = 1000; Object.keys(store).filter((k) => /\/wallet\/hits_/.test(k)).forEach((k) => delete store[k]);
    return r.data ? r.data.fight || r.data : r.error; };
  const f1 = await fight(11);
  store[KP + "allytech/a1"].lv = Object.assign({}, store[KP + "allytech/a1"].lv, { guard: 5 });
  const f2 = await fight(12);
  console.log("   fight without Squads' Guard (save says 5):", JSON.stringify(f1).slice(0, 140)); console.log("   fight with the alliance's Squads' Guard Lv 5:", JSON.stringify(f2).slice(0, 140));
  ok(f1 && f2 && f1.ap > 0 && f2.ap > f1.ap, "the alliance's Squads' Guard Lv 5 gives the troops more HP (" + (f1 && f1.ap) + " -> " + (f2 && f2.ap) + "); the save's own copy didn't count");
  console.log(fails ? fails + " FAILED" : "all alliance tech server checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
