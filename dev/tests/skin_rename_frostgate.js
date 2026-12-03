/* v2012: Frost Gate, Frost Gate II and Frost Gate III ("frostgate", "frostgate2", "frostgate3") retired -> Frost Gate V ("frostgate5"), same way as skin_rename_castle.js.
   Checks headless: a saved "frostgate3" choice loads as frostgate5 (and is re-saved), other players' / bots' city docs with sk "frostgate" / "frostgate2" draw frostgate5,
   no old Frost Gate picture is drawn, the skin list, and saves a map shot. Not a phone.  node dev/tests/skin_rename_frostgate.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/skin_rename_frostgate";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem("__sr")) { localStorage.setItem("kingdomMapCitySkin_v1", "frostgate3"); sessionStorage.setItem("__sr", "1"); } } catch (e) {} });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  const early = await P.evaluate(() => ({ mapCitySkin, saved: localStorage.getItem("kingdomMapCitySkin_v1"), oldGone: !CITY_SKINS.frostgate && !CITY_SKINS.frostgate2 && !CITY_SKINS.frostgate3, order: CITY_SKIN_ORDER.join(",") }));
  console.log("saved choice:", JSON.stringify(early));
  await P.fill("#ksE", "sfg" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000);
  const r = await P.evaluate(() => { const h = mapTileById(game.state.map, game.state.homeTileId), id = (h.x + 1) + "," + (h.y + 5);
    terrainEnsure(); const n = terrainN; for (let y = h.y - 12; y <= h.y + 12; y++) for (let x = h.x - 12; x <= h.x + 12; x++) terrainArr[y * n + x] = 1; terrainReindexAll(); terrainRev++; terrainClearAll();
    applyCityRecord(id, { owner: "bot_mock_c", sk: "frostgate", bn: "Old Gate" }); applyCityRecord((h.x + 5) + "," + (h.y + 1), { owner: "bot_mock_r", sk: "frostgate2", bn: "Old Gate II" });
    selectedTile = game.state.homeTileId; const st = document.createElement("style"); st.textContent = "#tileinfo, #tileinfoArrow { display: none !important; }"; document.head.appendChild(st);
    setMapZoom(1.3); const p = tileCenterPx({ x: h.x + 1.5, y: h.y + 2.5 }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles();
    return { mine: myCitySkinId(), otherFrostgate: citySkinIdAt(id), otherFrostgate2: citySkinIdAt((h.x + 5) + "," + (h.y + 1)), savedNow: localStorage.getItem("kingdomMapCitySkin_v1") }; });
  console.log("in game:", JSON.stringify(r));
  await P.waitForTimeout(5000); await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(2500);
  const imgs = await P.evaluate(() => [...document.querySelectorAll(".city-icon-img")].map((i) => i.src.split("/").pop()).filter((s) => /city-skins-frostgate/.test(s)));
  console.log("city pictures on the map:", JSON.stringify(imgs), imgs.some((s) => /city-skins-frostgate[123]?-/.test(s)) ? "OLD FROST GATE STILL DRAWN" : "no old Frost Gate pictures");
  fs.mkdirSync(OUT, { recursive: true }); await P.screenshot({ path: path.join(OUT, "frostgate_rename_map.png") });
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
