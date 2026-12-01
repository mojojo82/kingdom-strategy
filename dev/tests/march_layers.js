/* v1948 (Harley: "Will it be the chevrons or 3d layer that is heavy"): the Dev Tools map speed switches "no Route arrows" / "no 3D ships" work, and
   the map timing readout splits out the 3D ships. Stress tool boats at the castle zoom. Headless swiftshader (graphics on the CPU - NOT a phone:
   use the switches on the phone for the real answer).  node dev/tests/march_layers.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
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
  await P.fill("#ksE", "ml" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); stressSend(60); setMapZoom(0.33); centerMapOnHome(); renderVisibleTiles(); mapProfSet(true); });
  await P.waitForTimeout(5000);
  const sw = (name, on) => P.evaluate(([name, on]) => { const l = Array.from(document.querySelectorAll("#devMapPerfRow label")).find((x) => x.textContent.indexOf(name) >= 0); const c = l && l.querySelector("input"); if (!c) return "no switch " + name; c.checked = on; c.onchange({ target: c }); return "ok"; }, [name, on]);
  const measure = () => P.evaluate(async () => { const t = []; await new Promise((done) => { let i = 0, last = performance.now(); const st = (n) => { if (i) t.push(n - last); last = n; if (i++ > 40) return done(); requestAnimationFrame(st); }; requestAnimationFrame(st); });
    const vis = (sel) => Array.from(document.querySelectorAll(sel)).filter((e) => getComputedStyle(e).display !== "none").length;
    return { frameMs: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(0), arrowsShown: vis("#mapworld .march-path"), gl: getComputedStyle(document.getElementById("marchGL")).display, readout: (document.getElementById("fpsCounter") || {}).textContent }; });
  console.log("both on     ", JSON.stringify(await measure()));
  console.log(await sw("Route arrows", true)); console.log("no arrows   ", JSON.stringify(await measure()));
  console.log(await sw("Route arrows", false), await sw("3D ships", true)); console.log("no 3D ships ", JSON.stringify(await measure()));
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
