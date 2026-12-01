/* v1946 (Harley: the Supercontinent is "now the map for every player"): a fresh, non-admin account gets the Supercontinent land on its own, and
   the Dev Tools switch turns it off on that device only. Headless (430x932 @3x), not a phone.  node dev/tests/continent_default.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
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
  await P.fill("#ksE", "cd" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Tester"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const land = () => P.evaluate(() => { let l = 0; for (let i = 0; i < terrainArr.length; i += 37) if (terrainArr[i]) l++; return { admin: !!(window.KS_BACKEND && KS_BACKEND.isAdmin), on: terrainStress, landPct: +(l * 37 / terrainArr.length * 100).toFixed(1), btn: (document.getElementById("devContinentLandBtn") || {}).textContent }; });
  const a = await land(); console.log("fresh account", JSON.stringify(a));
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(0.12); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(3500); await P.screenshot({ path: path.join(OUT, "fresh_account_world.png") });
  await P.evaluate(() => localStorage.setItem("kingdom_prototype_continentOff_v1", "1")); await P.reload(); await P.waitForTimeout(9000);
  console.log("switched off on this device + reload", JSON.stringify(await land()));
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
