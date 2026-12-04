/* v2038 (Harley 5 Dec 2026: "Can you show me his walking animation from the side. I want to check something"). Draws the Halo-7 golem with the game's own
   walk (golemBones, GOLEM_WALK) and model file into a test canvas, frame by frame at exact points of one stride: VIEW=side = a level camera from his left
   side (he walks to the right, on the spot - no forward travel), VIEW=iso = the map's camera with him walking to the right. Headless, NOT a phone.
   node dev/tests/golem_side.js OUTDIR   (N frames per stride, default 20) */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../..");
const { chromium } = require(process.env.PW_PATH || "playwright");
const G = fs.readFileSync(path.join(ROOT, "test/index.html"), "utf8"), OUT = process.argv[2] || "."; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1 });
  await ctx.route(/mojojo82\.github\.io/, require(path.join(ROOT, "dev/tests/siteroute.js"))(G));
  await ctx.route(/gstatic\.com|googleapis\.com/, (r) => r.abort());
  const P = await ctx.newPage(); P.on("pageerror", (e) => errs.push(e.message));
  await P.goto("https://mojojo82.github.io/kingdom-strategy/test/", { timeout: 180000 }); await P.waitForFunction(() => typeof golemBones === "function" && typeof GOLEM_WALK === "object", null, { timeout: 120000 });
  const N = +(process.env.N || 20), VIEWS = (process.env.VIEW || "side,iso").split(","), POSE = process.env.POSE || "walk"; /* POSE=beam: standing -> the v2041 beam pose */
  const res = await P.evaluate(async ([N, VIEWS, POSE]) => {
    const M = await (await fetch("../art/models/golem_halo7.json?x=" + Date.now())).json(), im = new Image(); im.src = "../art/models/golem_halo7.webp"; await im.decode();
    const b64 = (s) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
    const q = new Int16Array(b64(M.p)), uq = new Uint16Array(b64(M.uv)), jb = new Uint8Array(b64(M.j)), nv = q.length / 3, Pp = new Float32Array(q.length), Nn = new Float32Array(q.length), UV = new Float32Array(uq.length), JF = new Float32Array(nv);
    for (let v = 0; v < nv; v++) { for (let k = 0; k < 3; k++) Pp[v * 3 + k] = q[v * 3 + k] / 32767 * M.h[k] + M.c[k]; JF[v] = jb[v]; } for (let i = 0; i < uq.length; i++) UV[i] = uq[i] / 65535;
    for (let f = 0; f < nv; f += 3) { const o = f * 3, ax = Pp[o + 3] - Pp[o], ay = Pp[o + 4] - Pp[o + 1], az = Pp[o + 5] - Pp[o + 2], bx = Pp[o + 6] - Pp[o], by = Pp[o + 7] - Pp[o + 1], bz = Pp[o + 8] - Pp[o + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; for (let c = 0; c < 9; c += 3) { Nn[o + c] = nx / l; Nn[o + c + 1] = ny / l; Nn[o + c + 2] = nz / l; } }
    const W = 640, H = 640, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const gl = cv.getContext("webgl", { preserveDrawingBuffer: true, antialias: true });
    const out = {};
    for (const view of VIEWS) {
      const proj = view === "front" ? "vec2 scr = vec2(320.0 + (w.x - w.z) * 0.70711 * uU, 560.0 - w.y * uU); float depth = -(w.x + w.z);" /* level camera in front of him */ : view === "side" ? "vec2 scr = vec2(320.0 + w.z * uU, 560.0 - w.y * uU); float depth = w.x;" /* camera on his left, level; forward (+z) = right */
        : "vec2 scr = vec2(320.0, 470.0) + vec2((w.x - w.z) * 0.70711, (w.x + w.z) * 0.70711 * " + ISO_K.toFixed(5) + " - w.y * " + ISO_C.toFixed(5) + ") * uU; float depth = (w.x + w.z) * 0.70711 * " + ISO_C.toFixed(5) + " + w.y * " + ISO_K.toFixed(5) + "; depth = -depth;";
      const vs = "attribute vec3 aP; attribute vec3 aN; attribute vec2 aUV; attribute float aJ; uniform vec4 uB[39]; uniform float uU; varying vec2 vUV; varying vec3 vN; void main(){ int j = int(aJ + 0.5) * 3; vec4 r0 = uB[j], r1 = uB[j + 1], r2 = uB[j + 2];" +
        " vec3 w = vec3(dot(r0.xyz, aP) + r0.w, dot(r1.xyz, aP) + r1.w, dot(r2.xyz, aP) + r2.w); vN = vec3(dot(r0.xyz, aN), dot(r1.xyz, aN), dot(r2.xyz, aN)); vUV = aUV; " + proj +
        " gl_Position = vec4(scr.x / 320.0 - 1.0, 1.0 - scr.y / 320.0, depth / 4.0, 1.0); }";
      const fsrc = "precision mediump float; uniform sampler2D uTex; uniform vec3 uLD; varying vec2 vUV; varying vec3 vN; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float dT = max(dot(n, normalize(uLD)), 0.0); vec3 tc = texture2D(uTex, vUV).rgb; gl_FragColor = vec4(min(tc * (0.55 + 0.75 * dT) + tc * tc * 0.15, vec3(1.0)), 1.0); }";
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fsrc)); gl.linkProgram(pr); gl.useProgram(pr);
      const buf = (d, loc, n) => { const bb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, loc); if (a >= 0) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 0, 0); } };
      buf(Pp, "aP", 3); buf(Nn, "aN", 3); buf(UV, "aUV", 2); buf(JF, "aJ", 1);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.uniform1i(gl.getUniformLocation(pr, "uTex"), 0); gl.uniform3f(gl.getUniformLocation(pr, "uLD"), -0.35, 0.85, 0.45); gl.uniform1f(gl.getUniformLocation(pr, "uU"), 560);
      const ang = view === "side" ? 0 : view === "front" ? Math.atan2(1, 1) : Math.atan2(0.70711, -0.70711), bones = new Float32Array(39 * 4), frames = [], feet = [];
      gl.enable(gl.DEPTH_TEST); gl.viewport(0, 0, W, H);
      for (let k = 0; k < N; k++) { const ph = 2 * Math.PI * k / N; if (POSE === "beam") golemBones({ M }, bones, 0, false, k * 0.05, ang, Math.min(1, k / (N * 0.4))); else golemBones({ M }, bones, ph, true, 0, ang);
        gl.uniform4fv(gl.getUniformLocation(pr, "uB"), bones); gl.clearColor(0.55, 0.62, 0.26, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, nv); frames.push(cv.toDataURL("image/png"));
        /* lowest point of each foot this frame (side view: forward z, height y), from the bone matrices */
        const fp = (bi) => { let lo = 1e9, z = 0; for (let v = 0; v < nv; v++) if (JF[v] === bi) { const o = bi * 12, x = Pp[v * 3], y = Pp[v * 3 + 1], zz = Pp[v * 3 + 2]; const wy = bones[o + 4] * x + bones[o + 5] * y + bones[o + 6] * zz + bones[o + 7], wz = bones[o + 8] * x + bones[o + 9] * y + bones[o + 10] * zz + bones[o + 11]; if (wy < lo) { lo = wy; z = wz; } } return [+lo.toFixed(4), +z.toFixed(4)]; };
        feet.push({ k, L: fp(M.bones.findIndex((q) => q.n === "footL")), R: fp(M.bones.findIndex((q) => q.n === "footR")) }); }
      out[view] = { frames, feet };
    }
    return out;
  }, [N, VIEWS, POSE]);
  for (const v of Object.keys(res)) { res[v].frames.forEach((d, i) => fs.writeFileSync(path.join(OUT, v + "_" + String(i).padStart(2, "0") + ".png"), Buffer.from(d.split(",")[1], "base64"))); fs.writeFileSync(path.join(OUT, v + "_feet.json"), JSON.stringify(res[v].feet)); }
  console.log("views", Object.keys(res).join(","), "frames", N, "errors", errs.length ? errs.slice(0, 3) : "none"); await b.close();
})();
