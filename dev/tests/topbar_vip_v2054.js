/* v2054 (Harley 6 Dec, Heroes screenshot: "move the vip level under the power number. Then make sure the avatar is centered vertically against
   the blue bar"). Headless (NOT a phone), 430x932 @3x: the top bar on Heroes / World / City - boxes of the blue bar panel, avatar, VIP pill,
   power badge; avatar centre vs the panel's centre; top-bar crop screenshots.  node dev/tests/topbar_vip_v2054.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/topbar";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "vp" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "VipTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  const rows = [];
  for (const scr of ["heroes", "world", "city", "conquest"]) {
    await P.evaluate((s) => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen(s); }, scr); await P.waitForTimeout(1800);
    rows.push(await P.evaluate((s) => { const box = (sel) => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { x: +r.left.toFixed(1), y: +r.top.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), cy: +(r.top + r.height / 2).toFixed(1) }; };
      const panel = box("#uiClassicTop") || box("#topbar"), av = box("#avatarImg") && box("#avatarImg").w ? box("#avatarImg") : box("#avatarWrap");
      return { screen: s, body: document.body.className.split(" ").filter((c) => /ui-|skin/.test(c)).join(" "), skin: typeof uiSkin === "function" ? uiSkin() : null, panel, avatarWrap: box("#avatarWrap"), avatarImg: av, vip: box("#vipPill"), power: box("#powerBadge"), powerValue: box("#powerValue"),
        avatarOffCentre: panel && av ? +(av.cy - panel.cy).toFixed(1) : null }; }, scr));
    await P.screenshot({ path: path.join(OUT, scr + "_top.png"), clip: { x: 0, y: 0, width: 430, height: 130 } });
  }
  console.log(JSON.stringify({ build: await P.evaluate(() => KS_BUILD), rows }, null, 1)); console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
