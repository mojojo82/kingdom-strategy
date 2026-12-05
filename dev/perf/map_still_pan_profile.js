/* v2047 map perf ideas (dev/perf/MAP_PERF_IDEAS.md): headless (NOT a phone - no graphics chip, so drawing costs are exaggerated; use it for before/after
   comparisons only). Fresh account, World map at zoom 0.75 (or window.__z) on the home (or env SPOT="x,y"), then: what is in the map (elements by class,
   canvases + size, running animations, filters), main-thread time per second still / panning, and each Map perf switch (mapPerfSet) off in turn.
   node dev/perf/map_still_pan_profile.js OUT_DIR   (writes OUT_DIR/profile.json + scene.png) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2];
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "prof" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "ProfTest"); await P.click("#ksGo"); await P.waitForTimeout(9000);
  const spot = process.env.SPOT || "";
  await P.evaluate((spot) => { document.querySelectorAll(".ks-update, #ksUpdate").forEach((e) => e.remove()); setScreen("world"); setMapZoom(+(window.__z || 0.75)); if (spot) centerMapOnTile(spot); else centerMapOnHome(); renderVisibleTiles(); }, spot);
  await P.waitForTimeout(5000);
  await P.screenshot({ path: path.join(OUT, "scene.png") });
  const inv = await P.evaluate(() => {
    const w = document.getElementById("mapworld"), all = w.getElementsByTagName("*"), cls = {}; let filt = 0, wc = 0, filtCls = {};
    for (const e of all) { const c = (e.className && e.className.baseVal === undefined ? String(e.className) : e.tagName).split(" ")[0] || e.tagName; cls[c] = (cls[c] || 0) + 1;
      const cs = getComputedStyle(e); if (cs.filter !== "none") { filt++; filtCls[c] = (filtCls[c] || 0) + 1; } if (cs.willChange !== "auto") wc++; }
    const cvs = [...document.querySelectorAll("canvas")].filter((c) => c.offsetParent !== null || c.style.display !== "none").map((c) => ({ id: c.id || c.className, w: c.width, h: c.height, mp: +(c.width * c.height / 1e6).toFixed(2) })).filter((c) => c.w > 1);
    const anims = {}; document.getAnimations().forEach((a) => { const n = a.animationName || (a.constructor.name); let props = ""; try { const k = a.effect.getKeyframes(); props = Object.keys(k[0] || {}).filter((p) => !["offset", "easing", "composite", "computedOffset"].includes(p)).join(","); } catch (e) {} const key = n + " [" + props + "]"; anims[key] = (anims[key] || 0) + 1; });
    const srcs = {}; let px = 0; document.querySelectorAll("#mapworld img").forEach((i) => { if (!srcs[i.src]) { srcs[i.src] = 1; px += i.naturalWidth * i.naturalHeight; } });
    const top = Object.entries(cls).sort((a, b) => b[1] - a[1]).slice(0, 18);
    return { elements: all.length, topClasses: top, filterEls: filt, filterByClass: Object.entries(filtCls).sort((a, b) => b[1] - a[1]).slice(0, 10), willChange: wc, canvases: cvs, animations: anims, uniqueImgs: Object.keys(srcs).length, imgMP: +(px / 1e6).toFixed(1), domTotal: document.getElementsByTagName("*").length, lod: mapLod(), zoom: mapZoom };
  });
  const cdp = await ctx.newCDPSession(P); await cdp.send("Performance.enable");
  const met = async () => { const m = (await cdp.send("Performance.getMetrics")).metrics, o = {}; m.forEach((x) => o[x.name] = x.value); return o; };
  const window_ = async (label, ms, pan) => {
    const a = await met(); const fr = await P.evaluate(async ({ ms, pan }) => { let n = 0, worst = 0, last = 0; const vp = document.getElementById("mapviewport"), sl = vp.scrollLeft, st = vp.scrollTop; const t0 = performance.now();
      await new Promise((res) => { const f = (t) => { n++; if (last) worst = Math.max(worst, t - last); last = t; if (pan) { const k = (t - t0) / 1000; vp.scrollLeft = sl + Math.sin(k * 1.3) * 300; vp.scrollTop = st + Math.sin(k) * 200; } if (t - t0 < ms) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      vp.scrollLeft = sl; vp.scrollTop = st; return { frames: n, worst: Math.round(worst) }; }, { ms, pan });
    const z = await met(), s = ms / 1000, d = (k) => +(((z[k] - a[k]) / s) * 1000).toFixed(0);
    return { label, fps: +(fr.frames / s).toFixed(0), worstMs: fr.worst, perSecMs: { task: d("TaskDuration"), script: d("ScriptDuration"), style: d("RecalcStyleDuration"), layout: d("LayoutDuration") }, layouts: +((z.LayoutCount - a.LayoutCount) / s).toFixed(0), styles: +((z.RecalcStyleCount - a.RecalcStyleCount) / s).toFixed(0) };
  };
  const rows = [];
  const st = await P.evaluate(() => { const vp = document.getElementById("mapviewport"); let walk = 0, mons = 0, guns = 0; try { walk = mapWalkersFrame().filter((w) => !w.hidden).length; } catch (e) {} try { const L = monster3dList(tilePxZ() + gapPxZ()); mons = L.length; } catch (e) {} try { guns = fortGunsList(tilePxZ() + gapPxZ()).length; } catch (e) {}
    const tr = document.getAnimations().filter((a) => a.constructor.name === "CSSTransition").map((a) => { const t = a.effect.target; return (t.id || String(t.className)).slice(0, 40) + ":" + a.transitionProperty; });
    const cv = document.getElementById("marchGL"); const tf = document.getElementById("tapFxCanvas");
    return { walkers: walk, monsters: mons, fortGuns: guns, mapWalkOn: typeof mapWalkOn !== "undefined" ? mapWalkOn : null, marchGL: cv ? cv.width + "x" + cv.height + " " + cv.style.display : null, tapFx: tf ? tf.width + "x" + tf.height + " disp=" + getComputedStyle(tf).display + " parent=" + (tf.parentNode && tf.parentNode.id) : null, transitions: tr }; });
  console.log("STATE", JSON.stringify(st));
  rows.push(await window_("still", 5000, false));
  await P.evaluate(() => { window.__mw = mapWalkOn; mapWalkOn = false; }); await P.waitForTimeout(800);
  rows.push(await window_("still, no walkers", 5000, false));
  const st2 = await P.evaluate(() => { const cv = document.getElementById("marchGL"); return cv ? cv.width + "x" + cv.height + " " + cv.style.display : null; }); console.log("marchGL without walkers", st2);
  rows.push(await window_("panning, no walkers", 5000, true));
  await P.evaluate(() => { mapWalkOn = window.__mw; }); await P.waitForTimeout(800);
  rows.push(await window_("panning", 5000, true));
  await P.evaluate(() => mapPerfSet("ships3d", true)); await P.waitForTimeout(800); rows.push(await window_("panning, no 3D layer", 5000, true)); await P.evaluate(() => mapPerfSet("ships3d", false));
  await P.evaluate(() => mapPerfSet("terrain", true)); await P.waitForTimeout(800); rows.push(await window_("panning, no map canvases", 5000, true)); await P.evaluate(() => mapPerfSet("terrain", false));
  fs.writeFileSync(path.join(OUT, "profile.json"), JSON.stringify({ inv, rows, errs }, null, 1));
  console.log(JSON.stringify(inv, null, 1)); rows.forEach((r) => console.log(JSON.stringify(r))); console.log("errors", errs.slice(0, 3));
  await b.close();
})();
