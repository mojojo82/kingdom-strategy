// v1966: the server's fight referee (functions/referee.js) runs the TEST game's own fight rules. Needs functions/engine/test.js: node tools/build-server-engine.js
"use strict";
const assert = require("assert"), Ref = require("../referee");
const E = Ref.engine("envs/test/"); assert.strictEqual(E.__fails.length, 0, "engine loads cleanly: " + E.__fails.slice(0, 3).join("; "));
assert.ok(E.__loadMs < 5000, "engine loads in " + E.__loadMs + " ms");
const mk = () => JSON.parse(JSON.stringify(E.createGame({ mapSize: 3, seed: 1 }).state));
const a = mk(), b = mk();
const r1 = Ref.raidFight("envs/test/", a, null, b, null, "owner1", "ship|raider"), r2 = Ref.raidFight("envs/test/", a, null, b, null, "owner1", "ship|raider");
assert.deepStrictEqual(r1, r2, "same saves, same seed -> same fight"); assert.ok(r1.ap > 0 && r1.dp > 0 && r1.heroes.length > 0, JSON.stringify(r1));
const strong = JSON.parse(JSON.stringify(a)); Object.keys(strong.heroes).forEach((k) => { if (strong.heroes[k].owned) strong.heroes[k].level = 60; });
assert.strictEqual(Ref.raidFight("envs/test/", strong, null, b, null, "owner1", "s|r").win, true, "much stronger heroes win");
assert.strictEqual(Ref.raidFight("envs/test/", b, null, strong, null, "owner1", "s|r").win, false, "much weaker heroes lose");
const none = JSON.parse(JSON.stringify(a)); Object.keys(none.heroes).forEach((k) => { none.heroes[k].owned = false; }); none.formations = []; none.conquestRoster = [];
assert.strictEqual(Ref.raidFight("envs/test/", none, null, b, null, "owner1", "s|r").noHeroes, true, "no heroes = no fight");
/* v2113: the picked formation raids; the formation on the ship defends */
{ const all = (x, l) => { const c = JSON.parse(JSON.stringify(x)); ["gareth", "lyra", "roran", "sera"].forEach((k) => { c.heroes[k].owned = true; c.heroes[k].level = l; }); return c; }, A = all(a, 30), B = all(b, 30);
  const p1 = Ref.raidFight("envs/test/", A, null, B, null, "o", "s|r", { atk: { fm: 1, fh: ["roran", "sera"], ff: 1 }, def: { fh: ["gareth"], ff: 0 } }); assert.deepStrictEqual([p1.heroes, p1.defHeroes], [["roran", "sera"], ["gareth"]]);
  const p2 = Ref.raidFight("envs/test/", A, null, B, null, "o", "s|r", { atk: { fm: 1, fh: ["roran", "sera"], ff: 1 }, def: { fh: [], ff: 0 } }); assert.deepStrictEqual(p2.defHeroes, []); assert.strictEqual(p2.win, true, "a ship with no heroes is easy prey");
  assert.strictEqual(Ref.raidFight("envs/test/", A, null, B, null, "o", "s|r", { atk: { fm: 1, fh: [], ff: 1 }, def: null }).noHeroes, true); assert.ok(Ref.raidFight("envs/test/", A, null, B, null, "o", "s|r", { atk: { fm: 0, fh: ["gareth"], ff: 0 }, def: null }).defHeroes.length > 0, "an older ship: the City Guard rule"); }
/* v1969: World PvP base hits - the server re-fights the march from the attacker's save against the defender's City Guard */
const att = JSON.parse(JSON.stringify(strong)); att.troops = { infantry: 0 };
att.marches = [{ id: 7, tileId: "10,10", action: "attack", army: { infantry: 200 }, heroKeys: ["gareth", "lyra"], arriveAt: 1234, status: "outbound" }];
const P = (A, D, mid, tile) => Ref.pvpFight("envs/test/", A, null, D, null, "def1", mid == null ? 7 : mid, tile || "10,10");
assert.strictEqual(P(att, b, 8).noMarch, true, "no such march in the save -> no fight"); assert.strictEqual(P(att, b, 7, "11,11").noMarch, true, "march to another tile -> no fight");
const und = P(att, b); assert.ok(und.win && und.undefended && und.at === 1234, "City Guard off -> straight win: " + JSON.stringify(und));
const sh = JSON.parse(JSON.stringify(b)); sh.shieldUntil = Date.now() + 3600e3; assert.strictEqual(P(att, sh).shield, true, "Peace Shield -> no fight");
const guard = (S) => { const g = JSON.parse(JSON.stringify(S)); g.guardOn = true; g.troops = { infantry: 300 }; const f = g.formations.filter((x) => x.guard)[0]; f.troops = { infantry: 300 }; f.held = { infantry: 300 }; f.heroKeys = ["gareth", "lyra"]; return g; };
const weakAtt = JSON.parse(JSON.stringify(att)); Object.keys(weakAtt.heroes).forEach((k) => { if (weakAtt.heroes[k].owned) weakAtt.heroes[k].level = 1; }); weakAtt.marches[0].army = { infantry: 5 };
const w1 = P(att, guard(b)), w2 = P(att, guard(b)); assert.deepStrictEqual(w1, w2, "same saves -> same fight"); assert.strictEqual(w1.win, true, "strong attacker beats a weak guard: " + JSON.stringify(w1));
assert.strictEqual(P(weakAtt, guard(strong)).win, false, "weak attacker loses to a strong guard");
const huge = JSON.parse(JSON.stringify(weakAtt)); huge.marches[0].army = { infantry: 1e9, bogus_troop: 5 }; const hf = P(huge, guard(strong));
const capped = E.createGame({ mapSize: 3, seed: 1 }); capped.loadState(JSON.parse(JSON.stringify(huge))); assert.ok(hf.ap < 1e7 && capped.marchCapacity(["gareth", "lyra"]) < 1e5, "an edited march is cut to the march cap: " + JSON.stringify(hf));
/* the same fight the game runs (worldPvpBattle, seed = march id | tile | owner) */
const gs = E.createGame({ mapSize: 3, seed: 1 }); gs.loadState(JSON.parse(JSON.stringify(att))); const gm = gs.state.marches[0];
const gd = E.defenderFromSave(JSON.parse(JSON.stringify(guard(b))), { cityGuard: true }), gr = E.worldPvpBattle({ id: gm.id, army: gm.army, tileId: gm.tileId, heroKeys: gm.heroKeys }, gd, "def1", { atkSim: gs, atkBaseHp: E.arenaBaseHpPlayer }); /* the game's own base HP setting (OWNER_DEFAULTS) */
assert.strictEqual(Math.round(gr.atkPower), w1.ap, "server fight = game fight (attacker power)"); assert.strictEqual(Math.round(gr.defHpLeft), w1.dLeft, "server fight = game fight (defender HP left)");
/* v1970: Arena wins and Boss Rush damage - the game's own fight, run from the save with the server's seed */
const C0 = require("../core"), LO = C0.normalizeLiveops({});
const ag = E.createGame({ mapSize: 3, seed: 1 }), keepG = E.game; E.game = ag; ag.loadState(JSON.parse(JSON.stringify(strong))); const opp = JSON.parse(JSON.stringify(E.arenaOppReady(E.generateArenaOpponent()))); E.game = keepG;
const af = (S, o, seed) => Ref.arenaFight("envs/test/", S, null, o, seed || "arena|t1", 430, 237, LO);
const f1 = af(strong, opp), f2 = af(strong, opp); assert.deepStrictEqual(f1, f2, "same save + opponent + seed -> same Arena fight"); assert.ok(["player", "ai", "draw"].indexOf(f1.winner) >= 0, JSON.stringify(f1));
const weakOpp = JSON.parse(JSON.stringify(opp)); Object.keys(weakOpp.heroes).forEach((k) => { weakOpp.heroes[k].level = 1; }); weakOpp.townhallLevel = 1; assert.strictEqual(af(strong, weakOpp).winner, "player", "lv60 heroes beat a lv1 bot");
const bigOpp = JSON.parse(JSON.stringify(opp)); Object.keys(bigOpp.heroes).forEach((k) => { bigOpp.heroes[k].level = 400; }); bigOpp.townhallLevel = 30; assert.strictEqual(af(b, bigOpp).winner, "ai", "a fresh save loses to a lv400 bot");
const k1 = af(strong, null, "arena|b1"), k2 = af(b, null, "arena|b1"); assert.ok(k1.kaiju && k1.dealt > k2.dealt && k2.dealt > 0 && k1.lv >= 1, "Boss Rush: stronger heroes do more damage: " + k1.dealt + " vs " + k2.dealt);
assert.strictEqual(af(none, opp).noHeroes, true, "no heroes = no fight");
assert.strictEqual(E.game, keepG, "the referee puts the engine's own game back");
E.FORTRESS_SKINS.forEach((s) => assert.ok(E.FORTRESS_CQ_NAT[s.id], "FORTRESS_CQ_NAT has the picture size of skin " + s.id + " (Arena run distances need it)"));
E.game.DAILY_TASKS.forEach((t) => assert.strictEqual(C0.DAILY_TASK_NEED[t.id], t.need, "core DAILY_TASK_NEED." + t.id + " = the game's need"));
/* v1971: server bots - four levels, each stronger than the one before, never a VIP hero; an Arena opponent from a bot's save */
const med = (t) => { const p = []; for (let i = 0; i < 12; i++) { const sv = Ref.botSave("envs/test/", t, { name: "B" }); assert.ok(sv.isBot && sv.conquestRoster.every((k) => !E.HERO_DEFS[k].vipOnly), "no VIP heroes"); assert.ok(sv.stashCap.wood > 0); p.push(Ref.botPower("envs/test/", sv)); } return p.sort((a, b) => a - b)[6]; };
const pw = [0, 1, 2, 3].map(med); assert.ok(pw[0] < pw[1] && pw[1] < pw[2] && pw[2] < pw[3], "Easy < Medium < Hard < Very Hard: " + pw.join(" / "));
/* v2101: bots grow by the day up to 20M, always the same bot from its id, never a Legendary hero / weapon or an Esper */
{ const RT = "envs/test/", LW = {}; E.WEAPON_DEFS.forEach((w) => { LW[w.id] = w.rarity; }); for (let t = 0; t < 4; t++) for (let i = 0; i < 6; i++) { let last = 0, heroes = 0; [1, 3, 6, 10, 15, 22, 31, 45, 60, 65].forEach((day) => { const o = { owner: "bot_g" + t + i, day, name: "G", now: 1.8e12 }, sv = Ref.botSave(RT, t, o), p = Ref.botPower(RT, sv), want = E.botLevelPower(t, day);
      assert.deepStrictEqual(sv, Ref.botSave(RT, t, o), "the same bot every time"); assert.ok(p >= last && p <= 20e6, "grows, max 20M: " + last + " -> " + p); assert.ok(p > want * 0.85 && p < want * 1.1, "near the table: " + t + " day " + day + " " + p + " / " + want);
      assert.ok(Object.keys(sv.heroes).every((k) => E.HERO_DEFS[k].rarity !== "Legendary"), "no Legendary heroes"); assert.ok(Object.keys(sv.weaponLevels).concat(sv.equippedWeapons).every((w) => LW[w] && LW[w] !== "Legendary"), "no Legendary weapons"); assert.strictEqual(sv.equippedEsper, null);
      assert.ok(sv.conquestRoster.length >= heroes && sv.conquestRoster.length <= 5); if (day < 5) assert.ok(Object.keys(sv.weaponLevels).every((w) => LW[w] === "Elite")); if (day < 14) assert.ok(Object.keys(sv.weaponLevels).every((w) => LW[w] !== "Epic")); heroes = sv.conquestRoster.length; last = p; }); } }
const bs = Ref.botSave("envs/test/", 0, { name: "Nessa Frost" }), bo = Ref.botOpp("envs/test/", bs, "bot_t1"); assert.strictEqual(bo.botId, "bot_t1"); assert.strictEqual(bo.name, "Nessa Frost"); assert.deepStrictEqual(bo.roster, bs.conquestRoster.slice(0, 5));
assert.ok(["player", "ai", "draw"].indexOf(af(strong, bo).winner) >= 0, "a bot fights in the Arena");
{ const used = {}, names = []; for (let i = 0; i < 300; i++) names.push(Ref.botName("envs/test/", i, used)); /* v1973: natural player-style bot names */
  assert.ok(names.every((n) => n.length >= 3 && n.length <= 16 && !/[<>]/.test(n)), "3-16 characters"); assert.strictEqual(new Set(names.map((n) => n.toLowerCase())).size, 300, "all different");
  assert.ok(names.filter((n) => /^(Lord|Lady|Sir|Captain|Duchess|Warlord|General|Marshal) /.test(n)).length === 0, "no medieval titles"); }
for (let t = 0; t < 4; t++) { const sv = Ref.botSave("envs/test/", t, { name: "B" + t }); assert.deepStrictEqual(C0.botArenaOpp(sv, "bot_q" + t), Ref.botOpp("envs/test/", sv, "bot_q" + t), "server's quick bot opponent = the game's (level " + t + ")"); }
assert.ok(Ref.has("envs/test/") && !Ref.has("live-root/"));
assert.throws(() => Ref.engine("live-root/"), /no fight engine/);
console.log("referee ok - engine", E.__ENGINE_BUILD, "loaded in", E.__loadMs, "ms; raid", JSON.stringify(r1), "pvp", JSON.stringify(w1), "arena", JSON.stringify(f1), "boss", k1.dealt, "bot power medians", pw.join("/"));
