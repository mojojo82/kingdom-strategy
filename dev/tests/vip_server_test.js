// v1991: VIP on the local fake server - the daily claim (streak XP + chest), the VIP store (weekly stock by level, gems, wallet items), buying VIP XP,
// pub/vip, VIP XP by mail, and fights using the REAL VIP level (never the save's own copy). The fights are the real referee (functions/engine/test.js -
// run node tools/build-server-engine.js first). node dev/tests/vip_server_test.js
const store = {}; const call = require(__dirname + "/fnrunner.js")(store);
const C = require(__dirname + "/../../functions/core.js"), Ref = require(__dirname + "/../../functions/referee.js"); const R = C.envRoot("test");
const A = (u) => JSON.stringify({ uid: u, token: { firebase: { sign_in_provider: "password" } } });
const go = async (fn, uid, data) => JSON.parse(await call(fn, JSON.stringify(Object.assign({ env: "test", srv: "server0" }, data)), A(uid)));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
const plain = (v) => JSON.parse(JSON.stringify(v));
(async () => {
  const W = (u) => store[R + "players/" + u + "/wallet/main"] || {}, setW = (u, p) => { store[R + "players/" + u + "/wallet/main"] = Object.assign({}, W(u), p); };
  setW("vipa0001", { gems: 30000 });
  /* ---- daily claim ---- */
  const c1 = await go("vipClaim", "vipa0001", {});
  ok(c1.data && c1.data.add === 100 && c1.data.level === 1 && c1.data.items.conquest_books === 2 && !!c1.data.rcpt, "day 1: +100 VIP XP and the VIP 1 chest (2 Conquest Books) with a receipt");
  ok(/claimed_today/.test((await go("vipClaim", "vipa0001", {})).error.message), "once a day");
  ok(W("vipa0001").vipXp === 100 && W("vipa0001").vip.st === 1, "wallet: 100 XP, streak 1");
  ok((store[R + "players/vipa0001/pub/vip"] || {}).v === 1, "pub/vip = 1");
  setW("vipa0001", { vip: { st: 6, cd: W("vipa0001").vip.cd - 1 } }); /* yesterday was day 6 of the streak */
  const c2 = await go("vipClaim", "vipa0001", {}); ok(c2.data && c2.data.add === 250 && c2.data.vip.st === 7, "day 7 of the streak: +250");
  /* ---- buying XP ---- */
  const x1 = await go("vipBuyXp", "vipa0001", { amt: 10000 });
  ok(x1.data && x1.data.level === 3 && x1.data.up && x1.data.gems === 10000 && W("vipa0001").vipXp === 10350, "+10,000 XP for 20,000 gems -> VIP 3 (" + (x1.data ? x1.data.vipXp : x1.error.message) + " XP)");
  ok((store[R + "players/vipa0001/pub/vip"] || {}).v === 3, "pub/vip follows (3)");
  ok(/not_enough_gems/.test((await go("vipBuyXp", "vipa0001", { amt: 10000 })).error.message), "not enough gems for another 10,000");
  /* ---- store ---- */
  ok(/vip_locked/.test((await go("vipBuy", "vipa0001", { id: "g8h", n: 1 })).error.message), "8h speedups need VIP 6");
  const b1 = await go("vipBuy", "vipa0001", { id: "g5m", n: 60 }); ok(b1.data && b1.data.items.speedup_general_5m === 60 && b1.data.left === 0 && b1.data.gems === 10000 - 1800, "VIP 3: 60 x 5 min speedups (30 + 30), 1,800 gems");
  ok(/sold out/.test((await go("vipBuy", "vipa0001", { id: "g5m", n: 1 })).error.message), "sold out for the week");
  const b2 = await go("vipBuy", "vipa0001", { id: "gift", n: 1 }); ok(b2.data && b2.data.gems === 8200 && b2.data.items.item_supply_10000 === 1, "the free weekly gift");
  setW("vipa0001", { vipXp: 1200000, gems: 5000 }) /* v2227: VIP 10 */;
  const b3 = await go("vipBuy", "vipa0001", { id: "arc", n: 2 }); ok(b3.data && b3.data.wallet.arcsteel === 500 && W("vipa0001").arcsteel === 500 && !Object.keys(b3.data.items).length && !b3.data.rcpt, "Arcsteel goes into the wallet (server-held), no receipt");
  ok(Object.keys(store).some((k) => k.indexOf("players/vipa0001/ledger/") >= 0 && store[k].item === "vipXp"), "VIP XP is in the ledger");
  /* ---- VIP XP by mail ---- */
  store[R + "players/vipb0001/mail/m1"] = C.makeMail("VIP", "test", { vipXp: 7500 }, "system", Date.now(), "system");
  const m = await go("claimMail", "vipb0001", { id: "m1" }); ok(m.data && W("vipb0001").vipXp === 7500 && (store[R + "players/vipb0001/pub/vip"] || {}).v === 3, "7,500 VIP XP by mail -> VIP 3 (pub/vip too)");
  /* ---- fights use the real VIP level ---- */
  const mk = (seed) => { const s = plain(Ref.botSave(R, 2, { seed })); delete s.isBot; s.troops = { infantry: 20000, archer: 20000, cavalry: 20000 }; s.shieldUntil = 0; return s; };
  const home = { atk00001: "100,100", def00001: "104,100" };
  Object.keys(home).forEach((u, i) => { store[R + "cities/" + C.cityDocId(home[u])] = { owner: u, hp: 1000, hpT: Date.now() }; store[R + "players/" + u + "/save/main"] = mk("v" + i); });
  const att = store[R + "players/atk00001/save/main"]; att.vipLv = 12; /* a faked VIP level in the save must not count */
  const fight = async (mid) => { att.marches = [{ id: mid, tileId: home.def00001, action: "attack", army: { infantry: 8000, archer: 8000, cavalry: 8000 }, heroKeys: (att.conquestRoster || []).slice(0, 3), arriveAt: Date.now() - 500 }];
    const r = await go("hitBase", "atk00001", { home: home.atk00001, tileId: home.def00001, mid }); store[R + "cities/" + C.cityDocId(home.def00001)].hp = 1000; Object.keys(store).filter((k) => /\/wallet\/hits_/.test(k)).forEach((k) => delete store[k]); /* the 30 s hit cooldown */
    return r.data ? r.data.fight || r.data : r.error; };
  const f1 = await fight(1);
  setW("atk00001", { vipXp: 4800000 }); store[R + "players/def00001/pub/vip"] = { v: 1 };
  const f2 = await fight(2);
  console.log("   fight at VIP 1 (save says 12):", JSON.stringify(f1).slice(0, 160)); console.log("   fight at VIP 12 (wallet):", JSON.stringify(f2).slice(0, 160));
  ok(f1 && f2 && f1.ap > 0 && f2.ap > f1.ap, "VIP 12 from the wallet gives the attacker's troops more HP (" + (f1 && f1.ap) + " -> " + (f2 && f2.ap) + "); the save's own VIP 12 didn't count");
  console.log(fails ? fails + " FAILED" : "all VIP server checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
