// v2178: refunds - free pass, lock, repay, forgive, admin bans and suspensions kept. Real functions/index.js on the local fake server.  node dev/tests/refund_server_test.js
const store = {}; const call = require(__dirname + "/fnrunner.js")(store), R = "envs/test/"; let fails = 0; const ok = (c, m, x) => { console.log((c ? "ok - " : "FAIL - ") + m, c || x === undefined ? "" : JSON.stringify(x)); if (!c) fails++; };
const ADMIN = require("../../functions/admins.json"), adm = Array.isArray(ADMIN) ? ADMIN[0] : (ADMIN.uids || Object.values(ADMIN)[0])[0], go = async (fn, data, u) => { const r = JSON.parse(await call(fn, JSON.stringify(Object.assign({ env: "test" }, data)), JSON.stringify({ uid: u || adm, token: { firebase: { sign_in_provider: "password" } } }))); return r.data || { err: r.error.message }; };
let n = 0; const buy = async (u, pack) => { const id = "rcpt" + (++n); const r = await go("adminDeliverPurchase", { uid: u, pack, provider: "manual", receiptId: id }); if (r.err) throw new Error(r.err); return "manual_" + id; }, mark = (id, status, mode) => go("adminMarkPurchase", { id, status, mode }), ban = (u) => store[R + "bans/" + u], mails = (u) => Object.keys(store).filter((k) => k.indexOf(R + "players/" + u + "/mail/") === 0 && store[k].title === "Your refund").length;
(async () => {
  store[R + "packs/small"] = { name: "Starter Pack", tier: 5, items: { gems: 500 }, active: true }; store[R + "packs/big"] = { name: "Titan Pack", tier: 8, items: { gems: 9000 }, active: true }; store[R + "packs/free"] = { name: "Gift", tier: 0, items: { gems: 5 }, active: true };
  const T = require("../../functions/core.js").DEFAULT_TIERS; let r, a, b2, c;
  a = await buy("player01", "small"); ok(store[R + "purchases/" + a].price > 0 && store[R + "purchases/" + a].currency === "USD", "the price is on the record", store[R + "purchases/" + a]);
  r = await mark(a, "refunded"); ok(r.pass && !r.locked && !ban("player01") && mails("player01") === 1, "first small refund: free pass + mail", r);
  r = await mark(a, "refunded"); ok(r.pass && mails("player01") === 1, "marked twice: same pass, one mail", r);
  b2 = await buy("player01", "small"); r = await mark(b2, "refunded"); ok(r.locked && ban("player01").refund && ban("player01").owed.length === 1 && ban("player01").owed[0].price > 0, "second refund locks", r);
  r = await go("claimMail", { id: "x" }, "player01"); ok(/banned/.test(r.err || ""), "a locked player's calls are refused", r);
  c = await buy("player01", "small"); r = await mark(c, "chargeback"); ok(ban("player01").owed.length === 2, "two owed");
  r = await mark(b2, "repaid"); ok(r.locked && ban("player01").owed.length === 1, "one repaid: still locked", r); r = await mark(c, "repaid"); ok(r.unlocked && !ban("player01"), "all repaid: open", r);
  const lt = await go("adminLifetime", { uid: "player01" }); ok(lt.buys === 2 && lt.back === 1 && lt.spent.USD > 0, "repaid counts as bought, money shown", lt);
  a = await buy("player02", "big"); r = await mark(a, "refunded"); ok(r.locked, "a big first refund locks", r); r = await mark(a, "refunded", "pass"); ok(r.unlocked && r.pass && mails("player02") === 1, "the admin can give a pass anyway", r);
  a = await buy("player03", "small"); r = await mark(a, "chargeback"); ok(r.locked && mails("player03") === 0, "a chargeback locks at once", r);
  r = await go("adminSecAction", { uid: "player03", action: "suspend", hours: 1 }); ok(/already locked/.test(r.err || ""), "a suspension can't replace the lock", r);
  r = await go("adminSecAction", { uid: "player03", action: "unban" }); ok(!r.err && !ban("player03") && !(store[R + "players/player03/wallet/main"].owed || []).length, "Forgive and unlock", r);
  a = await buy("player04", "free"); r = await mark(a, "refunded"); ok(!r.locked && !r.pass && mails("player04") === 0, "a free pack does nothing", r);
  a = await buy("player05", "small"); await go("adminSecAction", { uid: "player05", action: "ban", note: "cheat" }); r = await mark(a, "chargeback"); ok(!ban("player05").refund && ban("player05").reason === "cheat", "an admin's ban stays"); r = await mark(a, "repaid"); ok(ban("player05") && ban("player05").reason === "cheat", "repaying doesn't lift an admin's ban");
  await mark(a, "chargeback"); await go("adminSecAction", { uid: "player05", action: "unban" }); ok(ban("player05") && ban("player05").refund, "lifting that ban leaves the refund lock"); 
  a = await buy("player06", "small"); await go("adminSecAction", { uid: "player06", action: "suspend", hours: 48 }); await mark(a, "chargeback"); ok(ban("player06").refund); await mark(a, "repaid"); ok(ban("player06") && ban("player06").kind === "suspend", "a running suspension comes back");
  a = await buy("player07", "small"); await mark(a, "refunded"); await mark(a, "delivered"); r = await mark(a, "refunded"); ok(r.pass, "undo gives the pass back", r);
  r = await go("adminMarkPurchase", { id: a, status: "refunded" }, "player07"); ok(/admin/.test(r.err || ""), "players can't call it", r); ok(Object.keys(store).some((k) => /secaudit/.test(k)), "written in the audit log");
  console.log(fails ? fails + " FAILED" : "all ok"); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
