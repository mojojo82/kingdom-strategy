/* (7 Dec 2026, Harley: "25mb seems strange to crash on") node dev/perf/startup_memory.js - headless Chromium (NOT Safari - a guide only):
   the page process memory (from /proc) every 100 ms while the TEST game starts, up to the sign-in screen, with page marks. Baseline for the
   pre-splash crash work: 97 MB empty -> ~300 MB as the big code block arrives -> ~419 MB at sign-in (v2065). */
const fs = require("fs"), path = require("path"), ROOT = "/home/claude/kingdom-strategy";
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8");
const FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8"), store = {}, call = require(path.join(ROOT, "dev/tests/fnrunner.js"))(store);
function renderers() { const out = []; for (const p of fs.readdirSync("/proc")) { if (!/^\d+$/.test(p)) continue; try { const c = fs.readFileSync("/proc/" + p + "/cmdline", "utf8"); if (!c.includes("--type=renderer") && !c.includes("--type=gpu-process")) continue;
  const st = fs.readFileSync("/proc/" + p + "/status", "utf8"); const rss = +(st.match(/VmRSS:\s+(\d+)/) || [0, 0])[1], hwm = +(st.match(/VmHWM:\s+(\d+)/) || [0, 0])[1]; out.push({ p, gpu: c.includes("gpu-process"), rss, hwm }); } catch (e) {} } return out; }
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await ctx.exposeFunction("__fbstore", (op, k, v) => { if (op === "set") store[k] = JSON.parse(v); else if (op === "del") delete store[k]; return JSON.stringify(store); });
  await ctx.exposeFunction("__fbcall", call);
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { window.__marks = []; const m = (k) => window.__marks.push([k, Math.round(performance.now())]);
    new MutationObserver((l, o) => { if (document.getElementById("ksSplash")) { m("splash in page"); o.disconnect(); } }).observe(document, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", () => m("all code arrived + ran")); window.addEventListener("load", () => m("load")); });
  const P = await ctx.newPage(); const cdp = await ctx.newCDPSession(P); await cdp.send("Performance.enable");
  const base = renderers(); const samples = [], t0 = Date.now(); let stop = false;
  (async function poll() { while (!stop) { const r = renderers().filter((x) => !base.some((y) => y.p === x.p) || true); const ren = r.filter((x) => !x.gpu).sort((a, c) => c.rss - a.rss)[0], gpu = r.find((x) => x.gpu);
    samples.push({ ms: Date.now() - t0, rss: ren ? ren.rss : 0, gpu: gpu ? gpu.rss : 0 }); await new Promise((s) => setTimeout(s, 100)); } })();
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000, waitUntil: "load" });
  await P.waitForSelector("#ksAuth .box", { timeout: 120000 }); await P.waitForTimeout(4000);
  const marks = await P.evaluate(() => window.__marks); const met = (await cdp.send("Performance.getMetrics")).metrics; const g = (k) => (met.find((x) => x.name === k) || {}).value;
  stop = true; await new Promise((s) => setTimeout(s, 200));
  const ren = renderers().filter((x) => !x.gpu).sort((a, c) => c.rss - a.rss)[0];
  const peak = Math.max(...samples.map((s) => s.rss));
  const pick = (ms) => { let best = samples[0]; for (const s of samples) if (s.ms <= ms) best = s; return best; };
  console.log("marks (ms since page start, page clock):", JSON.stringify(marks));
  console.log("JS heap used MB", (g("JSHeapUsedSize") / 1e6).toFixed(0), " total", (g("JSHeapTotalSize") / 1e6).toFixed(0), " DOM nodes", g("Nodes"));
  console.log("page process now MB", (ren.rss / 1024).toFixed(0), " peak (VmHWM) MB", (ren.hwm / 1024).toFixed(0), " peak sampled", (peak / 1024).toFixed(0));
  const step = Math.max(1, Math.floor(samples.length / 30));
  console.log(samples.filter((_, i) => i % step === 0).map((s) => s.ms + "ms:" + (s.rss / 1024).toFixed(0) + "MB/gpu" + (s.gpu / 1024).toFixed(0)).join("  "));
  await b.close();
})();
