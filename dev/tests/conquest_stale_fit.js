// v2082 regression test (Harley 9 Dec, PC browser: tall coloured bars over the Conquest equipment until a screen switch): the Mobile/Blue layout
// stretches each equipment tile from the size it had when measured; tiles measured while their pictures were still loading stayed ~5x tall.
// Emulates that (pictures 8 px tall at the measure, then normal) and checks the tiles end up their normal size. Headless only, NOT a phone.
// node dev/tests/conquest_stale_fit.js [W=480] [H=900]
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), assert = require("assert");
const [W, H] = [+process.argv[2] || 480, +process.argv[3] || 900], LIVE = process.argv[4] === "live";
(async () => { const { chromium } = require(process.env.PW_PATH || "playwright");
  const GAME = fs.readFileSync(process.env.GAMEFILE || path.join(ROOT, LIVE ? "index.html" : "test/index.html"), "utf8"), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
  const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
  const b = await chromium.launch(Object.assign({ args: ["--no-sandbox"] }, process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}));
  const ctx = await b.newContext({ viewport: { width: W, height: H } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(GAME));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(), errs = []; P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/" + (LIVE ? "" : "test/")); await P.waitForSelector("#ksAuth .box");
  await P.fill("#ksE", "pc@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 15000 }); await P.fill("#ksN", "pcuser"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const info = async (tag) => { const r = await P.evaluate(() => ({ screen: document.body.getAttribute("data-screen"), cls: document.body.className, skin: uiSkin(),
    strips: [].slice.call(document.querySelectorAll(".ui-skin-strip, #uiSkinTopImg, #uiSkinBotImg")).map((e) => e.id + ":" + getComputedStyle(e).display + ":" + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height)).join(" "),
    clp: document.querySelectorAll(".clp").length, ig: [].slice.call(document.querySelectorAll("#idleIconGrid .ig-cell")).map((e) => (e.classList.contains("ig-blank") ? "b" : "E") + e.offsetHeight + "/" + Math.round(e.getBoundingClientRect().height)).join(" "), eq: JSON.stringify((game.state.equipment.slots||[]).map((x) => x ? 1 : 0)) })); console.log(tag, JSON.stringify(r)); };
  // give the account 10 equipment pieces, save, reload (Conquest's first visit after a fresh page load)
  await P.evaluate(() => { const g = game, s = g.state; s.energon = (s.energon || 0) + 1e7; for (let n = 0; n < 400; n++) { const r = g.forgeOnce(); if (!r.ok) { if (r.reason === "inventory_full") { g.equipBest(); g.dismantleUpTo(1); continue; } break; } } g.equipBest(); var sl = s.equipment.slots, p0 = sl.filter(Boolean)[0]; for (var k = 0; k < 10; k++) if (!sl[k] && p0) { sl[k] = JSON.parse(JSON.stringify(p0)); sl[k].icon = (p0.icon + k) % 20; sl[k].r = k % 5; sl[k].id = (p0.id || "x") + "_" + k; } try { persist(); } catch (e) {} });
  await P.waitForTimeout(3000);
  console.log("slots", await P.evaluate(() => (game.state.equipment.slots || []).filter(Boolean).length));
  await P.reload(); await P.waitForTimeout(7000);
  await info("before");
  // open Conquest the way a player does: the bottom-nav button
  await P.evaluate(() => { var b = [].slice.call(document.querySelectorAll("#bottomNav .bn")).find((x) => /conquest/i.test(x.textContent + (x.getAttribute("data-screen") || "") + (x.id || ""))); (b || document.querySelector('[data-screen-btn="conquest"]')).click(); });
  await P.evaluate(() => { var s = game.state, sl = s.equipment.slots, p0 = sl.filter(Boolean)[0]; for (var k = 0; k < 10; k++) if (!sl[k] && p0) { sl[k] = JSON.parse(JSON.stringify(p0)); sl[k].icon = (p0.icon + k) % 20; sl[k].r = k % 5; } refreshIconGrids(); });
  await P.waitForTimeout(2500); await info("settled");
  
  // the stale measure: the equipment tiles are measured while their pictures are still tiny (as on a slow first load), then the pictures arrive
  await P.evaluate(() => { [].slice.call(document.querySelectorAll("#idleIconGrid .ig-cell:not(.ig-blank) img")).forEach((im) => { im.style.height = "8px"; }); uiSkinKey = ""; uiSkinApply(); });
  await P.waitForTimeout(300);
  await P.evaluate(() => { [].slice.call(document.querySelectorAll("#idleIconGrid .ig-cell:not(.ig-blank) img")).forEach((im) => { im.style.height = ""; }); });
  for (const t of [100, 1000]) { await P.waitForTimeout(t); await info("after+" + t); }
  const hs = await P.evaluate(() => [].slice.call(document.querySelectorAll("#idleIconGrid .ig-cell")).map((e) => e.getBoundingClientRect().height));
  assert.ok(hs.length === 10 && hs.every((h) => h > 20 && h < 90), "equipment tiles back to normal size: " + hs.map(Math.round).join(","));
  assert.deepStrictEqual(errs, []); console.log("conquest stale fit test passed"); await b.close(); })().catch((e) => { console.error(e); process.exit(1); });
