/* The 3D city (Harley, 30 Dec 2026: "We need to build a 3d version of this ... a separate artifact for quick iteration. When its finalised we will merge into the real project").
   One module, no page parts: createCity(canvas, { base, onProgress, onSelect, onFrame }) -> the city object index.html drives. The game can load it the same way later.
   What stands where = city.json, the look = CFG below. Both are plain data, so Unity can read the same files.
   Tiles: x runs to the lower right of the screen, z to the lower left, y up, 0,0 = the middle of the town. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export const CFG = {
  tilt: 44,        // degrees from the ground, the world map's camera
  lens: 24,        // degrees; small = flat like the painted town, big = more depth
  sway: 1,         // how much the camera drifts by itself and turns while panning (Gentle)
  sun: 53.6,       // sun height, the world map's
  shadow: 0.62,    // 0 none .. 1 black
  bright: 1,
  buildings: 1     // size of every building on its plot
};
const TIMES = { // sun colour, sun, sky colour, ground colour, sky light, tint of the painted trees, window glow, lamps, background
  day:     { sun: 0xfff1d8, si: 3.0, sky: 0xe6f1ff, gnd: 0xb9ab7e, hi: 1.55, tint: 0xffffff, glow: 0.55, lamp: 0, bg: 0x6f9a45 },
  evening: { sun: 0xffb070, si: 2.5, sky: 0xc9b6e8, gnd: 0xa0705c, hi: 1.05, tint: 0xf0bd98, glow: 1.3, lamp: 0.7, bg: 0x86794a },
  night:   { sun: 0x9db8ff, si: 1.05, sky: 0x5874c4, gnd: 0x243a50, hi: 0.72, tint: 0x5d78ad, glow: 1.7, lamp: 1, bg: 0x1d3140 }
};
const SMOKE = { engine_generator: [[-0.13, 1.12, -0.59], [0.53, 1.12, 0.12]], gold_mine: [[0.4, 0.58, 0.34]], sawmill: [[0.46, 0.87, 0.17]], barracks: [[0.05, 0.65, -0.49]] }; // chimney tops, in the model's own units
const LANTERN = [.217, .6, .217]; // middle of the lamp model's lantern (props_city.mjs prints it)
const rad = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TURN = Math.PI / 2; // the models' front faces -x +z, the camera stands at +x +z

export async function createCity(canvas, opt = {}) {
  const base = opt.base || "", still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const L = await (await fetch(base + "city.json?v=6")).json(), cfg = Object.assign({}, CFG, opt.cfg);
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; // nothing that throws a shadow moves: drawn once, again after a change
  const scene = new THREE.Scene(), camP = new THREE.PerspectiveCamera(cfg.lens, 1, 5, 600), camO = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400); let cam = camP, iso = false;
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); scene.add(hemi, sun, sun.target); sun.castShadow = true;
  const SM = Math.min(4096, gl.capabilities.maxTextureSize); sun.shadow.mapSize.set(SM, SM); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.5;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 10, far: 180 });
  const relight = () => { gl.shadowMap.needsUpdate = true; };

  // ---- pictures and models, with real progress ----
  const names = [...L.buildings.map((b) => b.id), "gatehouse", "corner_tower", "wall", "tree", "fountain", "pine", "smalltree", "lamp", "bush", "flowers", "crates", "rocks", "signpost", "valve"], sizes = L.bytes || {}, total = names.reduce((s, n) => s + (sizes[n] || 7e5), 0); let got = 0;
  const bytes = async (n) => { const r = await fetch(`${base}models/${n}.glb`); if (!r.ok) throw new Error(n + ": " + r.status);
    if (!r.body) { const b = await r.arrayBuffer(); got += b.byteLength; return b; }
    const rd = r.body.getReader(), parts = []; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; opt.onProgress?.(Math.min(1, got / total)); } return new Blob(parts).arrayBuffer(); };
  const tex = (f, o = {}) => new THREE.TextureLoader().loadAsync(base + "img/" + f).then((t) => { t.anisotropy = 4; return Object.assign(t, o); });
  const bitmap = self.createImageBitmap; try { self.createImageBitmap = undefined; } catch {} // the artifact page only allows blob pictures through <img>
  const gltf = new GLTFLoader(), models = {}, glowMats = [];
  const parse = (n, buf) => gltf.parseAsync(buf, "").then((g) => { let m; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) m = o; });
    const s = m.material, geo = m.geometry; geo.computeBoundingBox(); const mat = new THREE.MeshLambertMaterial({ map: s.map, normalMap: s.normalMap, emissiveMap: s.emissiveMap, emissive: s.emissiveMap ? 0xffffff : 0, side: ["bush", "flowers", "smalltree", "pine"].includes(n) ? THREE.DoubleSide : THREE.FrontSide });
    for (const t of [s.map, s.normalMap, s.emissiveMap]) if (t) t.anisotropy = 4;
    const box = geo.boundingBox.clone().applyMatrix4(m.matrixWorld); glowMats.push(mat); models[n] = { geo, mat, box, mtx: m.matrixWorld.clone(), half: -box.min.x }; });
  const [grass, paving, props, mask] = await Promise.all([tex("grass.webp", { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping }), tex("paving.webp", { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping }),
    tex("props.webp", { colorSpace: THREE.SRGBColorSpace, flipY: false }), tex("mask.png", { flipY: false, generateMipmaps: false, minFilter: THREE.LinearFilter }), ...names.map((n) => bytes(n).then((b) => parse(n, b)))]);
  opt.onProgress?.(1); try { self.createImageBitmap = bitmap; } catch {}

  // ---- ground: grass, streets, worn earth round every building, free plots ----
  const pads = L.buildings.map(() => new THREE.Vector4()), G = { uPave: { value: paving }, uMask: { value: mask }, uE: { value: L.mask }, uPads: { value: pads } };
  const gm = new THREE.MeshLambertMaterial({ map: grass }); gm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, G);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvG = (modelMatrix * vec4(position, 1.)).xz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vG; uniform sampler2D uPave, uMask; uniform float uE; uniform vec4 uPads[${pads.length}];
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }`)
      .replace("#include <map_fragment>", `
  vec3 g = texture2D(map, vG / 11.).rgb; g *= .86 + .28 * n2(vG * .16) ; g = mix(g, g * vec3(1.1, 1.04, .8), n2(vG * .07 + 9.) * .6);
  vec2 mu = (vG + uE) / (2. * uE); vec3 k = texture2D(uMask, clamp(mu, 0., 1.)).rgb; bool off = any(lessThan(mu, vec2(0.))) || any(greaterThan(mu, vec2(1.))); if (off) k.gb = vec2(0.);
  float wob = (n2(vG * 3.2) - .5) * .22, road = (.5 - k.r) * 4., plot = (.5 - k.b) * 4., pad = 9.; if (off) road = vG.x + vG.y > 0. ? abs(vG.x - vG.y) * .7071 - 1.5 : 2.; // the road out of the gate
  for (int i = 0; i < ${pads.length}; i++) { vec2 q = abs(vG - uPads[i].xy) - uPads[i].z; pad = min(pad, length(max(q, 0.)) + min(max(q.x, q.y), 0.)); }
  vec3 earth = vec3(.40, .245, .10) * (.82 + .3 * n2(vG * 2.) + .16 * n2(vG * 11.));
  g = mix(g, earth, .72 * (1. - smoothstep(-.12, .42, min(road, pad) + wob)));
  g = mix(g, earth * 1.12, .92 * (1. - smoothstep(-.1, .3, plot + wob * 1.4)));
  vec3 pv = texture2D(uPave, vG / 5.).rgb; float r = 1. - smoothstep(-.03, .03, road + wob * .25); float kerb = 1. - smoothstep(0., .08, abs(road + .07));
  g = mix(g, pv, r); g = mix(g, vec3(.13, .14, .17), .5 * kerb * r);
  g *= 1. - .16 * smoothstep(20.8, 26., max(abs(vG.x), abs(vG.y)));
  diffuseColor.rgb *= g;`); };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), gm); ground.receiveShadow = true; scene.add(ground);

  // ---- buildings ----
  const own = []; const put = (n, o) => { const m = models[n], me = new THREE.Mesh(m.geo, m.mat), gr = new THREE.Group(); me.applyMatrix4(m.mtx); me.castShadow = me.receiveShadow = true; gr.add(me); gr.userData = o; scene.add(gr); return gr; };
  const place = (g) => { const o = g.userData, m = models[o.id]; g.position.set(o.x, 0, o.z); g.rotation.y = TURN * (1 + (o.turn || 0)); g.userData.s = o.id === "gatehouse" ? o.size / 1.43 : o.size * cfg.buildings / (2 * m.half); g.scale.setScalar(g.userData.s);
    const i = L.buildings.indexOf(o.src); if (i >= 0) pads[i].set(o.x, o.z, o.size / 2 + .12, 0); };
  for (const b of L.buildings) own.push(put(b.id, { ...b, turn: 0, src: b }));
  const gate = put("gatehouse", { ...L.gate, x: L.half, z: L.half, turn: 0, fixed: true }); own.push(gate); own.forEach(place);
  const many = (n, list) => { const m = models[n], im = new THREE.InstancedMesh(m.geo, m.mat, list.length); im.castShadow = im.receiveShadow = true; list.forEach((q, i) => im.setMatrixAt(i, q.clone().multiply(m.mtx))); im.computeBoundingSphere(); scene.add(im); return im; };
  const at = (x, z, turn, sx, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(sx, sy, sz));
  many("corner_tower", L.towers.map(([x, z, s]) => at(x, z, TURN, s / 1.42)));
  { const R = L.half, len = models.wall.box.max.x * 2, S = 3.9, W = [], run = (a, b, f) => { const n = Math.round((b - a) / (len * S)), w = (b - a) / n; for (let i = 0; i < n; i++) W.push(f(a + (i + .5) * w, w / len)); }, end = R - 4.15;
    run(-R, R, (t, k) => at(t, -R, 0, k, S, S)); run(-R, R, (t, k) => at(-R, t, TURN, k, S, S)); run(-R, end, (t, k) => at(t, R, 0, k, S, S)); run(-R, end, (t, k) => at(R, t, TURN, k, S, S)); many("wall", W); }

  // ---- free plots: posts and rope ----
  { const wood = new THREE.MeshLambertMaterial({ color: 0x8a5a2b }), cap = new THREE.MeshLambertMaterial({ color: 0xe0a526 }), rope = new THREE.MeshLambertMaterial({ color: 0xd9bd84 }), P = [], C = [], Q = [];
    for (const p of L.plots) { const h = p.size / 2 - .1, pts = [[-h, -h], [0, -h], [h, -h], [h, 0], [h, h], [0, h], [-h, h], [-h, 0]]; pts.forEach(([a, b], i) => { P.push(at(p.x + a, p.z + b, 0, .16, .62, .16)); C.push(at(p.x + a, p.z + b, 0, .21, .1, .21).premultiply(new THREE.Matrix4().makeTranslation(0, .6, 0)));
        const [c, d] = pts[(i + 1) % 8]; Q.push(new THREE.Matrix4().makeTranslation(0, .44, 0).multiply(at(p.x + (a + c) / 2, p.z + (b + d) / 2, a === c ? TURN : 0, h, .045, .045))); }); }
    for (const [m, l] of [[wood, P], [cap, C], [rope, Q]]) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), m, l.length); l.forEach((q, i) => im.setMatrixAt(i, q)); im.castShadow = im.receiveShadow = true; scene.add(im); } }

  // ---- trees, lamps, rocks: the painted pictures, always turned to the camera (and to the sun in the shadow picture) ----
  const tint = { value: new THREE.Color(1, 1, 1) }, items = L.props.filter((p) => Math.max(Math.abs(p[1]), Math.abs(p[2])) < L.half); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const near = (x, z) => opt.allTrees || Math.max(Math.abs(x), Math.abs(z)) < L.half + 5; const H = {}; for (const p of L.props) H[p[0]] = Math.max(H[p[0]] || 0, p[3]);
  for (let i = 0; i < 2600; i++) { const x = rnd() * 124 - 62, z = rnd() * 124 - 62, m = Math.max(Math.abs(x), Math.abs(z)), k = ["pine", "pine", "tree", "tree", "tree2", "bush", "rocks", "flowers"][rnd() * 8 | 0]; if (m < L.half + 2.6 || (Math.abs(x - z) < 3.6 && x + z > 0) || rnd() > Math.min(.8, .1 + (m - L.half - 2) * .06)) continue; items.push([k, x, z, H[k] * (.78 + rnd() * .22)]); }
  const bill = (mat, list, depth) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; g.instanceCount = list.length;
    g.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(0, 4))), 4)); g.setAttribute("aC", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(4, 8))), 4)); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; if (depth) { m.castShadow = true; m.customDepthMaterial = depth; } scene.add(m); return m; };
  const VS = `attribute vec4 aP, aC; varying vec2 vU; varying float vF; void main() { vec4 p = modelViewMatrix * vec4(aP.x, 0.02, aP.y, 1.); float fl = aC.w; p.xy += vec2(position.x * aP.w * fl, position.y * aP.z); p.z += position.y * aP.z * .35; gl_Position = projectionMatrix * p;
    vU = vec2((aC.x + .5 + (uv.x - .5) * aC.z) / 4., (aC.y + 1. - uv.y * .9922 - .0078 + .0039) / 3.); vF = 1.; }`;
  // the props as real 3D models (30 Dec 2026: Meshy = fountain, big tree, pine, small tree; Codex = the rest), as big on the screen as the pictures were. Plants and rocks each turned their own way, the rest
  // along the streets, lamp arms over the street. In blocks, so what is off the screen isn't drawn. Near the town only: the woods further out stay pictures (hundreds of trees)
  const K3 = { tree: ["tree", .84], pine: ["pine", 0, 1], tree2: ["smalltree", 0, 1], bush: ["bush", 0, 1], flowers: ["flowers", 0, 1], rocks: ["rocks", 0, 1], crates: ["crates", 0], sign: ["signpost", 0], valve: ["valve", 0], lamp: ["lamp", 0], fountain: ["fountain", 0] }, is3d = (p) => K3[p[0]] && near(p[1], p[2]), lit = [];
  { const c44 = Math.cos(44 * rad), s44 = Math.sin(44 * rad), v = new THREE.Vector3(), B = {}; for (const k in K3) if (!K3[k][1]) { const m = models[K3[k][0]], P = m.geo.attributes.position; let lo = 9, hi = -9; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.mtx); const y = v.y * c44 - (v.x + v.z) * Math.SQRT1_2 * s44; lo = Math.min(lo, y); hi = Math.max(hi, y); } K3[k][1] = 1 / (hi - lo); }
    for (const p of items) if (is3d(p)) { const [k, x, z, h] = p, [n, f, free] = K3[k], own = free || k === "tree", turn = own ? Math.abs(x * 13.7 + z * 7.3) % 6.283 : k === "lamp" && x > z ? -TURN : TURN, sz = h * f, M = at(x, z, turn, sz).premultiply(new THREE.Matrix4().makeTranslation(0, own ? -.03 : 0, 0)), q = [n, Math.round(x / 22), Math.round(z / 22)].join(); (B[q] = B[q] || []).push(M); if (k === "lamp") lit.push(new THREE.Vector3(...LANTERN).applyMatrix4(M)); }
    for (const q in B) many(q.split(",")[0], B[q]); }
  const cell = L.atlas, list = items.filter((p) => !is3d(p)).map(([k, x, z, h]) => { const [cx, cy, asp, hh] = cell[k], q = h / hh; return [x, z, q, q * asp * hh, cx, cy, asp * hh, (k === "tree" || k === "tree2" || k === "bush") && (x * 7 | 0) % 2 ? -1 : 1]; });
  bill(new THREE.ShaderMaterial({ uniforms: { map: { value: props }, tint }, vertexShader: VS, side: THREE.DoubleSide, fragmentShader: `uniform sampler2D map; uniform vec3 tint; varying vec2 vU; void main() { vec4 c = texture2D(map, vU); if (c.a < .42) discard; gl_FragColor = vec4(c.rgb * tint, 1.);\n#include <colorspace_fragment>\n }` }), list,
    new THREE.ShaderMaterial({ uniforms: { map: { value: props } }, vertexShader: VS, side: THREE.DoubleSide, fragmentShader: `\n#include <packing>\nuniform sampler2D map; varying vec2 vU; void main() { if (texture2D(map, vU).a < .5) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }` }));

  // ---- lamp light and chimney smoke ----
  const lampOn = { value: 0 }, lamps = items.filter((p) => p[0] === "lamp");
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  bill(new THREE.ShaderMaterial({ ...add, uniforms: { on: lampOn }, vertexShader: `attribute vec4 aP, aC; varying vec2 vU; void main() { vU = uv - .5; vec4 p = modelViewMatrix * vec4(aP.xyz, 1.); p.xy += (uv - .5) * 3.; p.z += 1.; gl_Position = projectionMatrix * p; }`, fragmentShader: `uniform float on; varying vec2 vU; void main() { float a = max(0., 1. - length(vU) * 2.); gl_FragColor = vec4(vec3(.45, .85, 1.) * (a * a * .55 + pow(a, 8.)) * on, 1.); }` }), lit.map((p) => [p.x, p.y, p.z, 0, 0, 0, 0, 0]));
  { const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...add, uniforms: { on: lampOn }, vertexShader: `varying vec2 vU; void main() { vU = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`, fragmentShader: `uniform float on; varying vec2 vU; void main() { float a = max(0., 1. - length(vU) * 2.); gl_FragColor = vec4(vec3(.30, .55, .68) * a * a * on * .55, 1.); }` }), lamps.length); lamps.forEach((p, i) => im.setMatrixAt(i, at(p[1], p[2], 0, 6.5).premultiply(new THREE.Matrix4().makeTranslation(0, .05, 0)))); scene.add(im); }
  const time = { value: 0 }, puffs = []; const smoke = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, tint }, vertexShader: `attribute vec4 aP, aC; uniform float t; varying vec2 vU; varying float vA; void main() { float a = fract(t * .14 + aC.w); vU = uv - .5; vA = smoothstep(0., .12, a) * (1. - a); vec3 w = aP.xyz + vec3(-.5 * a * a - .1 * sin(aC.w * 40. + t * .5) * a, a * 2.6, -.9 * a * a); vec4 p = modelViewMatrix * vec4(w, 1.); p.xy += (uv - .5) * aP.w * (.6 + a * 2.4); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 tint; varying vec2 vU; varying float vA; void main() { float a = max(0., 1. - length(vU) * 2.); gl_FragColor = vec4(vec3(.80, .80, .82) * tint, smoothstep(0., .8, a) * vA * .8);\n#include <colorspace_fragment>\n }` });
  const NP = 7; let puffMesh; const rePuff = () => { puffs.length = 0; for (const g of own) for (const c of SMOKE[g.userData.id] || []) { g.updateMatrixWorld(true); const v = new THREE.Vector3(...c).applyMatrix4(g.matrixWorld); for (let i = 0; i < NP; i++) puffs.push([v.x, v.y, v.z, g.userData.s * .2, 0, 0, 0, i / NP + puffs.length * .013]); }
    if (!puffMesh) { puffMesh = bill(smoke, puffs); puffMesh.renderOrder = 3; } else { puffMesh.geometry.attributes.aP.copyArray(puffs.flatMap((l) => l.slice(0, 4))).needsUpdate = true; } }; rePuff();

  // ---- time of day ----
  let mood = null, moodTo = null; const read = (n) => { const t = TIMES[n], o = {}; for (const k in t) o[k] = t[k] > 255 ? new THREE.Color(t[k]) : t[k]; return o; };
  const sunPos = () => { const az = 32.5 * rad, up = [-Math.SQRT1_2, -Math.SQRT1_2], le = [-Math.SQRT1_2, Math.SQRT1_2], dx = Math.cos(az) * up[0] + Math.sin(az) * le[0], dz = Math.cos(az) * up[1] + Math.sin(az) * le[1], e = cfg.sun * rad; sun.position.set(-dx * Math.cos(e), Math.sin(e), -dz * Math.cos(e)).multiplyScalar(90); relight(); };
  const light = () => { const m = mood; sun.color.copy(m.sun); sun.intensity = m.si * cfg.bright; sun.shadow.intensity = clamp(cfg.shadow * 1.35, 0, 1); hemi.color.copy(m.sky); hemi.groundColor.copy(m.gnd); hemi.intensity = m.hi * cfg.bright; tint.value.copy(m.tint).multiplyScalar(Math.min(1.25, cfg.bright)); for (const g of glowMats) g.emissiveIntensity = m.glow; lampOn.value = m.lamp; scene.background = m.bg; };

  // ---- camera ----
  const V = { x: 1.2, z: 1.2, zoom: 1, yaw: 0, tilt: 0, tx: 1.2, tz: 1.2, tzoom: 1, tyaw: 0, vx: 0, vz: 0 }, LIM = L.half + 1; let mode = "gentle", W = 1, HH = 1, t0 = performance.now(), sel = null, moving = false, pop = 0, fly = false;
  const fit = () => { const tw = clamp(17 * Math.max(1, W / HH * 1.25), 17, 34); return tw / 2 / Math.tan(cfg.lens * rad / 2) / Math.min(1.6, Math.max(.46, W / HH)); };
  const ISO = () => { if (api.shot) { const [l, r, t, b] = api.shot; Object.assign(camO, { left: l, right: r, top: t, bottom: b, near: 1, far: 300 }); camO.position.set(Math.cos(44 * rad) * Math.SQRT1_2 * 120, Math.sin(44 * rad) * 120, Math.cos(44 * rad) * Math.SQRT1_2 * 120); camO.lookAt(0, 0, 0); camO.updateProjectionMatrix(); camO.updateMatrixWorld(true); return; } const hh = fit() * V.zoom * Math.tan(cfg.lens * rad / 2), D = 120, c = Math.cos(44 * rad) * Math.SQRT1_2; Object.assign(camO, { left: -hh * W / HH, right: hh * W / HH, top: hh, bottom: -hh, near: 1, far: 300 }); // no perspective, exactly 45 round and 44 up, like the painted town and the world map
    camO.position.set(V.x + c * D, Math.sin(44 * rad) * D + .5, V.z + c * D); camO.lookAt(V.x, .5, V.z); camO.updateProjectionMatrix(); camO.updateMatrixWorld(true); };
  const aim = () => { if (iso) return ISO(); const pan = mode === "gentle" ? cfg.sway : 0, s = time.value, ya = (45 + V.yaw + pan * ((V.x - V.z) * -.32 + (still ? 0 : Math.sin(s * .23) * 1.6))) * rad, close = clamp((1 / V.zoom - 1) / 1.4, 0, 1), ti = (cfg.tilt + V.tilt + pan * (-close * 7 + (still ? 0 : Math.sin(s * .17 + 1) * .7))) * rad, d = fit() * V.zoom;
    cam.fov = cfg.lens; cam.position.set(V.x + Math.sin(ya) * Math.cos(ti) * d, Math.sin(ti) * d + .5, V.z + Math.cos(ya) * Math.cos(ti) * d); cam.lookAt(V.x, .5, V.z); cam.near = Math.max(1, d - 90); cam.far = d + 160; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); };
  const ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), nd = new THREE.Vector2(), hit = new THREE.Vector3();
  const under = (px, py) => { nd.set(px / W * 2 - 1, 1 - py / HH * 2); ray.setFromCamera(nd, cam); return ray.ray.intersectPlane(flat, hit) ? hit.clone() : null; };
  const pick = (px, py) => { under(px, py); let best = null, bd = 1e9; const b = new THREE.Box3(), v = new THREE.Vector3(); for (const g of own) { g.updateMatrixWorld(true); b.copy(models[g.userData.id].box).applyMatrix4(g.matrixWorld); b.expandByScalar(-.12); if (ray.ray.intersectBox(b, v)) { const d = v.distanceTo(cam.position); if (d < bd) { bd = d; best = g; } } } return best; };
  const fingers = new Map(); let tap = null, drag = null;
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // panning is worked out once per drawn frame, from where the fingers were 16 ms ago (between two touch reports): touch reports don't come in step with the frames, and moving the town on every
  // report made it stand still on some frames and jump on others (Harley, 30 Dec: "panning the camera seems a bit jerky")
  const LAG = 16, stamp = (e) => { const n = performance.now(); return Math.abs(n - e.timeStamp) < 200 ? e.timeStamp : n; }, was = (h, t) => { let i = h.length - 1; while (i > 0 && h[i - 1][0] > t) i--; const b = h[i], a = h[Math.max(0, i - 1)]; if (t >= b[0] || a === b) return t >= b[0] ? [b[1], b[2]] : [a[1], a[2]]; const k = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  let prev = null, turning = false, trail = [], lastMove = 0;
  const gesture = (now) => { if (!fingers.size || tap || drag) { prev = null; return; } const p = [...fingers.values()].map((h) => was(h, now - LAG)), n = grab(p), w = prev; prev = n; if (!w || w.k !== p.length) return;
    if (turning) { V.yaw -= (n.c[0] - w.c[0]) * .3; V.tilt = clamp(V.tilt + (n.c[1] - w.c[1]) * .2, 25 - cfg.tilt, 80 - cfg.tilt); return; }
    if (n.d && w.d) { V.zoom = V.tzoom = clamp(V.zoom * w.d / n.d, .3, 1.8); if (mode === "free" && !iso) { let da = n.a - w.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; V.yaw += da / rad; } }
    aim(); const a = under(...w.c), b = under(...n.c); if (a && b) { V.x = V.tx = clamp(V.x + a.x - b.x, -LIM, LIM); V.z = V.tz = clamp(V.z + a.z - b.z, -LIM, LIM); } trail.push([now, V.x, V.z]); while (trail.length > 2 && now - trail[0][0] > 90) trail.shift(); };
  const grab = (p) => { const c = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], two = p.length > 1 ? [p[1][0] - p[0][0], p[1][1] - p[0][1]] : null; return { k: p.length, c, d: two ? Math.hypot(...two) : 0, a: two ? Math.atan2(two[1], two[0]) : 0 }; };
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [[stamp(e), ...pos(e)]]); V.vx = V.vz = 0; fly = false; V.tx = V.x; V.tz = V.z; V.tzoom = V.zoom; prev = null; trail = []; tap = fingers.size === 1 ? { p: pos(e), t: performance.now() } : null;
    if (moving && sel && fingers.size === 1 && pick(...pos(e)) === sel) { const h = under(...pos(e)); drag = { x: sel.userData.x - h.x, z: sel.userData.z - h.z }; tap = null; } });
  canvas.addEventListener("pointermove", (e) => { const h = fingers.get(e.pointerId); if (!h) return; const q = pos(e); h.push([stamp(e), ...q]); if (h.length > 24) h.shift(); lastMove = performance.now();
    if (tap && Math.hypot(q[0] - tap.p[0], q[1] - tap.p[1]) > 8) tap = null;
    turning = !iso && mode === "free" && (e.buttons === 2 || (e.pointerType === "mouse" && e.shiftKey));
    if (drag) { const h = under(...q); if (h) { const o = sel.userData, q = L.half - 1 - o.size / 2; o.x = Math.round(clamp(h.x + drag.x, -q, q) * 5) / 5; o.z = Math.round(clamp(h.z + drag.z, -q, q) * 5) / 5; place(sel); relight(); rePuff(); opt.onEdit?.(); } } });
  const up = (e) => { if (!fingers.delete(e.pointerId)) return; if (drag) { drag = null; return; } if (tap && e.type === "pointerup" && performance.now() - tap.t < 500) { const g = pick(...tap.p); moving && g !== sel && setMove(false); select(g); } tap = null; prev = null; const a = trail[0], b = trail[trail.length - 1], n = performance.now(); // let go while moving: glide on at the speed of the last 0.09 s
    if (!fingers.size && !turning && b && b[0] - a[0] > 20 && n - lastMove < 60 && n - b[0] < 60) { V.vx = (b[1] - a[1]) / (b[0] - a[0]) * 1000; V.vz = (b[2] - a[2]) / (b[0] - a[0]) * 1000; } else V.vx = V.vz = 0; trail = []; };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); V.tzoom = clamp(V.tzoom * Math.exp(e.deltaY * .0012), .3, 1.8); }, { passive: false });
  const setMove = (on) => { moving = on; opt.onMove?.(on); };
  const select = (g) => { if (g && g === sel) return; if (sel) place(sel); sel = g; pop = g ? 1 : 0; if (g) { const o = g.userData, q = o.fixed ? -1.6 : 0; V.tx = clamp(o.x + q + .8, -LIM, LIM); V.tz = clamp(o.z + q + .8, -LIM, LIM); V.tzoom = Math.min(V.zoom, .62); fly = true; } setMove(false); opt.onSelect?.(g ? g.userData : null); };

  // ---- the loop ----
  const resize = () => { W = canvas.clientWidth || 1; HH = canvas.clientHeight || 1; gl.setPixelRatio(Math.min(devicePixelRatio || 1, api.sharp)); gl.setSize(W, HH, false); camP.aspect = W / HH; };
  const v3 = new THREE.Vector3(), stat = { fps: 0, first: 0, sum: 0, n: 0, slow: 0, born: performance.now(), drawn: 0 };
  // Heat (Harley, 30 Dec: "ran better when launched gradually got worse" - no leak, dev/town/city3d/check_leak.js): full speed only while something moves; standing still 30 (Gentle drift) or 20 (just smoke) pictures a second.
  // And when the phone still can't keep up while moving, the picture gets a little less sharp, a step at a time, instead of jerky.
  let awake = 0, lastFrame = 0; const busy = (now) => { if (fingers.size || fly || moving || pop > 0 || moodTo || Math.abs(V.vx) + Math.abs(V.vz) > .05 || Math.abs(V.tzoom - V.zoom) > .002 || (mode !== "free" && Math.abs(V.yaw) + Math.abs(V.tilt) > .05)) awake = now + 250; return now < awake; };
  const pace = (gap) => { if (gap > 120) return; stat.sum += gap; if (++stat.n < 60) return; const f = Math.round(1000 * stat.n / stat.sum); stat.fps = f; if (!stat.first) stat.first = f; stat.n = stat.sum = 0; stat.slow = f < 50 ? stat.slow + 1 : 0; if (stat.off || stat.slow < 2) return; stat.slow = 0; stat.steps = stat.steps || [f, api.sharp, 0];
    if (stat.steps[2] >= 2 && f < stat.steps[0] * 1.12) { stat.off = true; api.sharp = stat.steps[1]; resize(); return; } // less sharp didn't help (Low Power Mode holds every page at 30): back to sharp, and leave it
    if (api.sharp > 1.25) { stat.steps[2]++; stat.slow = -2; api.sharp = Math.max(1.25, Math.min(api.sharp, devicePixelRatio || 1) - .25); resize(); } };
  const frame = (now) => { requestAnimationFrame(frame); if (document.hidden || api.paused) { t0 = lastFrame = now; stat.n = stat.sum = 0; return; } const live = busy(now), gap = now - lastFrame; lastFrame = now; if (live) pace(gap); else { stat.n = stat.sum = 0; if (now - t0 < (mode === "gentle" && !iso ? 30 : 46)) return; } stat.drawn++; const dt = Math.min(.05, (now - t0) / 1000); t0 = now; time.value += still ? 0 : dt; const e = 1 - Math.exp(-dt * 7); gesture(now);
    if (!fingers.size) { if (fly) { V.x += (V.tx - V.x) * e; V.z += (V.tz - V.z) * e; if (Math.abs(V.tx - V.x) + Math.abs(V.tz - V.z) < .01) fly = false; } else if (Math.abs(V.vx) + Math.abs(V.vz) > .05) { V.x = clamp(V.x + V.vx * dt, -LIM, LIM); V.z = clamp(V.z + V.vz * dt, -LIM, LIM); const f = Math.exp(-dt * 5); V.vx *= f; V.vz *= f; } V.zoom += (V.tzoom - V.zoom) * e; if (mode !== "free") { V.yaw += (0 - V.yaw) * e; V.tilt += (0 - V.tilt) * e; } }
    if (sel && pop > 0) { pop = Math.max(0, pop - dt * 2.2); const k = 1 + Math.sin(pop * Math.PI * 3) * .05 * pop; sel.scale.set(sel.userData.s * (2 - k), sel.userData.s * k, sel.userData.s * (2 - k)); }
    if (moodTo) { let far = 0; for (const k in moodTo) { if (moodTo[k].isColor) mood[k].lerp(moodTo[k], 1 - Math.exp(-dt * 4)); else { mood[k] += (moodTo[k] - mood[k]) * (1 - Math.exp(-dt * 4)); far = Math.max(far, Math.abs(moodTo[k] - mood[k])); } } light(); if (far < .003) moodTo = null; }
    aim(); gl.info.reset(); gl.render(scene, cam);
    opt.onFrame?.(); };
  gl.info.autoReset = false;
  const api = { chimneys: () => puffs.filter((p, i) => i % NP === 0).map((p) => p.slice(0, 4).map((v) => Math.round(v * 1000) / 1000)), paused: false, shot: null, puff: puffMesh, cfg, L, own, V, sharp: 2, select, stat, info: () => ({ fps: stat.fps, first: stat.first, min: Math.round((performance.now() - stat.born) / 6000) / 10, tris: gl.info.render.triangles, calls: gl.info.render.calls, px: Math.round(gl.getPixelRatio() * 10) / 10 }),
    setSharp(v) { api.sharp = v; resize(); }, setIso(on) { iso = !!on; cam = iso ? camO : camP; aim(); }, get iso() { return iso; }, get cam() { return cam; }, setTime(n, now) { if (now || !mood) { mood = read(n); moodTo = null; light(); } else moodTo = read(n); }, setMode(m) { mode = m; if (m !== "free") V.yaw = ((V.yaw + 180) % 360 + 360) % 360 - 180; },
    setCfg(k, v) { cfg[k] = v; if (k === "sun") sunPos(); if (k === "buildings") { own.forEach(place); rePuff(); relight(); } if (mood) light(); }, setMove, get moving() { return moving; }, get selected() { return sel?.userData; },
    edit(o) { if (!sel) return; Object.assign(sel.userData, o); place(sel); rePuff(); relight(); opt.onEdit?.(); }, load(list) { for (const o of list || []) { const g = own.find((q) => q.userData.id === o.id); if (g && !g.userData.fixed) Object.assign(g.userData, { x: +o.x, z: +o.z, size: +o.size, turn: o.turn | 0 }); } own.forEach(place); rePuff(); relight(); }, reset() { api.load(L.buildings.map((b) => ({ ...b, turn: 0 }))); },
    home() { V.tx = V.tz = 1.2; V.tzoom = 1; V.vx = V.vz = 0; fly = true; }, screen(o, y = 0) { v3.set(o.x, y, o.z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * HH]; } };
  new ResizeObserver(resize).observe(canvas); resize(); sunPos(); api.setTime("day", true); requestAnimationFrame(frame); return api;
}
