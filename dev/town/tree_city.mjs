// The round tree -> dev/town/city3d/models/tree.glb: 1 high, feet at 0, trunk in the middle. OUT=models folder  IN=town_tree_meshy_round_1k.glb   (a 900-triangle version for outside the walls was tried 30 Dec: dark and broken up, not used)
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions"; import { dequantize, weld, quantize } from "@gltf-transform/functions";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(process.env.IN); await d.transform(dequantize());
const node = d.getRoot().listNodes().find((n) => n.getMesh()), M = node.getWorldMatrix(), a = node.getMesh().listPrimitives()[0].getAttribute("POSITION"), v = [], P = [], mn = [9, 9, 9], mx = [-9, -9, -9];
for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); const w = [0, 1, 2].map((k) => M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + M[12 + k]); P.push(w); w.forEach((q, k) => { mn[k] = Math.min(mn[k], q); mx[k] = Math.max(mx[k], q); }); }
const h = mx[1] - mn[1], feet = P.filter((w) => w[1] < mn[1] + h * .12), mid = (k) => feet.reduce((s, w) => s + w[k], 0) / feet.length, cx = mid(0), cz = mid(2); P.forEach((w, i) => a.setElement(i, [(w[0] - cx) / h, (w[1] - mn[1]) / h, (w[2] - cz) / h]));
for (const n of d.getRoot().listNodes()) n.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
await d.transform(weld(), quantize()); await io.write(process.env.OUT + "/tree.glb", d); console.log("tree.glb", ((mx[0] - mn[0]) / h).toFixed(2), "wide");
