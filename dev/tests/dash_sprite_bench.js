/* v1931 test (Harley 1 Dec 2026, perf idea 4 "only drawn once"): Blade Storm drawn the original way (gradients + shapes built every frame) vs from
   pictures made once (DASH_SPRITES). Deterministic: same random seed and a fake clock, so both versions show the SAME dashes. Renders 30 fps frames over
   the real Conquest background for a side-by-side video, then times drawDashStorms per frame (1 storm and 2 at once - Arena with a Hanzo on each side),
   normal CPU and 4x slowed CPU (phone-like). Headless Chromium (software graphics) - not a phone. node dev/tests/dash_sprite_bench.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const OUT = process.argv[2]; fs.mkdirSync(path.join(OUT, "a"), { recursive: true }); fs.mkdirSync(path.join(OUT, "b"), { recursive: true });
let G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
/* the "drawn once" version is a test only (no gain measured - see dev/NOTES.md 1 Dec 2026): patched into this run, not in the game */
require(path.join(__dirname, "dash_sprite_patch.json")).forEach(([o, n]) => { if (G.split(o).length !== 2) throw new Error("dash sprite patch no longer applies"); G = G.replace(o, () => n); });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "db" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Bench"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { ["gareth", "lyra", "kessa", "sera", "hanzo"].forEach((k) => { const h = game.state.heroes[k]; h.owned = true; h.level = 80; }); game.state.conquestRoster = ["gareth", "lyra", "kessa", "sera", "hanzo"]; setScreen("conquest"); });
  await P.waitForTimeout(4000);
  const setup = () => P.evaluate(() => {
    const src = document.getElementById("idleCanvas"); window.__bg = document.createElement("canvas"); __bg.width = src.width; __bg.height = src.height; __bg.getContext("2d").drawImage(src, 0, 0);
    window.__realNow = window.__realNow || performance.now.bind(performance);
    window.__run = function (sprites, n, record) {
      DASH_SPRITES = sprites; let seed = 12345; Math.random = function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      let clk = 1e7; performance.now = () => clk;
      const c = document.createElement("canvas"); c.width = __bg.width; c.height = __bg.height; const g = c.getContext("2d"), dpr = c.width / 430, M = {};
      for (let i = 0; i < n; i++) heroDashStormStart(M, "hanzo", i ? 360 : 70, 150, [{ x: 300, y: 180 }, { x: 120, y: 182 }], 1, 0, 430, 192.8, i ? -1 : 1);
      const times = [], frames = [];
      for (let f = 0; f <= 52; f++) {
        clk = 1e7 + f * 1000 / 30; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(__bg, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const t0 = __realNow(); drawDashStorms(g, M); g.getImageData(0, 0, 1, 1); /* force the drawing to really finish */ times.push(__realNow() - t0);
        if (record) frames.push(c.toDataURL("image/jpeg", 0.88));
      }
      performance.now = __realNow; const act = times.slice(1, 40);
      return { frames, avg: act.reduce((a, x) => a + x, 0) / act.length, max: Math.max.apply(null, act) };
    };
  });
  await setup();
  const vid = await P.evaluate(() => ({ a: __run(false, 1, true).frames, b: __run(true, 1, true).frames }));
  ["a", "b"].forEach((k) => vid[k].forEach((d, i) => fs.writeFileSync(path.join(OUT, k, String(i).padStart(4, "0") + ".jpg"), Buffer.from(d.split(",")[1], "base64"))));
  const cdp = await ctx.newCDPSession(P), res = {};
  for (const thr of [1, 4]) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: thr });
    for (const n of [1, 2]) {
      const r = await P.evaluate((n) => { const o = { off: [], on: [] }; __run(false, n, false); __run(true, n, false); /* warm up */ for (let i = 0; i < 5; i++) { const a = __run(false, n, false), b = __run(true, n, false); o.off.push(a.avg, a.max); o.on.push(b.avg, b.max); } return o; }, n);
      const avg = (a) => a.filter((_, i) => i % 2 === 0), mx = (a) => a.filter((_, i) => i % 2 === 1), m = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
      res["cpu x" + thr + ", " + n + " storm" + (n > 1 ? "s" : "")] = { "per-frame drawing (ms avg)": m(avg(r.off)) + " -> " + m(avg(r.on)), "worst frame (ms)": m(mx(r.off)) + " -> " + m(mx(r.on)) };
    }
  }
  console.log(JSON.stringify(res, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
