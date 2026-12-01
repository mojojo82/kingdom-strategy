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
assert.throws(() => Ref.engine("live-root/"), /no fight engine/);
console.log("referee ok - engine", E.__ENGINE_BUILD, "loaded in", E.__loadMs, "ms; fight", JSON.stringify(r1));
