/* v2020 (Harley: "Town Hall" -> "Engine Generator" / "EG" everywhere): headless 430x932 @3x, NOT a phone. Opens City (building view with the Engine
   Generator selected, then the list view), the profile and More > Stats, saves shots and reports any "Town Hall" / " TH " still visible.
   node dev/tests/eg_rename_check.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/eg_rename";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "eg" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  fs.mkdirSync(OUT, { recursive: true });
  const look = async (name, fn) => { await P.evaluate(fn); await P.waitForTimeout(1200); await P.evaluate(() => document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()));
    const t = await P.evaluate(() => document.body.innerText); const bad = (t.match(/.{0,30}(Town Hall|\bTH\b).{0,30}/g) || []).slice(0, 5);
    const eg = (t.match(/.{0,25}(Engine Generator|\bEG\b).{0,25}/g) || []).slice(0, 4);
    console.log(name, "| old name:", bad.length ? JSON.stringify(bad) : "none", "| new:", JSON.stringify(eg)); await P.screenshot({ path: path.join(OUT, name + ".png") }); };
  await look("city_rig", () => { setScreen("city", "buildings"); try { setBldView("rig"); } catch (e) {} rigSel = "townhall"; renderBuildings(); });
  await look("city_list", () => { setBldView("list"); });
  await look("profile", () => { setScreen("more", "profile"); });
  await look("stats", () => { setScreen("more", "stats"); });
  await P.evaluate(() => setBldView("rig"));
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
