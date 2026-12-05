/* Harley 5 Dec 2026: "supercontinent needs to be turned on for vanaheim ... new kingdoms need the supercontinent by default".
   Headless (NOT a phone): three fresh accounts - one in Atlantis (normal sign-up), one through the Vanaheim invite link (?k=vanaheim), one sent to a
   brand-new kingdom (Atlantis made "full" for the test) - and compares their land: kingdom, Supercontinent on, land share, a fingerprint of the whole
   land map. All three must have the same land. Saves a zoomed-out World map picture per account.  node dev/tests/kingdom_land_default.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/kland";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], rows = [];
  for (const sc of [{ name: "atlantis", q: "" }, { name: "vanaheim_invite", q: "?k=vanaheim" }, { name: "new_kingdom", q: "", full: true }]) {
    const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
    await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
    await ctx.exposeFunction("__fbcall", call);
    await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
    await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
    await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(sc.name + ": " + e.message));
    await P.goto("https://mojojo82.github.io/kingdom-strategy/test/" + sc.q, { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
    await P.fill("#ksE", sc.name + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
    await P.waitForSelector("#ksN", { timeout: 120000 });
    if (sc.full) await P.evaluate(() => { SERVER_PLAYER_CAP = 0; }); /* every existing kingdom counts as full: the sign-up opens a new one */
    await P.fill("#ksN", "Land" + sc.name.slice(0, 4)); await P.click("#ksGo"); await P.waitForTimeout(9000);
    const r = await P.evaluate(() => {
      let l = 0, h = 2166136261; for (let i = 0; i < terrainArr.length; i++) { const v = terrainArr[i]; if (v) l++; h = Math.imul(h ^ v, 16777619); }
      return { kingdom: CURRENT_SERVER_ID, name: serverDisplayName(CURRENT_SERVER_ID), seed: game.state.map.seed, supercontinentOn: !!terrainStress, landPct: +(l / terrainArr.length * 100).toFixed(2), landPrint: (h >>> 0).toString(16), size: terrainN };
    });
    await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(0.05); centerMapOnHome(); renderVisibleTiles(); });
    await P.waitForTimeout(3500); await P.screenshot({ path: path.join(OUT, sc.name + "_world.png") });
    rows.push(Object.assign({ test: sc.name }, r)); await ctx.close();
  }
  console.log(JSON.stringify(rows, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none");
  const a = rows[0], ok = rows.every((x) => x.supercontinentOn && x.landPrint === a.landPrint && x.landPct === a.landPct) && rows[1].kingdom === "server1" && rows[2].kingdom !== "server0" && rows[2].kingdom !== "server1" && !errs.length;
  console.log(ok ? "PASS - same Supercontinent land in all three" : "FAIL"); await b.close(); process.exit(ok ? 0 : 1);
})();
