/* v2105: Power Details lists Overlord Gear, the rows add up to the full total shown, one gear step moves it. Headless (NOT a phone).
   node dev/tests/power_details_v2105.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/poppop";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "pp" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "PopTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(0.75); centerMapOnHome(); renderVisibleTiles(); });
  const look = (g) => P.evaluate((g) => { setScreen("more", "profile"); game.state.govGear = g; openPowerDetails(); const o = document.getElementById("powerDetailsOverlay"), c = o.firstElementChild.getBoundingClientRect(), b = game.powerBreakdown();
    return { build: KS_BUILD, total: o.querySelector(".pd-total").textContent.trim(), real: game.governorPower(), sum: Math.round(b.buildings + b.research + b.fortress + b.heroes + b.troops + b.weapons + b.equipment + b.gear + b.sword), rows: [...o.querySelectorAll(".pd-row")].map((r) => r.textContent), top: Math.round(c.top), bottom: Math.round(c.bottom), h: innerHeight }; }, g);
  const a = await look({ cannon: 2 }), z = await look({ cannon: 3 }); await P.waitForTimeout(500); await P.screenshot({ path: path.join(OUT, "pd_430.png") });
  await P.setViewportSize({ width: 360, height: 640 }); const s = await look({ cannon: 3 }); await P.waitForTimeout(500); await P.screenshot({ path: path.join(OUT, "pd_360.png") });
  console.log(JSON.stringify({ a, step: z.real - a.real, z: z.total, small: [s.top, s.bottom, s.h], errs }, null, 1)); await b.close();
})();
