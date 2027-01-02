"""Sounds made with code only (no recordings, no samples), so they are ours. python3 synth.py -> out/*.mp3 + index.html (listening page). 30 Dec 2026, Harley: "Make some examples for me"."""
import numpy as np, subprocess, os, base64, json
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; HERE = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(5); TAU = 2 * np.pi
T = lambda s: np.arange(int(s * SR)) / SR
def N(m): return 440 * 2 ** ((m - 69) / 12)
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output="sos"), x, axis=0)
def noise(s): return rng.standard_normal(int(s * SR))
def env(n, a, d, curve=5): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * curve / d)
def osc(f, kind="sin"):
    p = np.cumsum(np.broadcast_to(f, np.shape(f))) / SR
    if kind == "sin": return np.sin(TAU * p)
    if kind == "tri": return 2 * np.abs(2 * (p % 1) - 1) - 1
    return sum(np.sin(TAU * p * k) / k for k in range(1, 26) if np.max(f) * k < SR / 2.2) * .6   # saw without harsh aliasing
def sweep(a, b, s, k=4): t = T(s); return b + (a - b) * np.exp(-t * k / s)
def var_lp(x, fc):
    """low pass whose cutoff moves (fc = array)"""
    y = np.zeros_like(x); s1 = s2 = 0.; g = np.tan(np.pi * np.clip(fc, 30, 16000) / SR); k = 1.1
    for i in range(len(x)):
        gi = g[i]; a1 = 1 / (1 + gi * (gi + k)); v3 = x[i] - s2; v1 = a1 * s1 + gi * a1 * v3; v2 = s2 + gi * v1; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; y[i] = v2
    return y
def mix(total, *parts):
    """parts = (sound, start, volume, pan -1..1)"""
    o = np.zeros((int(total * SR), 2))
    for x, at, v, pan in parts:
        i = int(at * SR); n = min(len(x), len(o) - i)
        if n > 0: o[i:i + n] += (x[:n, None] if x.ndim == 1 else x[:n]) * v * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.41
    return o
def room(x, s=.9, wet=.22, bright=5500):
    n = int(s * SR); ir = rng.standard_normal((n, 2)) * np.exp(-np.arange(n) / SR * 6.5 / s)[:, None]; ir = filt(filt(ir, "low", bright), "high", 250); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0)); x = np.vstack([x, np.zeros((n // 2, 2))])
    return x + wet * np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)
def bell(m, s=1.2, br=1.0):
    """glockenspiel / celesta"""
    f = N(m); n = int(s * SR); t = np.arange(n) / SR; o = np.zeros(n)
    for r, a, d in ((1, 1, s), (2.001, .35 * br, s * .55), (3.0, .16 * br, s * .35), (5.4, .13 * br, s * .13), (8.9, .06 * br, s * .06)): o += a * np.sin(TAU * f * r * t + rng.random() * .3) * env(n, .0015, d, 5.5) if f * r < 17000 else 0
    return o
def pluck(m, s=.5, c=9): f = N(m); x = osc(np.full(int(s * SR), f), "saw") + .5 * osc(np.full(int(s * SR), f * 1.004), "saw"); n = len(x); return filt(x, "low", min(9000, f * c)) * env(n, .003, s)
def brass(m, s=.6):
    n = int(s * SR); t = np.arange(n) / SR; f = N(m) * (1 + .004 * np.sin(TAU * 5.2 * t) * np.minimum(1, t / .3)); x = sum(osc(f * d, "saw") for d in (.997, 1, 1.004)) / 3; e = np.minimum(1, t / .035) * np.minimum(1, (s - t) / .12)
    return var_lp(x, 300 + (N(m) * 6) * np.minimum(1, t / .07) * (.6 + .4 * np.exp(-t * 3))) * e
def thump(f0=120, f1=45, s=.35): x = osc(sweep(f0, f1, s, 9)); return np.tanh(1.6 * x * env(len(x), .001, s))
def coin(m=95, s=.5):   # inharmonic metal ring, two quick contacts
    f = N(m); n = int(s * SR); t = np.arange(n) / SR; o = np.zeros(n)
    for r, a, d in ((1, 1, 1), (1.503, .7, .8), (2.31, .5, .5), (2.94, .4, .35), (4.17, .3, .2)): o += a * np.sin(TAU * f * r * (1 + rng.uniform(-.004, .004)) * t) * env(n, .0006, s * d, 6)
    return o + .5 * filt(noise(s), "high", 6000) * env(n, .0003, .02)
S = {}
def add(id, name, group, x, note=""): S[id] = (name, group, x, note)
UI, RW, SF, FX = "Buttons and coins", "Rewards and level-ups", "Sci-fi", "World"
# ---- buttons and coins ----
n = int(.12 * SR); add("click_soft", "Soft click", UI, mix(.14, (osc(sweep(1500, 700, .12, 8)) * env(n, .0008, .035), 0, .8, 0), (filt(noise(.12), "band", [2500, 7000]) * env(n, .0003, .008), 0, .5, 0)), "every button")
add("click_wood", "Wooden tap", UI, room(mix(.2, (osc(np.full(int(.15 * SR), 520.)) * env(int(.15 * SR), .0008, .05), 0, .8, 0), (osc(np.full(int(.15 * SR), 1370.)) * env(int(.15 * SR), .0005, .025), 0, .4, 0), (filt(noise(.05), "band", [800, 4000]) * env(int(.05 * SR), .0002, .008), 0, .6, 0)), .25, .12), "parchment pages")
add("popup", "Window opens", UI, room(mix(.35, (osc(sweep(260, 720, .16, 3)) * np.sin(np.pi * np.clip(T(.16) / .16, 0, 1)) ** .7, 0, .5, 0), (filt(noise(.2), "band", [900, 5000]) * np.sin(np.pi * T(.2) / .2) ** 2, 0, .16, 0), (bell(88, .3), .11, .22, 0)), .4, .15), "popups")
add("coin", "One coin", UI, room(mix(.6, (coin(93, .14), 0, .5, 0), (coin(98, .5), .07, .7, 0)), .5, .12), "collecting gold")
ps = [(coin(rng.integers(90, 101), rng.uniform(.15, .45)), .035 * i + rng.uniform(0, .03), .35 * (1 - i / 34), rng.uniform(-.7, .7)) for i in range(24)]; add("coin_pile", "Pile of coins", UI, room(mix(1.4, *ps), .5, .14), "big resource reward")
# ---- rewards ----
add("reward_a", "Reward A: bright chime", RW, room(mix(1.5, *[(bell(m, 1.1), .075 * i, .5 + .05 * i, (-1) ** i * .3) for i, m in enumerate((79, 84, 88, 91, 96))], (bell(103, .8), .42, .16, .4)), 1.1, .3), "Rewards popup")
sp = [(bell(rng.choice([96, 98, 100, 103, 105, 108]), .35), .12 + .045 * i + rng.uniform(0, .02), .13, rng.uniform(-.8, .8)) for i in range(14)]
add("reward_b", "Reward B: sparkle and warm chord", RW, room(mix(1.7, *[(pluck(m, 1.1, 5), .0, .26, p) for m, p in ((60, -.3), (67, .3), (72, 0), (76, .2))], *[(bell(m, 1.2), .02, .3, 0) for m in (84, 91)], *sp), 1.2, .3), "Rewards popup")
add("reward_c", "Reward C: treasure chest", RW, room(mix(1.9, (thump(170, 60, .22), 0, .7, 0), (filt(noise(.18), "band", [300, 1800]) * env(int(.18 * SR), .001, .06), 0, .5, 0), *[(coin(rng.integers(91, 100), .35), .16 + .04 * i, .16, rng.uniform(-.6, .6)) for i in range(9)], *[(bell(m, 1.2), .2 + .06 * i, .42, 0) for i, m in enumerate((76, 81, 85, 88))]), 1.0, .28), "Rewards popup, chests")
add("reward_d", "Reward D: short and small", RW, room(mix(.8, (bell(88, .5), 0, .6, -.1), (bell(95, .7), .08, .7, .1)), .6, .2), "daily task claimed")
b = lambda ms, at, s, v=.24: [(brass(m, s), at, v, (i - 1) * .25) for i, m in enumerate(ms)]
add("level_a", "Level up A: fanfare", RW, room(mix(2.3, *b((60, 64, 67), 0, .16), *b((60, 64, 67), .18, .12), *b((62, 67, 71), .33, .2), *b((60, 67, 72, 76), .56, 1.2, .24), (thump(110, 50, .4), .56, .7, 0), (filt(noise(1.2), "high", 5000) * env(int(1.2 * SR), .002, .9), .56, .1, 0), *[(bell(m, 1), .6 + .05 * i, .2, 0) for i, m in enumerate((84, 88, 91, 96))]), 1.3, .28), "building or Overlord level")
rise = filt(noise(.6), "band", [1500, 9000]) * np.linspace(0, 1, int(.6 * SR)) ** 2.5
add("level_b", "Level up B: energy rise", RW, room(mix(2.2, (rise, 0, .22, 0), (var_lp(osc(np.linspace(130, 523, int(.6 * SR)), "saw"), np.linspace(400, 5000, int(.6 * SR))) * np.linspace(.1, 1, int(.6 * SR)), 0, .28, 0), (thump(150, 45, .5), .6, .9, 0), *[(pluck(m, 1.3, 6), .6, .3, p) for m, p in ((60, 0), (67, -.4), (72, .4), (79, 0))], *[(bell(m, 1.2), .6 + .06 * i, .28, 0) for i, m in enumerate((84, 91, 96))]), 1.4, .3), "hero ascends")
add("stamp", "Upgrade stamp", RW, room(mix(.9, (thump(190, 55, .28), 0, 1, 0), (filt(noise(.12), "band", [600, 5000]) * env(int(.12 * SR), .0005, .03), 0, .7, 0), (bell(74, .6, 1.8), .01, .3, 0), (bell(81, .7, 1.8), .02, .22, 0)), .6, .2), "research, gear upgrade")
# ---- sci-fi ----
def laser(a, b, s): x = osc(sweep(a, b, s, 6), "saw") + .6 * osc(sweep(a * 1.5, b * 1.5, s, 6)); return np.tanh(1.5 * x) * env(len(x), .001, s, 4)
add("laser", "Laser shot", SF, room(mix(.45, (laser(2600, 220, .28), 0, .5, 0), (filt(noise(.05), "high", 3000) * env(int(.05 * SR), .0003, .02), 0, .4, 0)), .4, .16), "Laser Beam")
add("laser_heavy", "Railgun", SF, room(mix(1.5, (osc(np.linspace(180, 1500, int(.38 * SR)) ** 1.0) * np.linspace(0, 1, int(.38 * SR)) ** 2, 0, .22, 0), (laser(3800, 60, .5), .4, .55, 0), (thump(130, 32, .7), .4, 1.1, 0), (filt(noise(.9), "low", 2600) * env(int(.9 * SR), .001, .5), .4, .55, 0)), .9, .24), "Railgun")
g = np.zeros(int(.6 * SR)); t0 = 0
while t0 < .5: i = int(t0 * SR); k = int(rng.uniform(.004, .03) * SR); g[i:i + k] = rng.uniform(.4, 1); t0 += rng.uniform(.008, .05)
z = np.tanh(3 * (osc(110 + 60 * np.repeat(rng.random(60), len(g) // 60 + 1)[:len(g)], "saw") + .8 * filt(noise(.6), "high", 1800))) * g * np.exp(-T(.6) * 3.5); add("zap", "Electric zap", SF, room(mix(.8, (filt(z, "high", 300), 0, .5, 0), (thump(200, 70, .15), 0, .5, 0)), .4, .18), "lightning skills")
w = noise(.55); tt = np.linspace(0, 1, len(w)); wh = var_lp(filt(w, "high", 200), 300 + 5200 * np.sin(np.pi * tt ** .8) ** 2) * np.sin(np.pi * tt ** .8) ** 1.6; pan = np.stack([np.cos(tt * np.pi / 2), np.sin(tt * np.pi / 2)], 1) * 1.41; add("whoosh", "Whoosh", SF, room(wh[:, None] * pan, .3, .1), "screen change, thrown weapon")
L = 3.0; t = T(L); hum = sum(a * np.sin(TAU * round(f * L) / L * t + p) for f, a, p in ((55, 1, 0), (110.4, .7, 1), (111.3, .6, 2), (165.3, .35, 0), (220.7, .8, 1), (330, .55, 2), (441.3, .3, 0), (660.3, .2, 0)   # the upper ones are what a phone speaker can play
    )) * (1 + .18 * np.sin(TAU * 2 / L * t) + .06 * np.sin(TAU * 8 / L * t)); add("hum", "Energy hum (loops)", SF, np.stack([hum, np.roll(hum, 90)], 1), "shield, generator")
al = [(np.tanh(1.4 * osc(np.where(T(.5) < .25, 740., 554.), "saw")) * np.minimum(1, np.minimum(T(.5), .5 - T(.5)) / .012), .5 * i, .4, 0) for i in range(4)]; add("alarm", "Alarm", SF, room(filt(mix(2.0, *al), "low", 3800), .7, .2), "your base is attacked")
sh = mix(1.5, (var_lp(osc(sweep(90, 420, .7, 3), "saw"), 200 + 3500 * np.sin(np.pi * np.linspace(0, 1, int(.7 * SR))) ** 2), 0, .4, 0), *[(bell(m, 1.1, .5), .22 + .02 * i, .24, (-1) ** i * .5) for i, m in enumerate((79, 86, 91))], (filt(noise(.9), "band", [3000, 9000]) * np.sin(np.pi * np.linspace(0, 1, int(.9 * SR))) ** 2, 0, .1, 0)); add("shield", "Shield goes up", SF, room(sh, 1, .3), "Hex Shield, Peace Shield")
# ---- world ----
bm = noise(1.9); add("boom", "Explosion", FX, room(mix(2.0, (thump(110, 28, 1.0), 0, 1.3, 0), (np.tanh(2.2 * var_lp(bm, 180 + 5200 * np.exp(-T(1.9) * 7))) * env(len(bm), .001, 1.3, 4.5), 0, .9, 0), (filt(noise(.05), "high", 1500) * env(int(.05 * SR), .0002, .015), 0, .8, 0)), 1.1, .22, 3500), "missiles, building falls")
rn = 5.0; r1 = filt(noise(rn + .5), "band", [900, 9000]) * .16; dr = np.zeros(len(r1))
for _ in range(620): i = rng.integers(0, len(dr) - 900); f = rng.uniform(1200, 4200); q = np.arange(700) / SR; dr[i:i + 700] += rng.uniform(.04, .3) * np.sin(TAU * f * q * (1 + q * 8)) * np.exp(-q * 420)
def loop(x, s): n = int(s * SR); k = len(x) - n; f = np.linspace(0, 1, k) ; y = x[:n].copy(); y[:k] = y[:k] * np.sqrt(f) + x[n:] * np.sqrt(1 - f); return y
r2 = loop(r1 + dr + filt(noise(rn + .5), "low", 300) * .12, rn); add("rain", "Rain (loops)", FX, np.stack([r2, np.roll(r2, 11025)], 1), "rainy battle scenes")
# v2221 (Harley: "clicking to different heroes should have a small sound"): a light swish and the hero lands on the stage. Keep new sounds at the end: they share one random generator.
add("hero_pick", "Pick a hero", UI, room(mix(.3, (filt(noise(.13), "band", [1200, 6500]) * np.sin(np.pi * T(.13) / .13) ** 2, 0, .2, 0), (thump(210, 95, .13), .055, .5, 0), (pluck(79, .2, 5), .06, .2, 0), (bell(91, .3), .065, .2, 0)), .35, .12), "another hero on the Heroes screen")
os.makedirs(HERE + "/out", exist_ok=True); rows = []
TARGET = {"hum": .10, "rain": .07}
# v2147: the game's Rewards popup (Harley: "Can you just make something similar" to the High Seas Hero cut it had): the same FEEL - a soft deep swell that peaks at 0.25 s, a quick bright run on top, glitter
# that rings out over 1.5 s - with our own notes and our own sounds; nothing of the recording is in it.
sw = np.sin(np.pi * np.clip(T(.95) / .5, 0, 1) ** .62) ** 1.3; low = np.tanh(1.5 * (osc(sweep(62, 98, .95, 5)) + .35 * osc(sweep(124, 196, .95, 5)))) * np.where(T(.95) < .5, sw, 0)
gl = [(coin(rng.integers(94, 104), rng.uniform(.2, .45)), .16 + .038 * i + rng.uniform(0, .02), .2 * (1 - i / 26), rng.uniform(-.7, .7)) for i in range(20)]
add("reward", "Reward: the new Rewards popup sound", RW, room(mix(1.7, (low, .0, .62, 0), *[(pluck(m, .5, 7), .05 + .055 * i, .3, 0) for i, m in enumerate((74, 78, 81, 86))], *[(bell(m, 1.0), .05 + .055 * i, .34 + .05 * i, (-1) ** i * .25) for i, m in enumerate((86, 90, 93, 98))], *gl, *[(bell(rng.choice([98, 102, 105, 110]), .5), .34 + .07 * i, .1 * (1 - i / 14), rng.uniform(-.8, .8)) for i in range(12)], (filt(noise(.5), "band", [2500, 9000]) * np.sin(np.pi * np.linspace(0, 1, int(.5 * SR))) ** 2, .02, .09, 0)), 1.0, .26), "Rewards popup")
add("up", "Level up, small", RW, room(mix(.5, (pluck(76, .22, 6), 0, .5, 0), (pluck(83, .35, 6), .075, .55, 0), (bell(95, .4), .08, .28, 0)), .45, .16), "hero level, skill, weapon level (tapped a lot)")

# v2150 (Harley, 30 Dec: "in arena there is no sound when the VS appears and when the defeat screen appears"): the slam of the V and the S (they meet 0.115 s after the tap), the burning beam that cuts them
# apart, and the defeat screen - three sinking low notes, made to be heard on a phone speaker (nothing important under 150 Hz)
z = noise(.16); zt = np.linspace(0, 1, len(z)); inn = filt(z, "band", [500, 5000]) * zt ** 2.2
clang = sum(a * np.sin(TAU * f * T(.9)) * env(int(.9 * SR), .0006, d, 5.5) for f, a, d in ((311, 1, .7), (467, .7, .55), (741, .6, .4), (1187, .5, .3), (1973, .35, .18), (3120, .25, .1)))
cr = noise(.5); crash = np.tanh(2 * var_lp(cr, 500 + 6500 * np.exp(-T(.5) * 11))) * env(len(cr), .001, .42, 5)
add("vs", "Arena: VS slam", SF, room(mix(1.3, (inn, 0, .5, -.8), (inn[::1], 0, .5, .8), (thump(230, 70, .4), .115, 1.0, 0), (crash, .115, .75, 0), (clang, .115, .34, 0), (brass(48, .55), .115, .3, -.3), (brass(55, .55), .115, .26, .3)), .9, .24), "the V and the S hit")
sl = noise(.34); st = np.linspace(0, 1, len(sl)); slash = filt(var_lp(sl, 9000 * np.exp(-st * 2.6) + 500), "high", 700) * np.minimum(1, st / .05) * np.exp(-st * 4.5)
add("vs_cut", "Arena: the beam cuts the VS", SF, room(mix(.8, (slash, 0, 1, 0), (osc(sweep(2600, 260, .3, 5), "saw") * env(int(.3 * SR), .001, .24), 0, .32, 0), (thump(190, 70, .22), .015, .55, 0), (filt(noise(.4), "band", [2500, 8000]) * env(int(.4 * SR), .02, .32), .03, .18, 0)), .6, .2), "just before the fight starts")
add("defeat", "Defeat screen", RW, room(mix(2.3, (thump(170, 62, .5), 0, .4, 0), *[(filt(brass(m + 12, d), "high", 300), at, v, p) for at, d, v, m, p in ((0, .42, .3, 62, -.2), (.4, .42, .3, 60, .2), (.8, 1.15, .36, 57, -.2), (.8, 1.15, .26, 53, .3))], *[(brass(m, d), at, v, p) for at, d, v, ms in ((0, .42, .42, (62, 57, 53)), (.4, .42, .42, (60, 55, 51)), (.8, 1.15, .5, (57, 53, 50, 45))) for m, p in zip(ms, (0, -.4, .4, 0))], (thump(150, 55, .7), .8, .45, 0), (bell(69, 1.2), .8, .1, 0)), 1.4, .28, 3500), "Arena, scouts: you lost")

# v2154 (Harley, 30 Dec: "generate sfx for the kaiju atomic breath and the water stomp"). Timed to the picture (kaijuAct starts both): breath = spines light up 0 - 0.95 s, beam 1.02 - 2.0, closes by 2.6;
# stomp = foot up 0 - 0.8, slam 0.88, the surge runs until 1.88, the geyser goes up there, spray falls until 3.1. Most of the weight sits at 150 - 3000 Hz so a phone speaker plays it.
def ramp(s, ks): t = T(s); return np.interp(t, [k[0] for k in ks], [k[1] for k in ks])
L1 = 2.7; t = T(L1)
ch = ramp(L1, [(0, 0), (.15, .12), (.95, 1), (1.02, 0), (L1, 0)]); cf = ramp(L1, [(0, 70), (.95, 330), (L1, 330)])
charge = var_lp(osc(cf, "saw") + .7 * osc(cf * 1.507, "saw") + .5 * filt(noise(L1), "band", [400, 3000]), ramp(L1, [(0, 300), (.95, 4200), (L1, 4200)])) * ch ** 1.6 * (1 + .35 * np.sin(TAU * np.cumsum(ramp(L1, [(0, 7), (.95, 26), (L1, 26)])) / SR))
ticks = [(filt(noise(.09), "band", [500 + 260 * i, 1800 + 620 * i]) * env(int(.09 * SR), .001, .05) + .7 * osc(sweep(300 + 95 * i, 170 + 60 * i, .09, 6)) * env(int(.09 * SR), .001, .07), .06 + .1 * i, .16 + .035 * i, .5 - .12 * i) for i in range(9)]   # spine after spine, tail to head
be = ramp(L1, [(0, 0), (1.0, 0), (1.03, 1), (1.9, .92), (2.08, .22), (2.6, 0), (L1, 0)]); wob = 1 + .012 * np.sin(TAU * 31 * t) + .006 * np.sin(TAU * 11.3 * t)
drop = ramp(L1, [(0, 1.5), (1.0, 1.5), (1.16, 1), (1.95, .94), (2.5, .45), (L1, .45)]); core = sum(osc(f * drop * wob, "saw") for f in (98, 98.9, 147.4, 196.6, 293)) / 3
roar = np.tanh(2.2 * var_lp(filt(noise(L1), "high", 160), ramp(L1, [(0, 900), (1.0, 900), (1.05, 6200), (1.9, 3600), (2.6, 350), (L1, 350)])) * (1 + .3 * np.sin(TAU * 47 * t)))
beam = np.tanh(1.5 * var_lp(core, ramp(L1, [(0, 400), (1.0, 400), (1.04, 5200), (1.9, 3000), (2.5, 260), (L1, 260)])) + .75 * roar) * be
sing = (osc(ramp(L1, [(0, 1900), (1.02, 1900), (1.2, 1240), (2.0, 1130), (L1, 700)]) * wob) + .5 * osc(ramp(L1, [(0, 2850), (1.02, 2850), (1.2, 1866), (2.0, 1700), (L1, 1000)]))) * be
add("kaiju_breath", "Kaiju: atomic breath", FX, room(mix(2.9, (charge, 0, .5, .25), *ticks, (thump(210, 48, .7), 1.01, .95, 0), (np.tanh(2 * filt(noise(.3), "band", [300, 6000])) * env(int(.3 * SR), .001, .2), 1.01, .5, 0), (beam, 0, .82, -.1), (sing, 0, .11, -.2)), 1.2, .2, 4200), "Boss Rush: the beam")
L2 = 3.3; t = T(L2)
def splash(s, top, d): x = noise(s); k = np.arange(len(x)) / SR; return np.tanh(1.8 * var_lp(filt(x, "high", 260), 700 + top * np.exp(-k * 4.5 / s))) * env(len(x), .012, d, 4.5)
def drops(n, a, b, v, lo=700, hi=2600):   # single drops: a short rising blip each
    o = []
    for _ in range(n): f = rng.uniform(lo, hi); q = T(.05); u = rng.random() ** 1.5; o.append((np.sin(TAU * f * q * (1 + q * 9)) * np.exp(-q * 85), a + (b - a) * u, v * rng.uniform(.3, 1) * (1 - .6 * u), rng.uniform(-.8, .8)))
    return o
lift = var_lp(filt(noise(.85), "high", 220), np.linspace(400, 2100, int(.85 * SR))) * np.sin(np.pi * np.linspace(0, 1, int(.85 * SR)) ** 1.5) ** 1.5
su = np.linspace(0, 1, int(1.1 * SR)); surge = np.tanh(1.5 * var_lp(filt(noise(1.1), "high", 180), 650 + 2600 * su ** 1.4)) * np.minimum(1, su / .08) * (.45 + .55 * su ** 1.3) * np.minimum(1, (1 - su) / .06) * (1 + .25 * np.sin(TAU * 9 * T(1.1)))
fall = filt(noise(1.3), "band", [1300, 7500]) * np.sin(np.pi * np.linspace(0, 1, int(1.3 * SR)) ** .55) ** 2
hit = np.tanh(2.4 * var_lp(noise(.8), 220 + 3400 * np.exp(-T(.8) * 13))) * env(int(.8 * SR), .001, .5, 5)
add("kaiju_stomp", "Kaiju: water stomp", FX, room(mix(L2, (lift, .03, .2, .4), *drops(9, .15, .8, .1), (thump(190, 40, 1.0), .88, 1.15, .3), (thump(330, 105, .32), .88, .5, .3), (hit, .88, .8, .3), (splash(1.0, 6500, .8), .9, .62, .3), (surge, .88, .52, 0), *drops(16, 1.0, 1.9, .13), (thump(230, 75, .5), 1.86, .7, -.4), (splash(1.3, 8000, 1.15), 1.87, .82, -.4), (fall, 1.95, .17, -.3), *drops(34, 2.0, 3.1, .16)), 1.1, .2, 4000), "Boss Rush: the stomp and its wave")

# Breath B (Harley, 30 Dec: "Give me an alternate breath sfx to choose from"): not a buzzing charge and a roar but a deep inhale, a beat of silence, then a clean heavy plasma beam with crackle and a falling power-down. Same timing.
L3 = 2.8; t = T(L3)
inh = var_lp(filt(noise(.93), "high", 130), np.linspace(350, 3800, int(.93 * SR)) ** 1.0) * np.linspace(0, 1, int(.93 * SR)) ** 2.4
grow = var_lp(osc(np.interp(T(.93), [0, .93], [58, 92]), "saw"), np.linspace(250, 1300, int(.93 * SR))) * (.45 + .55 * osc(np.interp(T(.93), [0, .93], [19, 34]))) * np.sin(np.pi * np.linspace(0, 1, int(.93 * SR)) ** 1.6)   # a throat growl under it
whine = osc(420 * (1900 / 420) ** (np.linspace(0, 1, int(.93 * SR)) ** 1.5)) * np.linspace(0, 1, int(.93 * SR)) ** 3
b2 = ramp(L3, [(0, 0), (1.0, 0), (1.015, 1), (1.92, .95), (2.05, .4), (2.6, 0), (L3, 0)]); fall3 = ramp(L3, [(0, 2.2), (1.01, 2.2), (1.12, 1), (1.92, 1), (2.6, .35), (L3, .35)]); lf = 1 + .02 * np.sin(TAU * 7.5 * t)
def fm(f, r, d): return np.sin(TAU * np.cumsum(f * fall3 * lf) / SR + d * np.sin(TAU * np.cumsum(f * r * fall3 * lf) / SR))
plas = fm(110, 1.0, 2.2) + .8 * fm(165, 1.0, 1.8) + .6 * fm(220.7, 2.0, 1.5) + .45 * fm(441, 1.003, 1.2) + .3 * fm(661, .5, 1.0)
plas *= 1 + .3 * np.sin(TAU * 23 * t); air = filt(noise(L3), "band", [1800, 7000]) * (1 + .5 * np.sin(TAU * 23 * t))
cz = np.zeros(int(L3 * SR)); q0 = 1.05
while q0 < 2.1: i = int(q0 * SR); k = int(rng.uniform(.002, .009) * SR); cz[i:i + k] += filt(rng.standard_normal(k + 200), "high", 1500)[200:] * np.linspace(1, 0, k) * rng.uniform(.3, 1); q0 += rng.uniform(.012, .06)
add("kaiju_breath_b", "Kaiju: atomic breath B", FX, room(mix(3.0, (inh, 0, .42, .2), (grow, 0, .5, .2), (whine, 0, .1, .1), (thump(260, 42, .9), 1.01, 1.25, 0), (osc(sweep(3400, 180, .35, 7), "saw") * env(int(.35 * SR), .001, .25), 1.0, .4, 0), (np.tanh(.75 * plas) * b2, 0, .72, -.1), (air * b2, 0, .13, -.1), (cz, 0, .3, -.3)), 1.5, .26, 3800), "Boss Rush: the beam, second choice")
for id, (name, group, x, note) in S.items():
    x = x - x.mean(0); lo = id in ("hum", "rain")
    if not lo: # trim the silent tail, short fade
        e = np.abs(x).max(1); last = np.nonzero(e > e.max() * .004)[0].max() + 1; x = x[:last]; k = min(len(x), int(.02 * SR)); x[-k:] *= np.linspace(1, 0, k)[:, None]
    pk = np.abs(x).max(); x = x / pk * .85
    if id == "alarm": x *= .5
    if lo: x *= TARGET[id] / np.sqrt((x ** 2).mean())
    wav = f"/tmp/{id}.f32"; x.astype(np.float32).tofile(wav); mp = f"{HERE}/out/{id}.mp3"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", wav, "-b:a", "128k", mp], check=True)
    f = np.abs(np.fft.rfft(x.mean(1))); fr = np.fft.rfftfreq(len(x), 1 / SR); rows.append(dict(id=id, name=name, group=group, note=note, loop=lo, s=round(len(x) / SR, 2), src="data:audio/mpeg;base64," + base64.b64encode(open(mp, "rb").read()).decode()))
    print(f"{id:12s} {len(x)/SR:5.2f}s peak {np.abs(x).max():.2f} rms {np.sqrt((x**2).mean()):.3f} centre {int((f*fr).sum()/f.sum())} Hz  {os.path.getsize(mp)//1024} KB")
html = open(HERE + "/page.html", encoding="utf8").read().replace("/*DATA*/[]", json.dumps(rows, separators=(",", ":"))); open(HERE + "/index.html", "w", encoding="utf8").write(html)
