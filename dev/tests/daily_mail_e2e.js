// v2088: unclaimed Daily Tasks / activity chests are mailed at the day change - real TEST game, headless, fake Firebase + the REAL functions. NOT a phone.
// Yesterday: 2 tasks finished but not claimed (build, research), 12 tasks' worth claimed = 100 points but no chest opened.
// Expect: one "Unclaimed Daily Tasks" mail with the 2 tasks + 5 chests; claiming it pays gems (server) and the rest (game); a second try mails nothing.
// node dev/tests/daily_mail_e2e.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const C = require(path.join(ROOT, "functions/core.js")), R = C.envRoot("test");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), GAME = fs.readFileSync(process.env.GAMEFILE || path.join(ROOT, "test/index.html"), "utf8");
const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch(Object.assign({ args: ["--no-sandbox"] }, process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(__dirname, "siteroute.js"))(GAME));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/"); await P.waitForSelector("#ksAuth .box");
  await P.fill("#ksE", "dmail@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 15000 }); await P.fill("#ksN", "dmail"); await P.click("#ksGo"); await P.waitForTimeout(8000);
  const uid = await P.evaluate(() => KS_BACKEND.uid), W = () => store[R + "players/" + uid + "/wallet/main"] || {};
  const mails = () => Object.keys(store).filter((k) => k.indexOf(R + "players/" + uid + "/mail/") === 0).map((k) => Object.assign({ id: k.split("/").pop() }, store[k]));
  const daily0 = mails().filter((m) => m.title === "Unclaimed Daily Tasks").length;
  // yesterday's record: build + research done, not claimed; the other 10 tasks claimed (100 points with login... see below), no chest opened
  const before = await P.evaluate(() => {
    var S = game.state, d = Math.floor(Date.now() / 86400000) - 1;
    var claimed = ["arena", "monster", "gather", "train", "levelup", "speedup", "login", "chest", "recon", "tickets"]; /* 10+10+10+10+10+10+5+5+5+5 = 80 pts */
    S.daily = { day: d, p: { build: 1, research: 1, login: 1 }, c: claimed, ch: [], sv: [], gc: false };
    game.dailySync(); /* the day change */
    return { prev: S.dailyPrev && { day: S.dailyPrev.day, c: S.dailyPrev.c.length, sh: S.dailyPrev.sh, res: S.dailyPrev.res }, today: S.daily.day, valor: S.idle.valor || 0, tickets: S.weaponTickets || 0, books: S.idle.conquestBooks || 0, sp: (S.speedups || {}).general_5m || 0 };
  });
  assert.ok(before.prev && before.prev.day === before.today - 1, "kept yesterday's record " + JSON.stringify(before));
  // the game sends it once the save is up (4 s after the change, then every minute) - give it time
  let m = null;
  for (let i = 0; i < 40 && !m; i++) { await P.waitForTimeout(500); m = mails().filter((x) => x.title === "Unclaimed Daily Tasks")[daily0]; }
  assert.ok(m, "the mail arrived");
  console.log("mail:", m.body, JSON.stringify(m.items));
  assert.strictEqual(m.items.gems, 80, "2 tasks x 40 gems (80 points = chests 0-3 only, no 500-gem chest)");
  assert.strictEqual(m.items.valor, 200); assert.strictEqual(m.items.weapon_tickets, 3, "2x5 + chest 20 = 30 tickets = 3 old");
  assert.strictEqual(m.items.speedup_general_5m, 4, "chests 0 + 3"); assert.strictEqual(m.items.speedup_healing_5m, 6, "v2166: chests 0-3 = 1 + 1 + 2 + 2"); assert.strictEqual(m.items.conquest_books, 1);
  assert.ok(m.items.food >= 5000 && m.items.wood >= 5000); assert.ok(!m.items.item_ufrag_epic, "100-point chest not reached");
  if (before.prev.sh) assert.strictEqual(m.items["shards_" + before.prev.sh], 3, "shard chest -> the kept hero");
  assert.strictEqual(m.category, "system");
  const marked = await P.evaluate(() => game.state.dailyPrev && game.state.dailyPrev.m);
  assert.strictEqual(marked, 1, "game marks the day as sent");
  // claim it from the mailbox
  const g0 = W().gems || 0;
  await P.evaluate((id) => ksMailClaim(id), m.id); await P.waitForTimeout(2500);
  const after = await P.evaluate(() => { var S = game.state; return { valor: S.idle.valor || 0, tickets: S.weaponTickets || 0, books: S.idle.conquestBooks || 0, sp: (S.speedups || {}).general_5m || 0 }; });
  assert.strictEqual((W().gems || 0) - g0, 80, "server paid the gems");
  assert.strictEqual(after.valor - before.valor, 200); assert.strictEqual(after.tickets - before.tickets, 30, "3 old = 30 tickets");
  assert.strictEqual(after.books - before.books, 1); assert.strictEqual(after.sp - before.sp, 4);
  // a second call mails nothing (one mail per day), even if the game asks again
  const again = await P.evaluate(() => KS_BACKEND.call("mailDailyMissed", {}));
  assert.strictEqual(again.mailed, false); assert.strictEqual(mails().filter((x) => x.title === "Unclaimed Daily Tasks").length, daily0 + 1);
  // a day with nothing left unclaimed keeps no record
  const none = await P.evaluate(() => { var S = game.state; S.dailyPrev = null; S.daily = { day: Math.floor(Date.now() / 86400000) - 1, p: { login: 1 }, c: ["login"], ch: [], sv: [], gc: false }; game.dailySync(); return S.dailyPrev; });
  assert.strictEqual(none, null, "nothing unclaimed -> nothing kept");
  assert.deepStrictEqual(errs, []);
  console.log("daily mail e2e passed:", JSON.stringify({ gems: 80, valor: 200, tickets: 30, chests: 4 }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
