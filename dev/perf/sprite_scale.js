/* (7 Dec 2026, Harley: "some sprites/objects have a bts image far bigger than their real displayed size - show me the average size difference")
   node dev/perf/sprite_scale.js OUT.json - headless phone 430x932 at 3x (iPhone). For every picture actually drawn on screen it compares the
   picture's own pixels (for a sprite sheet: one frame) with the phone pixels it covers: ratio = picture px / screen px across (2 = twice too big
   each way = 4x the pixels). Pages: <img> pieces (getBoundingClientRect). Canvas scenes: every drawImage (transform + canvas size on screen).
   Scenes: world map (default zoom + zoomed in), Conquest, Heroes list. CSS background pictures (panel frames) are not counted. */
const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy";
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.PAGEFILE || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => {
    window.__draws = new Map(); window.__scene = "start";
    const key = (s) => (!s ? "" : s.startsWith("data:") ? "data:" + s.length + ":" + s.slice(40, 90) : s.split("?")[0]);
    const cbi = window.createImageBitmap; if (cbi) window.createImageBitmap = function (src) { const p = cbi.apply(this, arguments); try { const k = src && (src.__src || src.currentSrc || src.src); if (k) p.then((bm) => { try { bm.__src = k; bm.__nat = [src.naturalWidth || src.width, src.naturalHeight || src.height]; } catch (e) {} }); } catch (e) {} return p; };
    const rc = new WeakMap(); let rcT = 0;
    const di = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (img) {
      try {
        const cv = this.canvas; if (cv && cv.isConnected && img) {
          const a = arguments; let sw, sh, dw, dh; const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
          if (a.length >= 9) { sw = a[3]; sh = a[4]; dw = a[7]; dh = a[8]; } else if (a.length >= 5) { sw = nw; sh = nh; dw = a[3]; dh = a[4]; } else { sw = nw; sh = nh; dw = nw; dh = nh; }
          const now = performance.now(); if (now - rcT > 500) { rcT = now; } let r = rc.get(cv); if (!r || r.t !== rcT) { const b = cv.getBoundingClientRect(); r = { t: rcT, k: cv.width ? b.width / cv.width : 0, vis: b.width > 2 && b.bottom > 0 && b.top < innerHeight }; rc.set(cv, r); }
          if (r.vis && r.k > 0) { const t = this.getTransform(), s = Math.hypot(t.a, t.b), scr = Math.abs(dw) * s * r.k * devicePixelRatio;
            const src = img.__src || img.currentSrc || img.src || (img instanceof HTMLCanvasElement ? "canvas" : ""); const nat = img.__nat || [nw, nh];
            if (scr > 4 && sw > 4) { const k = window.__scene + "|" + key(src) + "|" + Math.round(sw) + "x" + Math.round(sh); let e = window.__draws.get(k); if (!e) { e = { scene: window.__scene, src: key(src), sw: Math.round(sw), sh: Math.round(sh), nat, scr: [] }; window.__draws.set(k, e); } if (e.scr.length < 400) e.scr.push(scr); } }
        }
      } catch (e) {}
      return di.apply(this, arguments);
    };
  });
  const P = await ctx.newPage(), errs = []; P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "sp" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(12000);
  await P.evaluate(() => document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()));
  /* which registry each picture belongs to */
  await P.evaluate(() => {
    const key = (s) => (!s ? "" : s.startsWith("data:") ? "data:" + s.length + ":" + s.slice(40, 90) : new URL(s, document.baseURI).href.split("?")[0]);
    const cat = window.__cat = {}; const seen = new Set();
    function walk(o, c, d) { if (o == null || d > 5) return; if (typeof o === "string") { if (/^data:image|\.(webp|png|jpe?g|gif)(\?|$)/i.test(o)) cat[key(o)] = cat[key(o)] || c; return; }
      if (typeof o !== "object") return; if (seen.has(o)) return; seen.add(o);
      if (o instanceof HTMLImageElement || (o.src && typeof o.src === "string" && o.width !== undefined)) { const s = o._lzUrl || o.src; if (s) cat[key(s)] = cat[key(s)] || c; return; }
      if (o instanceof Node) return; for (const k in o) { try { walk(o[k], c, d + 1); } catch (e) {} } }
    const R = { "characters (hero sheets)": ["HERO_ANIMS", "GARETH_EXTRA_ANIMS", "ZK_IMG"], "enemies": ["ENEMY_SKINS"], "fortress skins": ["FORTRESS_SKINS"], "city skins": ["CITY_SKINS", "CITY_PORTALS", "CITY_FLAGS"],
      "resource nodes": ["RES_NODE_ART"], "map decorations": ["DECOR_SPRITES", "TREE_SPRITE_IMGS"], "march ships": ["MARCH_SHIP_SPRITES", "MARCH_SKINS"], "hero card portraits": ["HERO_CARD_ART2"],
      "bosses": ["KAIJU_IMG", "BEAM_TURRET_IMG"], "UI icons": ["WEAPON_ICON_IMG", "LG_ICONS", "SHARD_ART", "BAG_ART", "UI_SKIN_ART", "ARENA_LB_ICONS", "TURRET_ICON_SPRITES", "AVATAR_FRAME_ART"] };
    for (const c in R) for (const n of R[c]) { try { walk(eval(n), c, 0); } catch (e) {} }
  });
  async function domPass(scene) { return P.evaluate((scene) => { const key = (s) => (!s ? "" : s.startsWith("data:") ? "data:" + s.length + ":" + s.slice(40, 90) : s.split("?")[0]); const out = [];
    document.querySelectorAll("img").forEach((im) => { if (!im.naturalWidth || !im.isConnected) return; const b = im.getBoundingClientRect(); if (b.width < 2 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) return;
      const cs = getComputedStyle(im); if (cs.visibility === "hidden" || +cs.opacity === 0) return; out.push({ scene, src: key(im.currentSrc || im.src), sw: im.naturalWidth, sh: im.naturalHeight, nat: [im.naturalWidth, im.naturalHeight], scr: [b.width * devicePixelRatio], dom: 1, cls: (function () { var o = im, out = []; for (var i = 0; i < 4 && o; i++, o = o.parentElement) { var c = (o.className && o.className.baseVal === undefined ? o.className : "") || o.id || ""; if (c) out.push(String(c).split(" ")[0]); } return out.join("<"); })() }); });
    return out; }, scene); }
  const dom = [];
  await P.evaluate(() => { window.__scene = "world map"; setScreen("world"); }); await P.waitForTimeout(6000); dom.push(...await domPass("world map"));
  const z0 = await P.evaluate(() => mapZoom);
  await P.evaluate(() => { window.__scene = "world map zoomed in"; try { setMapZoom(Math.min(MAP_ZOOM_MAX || 2, mapZoom * 1.8)); } catch (e) {} }); await P.waitForTimeout(5000); dom.push(...await domPass("world map zoomed in"));
  const z1 = await P.evaluate(() => mapZoom);
  await P.evaluate((z) => { try { setMapZoom(z); } catch (e) {} }, z0);
  await P.evaluate(() => { window.__scene = "Conquest"; setScreen("conquest"); }); await P.waitForTimeout(8000); dom.push(...await domPass("Conquest"));
  /* every hero in Conquest, 5 at a time (test account: all owned) */
  const heroKeys = await P.evaluate(() => Object.keys(HERO_DEFS).filter((k) => HERO_ANIMS[k] && HERO_DEFS[k].class !== "governor" && !HERO_DEFS[k].comingSoon));
  for (let i = 0; i < heroKeys.length; i += 5) { await P.evaluate((ks) => { ks.forEach((k) => { const h = game.state.heroes[k]; if (h) { h.owned = true; h.level = Math.max(h.level || 1, 20); } }); game.state.conquestRoster = ks.slice(); try { heroSheetsWarm(ks); } catch (e) {} window.__scene = "Conquest (all heroes)"; }, heroKeys.slice(i, i + 5)); await P.waitForTimeout(9000); }
  await P.evaluate(() => { window.__scene = "Heroes"; setScreen("heroes"); }); await P.waitForTimeout(4000); dom.push(...await domPass("Heroes"));
  const res = await P.evaluate(() => ({ draws: [...window.__draws.values()].map((e) => ({ scene: e.scene, src: e.src, sw: e.sw, sh: e.sh, nat: e.nat, scr: e.scr.sort((a, b) => a - b)[e.scr.length >> 1] })), cat: window.__cat, build: KS_BUILD }));
  const absKey = (s) => s.startsWith("data:") || s === "canvas" ? s : s;
  const rows = [...res.draws.map((d) => ({ ...d, via: "canvas" })), ...dom.map((d) => ({ ...d, scr: d.scr[0], via: "page" }))].map((r) => {
    let c = res.cat[r.src]; if (!c) { const s = r.src; c = /art\/heroes\/|hero-anims|_anim/.test(s) ? "characters (hero sheets)" : /city-skins/.test(s) ? "city skins" : /map-base-flat/.test(s) ? "map castle icons" : /art\/levels\//.test(s) ? "Conquest backgrounds" : /art\/bosses\//.test(s) ? "bosses" : /art\/(items|icons|ui)\//.test(s) ? "UI icons" : s === "canvas" ? "canvas caches" : s.startsWith("data:") ? "other (packed in page)" : "other files"; }
    return { ...r, cat: c, ratio: r.sw / r.scr, label: r.src.startsWith("data:") ? r.src.slice(0, 22) : r.src.split("/").slice(-2).join("/") }; });
  fs.writeFileSync(process.argv[2], JSON.stringify({ build: res.build, zoom: [z0, z1], rows, errors: errs.slice(0, 5) }, null, 1));
  console.log("rows", rows.length, "zoom", z0, z1, "errors", errs.length);
  await b.close();
})();
