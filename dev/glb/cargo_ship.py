"""Placeholder trade (merchant) cargo ship, built in code - no Meshy / Atlas (Harley, 2 Dec 2026: "model a cheap cargo ships as a placeholder").
Low-poly, flat-coloured faces (the game's flat march-model format: c, h, p, i, fc), like High Seas Hero's trade ships (dev/plans/refs/trade_ships/):
grey hull with a dark red bottom band, two rows of stacked containers coloured by ship rarity, a cream bridge with dark windows and a funnel at the back.
Model axes as in the game: bow at -x, y up, z across; length 2 (x -1..1).
  python3 dev/glb/cargo_ship.py OUTDIR [--ol]      -> OUTDIR/cargo_<rarity>.json for common / rare / epic / legendary (+ prints triangle counts)
--ol adds the soft-normal outline flag (like the Blackwatch model)."""
import sys, os, json, base64
import numpy as np

RARITY = {  # container colours
    "common": (92, 168, 74),
    "rare": (66, 128, 214),
    "epic": (156, 82, 206),
    "legendary": (238, 158, 42),
}
HULL, HULL_LO, DECK = (150, 146, 128), (118, 52, 44), (104, 106, 98)
CREAM, ROOF, WINDOW, FUNNEL, FUNNEL_TOP = (226, 220, 204), (196, 196, 190), (44, 58, 74), (78, 78, 80), (34, 34, 36)
BOAT, MAST, WINCH = (236, 112, 40), (60, 62, 66), (70, 74, 78)   # v1979 details: lifeboats, mast, bow winches

D = 0.20   # deck height above the keel
LEN = 0.66  # v1979 (Harley, 2 Dec 2026: the trade boats "should be redesigned to be smaller/shorter (not so long)"): the hull's length vs the first version (x -1..1); width and height stay
BAYS = 4    # container bays along the deck (was 5)


def shade(c, k): return tuple(max(0, min(255, round(v * k))) for v in c)


class Mesh:
    def __init__(self): self.tris, self.cols = [], []

    def tri(self, a, b, c, col, out):
        a, b, c = map(np.asarray, (a, b, c)); n = np.cross(b - a, c - a)
        if np.dot(n, out) < 0: b, c = c, b       # wind every face so its normal points outward
        self.tris.append((a, b, c)); self.cols.append(col)

    def quad(self, a, b, c, d, col, out): self.tri(a, b, c, col, out); self.tri(a, c, d, col, out)

    def box(self, x0, x1, y0, y1, z0, z1, top, side, end, front=None, bottom=False):
        P = lambda x, y, z: (x, y, z)
        self.quad(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), top, (0, 1, 0))
        self.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), side, (0, 0, 1))
        self.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), side, (0, 0, -1))
        self.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), front or end, (-1, 0, 0))   # -x = the bow side
        self.quad(P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), end, (1, 0, 0))
        if bottom: self.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), side, (0, -1, 0))


def outline(scale_z, bow_x, stern_x):
    """starboard (z > 0) edge of the hull from the stern to the bow tip, as (x, z)"""
    pts = [(0.98, 0.19), (0.80, 0.21), (-0.35, 0.21), (-0.55, 0.192), (-0.72, 0.152), (-0.86, 0.095), (-0.955, 0.04), (-1.0, 0.0)]
    out = []
    for x, z in pts:
        # stretch the bow / stern ends toward this level's own tip
        if x < -0.35: x = -0.35 + (x + 0.35) * (bow_x + 0.35) / (-1.0 + 0.35)
        if x > 0.80: x = 0.80 + (x - 0.80) * (stern_x - 0.80) / (0.98 - 0.80)
        out.append((x * LEN, z * scale_z))
    return out


def build(cont):
    m = Mesh()
    deck, wl, keel = outline(1.0, -1.0, 0.98), outline(0.93, -0.95, 0.96), outline(0.72, -0.84, 0.90)
    levels = [(deck, D, HULL), (wl, 0.075, HULL_LO), (keel, 0.0, None)]
    for (A, ya, col), (B, yb, _) in zip(levels[:-1], levels[1:]):
        for s in (1, -1):   # starboard, port
            for i in range(len(A) - 1):
                a0, a1, b0, b1 = A[i], A[i + 1], B[i], B[i + 1]
                pa0, pa1 = (a0[0], ya, a0[1] * s), (a1[0], ya, a1[1] * s)
                pb0, pb1 = (b0[0], yb, b0[1] * s), (b1[0], yb, b1[1] * s)
                mx, mz = (a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2 * s
                o = np.array([mx - (-0.2 if mx < -0.35 else mx), 0.0, mz])   # outward: away from the keel line (and forward at the bow)
                if col == HULL_LO: o[1] = -0.3
                if a1[1] == 0 and b1[1] == 0:
                    m.tri(pa0, pa1, pb0, col, o)        # the bow tip: one triangle per side
                    m.tri(pa1, pb1, pb0, col, o) if pb1 != pb0 else None
                else:
                    m.quad(pa0, pa1, pb1, pb0, col, o)
        # the flat stern (transom)
        sa, sb = A[0], B[0]
        m.quad((sa[0], ya, sa[1]), (sa[0], ya, -sa[1]), (sb[0], yb, -sb[1]), (sb[0], yb, sb[1]), shade(col, 0.85), (1, 0, 0))
    # deck: a fan from a middle point
    ring = deck + [(x, -z) for x, z in reversed(deck[:-1])]
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]
        if a == b: continue
        m.tri((0.0, D, 0.0), (a[0], D, a[1]), (b[0], D, b[1]), DECK, (0, 1, 0))
    # containers: BAYS bays x 2 rows, each stack 2 tiers (the top tier a hair smaller, so the stack reads as boxes on boxes)
    x0c, x1c = -0.60 * LEN, 0.56 * LEN - 0.02      # the container deck, between the bow and the bridge
    gap = 0.02; L = (x1c - x0c - gap * (BAYS - 1)) / BAYS; x = x0c
    for bay in range(BAYS):
        for row, (z0, z1) in enumerate(((0.008, 0.158), (-0.158, -0.008))):
            k = 1.0 + 0.07 * (((bay * 2 + row) * 37 % 5) - 2) / 2   # a little variety between stacks
            base = shade(cont, k)
            for tier, (y0, y1, inset) in enumerate(((D, D + 0.065, 0.0), (D + 0.065, D + 0.128, 0.006))):
                m.box(x + inset, x + L - inset, y0, y1, z0 + inset, z1 - inset, shade(base, 1.12), base, shade(base, 0.8))
            for r in range(1, 4):   # v1979: ribs across the top of each stack, so the boxes read as containers from above
                rx = x + L * r / 4
                m.box(rx - 0.006, rx + 0.006, D + 0.128, D + 0.134, z0 + 0.012, z1 - 0.012, shade(base, 0.78), shade(base, 0.7), shade(base, 0.7))
        x += L + gap
    # bridge at the back: block, wheelhouse (wider: bridge wings) with dark windows at the front, funnel
    fx0 = -0.80 * LEN        # v1979: a raised forecastle deck at the bow with two winches
    m.box(fx0, -0.64 * LEN, D, D + 0.03, -0.11, 0.11, shade(DECK, 1.15), shade(HULL, 0.9), shade(HULL, 0.85))
    for zz in (-0.06, 0.06): m.box(fx0 + 0.03, fx0 + 0.07, D + 0.03, D + 0.06, zz - 0.022, zz + 0.022, shade(WINCH, 1.2), WINCH, shade(WINCH, 0.8))
    sx = 0.98 * LEN - 0.90   # the bridge sits at the (new) stern, same size as before
    m.box(0.60 + sx, 0.90 + sx, D, D + 0.15, -0.17, 0.17, ROOF, CREAM, shade(CREAM, 0.9))
    m.box(0.62 + sx, 0.88 + sx, D + 0.095, D + 0.12, -0.173, 0.173, CREAM, WINDOW, WINDOW)          # a row of cabin windows down both sides
    m.box(0.61 + sx, 0.73 + sx, D + 0.15, D + 0.21, -0.205, 0.205, ROOF, WINDOW, shade(CREAM, 0.9), front=WINDOW)   # wheelhouse: windows all round
    m.box(0.603 + sx, 0.737 + sx, D + 0.21, D + 0.222, -0.212, 0.212, ROOF, shade(ROOF, 0.85), shade(ROOF, 0.8))  # its roof, a little wider
    m.box(0.79 + sx, 0.88 + sx, D + 0.15, D + 0.275, -0.05, 0.05, FUNNEL_TOP, FUNNEL, shade(FUNNEL, 0.85))
    for zz in (-1, 1):       # v1979: an orange lifeboat on each side of the bridge
        m.box(0.70 + sx, 0.86 + sx, D + 0.15, D + 0.19, zz * 0.13 - 0.03, zz * 0.13 + 0.03, shade(BOAT, 1.1), BOAT, shade(BOAT, 0.8))
    m.box(0.655 + sx, 0.675 + sx, D + 0.222, D + 0.33, -0.01, 0.01, MAST, MAST, MAST)                 # mast on the wheelhouse roof
    m.box(0.655 + sx, 0.675 + sx, D + 0.30, D + 0.312, -0.07, 0.07, MAST, MAST, MAST)                 # its radar bar
    return m


def encode(m, ol):
    P = np.array([p for t in m.tris for p in t], dtype=np.float64); T = np.arange(len(P)).reshape(-1, 3)
    U, inv = np.unique(np.round(P, 6), axis=0, return_inverse=True); inv = inv.reshape(-1)
    I = inv[T].astype(np.uint16)
    c = (U.max(0) + U.min(0)) / 2; h = (U.max(0) - U.min(0)) / 2
    q = np.round((U - c) / h * 32767).astype(np.int16)
    fc = np.array(m.cols, dtype=np.uint8)
    b = lambda a: base64.b64encode(a.tobytes()).decode()
    M = {"c": [round(float(v), 5) for v in c], "h": [round(float(v), 5) for v in h], "p": b(q), "i": b(I), "fc": b(fc)}
    if ol: M["ol"] = 1
    return M, len(U), len(T)


if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); ol = "--ol" in sys.argv
    for name, col in RARITY.items():
        M, nv, nt = encode(build(col), ol)
        s = json.dumps(M, separators=(",", ":")); open(os.path.join(out, "cargo_%s.json" % name), "w").write(s)
        print(name, nv, "verts", nt, "triangles", len(s), "bytes", M["c"], M["h"])
