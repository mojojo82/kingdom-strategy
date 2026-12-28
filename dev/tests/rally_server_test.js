// v1988: player rallies + garrisons on the local fake server (start / join / order / cancel / hit, garrison send / recall / order, a solo attack on a
// garrisoned city). The fights are the real referee (functions/engine/test.js - run node tools/build-server-engine.js first). node dev/tests/rally_server_test.js
const store = {}; const call = require(__dirname + "/fnrunner.js")(store);
const C = require(__dirname + "/../../functions/core.js"), Ref = require(__dirname + "/../../functions/referee.js"); const R = C.envRoot("test");
const A = (u) => JSON.stringify({ uid: u, token: { firebase: { sign_in_provider: "password" } } });
const go = async (fn, uid, data) => JSON.parse(await call(fn, JSON.stringify(Object.assign({ env: "test", srv: "server0" }, data)), A(uid)));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
const plain = (v) => JSON.parse(JSON.stringify(v));
(async () => {
  /* players: alliance A1 = lead0001 (R5), memb0001, memb0002, garr0001 ; alliance B1 = targ0001 (the target) + defd0001 (reinforces it) */
  const mk = (tier, seed, troops) => { const s = plain(Ref.botSave(R, tier, { seed })); delete s.isBot; s.troops = Object.assign({}, troops); s.shieldUntil = 0; return s; };
  const T = (n) => ({ infantry: n, archer: n, cavalry: n });
  const home = { lead0001: "100,100", memb0001: "104,100", memb0002: "100,104", garr0001: "96,100", targ0001: "130,110", defd0001: "126,110", ally0002: "108,108" };
  [["lead0001", "A1", 5], ["memb0001", "A1", 1], ["memb0002", "A1", 1], ["garr0001", "A1", 1], ["ally0002", "A1", 1], ["targ0001", "B1", 5], ["defd0001", "B1", 1]].forEach(([u, aid, rk]) => { store[R + "allyindex/" + u] = { aid, tag: aid, rank: rk }; });
  Object.keys(home).forEach((u, i) => { store[R + "cities/" + C.cityDocId(home[u])] = { owner: u, hp: 1000, hpT: Date.now() }; store[R + "players/" + u + "/save/main"] = mk(u === "targ0001" ? 1 : 2, "s" + i, T(3000)); });
  const save = (u) => store[R + "players/" + u + "/save/main"], heroes = (u) => (save(u).conquestRoster || []).slice(0, 5);
  /* ---- rally ---- */
  ok((await go("rallyStart", "lead0001", { home: home.lead0001, tileId: home.ally0002, army: T(100), heroes: heroes("lead0001") })).error.message === "ally_city", "can't rally an ally's city");
  ok(/march size/.test((await go("rallyStart", "lead0001", { home: home.lead0001, tileId: home.targ0001, army: T(2999), heroes: [] })).error.message), "can't send more than your march size");
  const s = await go("rallyStart", "lead0001", { home: home.lead0001, tileId: home.targ0001, army: T(500), heroes: heroes("lead0001"), fort: 2, wait: 60, name: "Lead", oname: "Target" });
  ok(s.data && s.data.rid && s.data.arrive > s.data.launch, "rally started (" + (s.data ? Math.round((s.data.arrive - s.data.launch) / 1000) + " s march after the 60 s gather" : s.error.message) + ")"); const rid = s.data.rid, rp = R + "rallies/A1/r/" + rid;
  ok(/already in a rally/.test((await go("rallyStart", "lead0001", { home: home.lead0001, tileId: home.targ0001, army: T(10), heroes: [] })).error.message), "one rally at a time");
  ok(!!(await go("rallyJoin", "memb0001", { rid, army: T(400), heroes: heroes("memb0001"), name: "M1" })).data, "member 1 joined");
  ok(!!(await go("rallyJoin", "memb0002", { rid, army: T(400), heroes: heroes("memb0002"), name: "M2" })).data, "member 2 joined");
  ok(/no such rally/.test((await go("rallyJoin", "targ0001", { rid, army: T(10) })).error.message), "another alliance can't join (it only sees its own rallies)");
  ok(JSON.stringify(store[rp].order) === JSON.stringify(["memb0001", "memb0002"]), "line = join order");
  const inc0 = (store[R + "incoming/targ0001"] || {}).r || {}; ok(inc0[rid] && inc0[rid].n === 3 && inc0[rid].home === home.lead0001 && inc0[rid].tag === "A1", "the target's warning: 3 players, from the leader's city (v1989)");
  ok(Object.keys(store).some((k) => k.indexOf("alliances/B1/chat/") >= 0 && /gathering a rally/.test(store[k].text)), "the target's alliance chat was warned");
  ok(/only the rally leader/.test((await go("rallyOrder", "memb0001", { rid, order: ["memb0002", "memb0001"] })).error.message), "only the leader reorders");
  ok(JSON.stringify((await go("rallyOrder", "lead0001", { rid, order: ["memb0002", "memb0001"] })).data.order) === JSON.stringify(["memb0002", "memb0001"]), "leader reordered the line");
  ok((await go("rallyHit", "memb0001", { rid })).error.message === "not yet", "can't fight before it arrives");
  /* the target gets a garrison (defd0001) before the rally lands */
  const g = await go("garrisonSend", "defd0001", { home: home.defd0001, tileId: home.targ0001, army: T(600), heroes: heroes("defd0001"), name: "Def" });
  ok(g.data && g.data.owner === "targ0001", "garrison sent to an ally's city");
  ok(/only reinforce/.test((await go("garrisonSend", "garr0001", { home: home.garr0001, tileId: home.targ0001, army: T(10) })).error.message), "can't reinforce another alliance's city");
  ok(/already reinforcing/.test((await go("garrisonSend", "defd0001", { home: home.defd0001, tileId: home.targ0001, army: T(10) })).error.message), "one garrison at a time");
  store[rp].launch = Date.now() - 2000; store[rp].arrive = Date.now() - 1000; /* fast-forward */
  const before = Object.assign({}, store[R + "cities/" + C.cityDocId(home.targ0001)]);
  const h = await go("rallyHit", "memb0002", { rid }); const res = h.data && h.data.res;
  ok(!!res, "rally fought" + (res ? ": " + (res.win ? "WIN" : "loss") + " · heroes on attack " + res.nA + ", defence " + res.nD + " · defenders " + JSON.stringify(res.def) + " · " + res.ticks + " ticks" : " - " + (h.error && h.error.message)));
  ok(res && res.def.indexOf("defd0001") >= 0 && res.def.indexOf("targ0001") >= 0, "the owner and the garrison both defended");
  ok(res && Object.keys(res.losses).length === 3, "losses for all 3 rally players");
  const after = store[R + "cities/" + C.cityDocId(home.targ0001)];
  ok(res && (res.win ? after.hp < before.hp && res.hit : after.hp === before.hp && !res.hit), "a win hits the city once, a loss doesn't (" + before.hp + " -> " + after.hp + ")");
  ok(!(store[R + "rallies/A1"].busy || {}).lead0001, "troops free for a new rally");
  ok((await go("rallyHit", "lead0001", { rid })).data.dup === true, "fought only once");
  const inc1 = ((store[R + "incoming/targ0001"] || {}).r || {})[rid]; ok(inc1 && inc1.done && inc1.res && inc1.res.def.indexOf("defd0001") >= 0 && inc1.res.losses && inc1.res.losses.targ0001, "the target's report: result, defenders, their losses");
  /* ---- cancel ---- */
  const s2 = await go("rallyStart", "memb0001", { home: home.memb0001, tileId: home.defd0001, army: T(100), heroes: heroes("memb0001"), wait: 300 });
  ok(/only the rally leader/.test((await go("rallyCancel", "lead0001", { rid: s2.data.rid })).error.message), "only the leader cancels");
  ok((await go("rallyCancel", "memb0001", { rid: s2.data.rid })).data.ok && store[R + "rallies/A1/r/" + s2.data.rid].cancelled, "leader cancelled the rally");
  ok(!((store[R + "incoming/defd0001"] || {}).r || {})[s2.data.rid], "a called-off rally leaves no warning");
  /* ---- garrison order / recall / a solo hit on the garrisoned city ---- */
  ok(!!(await go("garrisonSend", "garr0001", { home: home.garr0001, tileId: home.ally0002, army: T(300), heroes: heroes("garr0001") })).data, "garrison in an ally's city (A1)");
  ok(!!(await go("garrisonSend", "memb0002", { home: home.memb0002, tileId: home.ally0002, army: T(300), heroes: heroes("memb0002") })).data, "second garrison in the same city");
  ok(JSON.stringify(store[R + "garrison/ally0002"].order) === JSON.stringify(["garr0001", "memb0002"]), "garrison line = arrival order");
  ok(JSON.stringify((await go("garrisonOrder", "ally0002", { order: ["memb0002", "garr0001"] })).data.order) === JSON.stringify(["memb0002", "garr0001"]), "city owner reordered the garrison");
  const att = save("targ0001"); att.marches = [{ id: 9, tileId: home.ally0002, action: "attack", army: T(800), heroKeys: heroes("targ0001"), arriveAt: Date.now() - 500 }];
  const hb = await go("hitBase", "targ0001", { home: home.targ0001, tileId: home.ally0002, mid: 9 });
  const f = hb.data && hb.data.fight; ok(!!f && f.garrison >= 2, "solo attack fought the garrison too (" + (f ? (f.win ? "win" : "loss") + ", " + f.garrison + " defenders" : hb.error && hb.error.message) + ")");
  ok(/only the city owner/.test((await go("garrisonRecall", "lead0001", { member: "garr0001" })).error.message), "only the owner sends someone else's garrison home");
  ok((await go("garrisonRecall", "ally0002", { member: "garr0001" })).data.ok && !store[R + "garout/garr0001"] && !store[R + "garrison/ally0002"].m.garr0001, "owner sent a garrison home");
  const rc = await go("garrisonRecall", "memb0002", {}); ok(rc.data.ok && rc.data.army && rc.data.army.infantry > 190 && rc.data.army.infantry <= 300, "my garrison recalled with its troops (" + (rc.data.army || {}).infantry + " of 300: its wounded left it, v2110)");
  console.log(fails ? fails + " FAILED" : "all rally server checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
