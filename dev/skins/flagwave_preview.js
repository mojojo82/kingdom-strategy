/* Preview of the Royal Castle II waving flags on their own (no game): node dev/skins/flagwave_preview.js PACK_DIR OUT_DIR [seconds]
   PACK_DIR = castle_flags_pack.py output. Writes OUT_DIR/f_00000.png ... (close-up at 2x and the whole skin) - make an mp4 with ffmpeg.
   Env: N (frames per loop), DUR (s), AMP (px on the 600 px skin), WL (wavelength / flag length), SHADE. */
const fs = require("fs"), path = require("path");
const { chromium } = require(process.env.PW_PATH || "playwright");
const PACK = process.argv[2], OUT = process.argv[3], SECS = +(process.argv[4] || 3.2);
const cfg = Object.assign(JSON.parse(fs.readFileSync(path.join(PACK, "flags.json"), "utf8")), { n: +(process.env.N || 20), dur: +(process.env.DUR || 1.6), amp: +(process.env.AMP || 4.2), wl: +(process.env.WL || 0.95), shade: +(process.env.SHADE || 0.35) });
const d64 = (f) => "data:image/webp;base64," + fs.readFileSync(path.join(PACK, f)).toString("base64");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox"] });
  const P = await b.newPage(); await P.setContent("<canvas id=c></canvas>");
  await P.addScriptTag({ content: fs.readFileSync(path.join(__dirname, "flagwave.js"), "utf8") });
  const frames = await P.evaluate(async ({ cfg, base, flags, secs }) => {
    const ld = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
    const B = await ld(base), F = await ld(flags), books = cityFlagBuild(F, cfg), fps = 30, out = [];
    const W = 1200, H = 760, c = document.getElementById("c"); c.width = W; c.height = H; const x = c.getContext("2d");
    const off = [0, 0.37, 0.71, 0.19]; /* each flag a bit out of step */
    for (let j = 0; j < Math.round(secs * fps); j++) {
      const t = j / fps; x.fillStyle = "#6f7a3c"; x.fillRect(0, 0, W, H);
      const draw = (ox, oy, sc, cx0, cy0) => { /* skin drawn at scale sc, its point (cx0, cy0) at (ox, oy) */
        x.save(); x.translate(ox, oy); x.scale(sc, sc); x.translate(-cx0, -cy0); x.drawImage(B, 0, 0);
        books.forEach((bk, i) => { const fi = Math.floor(((t / cfg.dur + off[i]) % 1) * cfg.n) % cfg.n; x.drawImage(bk.canvas, fi * bk.w, 0, bk.w, bk.h, bk.dx, bk.dy, bk.w, bk.h); });
        x.restore(); };
      x.save(); x.beginPath(); x.rect(0, 0, 800, H); x.clip(); draw(0, 0, 2.0, 25, 15); x.restore(); /* close-up, 2x */
      draw(820, 120, 0.6, 0, 0); /* whole skin, small */
      x.fillStyle = "#fff"; x.font = "bold 22px sans-serif"; x.fillText("close-up (2x)", 16, 34); x.fillText("whole base", 840, 100);
      out.push(c.toDataURL("image/png"));
    }
    return out;
  }, { cfg, base: d64("base.webp"), flags: d64("flags.webp"), secs: SECS });
  fs.mkdirSync(OUT, { recursive: true });
  frames.forEach((u, j) => fs.writeFileSync(path.join(OUT, "f_" + String(j).padStart(5, "0") + ".png"), Buffer.from(u.split(",")[1], "base64")));
  console.log("frames", frames.length); await b.close();
})();
