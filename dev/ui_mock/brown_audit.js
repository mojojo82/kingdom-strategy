/* v1984 audit (Harley, 2 Dec 2026: "Check to see if these need an updated mockup"): screenshots of the screens a list flagged as still brown -
   Conquest Forge (+ item detail), Stage Select, Idle Chest, Welcome Back, City Buildings List + the Rig building pop-up / queue, Formations (hero picker,
   preset sheet), every Events tab + sub-view, More > Skins, World Map Monster Search, monster card, Bookmarks. Headless phone 430x932 @2x, Blue UI -
   NOT a phone. node dev/ui_mock/brown_audit.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [], done = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ba" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setUiSkin("blue");
    /* a little stuff to show: weapons / equipment, heroes, a bookmark */
    try { var st = game.state; st.heroes.lyra = Object.assign({ owned: true, level: 5, stars: 1 }, st.heroes.lyra || {}); st.heroes.lyra.owned = true; persist(); } catch (e) {} });
  await P.waitForTimeout(1500);
  if (process.env.INJECT) { await P.addStyleTag({ content: fs.readFileSync(path.join(__dirname, "rp_refresh.css"), "utf8") }); await P.evaluate(fs.readFileSync(path.join(__dirname, "rp_refresh.js"), "utf8")); } /* INJECT=1: the v1985 refresh at runtime */
  await P.evaluate(() => { try { game.state.energon = 400; game.forgeSetAutoDis(-1); persist(); } catch (e) {} });
  const shot = async (name, fn, wait) => { try { await P.evaluate(fn); await P.waitForTimeout(wait || 1500); await P.screenshot({ path: path.join(OUT, name + ".png") }); done.push(name); } catch (e) { done.push(name + " FAILED " + e.message.slice(0, 120)); } };
  const reset = () => P.evaluate(() => { try { evWinClose(); } catch (e) {} ["lsPop", "wbPop", "icPop", "monSearchSheet", "bookmarkSheet", "monCardOverlay", "presetSheet", "heroPickSheet"].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = "none"; });
    document.querySelectorAll(".wb-pop, #wbPop").forEach(function (e) { e.style.display = "none"; }); try { closeMonsterCard(); } catch (e) {} try { closeForge(); } catch (e) {} });
  await shot("01_forge", () => { setScreen("conquest"); openForge(); }, 2500);
  await shot("01b_forge_items", () => { for (var i = 0; i < 12; i++) { var b = document.getElementById("fgForge"); if (b && !b.disabled) b.click(); } }, 1500);
  await shot("02_forge_item", () => { var it = document.querySelector("#forgePanel [data-inv]"); if (it) it.click(); }, 1200);
  await reset();
  await shot("03_stage_select", () => { setScreen("conquest"); var b = document.getElementById("idleStageBtn"); if (b) b.click(); }, 1800);
  await reset();
  await shot("04_idle_chest", () => { setScreen("world"); window.__wb.openBucket(false); }, 1500);
  await reset();
  await shot("05_welcome_back", () => { window.__wb.openBucket(true); }, 1500);
  await reset();
  await shot("06_buildings_list", () => { setScreen("city", "buildings"); try { setBldView("list"); } catch (e) {} }, 2000);
  await shot("07_rig", () => { try { setBldView("rig"); } catch (e) {} }, 2500);
  await shot("08_rig_card", () => { var r = document.querySelector("#rigView .rig-room[data-rk]"); if (r) r.click(); }, 1500);
  await reset();
  await shot("09_formations", () => { setScreen("city", "formations"); }, 2000);
  await shot("10_hero_pick", () => { openHeroPick(0, 0); }, 1500);
  await reset();
  await shot("11_preset_sheet", () => { openPresetSheet(0); }, 1500);
  await reset();
  await shot("12_skins", () => { setScreen("more", "skins"); }, 2000);
  await shot("13_world", () => { setScreen("world"); }, 2500);
  await shot("14_monster_search", () => { openMonsterSearch(); }, 1500);
  await reset();
  await shot("15_monster_card", () => { var id = Object.keys(monVisible)[0]; if (id) openMonsterCard(id); }, 1500);
  await reset();
  await shot("16_bookmarks", () => { toggleBookmark(game.state.homeTileId); var sh = document.getElementById("bookmarkSheet"); sh.style.display = "block"; renderBookmarkSheet(); }, 1200);
  await reset();
  const tabs = await P.evaluate(() => evTabs().map((t) => t.id));
  for (const t of tabs) {
    await shot("ev_" + t, (function (t) { return "evWinOpen('" + t + "')"; })(t), 1500);
    const n = await P.evaluate(() => document.querySelectorAll("#evWin .evw-sub button").length);
    for (let i = 1; i < n; i++) await shot("ev_" + t + "_sub" + i, "document.querySelectorAll('#evWin .evw-sub button')[" + i + "].click()", 900);
  }
  await reset();
  console.log(done.join("\n")); console.log("ERRORS", errs.length, errs.slice(0, 5)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
