/* v2060 (Harley 6 Dec: crash after "2-3 pinch zoom outs" from close in, every speed-test switch on): what the game CREATES each time the zoom changes -
   canvases (and their pixels, alive or waiting to be freed), WebGL contexts, Image objects, blob URLs, getContext calls - counted from the page start.
   Zoom right in (2.44), pinch out 3 times with real touch, zoom back in, repeat. Headless (NOT a phone).  node dev/perf/pinch_alloc.js OUT.json */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/pinch_alloc.json";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const HOOK = `(() => { const S = window.__alloc = { canvases: 0, ctx2d: 0, webgl: 0, images: 0, blobs: 0, revoked: 0, resizes: 0, live: [], stacks: {} };
  const tag = () => { const st = (new Error().stack || "").split("\\n").slice(2, 6).map((l) => (l.match(/at ([\\w$.]+)/) || [0, "?"])[1]).filter((n) => n !== "?" && n !== "Object.<anonymous>").slice(0, 2).join("<"); return st || "?"; };
  const ce = Document.prototype.createElement; Document.prototype.createElement = function (n) { const e = ce.apply(this, arguments); if (String(n).toLowerCase() === "canvas") { S.canvases++; S.live.push(new WeakRef(e)); const t = tag(); S.stacks[t] = (S.stacks[t] || 0) + 1; e.__by = t; } return e; };
  const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { const r = gc.apply(this, arguments); if (r && !this.__ctx) { this.__ctx = 1; if (/webgl/.test(k)) S.webgl++; else S.ctx2d++; } return r; };
  for (const p of ["width", "height"]) { const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, p); Object.defineProperty(HTMLCanvasElement.prototype, p, { get: d.get, set(v) { if (+v !== d.get.call(this)) S.resizes++; d.set.call(this, v); }, configurable: true }); }
  const OI = window.Image; window.Image = function (w, h) { S.images++; return new OI(w, h); }; window.Image.prototype = OI.prototype;
  const cu = URL.createObjectURL, ru = URL.revokeObjectURL; URL.createObjectURL = function (b) { S.blobs++; return cu.apply(this, arguments); }; URL.revokeObjectURL = function () { S.revoked++; return ru.apply(this, arguments); };
  S.snap = () => { let n = 0, px = 0, det = 0, dpx = 0; S.live = S.live.filter((r) => { const c = r.deref(); if (!c) return false; n++; const a = c.width * c.height; px += a; if (!c.isConnected) { det++; dpx += a; } return true; }); return { created: S.canvases, alive: n, aliveMpx: +(px / 1e6).toFixed(1), detached: det, detachedMpx: +(dpx / 1e6).toFixed(1), ctx2d: S.ctx2d, webgl: S.webgl, resizes: S.resizes, images: S.images, blobs: S.blobs, revoked: S.revoked }; };
})();`;
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--js-flags=--expose-gc"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.addInitScript(HOOK);
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "pa" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "PinchAlloc"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  const where = process.env.WHERE || "land"; /* land | sea | home */
  await P.evaluate((where) => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); setScreen("world"); setMapZoom(2.44);
    const h = mapTileById(game.state.map, game.state.homeTileId), n = mapSizeTiles(); let c = { x: h.x, y: h.y };
    if (where !== "home") { const want = where === "land"; const ok = (x, y) => { for (let dy = -6; dy <= 6; dy += 2) for (let dx = -6; dx <= 6; dx += 2) if ((terrainAt(x + dx, y + dy) > 0) !== want) return false; return true; };
      for (let r = 10; r < 600; r += 5) { let f = null; for (let a = 0; a < 48 && !f; a++) { const x = Math.round(h.x + r * Math.cos(a / 48 * 6.283)), y = Math.round(h.y + r * Math.sin(a / 48 * 6.283)); if (x > 10 && y > 10 && x < n - 10 && y < n - 10 && ok(x, y)) f = { x, y }; } if (f) { c = f; break; } } }
    window.__spot = c; centerMapOnTile(c.x + "," + c.y); renderVisibleTiles(); }, where);
  await P.waitForTimeout(4000);
  const cdp = await ctx.newCDPSession(P), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const snap = async (label) => { const s = await P.evaluate(() => Object.assign(window.__alloc.snap(), { zoom: +mapZoom.toFixed(3) })); s.label = label; console.log(JSON.stringify(s)); return s; };
  const cx = 215, cy = 470, tp = (d) => [{ x: cx - d / 2, y: cy, id: 1 }, { x: cx + d / 2, y: cy, id: 2 }];
  const rows = [await snap("start, zoom 2.44")];
  for (let cycle = 1; cycle <= 3; cycle++) {
    for (let k = 1; k <= 3; k++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(320) });
      for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp(320 - 200 * i / 12) }); await sleep(35); }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1500);
      rows.push(await snap("cycle " + cycle + " pinch " + k)); }
    await P.evaluate(() => { setMapZoom(2.44); centerMapOnTile(window.__spot.x + "," + window.__spot.y); renderVisibleTiles(); }); await sleep(2500); rows.push(await snap("cycle " + cycle + " back to 2.44"));
  }
  await P.evaluate(() => { if (window.gc) window.gc(); }); await sleep(1500); rows.push(await snap("after a garbage collect"));
  const stacks = await P.evaluate(() => Object.entries(window.__alloc.stacks).sort((a, b) => b[1] - a[1]).slice(0, 15));
  console.log("canvas makers:", JSON.stringify(stacks));
  fs.writeFileSync(OUT, JSON.stringify({ where, rows, stacks, errors: errs.slice(0, 4) }, null, 1)); console.log("errors", errs.length ? errs.slice(0, 3) : "none"); await b.close();
})();
