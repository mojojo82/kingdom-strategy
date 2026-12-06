/* v2059: Map speed test switches stay on after a restart (saved on this device) and the crash note lists them. Headless (NOT a phone). */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ps" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "PinchStill"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner").forEach((e) => e.remove()); setScreen("world"); setMapZoom(1); centerMapOnHome(); renderVisibleTiles(); });
  await P.waitForTimeout(2500);
  const out = {};
  await P.evaluate(() => { mapPerfSet("border", true); mapPerfSet("bases", true); });
  out.saved = await P.evaluate(() => localStorage.getItem("kingdom_mapPerfOff_v1"));
  await P.reload({ timeout: 180000 }); await P.waitForTimeout(12000);
  out.afterReload = await P.evaluate(() => { try { document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner").forEach((e) => e.remove()); setScreen("world"); } catch (e) {}
    const bd = document.getElementById("mapBorder"), cb = document.querySelector('#devMapPerfRow input[data-mpk="border"]');
    let crumb = null; try { window.ksCrumb(""); crumb = JSON.parse(localStorage.getItem("kingdom_prototype_crumb_v1") || "null"); } catch (e) {}
    return { off: Object.keys(mapPerfOff).filter((q) => mapPerfOff[q]), borderDisplay: bd ? getComputedStyle(bd).display : "no border el", checkbox: cb ? cb.checked : "no checkbox", crumbSwitchedOff: crumb && crumb.switchedOff, build: KS_BUILD }; });
  await P.evaluate(() => { mapPerfSet("border", false); mapPerfSet("bases", false); }); out.clearedSaved = await P.evaluate(() => localStorage.getItem("kingdom_mapPerfOff_v1"));
  const a = out.afterReload, ok = a.off.includes("border") && a.off.includes("bases") && a.borderDisplay === "none" && a.checkbox === true && /border/.test(a.crumbSwitchedOff || "") && out.clearedSaved === "{}";
  console.log(JSON.stringify(out, null, 1)); console.log(ok ? "PASS" : "FAIL", "errors", errs.length ? errs.slice(0, 4) : "none"); await b.close(); process.exit(ok && !errs.length ? 0 : 1);
})();
