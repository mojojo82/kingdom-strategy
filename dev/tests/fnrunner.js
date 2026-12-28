// Runs the REAL functions/index.js in node against the shared test store (stands in for Firebase's servers in headless tests).
const Module = require("module"), path = require("path");
module.exports = function makeRunner(store) {
  class HttpsError extends Error { constructor(code, message, details) { super(message); this.code = code; this.details = details; } }
  const clone = (v) => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  function docRef(p) { return { path: p, id: p.split("/").pop() }; }
  const SS = module.exports.stats = module.exports.stats || { reads: 0, writes: 0 }; /* v1625: server-side reads / writes for the cost calculator */
  function snap(p) { SS.reads++; const d = store[p]; return { exists: d != null, data: () => clone(d) }; }
  const db = {
    doc: docRef,
    getAll: async (...refs) => refs.filter((r) => r && r.path).map((r) => snap(r.path)), /* v920. v1974: a trailing { fieldMask } option is ignored here */
    collection: (c) => ({ get: async () => ({ docs: Object.keys(store).filter((k) => k.indexOf(c + "/") === 0 && k.slice(c.length + 1).indexOf("/") < 0).map((k) => ({ id: k.split("/").pop(), data: () => clone(store[k]) })) }), /* v943 */ orderBy: (f, dir) => ({ limit: (n) => ({ get: async () => ({ docs: Object.keys(store).filter((k) => k.indexOf(c + "/") === 0 && k.slice(c.length + 1).indexOf("/") < 0).map((k) => ({ id: k.split("/").pop(), data: () => clone(store[k]) })).sort((x, y) => ((y.data() || {})[f] || 0) - ((x.data() || {})[f] || 0)).slice(0, n) }) }) }), where: (f, op, v) => ({ get: async () => ({ docs: Object.keys(store).filter((k) => k.indexOf(c + "/") === 0 && k.slice(c.length + 1).indexOf("/") < 0).map((k) => ({ id: k.split("/").pop(), data: () => clone(store[k]) })).filter((d) => { const x = (d.data() || {})[f]; return op === ">=" ? x >= v : op === "==" ? x === v : true; }) }) }), doc: (id) => { const p = c + "/" + (id || ("auto" + Math.random().toString(36).slice(2, 10))); return Object.assign(docRef(p), { set: async (d) => { store[p] = clone(d); } }); }, add: async (d) => { store[c + "/auto" + Math.random().toString(36).slice(2, 10)] = clone(d); } }),
    batch: () => { const w = []; return { set: (r, d, o) => w.push([r, d, o]), delete: (r) => w.push([r, null]), commit: async () => { SS.writes += w.length; for (const [r, d, o] of w) { if (d === null) delete store[r.path]; else store[r.path] = o && o.merge ? Object.assign({}, store[r.path] || {}, clone(d)) : clone(d); } } }; }, /* save import */
    runTransaction: async (fn) => { for (let attempt = 0; ; attempt++) { /* v2118: like Firestore, a transaction runs again when something it read changed before it could write */
      const writes = [], seen = {};
      const tx = { get: async (r) => { if (!(r.path in seen)) seen[r.path] = JSON.stringify(store[r.path]); return snap(r.path); }, set: (r, d, o) => writes.push(["set", r, d, o]), update: (r, d) => writes.push(["update", r, d]), delete: (r) => writes.push(["delete", r]) };
      const out = await fn(tx);
      if (attempt < 8 && Object.keys(seen).some((p) => JSON.stringify(store[p]) !== seen[p])) continue;
      SS.writes += writes.length;
      for (const [op, r, d, o] of writes) {
        if (op === "set") store[r.path] = o && o.merge ? Object.assign({}, store[r.path] || {}, clone(d)) : clone(d);
        else if (op === "update") { if (!store[r.path]) throw new HttpsError("not-found", "no doc"); store[r.path] = Object.assign({}, store[r.path], clone(d)); }
        else delete store[r.path];
      }
      return out; }
    }
  };
  /* v1594: collection(c).doc(id) and collection(c).where(f, ">", v).count().get() (Arena leaderboards) */
  const origCol = db.collection; db.collection = (c) => Object.assign(origCol(c), { doc: (id) => db.doc(c + "/" + (id || ("auto" + Math.random().toString(36).slice(2, 10)))),
    where: (f, op, v) => ({ get: async () => ({ docs: Object.keys(store).filter((k) => k.indexOf(c + "/") === 0 && k.slice(c.length + 1).indexOf("/") < 0).filter((k) => { const x = (store[k] || {})[f]; return op === ">" ? x > v : op === "==" ? x === v : false; }).map((k) => ({ id: k.split("/").pop(), data: () => clone(store[k]) })) }), /* v1967 */ count: () => ({ get: async () => { const n = Object.keys(store).filter((k) => k.indexOf(c + "/") === 0 && k.slice(c.length + 1).indexOf("/") < 0).filter((k) => { const x = (store[k] || {})[f]; return op === ">" ? x > v : op === "==" ? x === v : false; }).length; return { data: () => ({ count: n }) }; } }) }) });
  /* v2100: collection(c).where(..).orderBy(..).limit(n).get() with < <= > >= == (the Arena season) */
  const col0 = db.collection; db.collection = (c) => { const o = col0(c); const mk = (fs, ob, lim) => { const run = () => { let r = Object.keys(store).filter((k) => k.indexOf(c + "/") === 0 && k.slice(c.length + 1).indexOf("/") < 0).filter((k) => fs.every(([f, op, v]) => { const x = (store[k] || {})[f]; return op === "==" ? x === v : x != null && (op === ">" ? x > v : op === ">=" ? x >= v : op === "<" ? x < v : op === "<=" ? x <= v : false); }));
      if (ob) { const g = ob[1] === "desc" ? -1 : 1; r = r.filter((k) => (store[k] || {})[ob[0]] != null).sort((a, b) => g * ((store[a][ob[0]] || 0) - (store[b][ob[0]] || 0)) || (a < b ? -1 : 1)); } if (lim) r = r.slice(0, lim); SS.reads += Math.max(1, r.length); return r; };
      return { where: (f, op, v) => mk(fs.concat([[f, op, v]]), ob, lim), orderBy: (f, d) => mk(fs, [f, d || "asc"], lim), limit: (n) => mk(fs, ob, n), get: async () => ({ docs: run().map((k) => ({ id: k.split("/").pop(), data: () => clone(store[k]) })) }), count: () => ({ get: async () => { const n = run().length; return { data: () => ({ count: n }) }; } }) }; };
    return Object.assign(o, { where: (f, op, v) => mk([[f, op, v]], null, 0), orderBy: (f, d) => mk([], [f, d || "asc"], 0) }); };
  // give docRef a .set for adminSetWallet
  const origDoc = db.doc; db.doc = (p) => Object.assign(origDoc(p), { get: async () => snap(p), delete: async () => { delete store[p]; }, set: async (d, o) => { store[p] = o && o.merge ? Object.assign({}, store[p] || {}, clone(d)) : clone(d); } });
  const fakes = {
    "firebase-functions/v2/https": { onCall: (a, b) => (typeof a === "function" ? a : b), HttpsError }, /* v1966: onCall(opts, handler) too */
    "firebase-functions/v2": { setGlobalOptions: () => {} },
    "firebase-functions/v2/firestore": { onDocumentWritten: (pattern, h) => h, onDocumentCreated: (pattern, h) => h }, /* v2088: + onDocumentCreated (mail cap trigger) */ /* v920: save triggers are plain handlers here (see call.trigger) */
    "firebase-admin/app": { initializeApp: () => {} },
    "firebase-admin/firestore": { getFirestore: () => db }
  };
  process.env.FUNCTIONS_EMULATOR = "true"; /* v920: like the emulator, so the save triggers are defined */
  const orig = Module._load;
  Module._load = function (req, parent, isMain) { return fakes[req] || orig.apply(this, arguments); };
  const repoFile = path.join(__dirname, "../../functions/index.js"); /* repo layout; the original session had tests/ next to kingdom-strategy/ */
  const file = require("fs").existsSync(repoFile) ? repoFile : path.join(__dirname, "../kingdom-strategy/functions/index.js");
  delete require.cache[require.resolve(file)];
  const fns = require(file);
  Module._load = orig;
  const call = async function call(name, dataJson, authJson) {
    try { const r = await fns[name]({ data: JSON.parse(dataJson), auth: JSON.parse(authJson) }); return JSON.stringify({ data: r }); }
    catch (e) { return JSON.stringify({ error: { code: e.code || "internal", message: e.message, details: e.details || (e.extra) } }); }
  };
  /* v920: run a save trigger: before/after = save objects (or null), tB/tA = their write times (ms) */
  call.trigger = async function (name, uid, before, after, tB, tA) {
    const mk = (d, t, p) => ({ exists: d != null, data: () => clone(d), updateTime: { toMillis: () => t }, ref: { set: async (x) => { store[p] = clone(x); } } });
    const p = "players/" + uid + "/save/main";
    return fns[name]({ params: { uid }, data: { before: mk(before, tB, p), after: mk(after, tA, p) } });
  };
  return call;
};
