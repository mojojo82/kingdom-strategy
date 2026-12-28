/* v2108: Kingshot's nodes, times, loads, the four gathering techs and troop costs; Lv 9 / 10 behind RES_NODE_MAX; a top level that opens updates the loaded map.
   Headless (NOT a phone). Pictures /tmp/g8_*.png. node dev/tests/gather_v2108.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
let G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store0 = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store0);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store0[k] = JSON.parse(v); else if (op === "del") delete store0[k]; return JSON.stringify(store0); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_|net::/.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ga" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Gath"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const r = await P.evaluate(async () => { const out = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)), M = game.state.map, HR = 3600000, day = (d) => { localStorage.setItem(RES_AGE_KEY, d); return resCapSync(); };
    day("60"); out.table = {}; const c = WORLD_MAP_SIZE / 2, seen = {}; for (let x = 5; x < c && Object.keys(seen).length < 40; x += 3) for (let d = 0; d < 60; d++) { const t = mapTileAt(M, x, c + d); if (!t || t.type !== "resource") continue; const L = resNodeLevel(t), k = L + t.resourceType; if (seen[k]) continue; seen[k] = 1;
      out.table[L] = out.table[L] || {}; out.table[L][t.resourceType] = [t.amountLeft, +(t.amountLeft / gatherRatePerMs(t) / HR).toFixed(2)]; }
    let mid = null; for (let d = 0; d < 80 && !mid; d++) { const t = mapTileAt(M, c + 10 + d, c + 10); if (t && t.type === "resource" && resNodeBaseLevel(t.x, t.y) === 10) mid = t; }
    out.cap = { shown: resNodeLevel(mid), base: resNodeBaseLevel(mid.x, mid.y), amt: mid.amountLeft / GATHER_RATIO[mid.resourceType] }; RES_NODE_MAX = 10; resCapSync(); out.open10 = { shown: resNodeLevel(mid), amt: mid.amountLeft / GATHER_RATIO[mid.resourceType] }; RES_NODE_MAX = 8; resCapSync();
    const t2 = mapTileAt(M, mid.x, mid.y); let other = null; for (let d = 1; d < 80 && !other; d++) { const t = mapTileAt(M, mid.x, mid.y + d); if (t && t.type === "resource") other = t; } other.amountLeft = 1234; const ch = day("0"); out.sync = { changed: ch, untouched: t2.amountLeft / GATHER_RATIO[t2.resourceType], touched: other.amountLeft, lv: resNodeLevel(t2) }; day("60");
    const g0 = game.gatherResMult("food"); game.state.tech.foodGathering = 10; out.tech = { none: g0, lv10: +game.gatherResMult("food").toFixed(2), wood: game.gatherResMult("wood"), lv8h: +(14e6 / GATHER_FOOD_HR / game.gatherResMult("food")).toFixed(2) }; game.state.tech.foodGathering = 3;
    out.load = [game.armyLoad({ infantry: 100 }), game.armyLoad({ infantry_t10: 100 })]; out.cost = ["infantry", "infantry_t10", "archer_t10", "cavalry_t8"].map((k) => k + " " + JSON.stringify(troopCost(k, 1)));
    /* a node near home for the pictures */
    const st = game.state, home = mapTileById(M, st.homeTileId); st.troops.infantry_t5 = 60000; st.resources = Object.assign(st.resources, { food: 9e7, wood: 9e7, stone: 9e6, gold: 3e6 }); ["academy", "commandcenter", "barracks", "farm", "quarry", "goldmine"].forEach((k) => { st.buildings[k].level = 15; }); st.buildings.townhall.level = 16; const ks = Object.keys(st.heroes).slice(0, 5); ks.forEach((k) => { st.heroes[k].owned = true; st.heroes[k].level = 40; });
    [0, 1, 2].forEach((i) => { st.formations[i].heroKeys = i ? [] : ks.slice(0, 5); game.saveFormation(i, { infantry_t5: i ? 400 : 20000 }); });
    let n = null; for (let d = 3; d < 40 && !n; d++) for (let dx = -d; dx <= d && !n; dx++) { const t = mapTileAt(M, home.x + dx, home.y + d); if (t && t.type === "resource" && t.resourceType === "food" && !isTileOccupied(t.id)) n = t; }
    window.__n = n.id; document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(1); centerMapOnTile(n.id); await wait(500); selectedTile = n.id; renderVisibleTiles(); renderTileInfo(); await wait(600); out.card = document.getElementById("tileinfo").innerText.replace(/\n+/g, " | "); return out; });
  await P.screenshot({ path: "/tmp/g8_card.png" });
  await P.evaluate(() => { selectedTile = null; setScreen("city", "research"); try { activeTechCategory = "economy"; techHubOpen = false; } catch (e) {} renderTechs(); }); await P.waitForTimeout(500);
  await P.evaluate(() => { const c = document.querySelector('[data-rh="economy"]'); if (c) c.click(); }); await P.waitForTimeout(600); await P.screenshot({ path: "/tmp/g8_tech.png" });
  await P.evaluate(() => { const n = document.querySelector('.rt-node[data-k="foodGathering"]'); n.scrollIntoView({ block: "center" }); n.click(); }); await P.waitForTimeout(500); await P.screenshot({ path: "/tmp/g8_pop.png" });
  await P.evaluate(() => { document.getElementById("rtPop").style.display = "none"; setScreen("city", "troops"); }); await P.waitForTimeout(800); await P.screenshot({ path: "/tmp/g8_troops.png" });
  console.log(JSON.stringify(r, null, 1)); console.log("errors", errs.length ? errs.slice(0, 6) : "none"); await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
