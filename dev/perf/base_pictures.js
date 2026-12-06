/* v2057 (Harley: "what is using up 1.7gb memory?"): every picture a full-art base uses (its art, water / flag / portal / fire flip-books, shadow) over a
   25-base mixed-skin hive - natural size and what it costs DECODED (width x height x 4 bytes; Safari decodes a picture at its full size, whatever size it
   is drawn at). Headless (NOT a phone).   node dev/perf/base_pictures.js OUT.json */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/base_pictures.json";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "bp" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "BasePics"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  const zooms = (process.env.ZOOMS || "1,0.45").split(",").map(Number), res = { zooms: {} };
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner").forEach((e) => e.remove()); setScreen("world"); setMapZoom(1);
    const h = mapTileById(game.state.map, game.state.homeTileId), MIX = CITY_SKIN_ORDER.filter((q) => CITY_SKINS[q]); let k = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = h.x + 8 + i * 3, y = h.y + j * 3, id = x + "," + y; if (occupiedTileIds[id]) continue; try { applyCityRecord(id, { owner: "bot_bp_" + k, sk: MIX[k % MIX.length], bn: "[STWD] bot" + k }); } catch (e) {} k++; }
    centerMapOnTile((h.x + 8) + "," + h.y); renderVisibleTiles(); });
  for (const z of zooms) {
    await P.evaluate((z) => { setMapZoom(z); const h = mapTileById(game.state.map, game.state.homeTileId); centerMapOnTile((h.x + 8) + "," + h.y); renderVisibleTiles(); }, z); await P.waitForTimeout(5000);
    res.zooms[z] = await P.evaluate(async () => {
      const urls = {}, add = (u, kind, el) => { if (!u || u === "none") return; const o = urls[u] || (urls[u] = { kind, n: 0, skins: {} }); o.n++; const t = el.closest(".tile"); const sk = t && t.dataset && (t.dataset.sk || t.getAttribute("data-skin")); if (sk) o.skins[sk] = 1; };
      document.querySelectorAll("#mapworld .tile.othercity, #mapworld .tile.mycity, #mapworld .base-fire-box").forEach((t) => {
        t.querySelectorAll("*").forEach((el) => { const cls = (el.className && typeof el.className === "string" ? el.className : el.parentElement && el.parentElement.className || "") + "";
          const kind = /cast-shd/.test(cls) ? "shadow" : /bw-|city-water/.test(cls + " " + (el.parentElement ? el.parentElement.className : "")) ? "water" : /portal/.test(cls + " " + (el.parentElement ? el.parentElement.className : "")) ? "portal" : /city-flags/.test(cls + " " + (el.parentElement ? el.parentElement.className : "")) ? "flags" : /fire/.test(cls + " " + (el.parentElement ? el.parentElement.className : "")) ? "fire" : el.tagName === "IMG" ? "base art / other img" : "other";
          if (el.tagName === "IMG") add(el.currentSrc || el.src, kind, el);
          const bg = getComputedStyle(el).backgroundImage; if (bg && bg !== "none") (bg.match(/url\("?(.*?)"?\)/g) || []).forEach((m) => add(m.replace(/^url\("?|"?\)$/g, ""), kind, el)); }); });
      const list = []; for (const u in urls) { const im = new Image(); im.src = u; try { await im.decode(); } catch (e) {} list.push({ kind: urls[u].kind, uses: urls[u].n, w: im.naturalWidth, h: im.naturalHeight, mb: +(im.naturalWidth * im.naturalHeight * 4 / 1048576).toFixed(1), src: u.slice(0, 60) + (u.length > 60 ? "... (" + Math.round(u.length / 1024) + " KB)" : "") }); }
      list.sort((a, b) => b.mb - a.mb); const byKind = {}; list.forEach((x) => { const o = byKind[x.kind] || (byKind[x.kind] = { pictures: 0, mb: 0 }); o.pictures++; o.mb = +(o.mb + x.mb).toFixed(1); });
      return { bases: document.querySelectorAll("#mapworld .tile.othercity, #mapworld .tile.mycity").length, distinctPictures: list.length, decodedMB: +list.reduce((s, x) => s + x.mb, 0).toFixed(1), byKind, top: list.slice(0, 25) }; });
    console.log("zoom", z, JSON.stringify({ bases: res.zooms[z].bases, distinct: res.zooms[z].distinctPictures, decodedMB: res.zooms[z].decodedMB, byKind: res.zooms[z].byKind })); }
  res.errors = errs.slice(0, 4); fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); await b.close();
})();
