/* 30 Dec 2026 (v2142): which screens get the phone column (test/phone.html?tablet=1) and does the game run in it. Headless, NOT a tablet.  node dev/tests/tablet_view.js OUTDIR */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), { chromium } = require(process.env.PW_PATH || "playwright"), G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const site = require("./siteroute.js")(G), FAKE = fs.readFileSync(path.join(ROOT, "dev/tests/fakefb.js"), "utf8");
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  for (const [n, w, h, touch, want] of [["ipad", 768, 1024, 1, 1], ["ipad_side", 1024, 768, 1, 1], ["ipadpro", 1024, 1366, 1, 1], ["fold_open", 673, 841, 1, 1], ["iphone", 430, 932, 1, 0], ["old_9x16", 360, 640, 1, 0], ["phone_side", 932, 430, 1, 0], ["pc", 1400, 900, 0, 0], ["pc_small", 800, 900, 0, 0]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 2 });
    await c.route(/mojojo82\.github\.io/, (r) => /phone\.html/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: "text/html", body: fs.readFileSync(path.join(ROOT, "test/phone.html"), "utf8") }) : site(r));
    await c.route(/gstatic\.com\/firebasejs/, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: /app-compat/.test(r.request().url()) ? FAKE : "" })); await c.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google/, (r) => r.abort());
    const p = await c.newPage(); p.on("pageerror", (e) => console.log("PAGEERR", n, e.message)); await p.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }).catch(() => {}); await p.waitForTimeout(9000);
    const got = /tablet=1/.test(p.url()); let inner = ""; if (got) { const f = p.frames()[1]; inner = f ? await f.evaluate(() => innerWidth + "x" + innerHeight + " build " + (typeof KS_BUILD !== "undefined" ? KS_BUILD : "?") + " login " + !!document.querySelector("#ksAuth .box")).catch((e) => String(e)) : "no frame"; }
    console.log(got === !!want ? "PASS" : "FAIL", n, w + "x" + h, got ? "column" : "normal", inner); if (got || n === "iphone") await p.screenshot({ path: OUT + "/" + n + ".png" }); await c.close();
  }
  await b.close(); process.exit(0);
})();
