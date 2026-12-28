/* v1988 player rallies + garrisons, end to end with THREE players on the local stand-ins (fakefb + the real functions/index.js + the fight referee via
   fnrunner). Headless phone 430x932 @3x, NOT a phone. Run node tools/build-server-engine.js first.
   Alice (leader) and Bob are in one alliance, Carl is the target. Alice starts a rally on Carl's city from the World map card, Bob joins from the Rallies
   window, Alice reorders nothing (one member), the rally is fast-forwarded and fought by the server; both get their troops back minus losses + a report.
   Then Bob reinforces Alice's city, Alice sees him in her garrison and sends him home; Bob's troops come back.
   node dev/tests/rally_e2e.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok - " : "FAIL - ") + m); if (!c) fails++; };
async function player(b, email, name, errs) {
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(name + ": " + e.message)); P.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(name + ": " + m.text()); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", email); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", name); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); });
  await P.waitForTimeout(3000);
  return P;
}
const poke = (P) => P.evaluate(() => window.__fbNotify && window.__fbNotify());
const until = async (P, fn, arg, ms) => { const t0 = Date.now(); for (;;) { await poke(P); if (await P.evaluate(fn, arg)) return true; if (Date.now() - t0 > (ms || 25000)) return false; await sleep(400); } };
/* an army to send: troops at home in formation 1 + two owned heroes leading it */
const arm = (P, heroes) => P.evaluate((hs) => { const S = game.state; hs.forEach((k) => { S.heroes[k] = Object.assign({}, S.heroes[k] || {}, { owned: true, level: 20, stars: 5, busy: false }); });
  const T = { infantry: 2000, archer: 2000, cavalry: 2000 }; Object.keys(T).forEach((k) => { S.troops[k] = (S.troops[k] || 0) + T[k]; });
  const f = S.formations[0]; f.heroKeys = hs.slice(0, 2); f.troops = { infantry: 600, archer: 600, cavalry: 600 }; f.held = { infantry: 600, archer: 600, cavalry: 600 };
  const g = S.formations.filter((x) => x && x.guard)[0]; if (g && hs.length > 2) { g.heroKeys = hs.slice(2); g.troops = { infantry: 500, archer: 500, cavalry: 500 }; g.held = { infantry: 500, archer: 500, cavalry: 500 }; S.guardOn = true; } /* a City Guard */
  S.shieldUntil = 0; try { game.formSync(); } catch (e) {} persist(); try { cloudSyncNow(true); } catch (e) {} return Object.keys(S.troops).reduce((s, k) => s + S.troops[k], 0); }, heroes);
const troopsAt = (P) => P.evaluate(() => Object.keys(game.state.troops).reduce((s, k) => s + Math.round(game.state.troops[k] || 0), 0));
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const A = await player(b, "alice" + process.pid + "@test.dev", "Alice", errs), B = await player(b, "bob" + process.pid + "@test.dev", "Bob", errs), Cc = await player(b, "carl" + process.pid + "@test.dev", "Carl", errs);
  ok(/v\d+/.test(await A.evaluate(() => KS_BUILD)), "game loaded " + await A.evaluate(() => KS_BUILD));
  /* alliance: Alice creates, Bob joins */
  await A.evaluate(() => createAlliance("Wolves", "WLF")); ok(await until(A, () => !!ALLY.my), "Alice made an alliance");
  await A.evaluate(() => saveAllianceSettings({ joinMode: "open", minPower: 0, minTH: 1 })); await sleep(500);
  await until(B, () => Object.keys(ALLY.list).length > 0); const aid = await B.evaluate(() => Object.keys(ALLY.list)[0]);
  await B.evaluate((a) => joinAlliance(a), aid); ok(await until(B, () => !!ALLY.my) && await until(A, () => Object.keys(ALLY.members).length === 2), "Bob joined");
  const tA = await arm(A, ["gareth", "lyra"]), tB = await arm(B, ["roran", "sera"]); await arm(Cc, ["torvald", "kessa", "caelum", "juno"]); await sleep(2500);
  const carl = await Cc.evaluate(() => ({ pid: PLAYER_ID, home: game.state.homeTileId })), alice = await A.evaluate(() => ({ pid: PLAYER_ID, home: game.state.homeTileId }));
  ok(!!carl.home && !!alice.home, "everyone has a city (" + alice.home + ", " + carl.home + ")");
  /* Alice: the World map card on Carl's city has a Rally button */
  await A.evaluate((t) => { try { if (patchMode() && !patchKnown(t)) ensurePatchFor(t); } catch (e) {} }, carl.home); await until(A, (t) => isTileOccupied(t), carl.home, 15000);
  await A.evaluate((t) => { centerMapOnTile(t); selectedTile = t; lastCityAttackTile = null; renderTileInfo(); }, carl.home); await A.waitForTimeout(1500); await A.evaluate(() => { try { renderVisibleTiles(); renderTileInfo(); placeTileInfo(); } catch (e) {} });
  await until(A, () => !!document.getElementById("ticRally"), null, 10000);
  ok(await A.evaluate(() => !!document.getElementById("ticRally")), "enemy city card has a Rally button");
  await A.screenshot({ path: path.join(OUT, "1_alice_city_card.png") });
  await A.evaluate((c) => { var b = document.getElementById("ticRally"); if (b) b.click(); else warPickOpen("start", { tile: c.home, owner: c.pid, oname: "Carl" }); }, carl);
  await A.waitForTimeout(600); await A.screenshot({ path: path.join(OUT, "2_alice_start_rally.png") });
  ok(await A.evaluate(() => WAR.pick && WAR.pick.mode === "start" && WAR.pick.fi === 0 && warPickTotal() > 0), "send box opened on formation 1, filled to the max");
  await A.click('#warPick [data-wpw="60"]'); await A.click('#warPick [data-wpgo]');
  ok(await until(A, () => WAR.rallies.some((r) => !r.done) && game.state.warOut.length === 1), "rally started (server doc + troops out)");
  ok(await A.evaluate(() => game.state.heroes.gareth.busy && game.formOut(0)), "the formation and its heroes are away");
  await A.waitForTimeout(800); await A.screenshot({ path: path.join(OUT, "3_alice_rallies.png") });
  /* Bob joins from the Rallies window */
  await B.evaluate(() => warOpen()); ok(await until(B, () => !!document.querySelector("#warWin [data-wjoin]")), "Bob sees the rally with a Join button");
  await B.screenshot({ path: path.join(OUT, "4_bob_rallies.png") });
  await B.click("#warWin [data-wjoin]"); await B.waitForTimeout(500); await B.screenshot({ path: path.join(OUT, "5_bob_join_box.png") });
  await B.click("#warPick [data-wpgo]"); ok(await until(B, () => game.state.warOut.length === 1 && WAR.rallies.some((r) => r.members && r.members[PLAYER_ID])), "Bob joined the rally");
  const rid = await A.evaluate(() => WAR.rallies.filter((r) => !r.done)[0].id), rp = Object.keys(store).filter((k) => k.indexOf("/rallies/") >= 0 && k.endsWith(rid))[0];
  await until(A, () => WAR.rallies.some((r) => !r.done && Object.keys(r.members).length === 2)); await A.evaluate(() => warRender()); await A.screenshot({ path: path.join(OUT, "6_alice_two_players.png") });
  const midA = await troopsAt(A), midB = await troopsAt(B); ok(midA < tA && midB < tB, "troops left both cities (" + tA + " -> " + midA + ", " + tB + " -> " + midB + ")");
  /* v1989: Carl (the target) is warned - a red banner on his World map and an Incoming card */
  const ip = Object.keys(store).filter((k) => k.endsWith("/incoming/" + carl.pid))[0];
  ok(!!ip && await until(Cc, () => !!document.getElementById("warAlert") && document.getElementById("warAlert").style.display !== "none"), "Carl sees the warning banner");
  ok(await Cc.evaluate(() => /Rally forming/.test(document.getElementById("warAlert").textContent) && /\+1 player/.test(document.getElementById("warAlert").textContent)), "banner: forming, leader +1 player (" + await Cc.evaluate(() => document.getElementById("warAlert").textContent) + ")");
  await Cc.screenshot({ path: path.join(OUT, "6b_carl_warning.png") });
  await Cc.evaluate(() => document.getElementById("warAlert").click()); await Cc.waitForTimeout(700);
  ok(await Cc.evaluate(() => !!document.querySelector("#warWin .ww-inc")), "Carl's Rallies window shows the incoming rally"); await Cc.screenshot({ path: path.join(OUT, "6c_carl_incoming.png") }); await Cc.evaluate(() => warClose());
  /* the gather is over: the rally sails across the map (Alice's and Carl's maps) */
  const sail = Date.now() + 300000; /* a real-speed march (~2 s a tile) so the ship stays on screen for the pictures */ store[rp].launch = Date.now() - 1000; store[rp].arrive = sail; store[ip].r[rid].launch = Date.now() - 1000; store[ip].r[rid].arrive = sail; await poke(A); await poke(Cc);
  ok(await until(A, () => rallyMarchList(vnow()).some((m) => m.status === "outbound" && !m.foreign)), "Alice's map has the rally ship on its way");
  ok(await until(Cc, () => rallyMarchList(vnow()).some((m) => m.status === "outbound" && m.foreign)), "Carl's map has the enemy rally ship coming");
  await A.evaluate((c) => { warClose(); selectedTile = null; renderTileInfo(); centerMapOnTile(c.home); }, carl); await sleep(4000); await A.bringToFront(); await A.evaluate(() => { var m = rallyMarchList(vnow())[0]; if (m) warCenterOnRally(m.id.slice(3)); }); await sleep(3000); await A.evaluate(() => { var m = rallyMarchList(vnow())[0]; if (m) warCenterOnRally(m.id.slice(3)); }); await sleep(4000);
  await A.screenshot({ path: path.join(OUT, "6d_alice_rally_sailing.png") });
  await Cc.bringToFront(); await Cc.evaluate(() => document.getElementById("warAlert").click()); await sleep(3000); await Cc.evaluate(() => document.getElementById("warAlert").click()); await sleep(4000); await Cc.screenshot({ path: path.join(OUT, "6e_carl_rally_coming.png") }); /* the banner takes him to the ship */
  /* fast-forward the march; Alice's game asks the server to fight it */
  store[rp].launch = Date.now() - 3000; store[rp].arrive = Date.now() - 2000; await poke(A); await poke(B);
  ok(await until(A, () => WAR.rallies.some((r) => r.done && r.res) && game.state.warOut.length === 0, null, 40000), "the server fought the rally; Alice's troops came home");
  ok(await until(B, () => game.state.warOut.length === 0, null, 40000), "Bob's troops came home");
  const res = store[rp].res; ok(!!res && res.nA >= 4 && res.nD >= 2, "rally result: " + (res ? (res.win ? "WIN" : "loss") + " · heroes " + res.nA + " vs " + res.nD + " · losses " + JSON.stringify(res.losses).slice(0, 160) : "none"));
  const endA = await troopsAt(A), lostA = await A.evaluate(() => { const r = game.state.battleReports.filter((x) => x.kind === "rally")[0]; return r && r.loss3 ? r.loss3.k + r.loss3.w : -1; }); /* v2110: killed + wounded; the rest walked home */
  ok(Math.abs(endA - (tA - lostA)) <= 1, "Alice has her troops minus her losses (" + endA + " = " + tA + " - " + lostA + ")");
  ok(await A.evaluate(() => !game.state.heroes.gareth.busy && !game.formOut(0)), "heroes and formation free again");
  ok(await A.evaluate(() => game.state.battleReports[0] && game.state.battleReports[0].kind === "rally"), "Alice got a rally report");
  ok(await until(Cc, () => game.state.battleReports.some((r) => r.kind === "rallydef")), "Carl got a defence report"); ok(await Cc.evaluate(() => !document.getElementById("warAlert") || document.getElementById("warAlert").style.display === "none"), "Carl's banner is gone after the fight");
  await A.evaluate(() => warRender()); await A.waitForTimeout(500); await A.screenshot({ path: path.join(OUT, "7_alice_result.png") });
  /* garrison: Bob reinforces Alice's city; Alice sees him and sends him home */
  await B.evaluate(() => warClose());
  await B.evaluate((t) => { try { if (patchMode() && !patchKnown(t)) ensurePatchFor(t); } catch (e) {} centerMapOnTile(t); }, alice.home); await until(B, (t) => isTileOccupied(t), alice.home, 15000);
  await B.evaluate((a) => { selectedTile = a.home; renderTileInfo(); }, alice); await until(B, () => !!document.getElementById("ticReinf"), null, 10000);
  ok(await B.evaluate(() => !!document.getElementById("ticReinf")), "ally city card has a Reinforce button"); await B.screenshot({ path: path.join(OUT, "8_bob_ally_card.png") });
  await B.evaluate(() => document.getElementById("ticReinf").click()); await B.waitForTimeout(500); await B.screenshot({ path: path.join(OUT, "9_bob_reinforce_box.png") }); await B.click("#warPick [data-wpgo]");
  ok(await until(B, () => game.state.warOut.length === 1 && WAR.out && WAR.out.owner), "Bob's reinforcements are in Alice's city");
  ok(await until(A, () => warGarIds(WAR.myGar).length === 1), "Alice sees Bob in her garrison"); await A.evaluate(() => warOpen()); await A.waitForTimeout(600); await A.screenshot({ path: path.join(OUT, "10_alice_garrison.png") });
  /* Carl attacks Alice's garrisoned city: the server fights Alice + Bob's garrison */
  await A.click("#warWin [data-wgh]"); await A.waitForTimeout(450); await A.click('#ksAsk [data-ask="y"]'); /* v2001: the game's own "are you sure?" box */
  ok(await until(A, () => warGarIds(WAR.myGar).length === 0), "Alice sent Bob's garrison home");
  ok(await until(B, () => game.state.warOut.length === 0, null, 40000), "Bob's troops came home");
  ok(Math.abs(await troopsAt(B) - (tB - await B.evaluate(() => game.state.battleReports.reduce((s, r) => s + (r.loss3 && !r.gone && (r.kind === "rally" || r.kind === "rallydef") ? r.loss3.k + r.loss3.w : 0), 0)))) <= 1, "Bob has all his garrison troops back");
  ok(errs.length === 0, "no page errors " + JSON.stringify(errs.slice(0, 4)));
  console.log(fails ? fails + " FAILED" : "all rally e2e checks passed"); await b.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
