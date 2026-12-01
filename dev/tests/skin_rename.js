/* v1934: Ghost Galleon (city skin "pirate") retired -> Bonewake Dock ("bonedock"). Checks headless: a saved "pirate" choice loads as bonedock,
   other players' city docs with sk "pirate" draw bonedock, prints the new skin's foundation point (CITY_ART_BAKED) and saves a map shot.
   node dev/tests/skin_rename.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem("__sr")) { localStorage.setItem("kingdomMapCitySkin_v1", "pirate"); sessionStorage.setItem("__sr", "1"); } } catch (e) {} });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  const early = await P.evaluate(() => ({ mapCitySkin, saved: localStorage.getItem("kingdomMapCitySkin_v1"), pirateGone: !CITY_SKINS.pirate, order: CITY_SKIN_ORDER.join(",") }));
  console.log("saved choice:", JSON.stringify(early));
  const m = await P.evaluate(async () => { const src = CITY_SKINS.bonedock.src; delete CITY_ART_BAKED.bonedock; delete cityArtMetrics[src]; cityArtGet(src);
    for (let i = 0; i < 50 && cityArtMetrics[src].fx === 0.5 && cityArtMetrics[src].fy === 0.85; i++) await new Promise((r) => setTimeout(r, 200)); return cityArtMetrics[src]; });
  console.log("baked", JSON.stringify(m));
  await P.fill("#ksE", "sr" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000);
  const r = await P.evaluate(() => { const h = mapTileById(game.state.map, game.state.homeTileId), id = (h.x + 1) + "," + (h.y + 5);
    terrainEnsure(); const n = terrainN; for (let y = h.y - 12; y <= h.y + 12; y++) for (let x = h.x - 12; x <= h.x + 12; x++) terrainArr[y * n + x] = 1; terrainReindexAll(); terrainRev++; terrainClearAll();
    applyCityRecord(id, { owner: "bot_mock_p", sk: "pirate", bn: "Old Galleon" }); const idT = (h.x + 5) + "," + (h.y + 1); applyCityRecord(idT, { owner: "bot_mock_t", sk: "titan", bn: "Old Titan" }); const idC = (h.x - 3) + "," + (h.y + 7); applyCityRecord(idC, { owner: "bot_mock_c", sk: "titanc1", bn: "Trial" }); applyCityRecord((h.x - 4) + "," + (h.y + 2), { owner: "bot_mock_r", sk: "royal2", bn: "Ravenhold" });
    selectedTile = game.state.homeTileId; const st = document.createElement("style"); st.textContent = "#tileinfo, #tileinfoArrow { display: none !important; }"; document.head.appendChild(st);
    setMapZoom(1.3); const p = tileCenterPx({ x: h.x + 0.5, y: h.y + 2.5 }), vp = document.getElementById("mapviewport"); vp.scrollLeft = p.x - vp.clientWidth / 2; vp.scrollTop = p.y - vp.clientHeight / 2; renderVisibleTiles();
    return { mine: myCitySkinId(), otherPirate: citySkinIdAt(id), oldTitan: citySkinIdAt(idT), trialC1: citySkinIdAt(idC), titanLocked: !!CITY_SKIN_LOCKED.titan2, inList: CITY_SKIN_ORDER.indexOf("titan2") >= 0 && CITY_SKIN_ORDER.indexOf("titan") < 0 }; });
  console.log("in game:", JSON.stringify(r));
  await P.waitForTimeout(5000); await P.evaluate(() => renderVisibleTiles()); await P.waitForTimeout(2500);
  const imgs = await P.evaluate(() => [...document.querySelectorAll(".city-icon-img")].map((i) => i.src.split("/").pop()).filter((s) => /bonedock|titanc2|city-skins-x|city-skins-titan-/.test(s)));
  console.log("bonedock pictures on the map:", imgs.length, imgs.some((s) => /city-skins-x|city-skins-titan-/.test(s)) ? "OLD PICTURE STILL DRAWN" : "no old pictures");
  fs.mkdirSync(OUT, { recursive: true }); await P.screenshot({ path: path.join(OUT, "bonedock_map.png") });
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
