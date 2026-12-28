/* MOCKUP only (not in the game): Backpack square styles, on the real Backpack. node dev/tests/bag_square_mock.js OUTDIR   Colours of "ks" measured from Harley's Kingshot screenshots (29 Dec 2026). */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), { chromium } = require(process.env.PW_PATH || "playwright"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
/* [rim, top, 50%, bottom] per rarity: grey, green, blue, purple, orange */
const KS = [["#b3b8ba", "#686e76", "#9fa3a8", "#d3d5d7"], ["#3abe8d", "#26804f", "#47b981", "#8cda9d"], ["#4db0e3", "#2a6da8", "#3c9ddd", "#78d5f3"], ["#a69dff", "#695ac0", "#9485e6", "#ccc4f8"], ["#ffb243", "#d17407", "#f29f42", "#ffcf9e"]];
const S = ".bg-it.ks2", band = (a) => `html body #bagPop ${S}.tp::before{content:"";position:absolute;left:0;right:0;top:0;height:24%;background:rgba(20,10,40,${a});border-radius:8px 8px 0 0}`, each = (f) => KS.map((c, i) => `html body #bagPop ${S}.r${i}{${f(c, i)}}`).join("");
const STY = {
  now: "", /* v2122: style A is in the game, so "now" is A */
  ks: each((c) => `background:linear-gradient(${c[1]},${c[2]} 50%,${c[3]});border:4px solid ${c[0]};box-shadow:0 2px 0 #9c8b78`) + band(.2),
  rim: each((c) => `background:linear-gradient(${c[1]},${c[2]} 50%,${c[3]});border:2.5px solid #fff6e2;box-shadow:0 2px 0 rgba(60,35,10,.5)`) + band(.2),
  gold: each((c) => `background:linear-gradient(${c[1]},${c[2]} 50%,${c[3]});border:3px solid #e3a43a;box-shadow:0 0 0 1px #7a4a18,0 2.5px 0 1px rgba(60,35,10,.5)`) + band(.2),
  glow: each((c) => `background:radial-gradient(circle at 50% 56%,${c[3]} 0,${c[2]} 46%,${c[1]} 100%);border:4px solid ${c[0]};box-shadow:0 2px 0 #9c8b78,inset 0 0 0 1px rgba(255,255,255,.25)`) + band(.18)
};
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }), ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.route(/mojojo82\.github\.io/, require("./siteroute.js")(G)); await ctx.route(/gstatic|googleapis/, (r) => r.abort());
  const P = await ctx.newPage(); await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForTimeout(6000);
  await P.evaluate(() => { document.querySelectorAll("#ksAuth,.ks-update").forEach((e) => e.remove()); const S = game.state, n = [12, 351, 63, 7, 112, 31, 738, 280, 33, 168, 222, 46, 4]; let k = 0;
    SU_FAMS.forEach((f) => SU_SIZES.forEach((z) => { S.speedups[f[0] + "_" + z[0]] = n[k++ % n.length]; })); S.items = S.items || {}; Object.keys(ITEM_DEFS).concat(Object.keys(GI_DEFS)).forEach((i) => { S.items[i] = n[k++ % n.length]; }); setScreen("world"); bagOpen(); });
  await P.waitForTimeout(2500); const cats = await P.evaluate(() => BAG_CATS.map((c) => c[0])); console.log(cats.join());
  await P.addStyleTag({ content: "/* */" }).then((h) => h.evaluate((e) => { e.id = "mk"; }));
  for (const s of Object.keys(STY)) for (const c of cats.slice(0, +(process.env.CATS || 5))) { await P.evaluate(([css, c]) => { document.getElementById("mk").textContent = css; bagState.cat = c; bagState.sel = null; bagRender(); document.querySelector("#bagPop .bg-grid").scrollTop = 0; }, [STY[s], c]); await P.waitForTimeout(350); await P.screenshot({ path: path.join(OUT, s + "_" + c + ".png") }); }
  console.log(JSON.stringify(await P.evaluate(() => { const r = document.querySelector("#bagPop .bg-grid").getBoundingClientRect(), t = document.querySelector("#bagPop .bg-it").getBoundingClientRect(); return [r.x, r.y, r.width, r.height, t.width, getComputedStyle(document.querySelector("#bagPop .bg-it")).borderRadius]; }))); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
