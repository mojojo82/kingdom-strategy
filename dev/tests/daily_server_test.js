// v1995: claimDaily on the local fake server - one call for everything waiting (d.list), each claim its own result, tasks before the chest, a task
// not done in the saved game doesn't block the others, repeats pay nothing, and the old one-claim call still answers the same way.
// node dev/tests/daily_server_test.js
const store = {}; const call = require(__dirname + "/fnrunner.js")(store);
const C = require(__dirname + "/../../functions/core.js"); const R = C.envRoot("test");
const A = (u) => JSON.stringify({ uid: u, token: { firebase: { sign_in_provider: "password" } } });
const go = async (fn, uid, data) => JSON.parse(await call(fn, JSON.stringify(Object.assign({ env: "test", srv: "server0" }, data)), A(uid)));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
(async () => {
  const u = "dailya001", day = Math.floor(Date.now() / 86400000), W = () => store[R + "players/" + u + "/wallet/main"] || {};
  store[R + "players/" + u + "/wallet/main"] = { gems: 1000 };
  store[R + "players/" + u + "/save/main"] = { daily: { day, p: { login: 1, recon: 1, train: 1, build: 1, research: 1, levelup: 1, speedup: 1, monster: 3, gather: 2, chest: 3, tickets: 15 } } };
  /* the chest first in the list, arena not done (no fight tickets): still paid in the right order, arena refused on its own */
  const all = ["login", "recon", "train", "build", "research", "levelup", "speedup", "monster", "gather", "chest", "tickets"].map((id) => ({ kind: "task", id }));
  const r1 = await go("claimDaily", u, { list: [{ kind: "chest", id: "" }, { kind: "task", id: "arena" }].concat(all) });
  const res = (r1.data || {}).results || [], arena = res.filter((x) => x.id === "arena")[0], chest = res.filter((x) => x.kind === "chest")[0];
  ok(r1.data && r1.data.added === 11 * 40 && W().gems === 1000 + 440, "11 done tasks in ONE call: +440 (" + (r1.data ? r1.data.added : r1.error.message) + ")");
  ok(arena && !arena.ok && arena.err === "not_done", "Arena task without 3 fight tickets: refused on its own (" + JSON.stringify(arena) + ")");
  ok(chest && !chest.ok && /not reached/.test(chest.err), "chest at 90 points: not yet (" + JSON.stringify(chest) + ")");
  ok(r1.data.daily.t.length === 11 && !r1.data.daily.c, "wallet daily record: 11 tasks, no chest");
  /* the arena tickets arrive -> arena + chest in one call, repeats pay nothing */
  store[R + "players/" + u + "/wallet/fight"] = { ad: C.arenaKeys(Date.now()).d, an: 3 }; store[R + "players/" + u + "/save/main"].daily.p.arena = 3;
  const r2 = await go("claimDaily", u, { list: [{ kind: "chest", id: "" }, { kind: "task", id: "arena" }, { kind: "task", id: "login" }] });
  ok(r2.data && r2.data.added === 540 && W().gems === 1440 + 540 && r2.data.results.filter((x) => x.dup).length === 1, "arena + chest (+540) in one call, login again = repeat, nothing paid twice");
  const led = Object.keys(store).filter((k) => k.indexOf("players/" + u + "/ledger/") >= 0 && /^daily_/.test(store[k].reason)).length;
  ok(led === 14, "14 ledger lines (12 tasks + the chest: gems and, since v2128, Hero Keys): " + led);
  /* the old one-claim call */
  const r3 = await go("claimDaily", u, { kind: "task", id: "login" }); ok(r3.data && r3.data.dup === true && r3.data.gems === 1980, "old one-claim call: repeat -> { dup: true, gems }");
  const r4 = await go("claimDaily", "dailyb001", { kind: "task", id: "login" }); ok(r4.error && /not_done/.test(r4.error.message), "old one-claim call: not done -> the error as before");
  console.log(fails ? fails + " FAILED" : "all claimDaily checks passed"); process.exit(fails ? 1 : 0);
})();
