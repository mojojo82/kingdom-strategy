// Repeatable phone-shape check: loads the game at several real phone sizes, signs up, visits City + Conquest, screenshots each, and
// fails on any page error. Headless, NOT a real phone. Engine-selectable: BROWSER=chromium (default, Chrome engine - like Android/BlueStacks)
// or BROWSER=webkit (Safari's engine, like the iPhone in-app WKWebView) once WebKit is installed (needs package installs enabled).
//   node dev/tests/phone_sizes.js [outDir]       BROWSER=webkit node dev/tests/phone_sizes.js
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const OUT = process.argv[2] || path.join(ROOT, "dev/tests/_phone_shots");
const ENGINE = (process.env.BROWSER || "chromium").toLowerCase();
const SIZES = [
  { name: "iphone15promax", w: 430, h: 932, dpr: 3 },
  { name: "iphoneSE", w: 375, h: 667, dpr: 2 },
  { name: "pixel7", w: 412, h: 915, dpr: 2.6 },
  { name: "bluestacks_wide", w: 720, h: 1600, dpr: 1.5 }, // 1080x2400 device -> 720 logical; the shape that hit the City rig bug
];
(async () => {
  const pw = require(process.env.PW_PATH || "playwright");
  const bt = pw[ENGINE]; if (!bt) { console.error("Unknown BROWSER engine: " + ENGINE); process.exit(2); }
  let b;
  try { b = await bt.launch(Object.assign({ args: ENGINE === "chromium" ? ["--no-sandbox"] : [] }, process.env.CHROME_PATH && ENGINE === "chromium" ? { executablePath: process.env.CHROME_PATH } : {})); }
  catch (e) { console.error("Could not launch " + ENGINE + ": " + e.message.split("\n")[0]);
    if (ENGINE === "webkit") console.error("WebKit isn't installed. Enable package installs, then: npx playwright install webkit"); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true });
  const SLOW = ENGINE === "webkit"; // WebKit on Linux (headless, no GPU) runs this heavy page ~4-5x slower than Chromium
  const TMO = SLOW ? 45000 : 15000, SETTLE = SLOW ? 12000 : 6000, STEP = SLOW ? 6000 : 2500;
  const GAME = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
  const rows = []; let anyErr = 0;
  for (const s of SIZES) {
    const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
    const ctx = await b.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr, isMobile: ENGINE === "chromium", hasTouch: true });
    await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
    await ctx.exposeFunction("__fbcall", call);
    await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(GAME));
    await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
    await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    // Ignore the version.json cross-origin fetch failure: a harness-only artifact (the test fakes the server, so WebKit's CORS check rejects
    // the version poll). On a real device version.json is same-origin, so this never happens - not a game bug.
    const benign = (m) => /version\.json/.test(m) && /access control|cross-origin|CORS/i.test(m);
    const P = await ctx.newPage(); const errs = []; P.on("pageerror", (e) => { if (!benign(e.message)) errs.push(e.message); });
    await P.goto("https://mojojo82.github.io/kingdom-strategy/test/"); await P.waitForSelector("#ksAuth .box");
    await P.fill("#ksE", s.name + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
    await P.waitForSelector("#ksN", { timeout: TMO }); await P.fill("#ksN", s.name.slice(0, 10)); await P.click("#ksGo"); await P.waitForTimeout(SETTLE);
    async function shot(which, label) { await P.evaluate((w) => { var b = [].slice.call(document.querySelectorAll("#bottomNav .bn,#bottomNav [data-screen]")).find(x => new RegExp(w, "i").test(x.textContent + (x.getAttribute("data-screen") || ""))); if (b) b.click(); }, which); await P.waitForTimeout(STEP); await P.screenshot({ path: path.join(OUT, ENGINE + "_" + s.name + "_" + label + ".png") }); }
    await shot("city", "city"); await shot("conquest", "conquest");
    rows.push(s.name + " (" + s.w + "x" + s.h + "@" + s.dpr + "): " + (errs.length ? "ERRORS " + errs.length : "ok"));
    if (errs.length) { anyErr += errs.length; errs.slice(0, 3).forEach(e => rows.push("    ! " + e.slice(0, 160))); }
    await ctx.close();
  }
  console.log("engine: " + ENGINE + "  shots -> " + path.relative(ROOT, OUT));
  rows.forEach(r => console.log("  " + r));
  await b.close();
  if (anyErr) { console.error("FAIL: " + anyErr + " page error(s)"); process.exit(1); }
  console.log("phone_sizes passed (" + SIZES.length + " shapes, no page errors)");
})().catch((e) => { console.error(e); process.exit(1); });
