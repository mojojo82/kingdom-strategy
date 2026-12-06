/* v2057: the biggest elements on the world map (their own size, before the pinch shrinks them) at several zooms - Safari crashed in v1912 on
   kingdom-sized elements while pinching. Headless (NOT a phone). ZOOMS=2.44,0.75 node dev/perf/big_elements.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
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
  await P.fill("#ksE", "be" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "BigEls"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  for (const z of (process.env.ZOOMS || "2.44,0.75").split(",").map(Number)) {
    const r = await P.evaluate((z) => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner").forEach((e) => e.remove()); setScreen("world"); setMapZoom(z);
      const h = mapTileById(game.state.map, game.state.homeTileId), n = mapSizeTiles(), sea = (x, y) => { for (let dy = -25; dy <= 25; dy += 2) for (let dx = -25; dx <= 25; dx += 2) if (terrainAt(x + dx, y + dy) > 0 || occupiedTileIds[(x + dx) + "," + (y + dy)]) return false; return true; };
      let c = null; for (let r = 30; r < 600 && !c; r += 5) for (let a = 0; a < 48 && !c; a++) { const x = Math.round(h.x + r * Math.cos(a / 48 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 48 * 6.283)); if (x > 30 && y > 30 && x < n - 30 && y < n - 30 && sea(x, y)) c = { x, y }; }
      if (c) centerMapOnTile(c.x + "," + c.y); renderVisibleTiles(); return c; }, z);
    await P.waitForTimeout(3500);
    const out = await P.evaluate(() => { const w = document.getElementById("mapworld"), all = [w, ...w.querySelectorAll("*")], rows = [];
      const desc = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (e.className && typeof e.className === "string" && e.className ? "." + e.className.split(" ").slice(0, 2).join(".") : "") + (e.parentElement && e.parentElement !== w && !e.id ? " < " + (e.parentElement.id ? "#" + e.parentElement.id : e.parentElement.className && typeof e.parentElement.className === "string" ? "." + e.parentElement.className.split(" ")[0] : e.parentElement.tagName.toLowerCase()) : "");
      for (const e of all) { const W = e.offsetWidth || (e.width && e.width.baseVal ? 0 : 0), H = e.offsetHeight; if (!W || !H) continue; const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") continue;
        rows.push({ el: desc(e), w: W, h: H, mpx: +(W * H / 1e6).toFixed(2), wc: cs.willChange !== "auto" ? cs.willChange : "", tr: cs.transform !== "none" ? "T" : "", anim: cs.animationName !== "none" ? cs.animationName : "" }); }
      rows.sort((a, c) => c.mpx - a.mpx);
      const vp = document.getElementById("mapviewport"); return { zoom: +mapZoom.toFixed(3), world: w.offsetWidth + "x" + w.offsetHeight, scroll: vp.scrollWidth + "x" + vp.scrollHeight, els: all.length, top: rows.slice(0, 18) }; });
    console.log("=== zoom", out.zoom, "world", out.world, "scroll", out.scroll, "elements in map", out.els);
    out.top.forEach((r) => console.log("  " + (r.w + "x" + r.h).padEnd(14) + String(r.mpx).padStart(8) + " Mpx  " + r.el.slice(0, 70) + (r.wc ? "  will-change:" + r.wc : "") + (r.tr ? "  transform" : "") + (r.anim ? "  anim:" + r.anim : "")));
  }
  console.log("errors", errs.length ? errs.slice(0, 3) : "none"); await b.close();
})();
