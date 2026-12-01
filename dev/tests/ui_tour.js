/* UI tour (Harley 2 Dec 2026: "please study our ui elements that are actually used through out the game ... the game is not brown"): signs up a fresh
   TEST player on the local stand-ins and screenshots the main screens and popups, so new UI can match what is really in the game.
   Headless phone 430x932 @2x, NOT a phone.   node dev/tests/ui_tour.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ui" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(7000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); });
  const shot = async (n) => { await P.waitForTimeout(1200); await P.screenshot({ path: path.join(OUT, n + ".png") }); };
  const esc = async () => { await P.keyboard.press("Escape"); await P.evaluate(() => { try { evWinClose && evWinClose(); } catch (e) {} try { tradeClose(); } catch (e) {} [].forEach.call(document.querySelectorAll(".ks-panel, #bagPop, #mailPop, #dtPop"), (x) => { if (x.style) x.style.display = "none"; }); }); await P.waitForTimeout(400); };
  const tour = [
    ["01_conquest", () => setScreen("idle")], ["02_heroes", () => setScreen("heroes")], ["03_city", () => setScreen("city")], ["04_world", () => setScreen("world")],
    ["05_tasks", () => document.getElementById("mapTasksBtn").click()], ["06_mail", () => document.getElementById("mapMailBtn").click()],
    ["07_bag", () => document.getElementById("mapBagBtn").click()], ["08_ally", () => document.getElementById("mapAllyBtn").click()],
    ["09_shop", () => document.getElementById("mapShopBtn").click()], ["10_events", () => evWinOpen("fhw")], ["11_cards", () => document.getElementById("mapCardsBtn").click()],
    ["12_weapons", () => document.getElementById("mapWeaponsBtn").click()], ["13_search", () => document.getElementById("mapSearchBtn").click()], ["14_recon", () => document.getElementById("mapReconBtn").click()]
  ];
  if (process.env.RESEARCH) { /* the Research page (Harley: "research page is the reference") + one tree */
    await P.evaluate(() => setScreen("city")); await P.waitForTimeout(800);
    await P.evaluate(() => { const t = [].filter.call(document.querySelectorAll("#screenBar .techtab"), (x) => /research/i.test(x.textContent))[0]; if (t) t.click(); }); await shot("r1_research");
    await P.evaluate(() => { const c = document.querySelector("#techList .rh-card"); if (c) c.click(); }); await shot("r2_tree");
    await P.evaluate(() => { const n = document.querySelector("#researchModeContent .rt-hex, #techList .rt-hex"); if (n) n.click(); }); await shot("r3_node");
    console.log(JSON.stringify({ errors: errs.slice(0, 10) })); await b.close(); return; }
  for (const [n, fn] of tour) { try { await P.evaluate(fn); await shot(n); } catch (e) { errs.push(n + ": " + e.message); } await esc(); if (n !== "04_world") await P.evaluate(() => { try { setScreen("world"); } catch (e) {} }); }
  console.log(JSON.stringify({ errors: errs.slice(0, 10) })); await b.close();
})();
