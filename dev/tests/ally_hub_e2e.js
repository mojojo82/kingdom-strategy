/* v2020 (Harley 3 Dec: build the alliance hub redesign, mock1_alliance_hub.png): headless 430x932 @3x, NOT a phone.
   1) not in an alliance: the Alliance page (create + list), with a bot alliance "Stormwind" listed;
   2) I make "Frost Wolves" (I'm R5), 11 bots join it (written straight into the fake database) + 3 join requests + last-seen stamps + pictures;
   3) the hub: Alliance tab (header, announcement, tiles), write an announcement, Members tab (+ tap a member -> actions), Requests tab (accept one),
      Settings tab (save); then the same hub as an R3 member. Saves screenshots.  node dev/tests/ally_hub_e2e.js OUT_DIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "/tmp/ally_hub";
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
  const shot = async (n) => { fs.mkdirSync(OUT, { recursive: true }); await P.evaluate(() => document.querySelectorAll(".ks-update, #ksUpdate, #ksUpdBanner").forEach((e) => e.remove())); await P.screenshot({ path: path.join(OUT, n + ".png") }); };
  const full = async (n) => { /* the whole page, taller than the screen: grow the window, shoot, shrink back */
    const hgt = await P.evaluate(() => { const pg = document.querySelector("#alliancePanel .vw-page") || document.getElementById("alliancePanel"); return pg ? pg.scrollHeight + 260 : 932; });
    await P.setViewportSize({ width: 430, height: Math.max(932, Math.min(2400, hgt)) }); await sleep(600); await shot(n); await P.setViewportSize({ width: 430, height: 932 }); await sleep(300); };
  const notify = async (k) => { for (let i = 0; i < (k || 6); i++) { await P.evaluate(() => window.__fbNotify && window.__fbNotify()); await sleep(250); } };
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "hub" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); }); await P.waitForTimeout(500);
  const AVD = path.join(ROOT, "dev/ui/alliance/avatars"), avs = fs.existsSync(AVD) ? fs.readdirSync(AVD).filter((f) => /\.webp$/.test(f)).sort().map((f) => "data:image/webp;base64," + fs.readFileSync(path.join(AVD, f)).toString("base64")) : [];
  /* a bot alliance to show in the list */
  await P.evaluate(async () => { await cloudDb.doc(allyPath("alliances/stwd_test")).set({ name: "Stormwind", tag: "STWD", leader: "bot_x", joinMode: "approval", minPower: 200000, minTH: 3, memberCount: 23, createdAt: Date.now() });
    await cloudDb.doc(allyPath("alliances/opn_test")).set({ name: "Dawn Riders", tag: "DAWN", leader: "bot_y", joinMode: "open", minPower: 0, minTH: 1, memberCount: 7, createdAt: Date.now() }); });
  await notify(); await P.evaluate(() => setScreen("more", "alliance")); await P.waitForTimeout(1500);
  console.log("no alliance:", JSON.stringify(await P.evaluate(() => { const el = document.getElementById("alliancePanel"); return { shown: !!(el && el.offsetParent), text: el.innerText.slice(0, 300) }; })));
  await shot("0_no_alliance");
  await P.evaluate(() => createAlliance("Frost Wolves", "FWLV"));
  for (let i = 0; i < 30 && !(await P.evaluate(() => !!(ALLY.my && ALLY.my.aid))); i++) { await notify(1); }
  const aid = await P.evaluate(() => ALLY.my.aid);
  await P.evaluate(async (aid) => {
    const names = ["Mateo", "Lucky_King3", "Yuki07", "Missy", "Anaxo", "Brutus", "Kestrel", "Ravenna", "Old Tom", "Sable", "Wrenfield"], ranks = [4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1];
    for (let i = 0; i < names.length; i++) {
      await cloudDb.doc(allyPath("alliances/" + aid + "/members/bot_hb_" + i)).set({ rank: ranks[i], name: names[i], power: Math.round(260000 * (1.6 - i * 0.09) + i * 1311), th: 4 + (i % 4), joinedAt: Date.now() - (i + 1) * 86400000 * 1.7 });
      await cloudDb.doc(allyPath("allyindex/bot_hb_" + i)).set({ aid: aid, tag: "FWLV", rank: ranks[i] });
      const ago = [3, 30, 200, 1500, 4, null, 90, 6000, null, 700, 2][i];
      if (ago != null) await cloudDb.doc(allyPath("alliances/" + aid + "/seen/bot_hb_" + i)).set({ t: Date.now() - ago * 60000 });
    }
    const a = (await cloudDb.doc(allyPath("alliances/" + aid)).get()).data(); await cloudDb.doc(allyPath("alliances/" + aid)).set(Object.assign({}, a, { memberCount: names.length + 1 }));
    const rq = [["Grimble", 188000, 4], ["Nova_9", 241000, 6], ["Tess", 96000, 3]];
    for (let i = 0; i < rq.length; i++) await cloudDb.doc(allyPath("alliances/" + aid + "/requests/bot_rq_" + i)).set({ name: rq[i][0], power: rq[i][1], th: rq[i][2], at: Date.now() - i * 3600000 });
    for (let i = 0; i < 4; i++) await cloudDb.doc(allyPath("alliances/" + aid + "/chat/" + (Date.now() - (4 - i) * 60000) + "_bot_hb_" + i)).set({ pid: "bot_hb_" + i, name: "bot", text: "hello " + i, ts: Date.now() - (4 - i) * 60000 });
    return true;
  }, aid);
  await notify();
  await P.evaluate((avs) => { const fr = Object.keys(AVATAR_FRAME_ART); for (let i = 0; i < 11; i++) ownerProfileCache["bot_hb_" + i] = { name: null, avatar: avs.length ? avs[(i * 5 + 3) % avs.length] : null, frame: i % 4 === 1 ? fr[(i >> 2) % fr.length] : null, at: Date.now() + 1e9 }; }, avs);
  await P.evaluate(() => { AH.seenAt = 0; setScreen("world"); setScreen("more", "alliance"); }); await P.waitForTimeout(2500); /* (the page was open while the bots joined - a real open re-reads last seen) */
  const hub = await P.evaluate(() => { const el = document.getElementById("alliancePanel"); return { tabs: [...el.querySelectorAll("[data-ah='tab']")].map((t) => t.textContent), tiles: [...el.querySelectorAll(".ah-tile b")].map((t) => t.textContent), badges: [...el.querySelectorAll(".ah-badge")].map((t) => t.textContent), online: (el.querySelector(".ah-on") || {}).textContent }; });
  console.log("hub:", JSON.stringify(hub)); await full("1_hub_alliance");
  /* announcement: R5 writes one */
  await P.evaluate(() => document.querySelector("#alliancePanel [data-ah='ann-edit']").click()); await P.waitForTimeout(400);
  await P.fill("#ahAnnTx", "Rally on Frostgate at 20:00 UTC tonight. Donate to Alliance Tech every day!"); await shot("2_announce_edit");
  await P.evaluate(() => document.querySelector("#alliancePanel [data-ah='ann-save']").click()); await P.waitForTimeout(1500); await notify();
  console.log("announcement:", JSON.stringify(await P.evaluate(() => ({ doc: (ALLY.alliance || {}).notice, shown: (document.querySelector("#alliancePanel .ah-ann-tx") || {}).textContent, msg: ALLY.msg }))));
  /* members tab */
  await P.evaluate(() => document.querySelector("#alliancePanel [data-ah='tab'][data-t='members']").click()); await P.waitForTimeout(1500);
  console.log("members tab:", JSON.stringify(await P.evaluate(() => ({ cards: document.querySelectorAll("#alliancePanel .mb").length, seen: [...document.querySelectorAll("#alliancePanel .mb-seen")].map((e) => e.textContent).join(",") }))));
  await full("3_hub_members");
  await P.evaluate(() => { const c = [...document.querySelectorAll("#alliancePanel .mb")].find((e) => /Anaxo/.test(e.textContent)); c.click(); }); await P.waitForTimeout(600);
  console.log("member actions:", JSON.stringify(await P.evaluate(() => [...document.querySelectorAll("#ahPop button")].map((b) => b.textContent + (b.disabled ? " (off)" : "")))));
  await shot("4_member_actions");
  await P.evaluate(() => document.querySelector("#ahPop [data-ah='m-up']").click()); await P.waitForTimeout(1500); await notify();
  console.log("promoted:", await P.evaluate(() => { const p = Object.keys(ALLY.members).find((k) => ALLY.members[k].name === "Anaxo"); return ALLY.members[p].rank; }));
  /* requests tab */
  await P.evaluate(() => { const x = document.getElementById("ahPop"); if (x) x.remove(); document.querySelector("#alliancePanel [data-ah='tab'][data-t='requests']").click(); }); await P.waitForTimeout(800);
  await shot("5_hub_requests");
  await P.evaluate(() => document.querySelector("#alliancePanel [data-ah='acc']").click()); await P.waitForTimeout(1500); await notify();
  console.log("after accept:", JSON.stringify(await P.evaluate(() => ({ requests: Object.keys(ALLY.requests).length, members: Object.keys(ALLY.members).length }))));
  /* settings tab */
  await P.evaluate(() => document.querySelector("#alliancePanel [data-ah='tab'][data-t='settings']").click()); await P.waitForTimeout(800);
  await shot("6_hub_settings");
  await P.evaluate(() => { document.getElementById("alMode").value = "open"; document.getElementById("alMinP").value = "150000"; document.getElementById("alMinT").value = "4"; document.getElementById("alSave").click(); }); await P.waitForTimeout(1500); await notify();
  console.log("settings saved:", JSON.stringify(await P.evaluate(() => ({ mode: ALLY.alliance.joinMode, minPower: ALLY.alliance.minPower, minTH: ALLY.alliance.minTH, msg: ALLY.msg }))));
  /* v2021 banner maker: pick a shape / colour / icon, type in a box first (it must survive the taps), save */
  await P.evaluate(() => { const t = document.getElementById("alMinP"); t.value = "777"; t.dispatchEvent(new Event("input", { bubbles: true })); });
  await P.evaluate(() => document.querySelector("#alliancePanel [data-ah='bn-open']").click()); await P.waitForTimeout(900);
  for (const [k, v] of [["s", "round"], ["c", "crimson"], ["i", "wolf"]]) await P.evaluate(([k, v]) => document.querySelector('#bnWin [data-bn="' + k + '"][data-v="' + v + '"]').click(), [k, v]);
  await shot("6b_banner_maker"); await P.evaluate(() => document.querySelector("#bnWin [data-bn='ok']").click()); await P.waitForTimeout(1500); await notify();
  console.log("typed box kept:", await P.evaluate(() => document.getElementById("alMinP").value));
  console.log("banner saved:", JSON.stringify(await P.evaluate(() => ({ doc: ALLY.alliance.banner, msg: ALLY.msg }))));
  const C = require(path.join(ROOT, "functions/core.js"));
  const ids = await P.evaluate(() => ({ s: ALLY_BANNER.s.map((x) => x.id), c: ALLY_BANNER.c.map((x) => x.id), i: ALLY_BANNER.i.map((x) => x.id) }));
  console.log("banner lists match the server:", JSON.stringify(ids) === JSON.stringify(C.ALLY_BANNER_IDS));
  /* chat tile -> alliance chat, unread badge clears */
  await P.evaluate(() => document.querySelector("#alliancePanel [data-ah='tab'][data-t='home']").click()); await P.waitForTimeout(500);
  await P.evaluate(() => document.querySelector("#alliancePanel .ah-tile[data-ah='chat']").click()); await P.waitForTimeout(1200);
  console.log("chat opened:", JSON.stringify(await P.evaluate(() => ({ screen: appScreen + "/" + appSub, tab: chatTab }))));
  await P.evaluate(() => setScreen("more", "alliance")); await P.waitForTimeout(800);
  console.log("chat badge after reading:", await P.evaluate(() => { const t = document.querySelector("#alliancePanel .ah-tile[data-ah='chat'] .ah-badge"); return t ? t.textContent : "none"; }));
  /* as an R3 member: no Requests / Settings, no Edit */
  await P.evaluate(() => { ALLY.members[PLAYER_ID] = Object.assign({}, ALLY.members[PLAYER_ID], { rank: 3 }); renderAlliancePanel(); }); await P.waitForTimeout(500);
  console.log("as R3:", JSON.stringify(await P.evaluate(() => { const el = document.getElementById("alliancePanel"); return { tabs: [...el.querySelectorAll("[data-ah='tab']")].map((t) => t.textContent), edit: !!el.querySelector("[data-ah='ann-edit']"), tiles: [...el.querySelectorAll(".ah-tile b")].map((t) => t.textContent) }; })));
  await full("7_hub_r3");
  console.log("errors", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
