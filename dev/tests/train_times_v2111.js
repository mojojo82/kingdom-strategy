/* v2111: training + promotion times per tier (Kingshot's exact seconds). Headless (NOT a phone). Picture /tmp/t11.png. node dev/tests/train_times_v2111.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
let G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store0 = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store0);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store0[k] = JSON.parse(v); else if (op === "del") delete store0[k]; return JSON.stringify(store0); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_|net::/.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ga" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Gath"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const r = await P.evaluate(async () => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); const st = game.state, out = { base: {}, prom: {} }, sp = (l) => (1 + l * 0.05) * game.trainSpeedMult();
    st.buildings.townhall.level = 30; const K = Object.keys(st.buildings).filter((k) => TROOP_DEFS.infantry.building === k || k === "barracks")[0]; out.bld = K; st.buildings[K].level = 30; Object.keys(st.resources).forEach((x) => { st.resources[x] = 1e12; });
    for (let n = 1; n <= 10; n++) out.base["T" + n] = ["infantry", "archer", "cavalry"].map((b) => TROOP_DEFS[n > 1 ? b + "_t" + n : b].trainTime).join("/");
    game.queueTraining(K, 10, "infantry_t8"); let j = (st.buildings[K].queue || [])[0]; if (!j) { game.queueTraining(K, 10, 8); j = (st.buildings[K].queue || [])[0]; } out.train = j && { t: j.troopType, n: j.count, secs: Math.round(j.duration), want: Math.round(TROOP_DEFS[j.troopType].trainTime * j.count / sp(30)) }; st.buildings[K].queue = [];
    setScreen("city", "troops"); await new Promise((x) => setTimeout(x, 500)); const src = game.promoteInfo ? "promoteInfo" : Object.keys(game).filter((x) => /promot/i.test(x)).join(","); out.fns = src; st.troops.infantry_t9 = 1000; st.troops.infantry_t7 = 1000; out.sp = sp(30);
st.troops.infantry_t8 = 1000; st.troops.infantry_t6 = 1000; [[9, 21], [8, 39], [7, 69], [6, 92]].forEach((x) => { const i = game.promoteInfo(K, x[0], 100); out.prom["T" + x[0] + ">T10"] = i.ok ? Math.round(i.secs) + " want " + Math.round(x[1] * 100 / sp(30)) : i.reason; }); return out; });
  await P.screenshot({ path: "/tmp/t11.png" }); console.log(JSON.stringify(r)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
