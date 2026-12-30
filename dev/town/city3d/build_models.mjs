// The 2K game models (art/originals/town/3d/town_NAME_2k.glb) -> small ones for the 3D city page (models/NAME.glb):
// colour 1024 webp, normal + glow 512 webp, no roughness / metal map (the painted look needs none), packed numbers; the tower and the wall, which are drawn many times, get fewer triangles.
// Needs: npm i @gltf-transform/core@4.1.1 @gltf-transform/extensions@4.1.1 @gltf-transform/functions@4.1.1 meshoptimizer sharp   then: NODE_PATH=... node build_models.mjs [name ...]
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, weld, simplify, quantize, textureCompress } from "@gltf-transform/functions"; import { MeshoptSimplifier } from "meshoptimizer"; import sharp from "sharp"; import fs from "fs";
const SRC = process.env.SRC, OUT = process.env.OUT, io = new NodeIO().registerExtensions(ALL_EXTENSIONS), RATIO = { corner_tower: 0.4, wall: 0.45 };
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(SRC).filter((f) => /_2k\.glb$/.test(f)).map((f) => f.slice(5, -7));
for (const n of names) {
  const d = await io.read(`${SRC}/town_${n}_2k.glb`);
  for (const m of d.getRoot().listMaterials()) { m.setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(1); m.getBaseColorTexture()?.setName("c"); m.getNormalTexture()?.setName("n"); m.getEmissiveTexture()?.setName("e"); }
  for (const me of d.getRoot().listMeshes()) for (const p of me.listPrimitives()) { const t = p.getAttribute("TANGENT"); p.setAttribute("TANGENT", null); if (t) t.dispose(); }
  await d.transform(prune(), dedup(), weld());
  if (RATIO[n]) { await MeshoptSimplifier.ready; await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: RATIO[n], error: 0.004 })); }
  await d.transform(textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024], quality: 88, slots: /baseColor/ }), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512], quality: 82, slots: /normal|emissive/ }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 13 }), prune());
  await io.write(`${OUT}/${n}.glb`, d); const pr = d.getRoot().listMeshes()[0].listPrimitives()[0]; console.log(n, pr.getIndices().getCount() / 3, "triangles", (fs.statSync(`${OUT}/${n}.glb`).size / 1024 | 0) + " KB");
}
