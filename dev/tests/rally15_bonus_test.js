// v2089 (Harley, 19 Dec 2026): "Test [a full 15-player rally] and also check if the bonus stats are getting applied correctly".
// Part 1 - the real server functions on the fake store: 15 players join, the 16th is turned away, troops over the rally size are turned away,
//          Rally Expansion (alliance tech) lets a 16th in, the 15-player rally is fought (75 heroes in the line).
// Part 2 - bonuses, with the real fight code (referee): every bonus source is switched on for the LEADER (the fight must change) and for a
//          MEMBER (the fight must not change), on attack and on defence (the strongest defender leads), and for a plain 1-vs-1.
// node tools/build-server-engine.js first, then: node dev/tests/rally15_bonus_test.js
const store = {}; const call = require(__dirname + "/fnrunner.js")(store);
const C = require(__dirname + "/../../functions/core.js"), Ref = require(__dirname + "/../../functions/referee.js"); const R = C.envRoot("test"), E = Ref.engine(R);
const A = (u) => JSON.stringify({ uid: u, token: { firebase: { sign_in_provider: "password" } } });
const go = async (fn, uid, data) => JSON.parse(await call(fn, JSON.stringify(Object.assign({ env: "test", srv: "server0" }, data)), A(uid)));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
const J = (v) => JSON.parse(JSON.stringify(v));
const HEROES = Object.keys(E.HERO_DEFS).filter((k) => E.HERO_DEFS[k].conquestSkills && !E.HERO_DEFS[k].vipOnly);
/* a real player save (not a bot): 5 owned heroes at a level, troops at home, Command Center level for the rally size */
function player(i, lv, troops) {
  const s = J(E.createGame({ mapSize: 3, seed: 1 }).state);
  const ks = [0, 1, 2, 3, 4].map((j) => HEROES[(i * 5 + j) % HEROES.length]);
  ks.forEach((k) => { s.heroes[k] = Object.assign(s.heroes[k] || {}, { owned: true, level: lv, stars: 1 }); });
  s.conquestRoster = ks; s.troops = Object.assign({}, troops); s.shieldUntil = 0; return s;
}
const T = (n) => ({ infantry: n, archer: n, cavalry: n }), tot = (a) => Object.values(a || {}).reduce((x, y) => x + y, 0);
(async () => {
  /* ================= Part 1: 15 players through the server ================= */
  const U = Array.from({ length: 17 }, (_, i) => "p" + String(i).padStart(7, "0")); /* p0 = leader, p1..p14 members, p15 = 16th, p16 = 17th */
  const tgt = "targ0001", tgtHome = "160,160";
  U.forEach((u, i) => { const h = (100 + (i % 6) * 3) + "," + (100 + Math.floor(i / 6) * 3); store[R + "allyindex/" + u] = { aid: "A1", tag: "A1", rank: i ? 1 : 5 };
    store[R + "cities/" + C.cityDocId(h)] = { owner: u, hp: 1000, hpT: Date.now() }; store[R + "players/" + u + "/save/main"] = player(i, 40, T(2000)); U[u] = h; });
  store[R + "allyindex/" + tgt] = { aid: "B1", tag: "B1", rank: 5 }; store[R + "cities/" + C.cityDocId(tgtHome)] = { owner: tgt, hp: 1000, hpT: Date.now() };
  const ts = player(40, 60, T(3000)); ts.guardOn = true; const gf = ts.formations.filter((f) => f.guard)[0]; gf.troops = T(3000); gf.held = T(3000); gf.heroKeys = ts.conquestRoster.slice(); store[R + "players/" + tgt + "/save/main"] = ts;
  const save = (u) => store[R + "players/" + u + "/save/main"], hk = (u) => save(u).conquestRoster.slice(0, 5);
  const cap = C.sgRallyCap(save(U[0]), hk(U[0])), mcap = C.sgMarchCap(save(U[1]), hk(U[1]));
  console.log("# rally size " + cap + " (2,000 + Command Center " + (cap - 2000 - C.sgMarchCap(save(U[0]), hk(U[0]))) + " + leader march " + C.sgMarchCap(save(U[0]), hk(U[0])) + "), each member's march size " + mcap);
  const per = Math.floor(cap / 15 / 3); /* fills the rally to just under its size with 15 players */
  const s = await go("rallyStart", U[0], { home: U[U[0]], tileId: tgtHome, army: T(per), heroes: hk(U[0]), wait: 60, name: "Lead", oname: "Target" });
  ok(!!(s.data && s.data.rid), "leader started the rally" + (s.error ? ": " + s.error.message : "")); const rid = s.data.rid, rp = R + "rallies/A1/r/" + rid;
  let joined = 0; for (let i = 1; i <= 14; i++) { const j = await go("rallyJoin", U[i], { rid, army: T(per), heroes: hk(U[i]), name: "M" + i }); if (j.data) joined++; else console.log("  join " + i + ": " + j.error.message); }
  ok(joined === 14, "14 members joined (15 players in the rally): " + joined);
  ok(Object.keys(store[rp].members).length === 15, "the rally lists 15 players");
  const j16 = await go("rallyJoin", U[15], { rid, army: T(1), heroes: hk(U[15]), name: "M15" });
  ok(!!j16.error && /full/.test(j16.error.message), "the 16th player is turned away: " + (j16.error ? j16.error.message : "JOINED"));
  ok(store[rp].sent <= cap, "troops in the rally " + store[rp].sent + " <= rally size " + cap);
  /* troops over the rally size: a fresh rally, fill it, then one more player sends too many */
  save(U[15]).troops = T(8000);
  const s2 = await go("rallyStart", U[15], { home: U[U[15]], tileId: tgtHome, army: T(Math.floor(mcap / 3)), heroes: hk(U[15]), wait: 60 });
  if (!s2.data) console.log("  second rally: " + s2.error.message);
  const rid2 = s2.data && s2.data.rid, rp2 = R + "rallies/A1/r/" + rid2, cap2 = s2.data && s2.data.cap;
  const room = cap2 - store[rp2].sent, over = await go("rallyJoin", U[16], { rid: rid2, army: T(Math.ceil((room + 3) / 3)), heroes: hk(U[16]) });
  ok(rid2 && room > 0 && over.error && /more troops fit/.test(over.error.message), "too many troops for the room left (" + room + ") are turned away: " + (over.error ? over.error.message : "JOINED"));
  const fit = await go("rallyJoin", U[16], { rid: rid2, army: T(Math.floor(room / 3)), heroes: hk(U[16]) });
  ok(!!fit.data, "...the same player fits when sending only the room left (" + 3 * Math.floor(room / 3) + ")");
  await go("rallyCancel", U[15], { rid: rid2 });
  /* Rally Expansion: alliance tech rally levels -> room for more players */
  const rallyIds = C.ALLY_TECH.filter((t) => t.fx === "rally"), atDoc = { lv: {} }; rallyIds.forEach((t) => { atDoc.lv[t.id] = t.max; }); store[R + "allytech/A1"] = atDoc;
  const extra = C.atRallyBonus(atDoc, Date.now());
  /* p0 is busy in rally 1, so p15 leads a second rally with every Rally Expansion level done */
  const s3 = await go("rallyStart", U[15], { home: U[U[15]], tileId: tgtHome, army: T(5), heroes: hk(U[15]), wait: 60 });
  ok(s3.data && store[R + "rallies/A1/r/" + s3.data.rid].maxP === 15 + extra, "Rally Expansion maxed: room for " + (15 + extra) + " players (" + rallyIds.map((t) => t.id).join(", ") + ")");
  if (s3.data) await go("rallyCancel", U[15], { rid: s3.data.rid }); delete store[R + "allytech/A1"];
  /* fight the full 15-player rally */
  store[rp].launch = Date.now() - 2000; store[rp].arrive = Date.now() - 1000;
  const h = await go("rallyHit", U[7], { rid }), res = h.data && h.data.res;
  ok(!!res, "the 15-player rally was fought" + (h.error ? ": " + h.error.message : ""));
  if (res) {
    console.log("# result: " + (res.win ? "WIN" : "LOSS") + ", rally HP " + res.ap + " vs city " + res.dp + ", " + (res.ticks * 0.45).toFixed(1) + " s, heroes " + res.nA + " vs " + res.nD + ", used " + JSON.stringify(res.used));
    ok(res.nA === 75, "75 heroes in the rally's line: " + res.nA);
    ok(res.used && res.used.P <= 75 && res.used.A <= res.nD, "the line used " + (res.used && res.used.P) + " attacking heroes");
    ok(Object.keys(res.losses).length === 15, "losses worked out for all 15 players");
    const sh = Object.keys(res.losses).map((u) => tot(res.losses[u]) / tot(store[rp].armies[u])), sp = Math.max(...sh) - Math.min(...sh);
    ok(sp < 0.01, "every player lost the same share of what they sent (" + (100 * Math.min(...sh)).toFixed(1) + "-" + (100 * Math.max(...sh)).toFixed(1) + "%)");
    ok((await go("rallyHit", U[3], { rid })).data.dup === true, "fought only once (a second call gets the same result)");
  }
  /* the same fight with 75 heroes and very few troops, so the line really runs (troops decide fast fights) */
  {
    const saves = {}, armies = {}, heroes = {}; for (let i = 0; i < 15; i++) { saves[U[i]] = save(U[i]); armies[U[i]] = T(10); heroes[U[i]] = hk(U[i]); }
    const d = J(ts); d.troops = T(10); const g2 = d.formations.filter((f) => f.guard)[0]; g2.troops = T(10); g2.held = T(10);
    const r = E.pvpRallyFight({ leader: U[0], order: U.slice(1, 15), armies, heroes, forts: {} }, saves, {}, d, null, [], tgt, "line", Date.now());
    console.log("# hero-heavy 15-player rally: " + (r.win ? "WIN" : "LOSS") + " in " + (r.ticks * 0.45).toFixed(1) + " s, used " + JSON.stringify(r.used));
    ok(r.used.P > 5, "with few troops the line walks in fresh heroes: " + r.used.P + " of 75 used");
    ok(r.ticks <= E.ARENA_MAX_TICKS, "stops at the 60 s limit at the latest (" + r.ticks + " ticks of " + E.ARENA_MAX_TICKS + ")");
  }

  /* ================= Part 2: bonuses ================= */
  console.log("\n# bonuses: switched on for the LEADER (fight must change) and for a MEMBER (fight must not change)");
  const P = [0, 1, 2, 3, 4].map((i) => player(i, 40, T(3000))), ids = ["L", "m1", "m2", "m3", "m4"];
  const defS = player(30, 45, T(9000)); defS.guardOn = true; const df = defS.formations.filter((f) => f.guard)[0]; df.troops = T(3000); df.held = T(3000); df.heroKeys = defS.conquestRoster.slice();
  const sig = (r) => [r.win, r.ap, r.dp, r.aLeft, r.dLeft, r.ticks].join("|");
  const fight = (saves, gears, dS, dG, gar) => E.pvpRallyFight({ leader: "L", order: ids.slice(1), armies: Object.fromEntries(ids.map((u) => [u, T(1000)])), heroes: Object.fromEntries(ids.map((u, i) => [u, P[i].conquestRoster.slice()])), forts: {} },
    saves, gears || {}, dS || defS, dG || null, gar || [], "own", "bonus", Date.now());
  const base = () => Object.fromEntries(ids.map((u, i) => [u, J(P[i])]));
  const b0 = fight(base()); console.log("# baseline: " + sig(b0));
  /* each bonus source as it sits in a save (what the server loads) - gear comes separately (wallet / pub gear), VIP and alliance tech are put on by the server */
  const atMax = {}; C.ALLY_TECH.filter((t) => ["troopAtkMult", "troopDefHp"].indexOf(t.fx) >= 0).forEach((t) => { atMax[t.id] = t.max; });
  const SRC = {
    "equipment (ATK/HP/DEF pieces)": (s) => { s.equipment = s.equipment || {}; s.equipment.slots = [{ id: 1, icon: 1, r: 4, atk: 40, hp: 40, def: 40, sec: [] }]; },
    "Training Grounds": (s) => { s.training = { atk: 20, hp: 20, def: 20, ms: 0 }; },
    "weapons owned (weapon bonus)": (s) => { s.weaponLevels = { laser_beam: 30, flak_burst: 30 }; s.weaponFrags = { laser_beam: 1, flak_burst: 1 }; },
    "research (troop ATK techs)": (s) => { s.tech = Object.assign({}, s.tech, { ironDiscipline: 10, compositeBows: 10, stirrupTactics: 10, eliteVanguard: 10 }); },
    "VIP level 12": (s) => { s.vipLv = 12; },
    "alliance tech (troop ATK / DEF+HP)": (s) => { s.allyTech = Object.assign({}, atMax); },
    "fortress tech": (s) => { s.fortressTech = { _type: 3, t3_walls: 5, t3_footings: 5, t3_ablative: 5 }; },
    "Esper": (s) => { s.equippedEsper = Object.keys(E.ESPER_DEFS)[0]; }
  };
  for (const name of Object.keys(SRC)) {
    const sl = base(); SRC[name](sl.L); const rl = fight(sl);
    const sm = base(); SRC[name](sm.m2); const rm = fight(sm);
    ok(sig(rl) !== sig(b0) && sig(rm) === sig(b0), name + ": leader " + (sig(rl) !== sig(b0) ? "changes the fight" : "CHANGES NOTHING") + " (HP " + b0.ap + " -> " + rl.ap + "), member " + (sig(rm) === sig(b0) ? "changes nothing" : "CHANGES THE FIGHT"));
  }
  { const g = { cannon: 9, fortHp: 9, heroAtk: 9, heroSkill: 9, troop: 9, boss: 9 };
    const rl = fight(base(), { L: g }), rm = fight(base(), { m2: g });
    ok(sig(rl) !== sig(b0) && sig(rm) === sig(b0), "Overlord Gear: leader " + (sig(rl) !== sig(b0) ? "changes the fight" : "CHANGES NOTHING") + " (HP " + b0.ap + " -> " + rl.ap + "), member " + (sig(rm) === sig(b0) ? "changes nothing" : "CHANGES THE FIGHT")); }
  /* how much: leader +40% HP from equipment -> the side's hero HP and troop HP go up 40% (the base fortress HP doesn't) */
  {
    const mk = (s) => { const g = E.createGame({ mapSize: 3, seed: 1 }); g.loadState(J(s)); return g; };
    const parts = (sv) => ids.map((u, i) => ({ sim: mk(sv[i]), keys: P[i].conquestRoster.slice(), army: T(1000), fort: 0 }));
    const s0 = E.lineSide(parts(P), true, "a", 0, 0, T(1000), 0), sv = P.map(J); SRC["equipment (ATK/HP/DEF pieces)"](sv[0]);
    const s1 = E.lineSide(parts(sv), true, "a", 0, 0, T(1000), 0);
    const bn = E.bonusOf(mk(sv[0])); console.log("# leader's bonus with the equipment: " + JSON.stringify({ atk: bn.atk, hp: bn.hp, def: bn.def }));
    const hh0 = (s0.st.heroHp || []).reduce((a, h) => a + h.max, 0), hh1 = (s1.st.heroHp || []).reduce((a, h) => a + h.max, 0);
    const td0 = s0.st.attackers.filter((a) => /^troop_/.test(a.id)).reduce((a, x) => a + x.dmg, 0), td1 = s1.st.attackers.filter((a) => /^troop_/.test(a.id)).reduce((a, x) => a + x.dmg, 0);
    const hd0 = s0.st.attackers.filter((a) => !/^troop_/.test(a.id)).reduce((a, x) => a + x.dmg, 0), hd1 = s1.st.attackers.filter((a) => !/^troop_/.test(a.id)).reduce((a, x) => a + x.dmg, 0);
    const bn0 = E.bonusOf(mk(P[0])), want = (1 + bn.hp / 100) / (1 + bn0.hp / 100), wantA = (1 + bn.atk / 100) / (1 + bn0.atk / 100); /* the leader already had a small bonus (free frames) */
    console.log("# leader bonus before: " + JSON.stringify({ atk: bn0.atk, hp: bn0.hp, def: bn0.def }));
    console.log("# side HP " + Math.round(s0.st.maxHp) + " -> " + Math.round(s1.st.maxHp) + "; hero HP (KO bars, all 25 heroes) x" + (hh1 / hh0).toFixed(3) + "; hero damage x" + (hd1 / hd0).toFixed(3) + "; troop damage x" + (td1 / td0).toFixed(3) + " (bonus says HP x" + want.toFixed(2) + ", ATK x" + wantA.toFixed(2) + ")");
    ok(Math.abs(hh1 / hh0 - want) < 0.02, "every hero in the line (members' too) gets the leader's HP bonus");
    ok(Math.abs(hd1 / hd0 - wantA) < 0.02, "every hero in the line gets the leader's ATK bonus");
    ok(Math.abs(td1 / td0 - wantA) < 0.02, "all pooled troops get the leader's ATK bonus");
  }
  /* defence: the strongest defender (power in the save) leads - their bonuses count, a weaker garrison's don't */
  {
    const gS = player(20, 40, T(3000)), gW = player(25, 40, T(3000)); gS.power = 9e9; gW.power = 1; defS.power = 5e8;
    const gar = [{ uid: "gS", army: T(1000), heroes: gS.conquestRoster.slice(), at: 2 }, { uid: "gW", army: T(1000), heroes: gW.conquestRoster.slice(), at: 1 }];
    const sv = (a, b) => Object.assign(base(), { gS: a, gW: b });
    const d0 = fight(sv(J(gS), J(gW)), {}, defS, null, gar);
    const a = J(gS); SRC["equipment (ATK/HP/DEF pieces)"](a); const dS = fight(sv(a, J(gW)), {}, defS, null, gar);
    const b = J(gW); SRC["equipment (ATK/HP/DEF pieces)"](b); const dW = fight(sv(J(gS), b), {}, defS, null, gar);
    const o = J(defS); SRC["equipment (ATK/HP/DEF pieces)"](o); const dO = fight(sv(J(gS), J(gW)), {}, o, null, gar);
    ok(d0.dLead === "gS", "defence leader = the strongest defender: " + d0.dLead + " (line " + d0.def.join(", ") + ")");
    ok(sig(dS) !== sig(d0), "the strongest defender's bonus changes the fight (city HP " + d0.dp + " -> " + dS.dp + ")");
    ok(sig(dW) === sig(d0) && sig(dO) === sig(d0), "a weaker garrison's / the city owner's bonus changes nothing when they don't lead");
    const rf = fight(sv(J(gS), J(gW)), {}, defS, null, gar), rg = fight(sv(J(gS), J(gW)), {}, defS, { cannon: 9, fortHp: 9, heroAtk: 9, heroSkill: 9, troop: 9, boss: 9 }, gar);
    ok(sig(rg) === sig(rf), "the city owner's Overlord Gear changes nothing when a garrison leads");
  }
  /* 1-vs-1: the attacker's and the defender's own bonuses both count */
  {
    const at = player(3, 40, T(3000)); at.marches = [{ id: 7, tileId: "10,10", action: "attack", army: T(1000), heroKeys: at.conquestRoster.slice(), arriveAt: 1 }];
    const pf = (a, d, ag, dg) => Ref.pvpFight(R, a, ag || null, d, dg || null, "own", 7, "10,10");
    const f0 = pf(at, defS);
    for (const name of Object.keys(SRC)) { const a = J(at), d = J(defS); SRC[name](a); SRC[name](d);
      const fa = pf(a, defS), fd = pf(at, d); ok(sig(fa) !== sig(f0) && sig(fd) !== sig(f0), "1-vs-1 " + name + ": attacker's " + (sig(fa) !== sig(f0) ? "counts" : "DOESN'T COUNT") + ", defender's " + (sig(fd) !== sig(f0) ? "counts" : "DOESN'T COUNT")); }
    const g = { cannon: 9, fortHp: 9, heroAtk: 9, heroSkill: 9, troop: 9, boss: 9 };
    ok(sig(pf(at, defS, g)) !== sig(f0) && sig(pf(at, defS, null, g)) !== sig(f0), "1-vs-1 Overlord Gear: attacker's and defender's both count");
  }
  console.log(fails ? "\n" + fails + " FAILED" : "\nall 15-player rally + bonus checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
