/* v2015 (Harley 3 Dec: "Add an alliance button on profile card so you can easily see the alliance member list"): headless 430x932 @3x, NOT a phone.
   Makes my alliance (via the server functions) and a second alliance of 12 bots (written straight into the fake database), puts one of its bases next
   to mine, opens its card -> "Alliance members" -> the member list; then my own city's card -> my alliance. Saves screenshots.
   node dev/tests/ally_members_e2e.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/ally_members";
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", async (fn, d, a) => { await sleep(100); return call(fn, d, a); });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "am" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); }); await P.waitForTimeout(1500);
  await P.evaluate(() => createAlliance("Frost Wolves", "FWLV"));
  for (let i = 0; i < 30 && !(await P.evaluate(() => !!(ALLY.my && ALLY.my.aid))); i++) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); }
  /* a second alliance: 12 bots, ranks 5 / 4 x2 / 3 x3 / 2 x3 / 1 x3 */
  await P.evaluate(async () => {
    const aid = "stwd_test", names = ["Mateo", "Lucky_King3", "Yuki07", "Missy", "Anaxo", "Brutus", "Kestrel", "Ravenna", "Old Tom", "Sable", "Wrenfield", "Iron Pike"], ranks = [5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1];
    await cloudDb.doc(allyPath("alliances/" + aid)).set({ name: "Stormwind", tag: "STWD", leader: "bot_am_0", joinMode: "approval", minPower: 200000, minTH: 3, memberCount: names.length, createdAt: Date.now() });
    for (let i = 0; i < names.length; i++) {
      await cloudDb.doc(allyPath("alliances/" + aid + "/members/bot_am_" + i)).set({ rank: ranks[i], name: names[i], power: Math.round(260000 * (1.6 - i * 0.09) + i * 1311), th: 4 + (i % 4), joinedAt: Date.now() });
      await cloudDb.doc(allyPath("allyindex/bot_am_" + i)).set({ aid: aid, tag: "STWD", rank: ranks[i] });
      const ago = [3, 30, 200, 1500, 4, null, 90, 6000, null, 700, 2, 15000][i]; /* minutes since last seen (v2016) */
      if (ago != null) await cloudDb.doc(allyPath("alliances/" + aid + "/seen/bot_am_" + i)).set({ t: Date.now() - ago * 60000 });
    }
    return true;
  });
  for (let i = 0; i < 6; i++) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(300); }
  /* v2019 mockup: random player-style pictures (ChatGPT grid, dev/ui/alliance/avatars) for every bot; falls back to hero art */
  const AVD = path.join(ROOT, "dev/ui/alliance/avatars"), avs = fs.existsSync(AVD) ? fs.readdirSync(AVD).filter((f) => /\.webp$/.test(f)).sort().map((f) => "data:image/webp;base64," + fs.readFileSync(path.join(AVD, f)).toString("base64")) : [];
  await P.evaluate((avs) => { /* pictures + frames for some of the bots (players pick these themselves; bots have none) */
    const art = avs.length ? avs : ["kessa", "gareth", "lyra", "sera", "roran", "torvald", "bram", "pip"].filter((k) => HERO_CARD_ART2[k]).map((k) => HERO_CARD_ART2[k]), fr = Object.keys(AVATAR_FRAME_ART), n = avs.length ? 12 : 9;
    for (let i = 0; i < n; i++) ownerProfileCache["bot_am_" + i] = { name: null, avatar: art[(i * 5) % art.length], frame: i % 3 === 0 ? fr[(i / 3) % fr.length] : null, at: Date.now() + 1e9 };
  }, avs);
  const other = await P.evaluate(() => { const h = mapTileById(game.state.map, game.state.homeTileId), id = (h.x + 5) + "," + (h.y + 1);
    applyCityRecord(id, { owner: "bot_am_0", sk: "skullfort", bn: "Mateo" }); return id; }); /* after the database refreshes (a refresh drops a city that isn't in it) */
  const card = await P.evaluate(async (id) => { selectedTile = id; renderTileInfo(); await new Promise((r) => setTimeout(r, 800)); renderTileInfo(); const btn = document.getElementById("ticAllyView"); return { button: btn ? btn.textContent : null }; }, other);
  console.log("other base card:", JSON.stringify(card), JSON.stringify(await P.evaluate((id) => ({ idx: ALLY.index["bot_am_0"] || null, list: !!ALLY.list["stwd_test"], occ: occupiedTileIds[id] || null, path: allyPath("allyindex"), tileinfo: (document.getElementById("tileinfo") || {}).textContent.slice(0, 200) }), other)));
  fs.mkdirSync(OUT, { recursive: true }); await P.screenshot({ path: path.join(OUT, "1_card.png") });
  await P.click("#ticAllyView"); await P.waitForTimeout(2500);
  const win = await P.evaluate(() => { const w = document.getElementById("amWin"); return { shown: w && w.style.display === "flex", title: w.querySelector(".ksbar") && w.querySelector(".ksbar").textContent.trim(), cards: w.querySelectorAll(".am-m").length, frames: w.querySelectorAll(".am-av.framed").length, seen: [...w.querySelectorAll(".am-seen")].map((e) => e.textContent).join(","), online: (w.querySelector(".am-shead .on") || {}).textContent, ribbons: [...w.querySelectorAll(".am-rib")].map((e) => e.textContent), foot: (w.querySelector(".am-foot") || {}).textContent }; });
  console.log("member list:", JSON.stringify(win)); await P.screenshot({ path: path.join(OUT, "2_members_other.png") });
  await P.evaluate(() => { document.querySelector('#amWin [data-r="3"]').click(); }); await P.waitForTimeout(300);
  console.log("fold R3:", await P.evaluate(() => document.querySelectorAll("#amWin .am-m").length));
  await P.evaluate(() => { document.querySelector('#amWin [data-r="3"]').click(); amClose(); selectedTile = game.state.homeTileId; renderTileInfo(); }); await P.waitForTimeout(500);
  const mine = await P.evaluate(() => { const b = document.getElementById("ticAllyView"); return b ? b.textContent : null; }); console.log("my city card:", mine);
  await P.click("#ticAllyView"); await P.waitForTimeout(1500);
  console.log("my list:", JSON.stringify(await P.evaluate(() => { const w = document.getElementById("amWin"); return { cards: w.querySelectorAll(".am-m").length, you: !!w.querySelector(".am-m.you"), foot: (w.querySelector(".am-foot") || {}).textContent }; })));
  await P.screenshot({ path: path.join(OUT, "3_members_mine.png") });
  await P.evaluate(() => amClose()); await P.waitForTimeout(300);
  console.log("closed:", await P.evaluate(() => document.getElementById("amWin").style.display));
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
