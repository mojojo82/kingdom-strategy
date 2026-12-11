// Checks tools/build-public.js: the stripped PUBLIC copy must (1) parse, (2) keep the music + id'd script blocks,
// (3) behave identically - same forge RNG hash as the source over 60 seeded forges. Fast (~40 s). Headless, NOT a phone.
//   node dev/tests/public_build.js
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), assert = require("assert");
const acorn = require(process.env.ACORN || "/opt/npm-tools/node_modules/acorn");
const { buildPublic } = require(path.join(ROOT, "tools/build-public.js"));
const OUT = path.join(require("os").tmpdir(), "ks_public_test.html");

function forgeHash(GAMEFILE) {
  return (async () => { const { chromium } = require(process.env.PW_PATH || "/opt/npm-tools/node_modules/playwright");
    const GAME = fs.readFileSync(GAMEFILE, "utf8"), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
    const store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
    const b = await chromium.launch(Object.assign({ args: ["--no-sandbox"] }, process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}));
    const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
    await ctx.exposeFunction("__fbcall", call);
    await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(GAME));
    await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
    await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const P = await ctx.newPage(); const errs = []; P.on("pageerror", (e) => errs.push(e.message));
    await P.goto("https://mojojo82.github.io/kingdom-strategy/test/"); await P.waitForSelector("#ksAuth .box");
    await P.fill("#ksE", "pb@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
    await P.waitForSelector("#ksN", { timeout: 15000 }); await P.fill("#ksN", "pbuser"); await P.click("#ksGo"); await P.waitForTimeout(6000);
    const h = await P.evaluate(() => { function mul(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
      Math.random = mul(12345); const g = window.game, s = g.state; s.energon = (s.energon||0)+1e8; const f = [];
      for (let i=0;i<60;i++){ const r=g.forgeOnce(); f.push(r&&r.item?((r.item.r||0)+"/"+(r.item.icon||0)+"/"+JSON.stringify(r.item.stats||null)):"x"); }
      let hh=0,str=f.join("|"); for(let i=0;i<str.length;i++)hh=(Math.imul(31,hh)+str.charCodeAt(i))|0; return hh; });
    await b.close(); return { h, errs }; })();
}
(async () => {
  const r = await buildPublic(path.join(ROOT, "test/index.html"), OUT, false);
  assert.ok(r.blocks >= 1 && r.outBytes < r.srcBytes, "public build shrank the scripts");
  const html = fs.readFileSync(OUT, "utf8");
  // music + id'd scripts survive
  assert.ok(/id="musicData"/.test(html), "musicData block kept"); assert.ok(/id="ksFirebaseAdapter"/.test(html), "firebase adapter kept");
  // every JS block parses
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi; let m, n = 0;
  while ((m = re.exec(html))) { if (/type\s*=\s*["']?application\/octet-stream/i.test(m[1])) continue; if (m[2].trim().length < 2) continue;
    try { acorn.parse(m[2], { ecmaVersion: 2022, allowReturnOutsideFunction: true }); n++; } catch (e) { assert.fail("public JS block " + n + " does not parse: " + e.message); } }
  // behaviour identical
  const src = await forgeHash(path.join(ROOT, "test/index.html")), pub = await forgeHash(OUT);
  assert.deepStrictEqual(src.errs, [], "source has no page errors"); assert.deepStrictEqual(pub.errs, [], "public has no page errors");
  assert.strictEqual(pub.h, src.h, "public forge hash == source forge hash (logic unchanged)");
  console.log("public_build test passed: " + n + " JS blocks parse, forge hash " + pub.h + " matches, " + (100 * (1 - r.outBytes / r.srcBytes)).toFixed(1) + "% smaller");
  try { fs.unlinkSync(OUT); } catch (e) {}
})().catch((e) => { console.error(e); process.exit(1); });
