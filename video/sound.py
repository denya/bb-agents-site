# /// script
# dependencies = ["numpy"]
# ///
"""Synthesised sound for the film: soft pulse, key ticks, a note per agent. Usage: uv run sound.py out.wav"""
import sys, wave
import numpy as np

R, DUR = 48000, 27.0
mix = np.zeros((int(R * DUR), 2))
rng = np.random.default_rng(4)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def put(at, sig, gain, pan=0.0):
    i = int(at * R); sig = sig[: len(mix) - i]
    mix[i : i + len(sig), 0] += sig * gain * (1 - max(0, pan)); mix[i : i + len(sig), 1] += sig * gain * (1 + min(0, pan))

def t(d): return np.arange(int(R * d)) / R
def bell(m, d=1.4): x = t(d); return (np.sin(2 * np.pi * hz(m) * x) + 0.35 * np.sin(2 * np.pi * hz(m) * 2.001 * x) * np.exp(-x * 6)) * np.exp(-x * 4.2) * np.minimum(1, x * 300)
def tick(): x = t(0.03); return (rng.standard_normal(len(x)) * 0.5 + np.sin(2 * np.pi * rng.uniform(1500, 2100) * x)) * np.exp(-x * 220)
def click(): x = t(0.06); return np.sin(2 * np.pi * (900 - 6000 * x) * x) * np.exp(-x * 90)
def kick(): x = t(0.35); return np.sin(2 * np.pi * (46 * x + 5 * (1 - np.exp(-x * 28)))) * np.exp(-x * 11)
def swell(d): x = t(d); n = np.convolve(rng.standard_normal(len(x)), np.ones(60) / 60, "same"); return n * (x / d) ** 2 * np.minimum(1, (d - x) * 30)
def pad(notes, d):
    x = t(d); s = sum(np.sin(2 * np.pi * hz(m) * f * x + p) for m in notes for f, p in ((1, 0), (1.004, 1), (0.997, 2)))
    return s * np.minimum(1, x / 0.6) * np.minimum(1, (d - x) / 0.6)

CHORDS = [(3.3, 3.6, (45, 57, 60, 64)), (6.9, 4.0, (41, 53, 57, 60)), (10.9, 3.9, (48, 55, 60, 64)), (14.8, 4.6, (43, 55, 59, 62)), (19.4, 3.2, (45, 57, 60, 64)), (22.6, 4.4, (48, 55, 64, 67))]
for at, d, notes in CHORDS: put(at, pad(notes, d + 0.4), 0.016)
beat = 60 / 112
for k in range(int((22.5 - 3.3) / beat)): put(3.3 + k * beat, kick(), 0.30 if k % 2 == 0 else 0.16)
for i in range(26): put(0.45 + 2.2 * i / 26 + rng.uniform(-0.015, 0.015), tick(), 0.05, rng.uniform(-0.3, 0.3))
for i in range(5): put(19.78 + i * 0.09, tick(), 0.05)
for at in (3.2, 11.95, 14.35, 20.65): put(at, click(), 0.28)
for i, at in enumerate((4.05, 4.65, 5.25)): put(at, bell(69 + (0, 3, 7)[i]), 0.13, (-0.4, 0, 0.4)[i])
for i, at in enumerate((8.5, 9.35, 10.1)): put(at, bell(72 + (0, 4, 9)[i]), 0.13, (0, 0.4, -0.4)[i])
for m in (67, 71, 74, 79): put(14.78, bell(m, 2.4), 0.09)
for i, m in enumerate((72, 76, 79, 84)): put(23.0 + i * 0.09, bell(m, 3), 0.10, (i - 1.5) / 4)
for at in (6.8, 10.7, 22.5): put(at - 0.55, swell(0.6), 0.30)
mix[-R // 2 :] *= np.linspace(1, 0, R // 2)[:, None]
mix = np.tanh(mix * 1.6); mix *= 0.8 / np.abs(mix).max()
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((mix * 32767).astype("<i2").tobytes())
