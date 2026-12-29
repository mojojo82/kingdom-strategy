/* v2124: Search never shows a monster / node I already have a formation at (nor one another player is on, when a free one is around). GAME=path runs an older copy.
   Headless (NOT a phone). node dev/tests/search_v2124.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
let G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store0 = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store0);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store0[k] = JSON.parse(v); else if (op === "del") delete store0[k]; return JSON.stringify(store0); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message)); P.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_|net::/.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ga" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Gath"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  const r = await P.evaluate(async () => { const out = { build: KS_BUILD }, wait = (ms) => new Promise((r) => setTimeout(r, ms)), st = game.state; document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove());
    st.troops.infantry_t5 = 60000; st.monsters.energy = 100; setScreen("world"); await wait(600);
    const shown = () => monCardObj && monCardId ? monCardId + "@" + monCardObj.tileId : null, send = (tile, act, mo) => { const r = game.sendMarch({ infantry_t5: 100 }, tile, act, [], null, mo); return r.ok ? "sent" : r.reason; };
    const mon = async (type, n) => { const L = []; for (let i = 0; i < n; i++) { openMonsterSearch(); monSearch.tab = "mon"; monSearch.type = type; monSearch.level = 1; monDoSearch(); await wait(300); const m = monCardObj; L.push([shown(), m.summon ? "called" : "map", send(m.tileId, "attack", m)]); } return L; };
    out.mon = await mon("knight", 4); renderVisibleTiles(); const H = mapTileById(st.map, st.homeTileId), near = monstersIn(H.x - 40, H.x + 40, H.y - 40, H.y + 40).map((m) => m.tileId); out.stillOnMap = st.marches.filter((m) => m.monster).every((m) => near.includes(m.tileId));
    const node = async () => { openMonsterSearch(); monSearch.tab = "res"; monSearch.res = "food"; monDoResSearch(); await wait(900); const id = selectedTile; selectedTile = null; return id; };
    out.node = []; for (let i = 0; i < 3; i++) { const id = await node(); out.node.push([id, i < 2 ? send(id, "gather") : ""]); }
    const f = out.node[2][0]; worldMarches.x_1 = { ownerId: "someone", tileId: f, action: "gather", arriveAt: Date.now() - 1000, actionEnd: Date.now() + 9e6, returnAt: Date.now() + 9e6, resolved: true, homeTileId: st.homeTileId }; out.other = [f, await node()]; delete worldMarches.x_1;
    st.marches.filter((m) => m.action === "gather").forEach((m) => { m.status = "returning"; m.returnAt = Date.now() + 6e5; }); out.freeAgain = (await node()) === out.node[0][0];
    out.unique = { mon: new Set(out.mon.map((x) => x[0].split("@")[1])).size, node: new Set(out.node.map((x) => x[0])).size }; return out; });
  const old = !!process.env.GAME; console.log(JSON.stringify(r, null, 1)); console.log("errors", errs.length ? errs.slice(0, 6) : "none");
  const ok = r.unique.mon === 4 && r.unique.node === 3 && r.other[0] !== r.other[1] && r.freeAgain && r.stillOnMap && !errs.length; console.log(ok ? "PASS" : "FAIL"); await b.close(); process.exit(ok || old ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
