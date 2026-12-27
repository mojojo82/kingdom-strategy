/* v1971 server bots, end to end on the local stand-ins (fakefb + the real functions/index.js via fnrunner + the server engine). Headless phone 430x932, NOT a phone.
   An admin's game runs Dev Tools > Server bots > Reset & start: old bots go, 3 alliances (2 sea, 1 land, packed Sea Furnace bases) + lone bots come, all Easy.
   Then: the Arena ladder is those bots, a quick match fights one (the server builds the opponent), and a won attack on a bot city takes 10% of its resources.
   node dev/tests/bots_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const ADMIN = JSON.parse(fs.readFileSync(path.join(ROOT, "functions/admins.json"), "utf8"))[0];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function seedOldBots() { /* some old bots that must disappear */
  store["envs/test/cities/50_50"] = { owner: "bot_old_1", claimedAt: 1 }; store["envs/test/players/bot_old_1/save/main"] = { isBot: true };
  store["envs/test/alliances/old_1"] = { name: "Old Bots", tag: "OLDB", bot: true, memberCount: 1 }; store["envs/test/alliances/old_1/members/bot_old_1"] = { rank: 5, bot: true };
  store["envs/test/allyindex/bot_old_1"] = { aid: "old_1", tag: "OLDB", rank: 5 }; store["envs/test/allytags/OLDB"] = { aid: "old_1" };
  store["envs/test/cities/60_60"] = { owner: "bot_load_7", claimedAt: 1, loadBot: true }; } /* the stress-test crowd - must stay */
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], info = {};
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", (name, data, auth) => call(name, data, /^admin/.test(name) ? JSON.stringify({ uid: ADMIN, token: { firebase: { sign_in_provider: "google.com" } } }) : auth));
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "botadmin" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(7000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); KS_BACKEND.isAdmin = true; });
  await P.waitForTimeout(4000);
  const uid = await P.evaluate(() => PLAYER_ID); info.build = await P.evaluate(() => KS_BUILD); info.mapSize = await P.evaluate(() => mapSizeTiles());
  // 1. reset & start
  seedOldBots();
  const t0 = Date.now(); info.reset = await P.evaluate(() => { var st = {}; return botsResetHere(st).then((r) => ({ r: r, msg: st.textContent, terr: !!terrainArr, terrN: terrainN })); }); info.resetMs = Date.now() - t0;
  const keys = Object.keys(store), botCities = keys.filter((k) => /^envs\/test\/cities\//.test(k) && String(store[k].owner).startsWith("bot_") && !String(store[k].owner).startsWith("bot_load_"));
  info.oldLeft = keys.filter((k) => /old_1|OLDB|cities\/50_50/.test(k)); info.loadBotKept = !!store["envs/test/cities/60_60"];
  info.oldGone = !store["envs/test/cities/50_50"] && !store["envs/test/alliances/old_1"] && !store["envs/test/allytags/OLDB"] && !store["envs/test/players/bot_old_1/save/main"];
  info.botCities = botCities.length; info.furnace = botCities.filter((k) => store[k].sk === "seafurnace").length;
  info.cfg = store["envs/test/bots/config"]; info.indexN = ((store["envs/test/bots/index"] || {}).list || []).length;
  info.allyDocs = keys.filter((k) => /^envs\/test\/alliances\/[^/]+$/.test(k) && store[k].bot).map((k) => ({ tag: store[k].tag, n: store[k].memberCount, home: store[k].home }));
  for (let i = 0; i < 40; i++) { await P.evaluate(() => { try { window.__fbNotify && window.__fbNotify(); } catch (e) {} }); if (await P.evaluate(() => BOTS.list.length > 0)) break; await sleep(500); }
  // grid check: each alliance's bases 3 apart, sea / land as planned
  info.grids = await P.evaluate((tags) => tags.map(function (A) {
    var tiles = BOTS.list.filter(function (b) { return b.t === A.tag; }).map(function (b) { return b.tile.split(",").map(Number); });
    var xs = tiles.map(function (t) { return t[0]; }), ys = tiles.map(function (t) { return t[1]; }), ok3 = tiles.every(function (t) { return (t[0] - Math.min.apply(null, xs)) % 3 === 0 && (t[1] - Math.min.apply(null, ys)) % 3 === 0; });
    var sea = tiles.filter(function (t) { return terrainAt(t[0], t[1]) === 0; }).length;
    var neighbours = tiles.filter(function (t) { return tiles.some(function (u) { return (Math.abs(u[0] - t[0]) === 3 && u[1] === t[1]) || (Math.abs(u[1] - t[1]) === 3 && u[0] === t[0]); }); }).length;
    return { tag: A.tag, n: tiles.length, onGrid3: ok3, sea: sea, touching: neighbours, box: (Math.max.apply(null, xs) - Math.min.apply(null, xs) + 3) + "x" + (Math.max.apply(null, ys) - Math.min.apply(null, ys) + 3) }; }), info.allyDocs);
  // map shots of each alliance
  for (const [i, A] of info.allyDocs.entries()) {
    await P.evaluate((home) => { setScreen("world"); try { setMapZoom(1.0); } catch (e) {} try { centerMapOnTile(home); } catch (e) {} try { renderVisibleTiles(); } catch (e) {} }, A.home);
    await sleep(3500); await P.screenshot({ path: path.join(OUT, "map_" + i + "_" + A.tag + ".png") });
  }
  // my own base label + name on the base (v1972)
  for (let i = 0; i < 30; i++) { await P.evaluate(() => { try { baseNameSync(); window.__fbNotify && window.__fbNotify(); } catch (e) {} }); if (await P.evaluate(() => cityNameByOwner[PLAYER_ID] === getPlayerName())) break; await sleep(1000); }
  info.myBaseName = await P.evaluate(() => ({ pn: cityNameByOwner[PLAYER_ID], doc: null, home: game.state.homeTileId }));
  info.myBaseName.doc = (store["envs/test/cities/" + info.myBaseName.home.replace(",", "_")] || {}).pn || null;
  await P.evaluate((home) => { setScreen("world"); try { setMapZoom(1.0); } catch (e) {} try { centerMapOnTile(home); } catch (e) {} try { renderVisibleTiles(); } catch (e) {} }, info.myBaseName.home); await sleep(3000);
  await P.screenshot({ path: path.join(OUT, "my_base.png") });
  info.labels = await P.evaluate(() => [].slice.call(document.querySelectorAll(".city-tag")).slice(0, 8).map((e) => e.textContent));
  // 2. Arena: ladder = bots, quick match = a bot, the fight is checked by the server
  info.botsOn = await P.evaluate(() => botsOn());
  await P.evaluate(() => { setScreen("more", "arena"); arenaView = "leaderboard"; arenaLeaderboardCache = null; renderArena(); }); await sleep(1500);
  info.ladder = await P.evaluate(() => ensureArenaLeaderboard().slice(0, 6).map(function (e) { return (e.isPlayer ? "ME " : "") + "[" + (e.tag || "") + "] " + e.name + " " + e.points; }));
  await P.screenshot({ path: path.join(OUT, "arena_ladder.png") });
  await P.evaluate(() => (document.getElementById("arenaQuickMatchBtn").click(), document.querySelector("[data-ag]").click())); await sleep(2500);
  info.opp = await P.evaluate(() => arenaOpponent && { botId: arenaOpponent.botId, name: arenaOpponent.name, tag: arenaOpponent.tag, roster: arenaOpponent.roster });
  await sleep(2500); /* the ticket is fetched while the opponent is on screen (v1974) */
  info.attackDelayMs = await P.evaluate(() => new Promise((res) => { var t0 = performance.now(); document.getElementById("arenaAttackBtn").click(); (function w() { if (arenaBattleRunning) return res(Math.round(performance.now() - t0)); if (performance.now() - t0 > 15000) return res(-1); setTimeout(w, 20); })(); }));
  for (let i = 0; i < 180; i++) { if (await P.evaluate(() => !arenaBattleRunning && !!arenaLastFight && !!document.getElementById("arenaResult").textContent)) break; await sleep(500); }
  await sleep(2500);
  info.arenaFight = await P.evaluate(() => ({ srv: arenaLastFight && arenaLastFight.srv, result: document.getElementById("arenaResult").textContent, log: document.getElementById("arenaLog").textContent }));
  await P.screenshot({ path: path.join(OUT, "arena_fight.png") });
  // 3. raid a bot city: a real march, then the hit (the bot is far weaker - level 60 heroes)
  const target = info.allyDocs.length ? ((store["envs/test/bots/index"] || {}).list || []).filter((x) => x.t === info.allyDocs[0].tag)[0] : null;
  if (target) {
    const before = JSON.parse(JSON.stringify(store["envs/test/players/" + target.o + "/save/main"].stash));
    info.raid = await P.evaluate((tile) => { var st = game.state; ["gareth", "lyra"].forEach(function (k) { if (st.heroes[k]) { st.heroes[k].owned = true; st.heroes[k].level = 60; } }); st.troops.infantry = (st.troops.infantry || 0) + 8000;
      var r0 = { food: st.resources.food, wood: st.resources.wood }, r = game.sendMarch({ infantry: 8000 }, tile, "attack", ["gareth", "lyra"]); if (!r.ok) return { send: r.reason };
      return hitBase(tile, { mid: r.march.id }).then(function (h) { return { h: h, food0: r0.food, food1: game.state.resources.food, wood0: r0.wood, wood1: game.state.resources.wood }; }); }, target.tile);
    info.raid.stashBefore = before; info.raid.stashAfter = store["envs/test/players/" + target.o + "/save/main"].stash;
  }
  // 4. the bots' clock: day 41 (Medium + Hard unlocked) at 12:00 UTC - ships due today leave, levels go up
  { const cfgK = "envs/test/bots/config"; store[cfgK].tickAt = 0; store[cfgK].startAt = Date.now() - 41 * 86400000;
    const realNow = Date.now, noon = Math.floor(realNow() / 86400000) * 86400000 + 12 * 3600e3; Date.now = () => noon;
    const auth = JSON.stringify({ uid, token: { firebase: { sign_in_provider: "password" } } });
    let r1, r2; try { r1 = JSON.parse(await call("botsTick", JSON.stringify({ env: "test" }), auth)); r2 = JSON.parse(await call("botsTick", JSON.stringify({ env: "test" }), auth)); } finally { Date.now = realNow; }
    const list = store["envs/test/bots/index"].list, tiers = [0, 0, 0, 0]; list.forEach((b) => tiers[b.tier || 0]++);
    const ships = Object.keys(store).filter((k) => /^envs\/test\/trades\//.test(k) && String(store[k].o).startsWith("bot_"));
    const sample = list.filter((b) => b.tier === 2)[0], sv = sample && store["envs/test/players/" + sample.o + "/save/main"];
    info.tick = { first: r1.data || r1.error, second: r2.data || r2.error, tiers, applied: store[cfgK].applied, ships: ships.length, shipSample: ships[0] && { on: store[ships[0]].on, at: store[ships[0]].at, r: store[ships[0]].r, slots: store[ships[0]].c.length },
      hardSample: sv && { th: sv.buildings.townhall.level, lv: sv.conquestRoster.map((k) => sv.heroes[k].level), name: sv.botName, sameName: sv.botName === sample.n } };
  }
  // 5. v1973: new natural names for every bot (base label, roster, Arena list, saved game)
  { const before = store["envs/test/bots/index"].list.map((b) => b.n); const rr = JSON.parse(await call("adminBotsRename", JSON.stringify({ env: "test" }), JSON.stringify({ uid: ADMIN, token: { firebase: { sign_in_provider: "google.com" } } })));
    const list = store["envs/test/bots/index"].list, b0 = list[0], city = store["envs/test/cities/" + b0.tile.replace(",", "_")], sv = store["envs/test/players/" + b0.o + "/save/main"], mem = b0.aid ? store["envs/test/alliances/" + b0.aid + "/members/" + b0.o] : null;
    await P.evaluate((tile) => { setScreen("world"); try { setMapZoom(1.0); centerMapOnTile(tile); renderVisibleTiles(); } catch (e) {} }, b0.tile); /* a far patch is read when it comes into view */
    for (let i = 0; i < 30; i++) { await P.evaluate(() => { try { window.__fbNotify && window.__fbNotify(); renderVisibleTiles(); } catch (e) {} }); if (await P.evaluate((o) => botNameByOwner[o], b0.o) === b0.n) break; await sleep(500); }
    await sleep(1500); await P.screenshot({ path: path.join(OUT, "renamed.png") }); info.renamedLabels = await P.evaluate(() => [].slice.call(document.querySelectorAll("#cityTagLayer .city-tag")).slice(0, 10).map((e) => e.textContent));
    info.rename = { renamed: (rr.data || rr.error).renamed, sample: (rr.data || {}).sample, changed: list.filter((b, i) => b.n !== before[i]).length, unique: new Set(list.map((b) => b.n.toLowerCase())).size === list.length,
      everywhere: city.bn === b0.n && sv.botName === b0.n && (!mem || mem.name === b0.n), gameSees: await P.evaluate((o) => botNameByOwner[o], b0.o) === b0.n }; }
  info.pass = !!(info.attackDelayMs >= 0 && info.attackDelayMs < 300 && info.rename.renamed === info.indexN && info.rename.unique && info.rename.everywhere && info.rename.gameSees && info.myBaseName.pn === "Harley" && info.myBaseName.doc === "Harley" && info.loadBotKept && info.tick.first && info.tick.first.raised > 0 && info.tick.second && info.tick.second.skipped && info.tick.tiers[1] > 0 && info.tick.tiers[2] > 0 && info.tick.tiers[3] === 0 && info.tick.applied === 2 && info.tick.hardSample && info.tick.hardSample.sameName && info.oldGone && info.allyDocs.length === 3 && info.grids.every((g) => g.onGrid3 && g.touching === g.n) && info.grids.filter((g) => g.sea === g.n).length === 2 && info.grids.filter((g) => g.sea === 0).length === 1
    && info.furnace === info.grids.reduce((a, g) => a + g.n, 0) && info.cfg && info.cfg.on && info.indexN === info.botCities && info.opp && info.opp.botId && info.arenaFight.srv && info.raid && info.raid.h && info.raid.h.loot && info.raid.food1 > info.raid.food0);
  info.errors = errs.slice(0, 10); console.log(JSON.stringify(info, null, 1)); await b.close();
})();
