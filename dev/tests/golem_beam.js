/* v2041 (Harley 5 Dec 2026: "a unique attack animation on bases. He needs to fire a beam from his body. The beam is continuous until the attack is
   complete. While the beam is emitting he should be in a heroic powerful pose"). Headless phone 430x932 (NOT a phone): a bot base near yours and a golem
   march attacking it (stress-march list swapped for one "acting" attack march), filmed from his arrival to the end of the attack (5 s), plus a
   check that no shell volleys are made for him.  node dev/tests/golem_beam.js OUTDIR   (DX,DY = the base's offset from yours, default 9,4) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], warns = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: +(process.env.DSF || 2) });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (/golem|beam/i.test(m.text())) warns.push(m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "gb" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner, #ksFbBadge").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(2500);
  const info = await P.evaluate(([DX, DY]) => {
    const h = mapTileById(game.state.map, game.state.homeTileId), bx = h.x + DX, by = h.y + DY, id = bx + "," + by;
    for (let rx = -1; rx <= 1; rx++) for (let ry = -1; ry <= 1; ry++) { const t = mapTileAt(game.state.map, bx + rx, by + ry); if (t && t.type !== "empty") { t.type = "empty"; delete t.resource; } }
    occupiedTileIds[id] = "bot_target"; citySkinByTile[id] = "tower"; ownerProfileCache["bot_target"] = { name: "[STWD] Target", avatar: null, bot: true };
    window.__beamT0 = vnow() + 400; window.__shells = 0; const ov = marchFxVolley; window.marchFxVolley = marchFxVolley = function () { window.__shells++; return ov.apply(this, arguments); };
    stressMarchList = function (t) { return [{ id: "st_beam", _sid: 99002, skin: "golem", ownerName: "Stress test", status: t < window.__beamT0 ? "outbound" : "acting", action: "attack", tileId: id, travelSec: 30, arriveAt: window.__beamT0, actionEnd: window.__beamT0 + 5000 }]; };
    stressMarches = [{ id: "keep" }]; setMapZoom(+(window.__zoom || 1.6)); const mid = Math.round((h.x + bx) / 2 + DX * 0.2) + "," + Math.round((h.y + by) / 2 + DY * 0.2); centerMapOnTile(mid); renderVisibleTiles(); try { startMarchAnim(); } catch (e) {}
    return { home: [h.x, h.y], base: [bx, by] };
  }, [+(process.env.DX || 9), +(process.env.DY || 4)]);
  /* film from his arrival to just after the attack ends; SLOW=0.3 runs the game clock (and performance.now) 0.3x so the frames come closer together */
  const SLOW = +(process.env.SLOW || 1);
  if (SLOW !== 1) await P.evaluate((k) => { const pn = performance.now.bind(performance), p0 = pn(); performance.now = () => p0 + (pn() - p0) * k; setDevSpeed(k); }, SLOW);
  await P.evaluate(() => { window.__beamT0 = vnow() + 600; });
  const shots = []; let k = 0;
  while (true) { const tau = await P.evaluate(() => vnow() - window.__beamT0); if (tau > 5600) break; const f = path.join(OUT, "beam_" + String(k++).padStart(3, "0") + ".png"); await P.screenshot({ path: f }); shots.push({ f, tau: Math.round(tau) }); }
  const shells = await P.evaluate(() => window.__shells);
  fs.writeFileSync(path.join(OUT, "beam_frames.json"), JSON.stringify(shots));
  console.log(JSON.stringify(info), "frames", shots.length, "shell volleys made for the golem", shells, "errors", errs.length ? errs.slice(0, 4) : "none", "warnings", warns.slice(0, 3)); await b.close();
})();
