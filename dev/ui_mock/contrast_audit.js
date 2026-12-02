/* v1984: every Events tab - find text that is light on a light background (cream page / cards) after the City > Research restyle. Headless, NOT a phone.
   node dev/ui_mock/contrast_audit.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(process.env.GAME || path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 } });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const P = await ctx.newPage();
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForSelector("#ksAuth .box", { timeout: 120000 });
  await P.fill("#ksE", "ca" + process.pid + "@test.dev"); await P.fill("#ksP", "secret123"); await P.click("#ksUp");
  await P.waitForSelector("#ksN", { timeout: 120000 }); await P.fill("#ksN", "Harley"); await P.click("#ksGo"); await P.waitForTimeout(6000);
  await P.evaluate(() => setUiSkin("blue")); await P.waitForTimeout(800);
  const tabs = await P.evaluate(() => evTabs().map((t) => t.id)), out = {};
  for (const t of tabs) {
    await P.evaluate((t) => evWinOpen(t), t); await P.waitForTimeout(800);
    /* sub-views too (Boss Rush ranking / rewards, Arena week / shop, Featured Hero checklist) */
    const subs = await P.evaluate(() => Array.from(document.querySelectorAll("#evWin .evw-sub button")).map((b, i) => i));
    for (const si of [-1].concat(subs)) {
      if (si >= 0) { await P.evaluate((si) => document.querySelectorAll("#evWin .evw-sub button")[si].click(), si); await P.waitForTimeout(500); }
      const bad = await P.evaluate(() => {
        const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b, a] = m.map(Number); if (a === 0) return null; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
        const bgOf = (el) => { for (let e = el; e && e.id !== "evWin"; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage && cs.backgroundImage !== "none" && !/^url/.test(cs.backgroundImage)) { const m = cs.backgroundImage.match(/rgba?\([^)]*\)/g); if (m) { const ls = m.map(lum).filter((x) => x != null); if (ls.length) return ls.reduce((a, b) => a + b) / ls.length; } } if (/^url/.test(cs.backgroundImage)) return 0.2; const l = lum(cs.backgroundColor); if (l != null && !/rgba\([^)]*, 0(\.\d+)?\)$/.test(cs.backgroundColor) || (l != null && parseFloat((cs.backgroundColor.match(/[\d.]+\)$/) || ["1"])[0]) > 0.5)) return l; } return 0.85; };
        const res = []; const seen = {};
        document.querySelectorAll("#evWin .evw-body *").forEach((el) => { const own = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(" "); if (!own || !el.offsetParent) return;
          const cs = getComputedStyle(el); if (cs.visibility === "hidden" || +cs.opacity < 0.3) return; const fl = lum(cs.color), bl = bgOf(el); if (fl == null) return;
          const strokeDark = parseFloat(cs.webkitTextStrokeWidth) > 0 && (lum(cs.webkitTextStrokeColor) || 1) < 0.35;
          if (!strokeDark && Math.abs(fl - bl) < 0.33) { const k = (el.className || el.tagName) + ""; if (seen[k]) return; seen[k] = 1; res.push(k + " | " + own.slice(0, 40) + " | text " + fl.toFixed(2) + " bg " + bl.toFixed(2)); } });
        return res; });
      if (bad.length) out[t + (si >= 0 ? "/sub" + si : "")] = bad;
    }
  }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
