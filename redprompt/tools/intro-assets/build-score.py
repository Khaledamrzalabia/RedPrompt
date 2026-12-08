"""Compose the intro's score and effects, and master the narration. All original, synthesized here.

Writes game/public/intro/{score,riser,whoosh,hit}.wav, and turns the dry narration in
./raw/vo-*.wav (from build-voice.ps1) into the trailer-voice clips the game plays.
Run:  powershell -File build-voice.ps1 ; python build-score.py
"""
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / "game/public/intro"
SR = 32000
BPM = 100
BEAT = 60 / BPM
BAR = BEAT * 4
BARS = 20  # 48 seconds, loops cleanly
rng = np.random.default_rng(1986)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def t(seconds):
    return np.arange(int(seconds * SR)) / SR


def filt(x, cutoff, kind="lowpass", order=2):
    return sosfilt(butter(order, cutoff, kind, fs=SR, output="sos"), x, axis=0)


def saw(freq, seconds, detune=0.0):
    x = t(seconds)
    return sum(2 * ((x * freq * (1 + d)) % 1) - 1 for d in (-detune, 0.0, detune)) / 3


def env(n, attack, release):
    e = np.ones(n)
    a, r = min(int(attack * SR), n), min(int(release * SR), n)
    e[:a] *= np.linspace(0, 1, a)
    e[n - r :] *= np.linspace(1, 0, r)
    return e


def add(mix, sound, at, gain=1.0, pan=0.0):
    """Mix a mono sound in at `at` seconds, wrapping past the end so the loop has no seam."""
    start = int(at * SR)
    idx = (start + np.arange(len(sound))) % len(mix)
    mix[idx, 0] += sound * gain * np.sqrt((1 - pan) / 2)
    mix[idx, 1] += sound * gain * np.sqrt((1 + pan) / 2)


def reverb(x, seconds=2.2, wet=0.25):
    tail = rng.standard_normal((int(seconds * SR), x.shape[1])) * np.exp(-t(seconds) * 5 / seconds)[:, None]
    tail = filt(tail, 4500)
    tail /= np.sqrt((tail**2).sum(axis=0))
    wetted = np.stack([fftconvolve(x[:, c], tail[:, c]) for c in range(x.shape[1])], axis=1)
    out = np.zeros_like(wetted)
    out[: len(x)] = x * (1 - wet)
    return out + wetted * wet


def kick(punch=1.0):
    x = t(0.45)
    freq = 45 + 90 * np.exp(-x * 30)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-x * 9) * punch


def snare():
    x = t(0.35)
    noise = filt(rng.standard_normal(len(x)), [900, 6000], "bandpass")
    return (noise * 0.8 + np.sin(2 * np.pi * 190 * x) * 0.4) * np.exp(-x * 14)


def hat(length=0.06):
    x = t(length)
    return filt(rng.standard_normal(len(x)), 7000, "highpass") * np.exp(-x * 60)


def blip(midi):
    x = t(0.07)
    return np.sign(np.sin(2 * np.pi * hz(midi) * x)) * np.exp(-x * 40)


def score():
    mix = np.zeros((int(BARS * BAR * SR), 2))
    # D minor, two bars each: Dm - Bb - Gm - A (the A keeps it unresolved, the mystery).
    chords = [(38, [50, 53, 57]), (34, [46, 50, 53]), (31, [43, 46, 50]), (33, [45, 49, 52])]
    for bar in range(BARS):
        at = bar * BAR
        root, notes = chords[(bar // 2) % 4]
        drive = 8 <= bar < 17
        # sub drone
        sub = np.sin(2 * np.pi * hz(root) * t(BAR)) * env(int(BAR * SR), 0.08, 0.15)
        add(mix, sub, at, 0.30)
        # wide analog pad, opening up as the piece builds
        cutoff = 600 + 120 * min(bar, 14)
        for i, n in enumerate(notes):
            pad = filt(saw(hz(n + 12), BAR + 0.4, 0.006), cutoff) * env(int((BAR + 0.4) * SR), 0.5, 0.6)
            add(mix, pad, at, 0.085, (-0.7, 0.0, 0.7)[i])
        # heartbeat while it is quiet, four on the floor once it drives
        if drive:
            for b in range(4):
                add(mix, kick(), at + b * BEAT, 0.55)
            for b in (1, 3):
                add(mix, snare(), at + b * BEAT, 0.28)
        else:
            add(mix, kick(0.8), at, 0.5)
            add(mix, kick(0.5), at + 0.28, 0.5)
        # ticking hats: the clock
        if bar >= 2:
            for s in range(8 if bar < 8 else 16):
                step = BAR / (8 if bar < 8 else 16)
                add(mix, hat(), at + s * step, 0.07 if s % 2 else 0.12, 0.5 if s % 2 else -0.5)
        # the 80s sequencer arpeggio
        if bar >= 4:
            pattern = [0, 1, 2, 3, 2, 1, 2, 3]
            tones = notes + [notes[0] + 12]
            for s in range(16):
                n = tones[pattern[s % 8]] + 12
                length = BAR / 16
                note = filt(saw(hz(n), length * 1.6, 0.003), 2600 if drive else 1500) * np.exp(-t(length * 1.6) * 16)
                add(mix, note, at + s * length, 0.20, np.sin(s / 16 * 2 * np.pi) * 0.6)
        # data chatter: little terminal blips
        if bar % 2 == 1:
            for _ in range(7):
                add(mix, blip(int(rng.integers(86, 100))), at + rng.random() * BAR, 0.035, rng.random() * 1.6 - 0.8)
    # lead motif over the driving section
    motif = [(0, 74, 1.5), (1.5, 77, 0.5), (2, 76, 2), (4, 74, 1.5), (5.5, 70, 0.5), (6, 69, 2)]
    for phrase_bar in (10, 14):
        for beat, n, length in motif:
            dur = length * BEAT
            x = t(dur)
            vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * x)
            lead = filt(2 * ((np.cumsum(hz(n) * vib) / SR) % 1) - 1, 2200) * env(len(x), 0.04, 0.18)
            add(mix, lead, phrase_bar * BAR + beat * BEAT, 0.16)
    wet = reverb(mix, 2.4, 0.22)
    loop = wet[: len(mix)].copy()
    loop[: len(wet) - len(mix)] += wet[len(mix) :]  # fold the tail back to the start
    return loop


def riser():
    x = t(2.2)
    sweep = np.cumsum(120 * 2 ** (x / 2.2 * 4)) / SR
    tone = np.sin(2 * np.pi * sweep) * 0.35
    noise = rng.standard_normal(len(x))
    low, high = filt(noise, 900), filt(noise, 3000, "highpass")
    mixed = tone + (low * (1 - x / 2.2) + high * (x / 2.2)) * 0.45
    mono = mixed * (x / 2.2) ** 2 * env(len(x), 0.01, 0.04)
    return reverb(np.stack([mono, mono], axis=1), 1.2, 0.2)


def whoosh():
    x = t(0.6)
    noise = filt(rng.standard_normal(len(x)), [300, 4000], "bandpass")
    mono = noise * np.sin(np.pi * x / 0.6) ** 3
    pan = x / 0.6
    return np.stack([mono * (1 - pan), mono * pan], axis=1)


def hit():
    x = t(3.0)
    boom = np.sin(2 * np.pi * np.cumsum(32 + 70 * np.exp(-x * 8)) / SR) * np.exp(-x * 1.6)
    crack = filt(rng.standard_normal(len(x)), 2500) * np.exp(-x * 9) * 0.7
    brass = sum(saw(hz(n), 3.0, 0.008) for n in (38, 45, 50, 53))
    brass = filt(brass, 1400) * np.exp(-x * 1.4) * env(len(x), 0.01, 0.4) * 0.25
    mono = boom + crack + brass
    return reverb(np.stack([mono, mono], axis=1), 2.5, 0.35)


def master_voice(path):
    """Make a plain TTS line sound like a trailer narrator: warm, dense, in a big dark room."""
    x, rate = sf.read(path)
    if x.ndim > 1:
        x = x.mean(axis=1)
    x = np.interp(np.arange(int(len(x) * SR / rate)) * rate / SR, np.arange(len(x)), x)
    x = filt(x, 70, "highpass")
    x += filt(x, 220) * 0.7  # chest
    x += filt(x, 3000, "highpass") * 0.35  # presence
    level = np.sqrt(filt(x**2, 12).clip(1e-8))
    x *= np.minimum(1.0, (0.09 / level) ** 0.55)  # compression
    x = np.tanh(x / (np.abs(x).max() + 1e-9) * 1.8)
    x = np.concatenate([x, np.zeros(int(0.05 * SR))])
    return reverb(np.stack([x, x], axis=1), 1.3, 0.13)[: len(x) + int(0.7 * SR)]


def write(name, x, peak):
    x = x / (np.abs(x).max() + 1e-9) * peak
    sf.write(OUT / name, x.astype(np.float32), SR, subtype="PCM_16")
    print(f"{name:24s} {len(x) / SR:5.1f}s")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    write("score.wav", score(), 0.9)
    write("riser.wav", riser(), 0.7)
    write("whoosh.wav", whoosh(), 0.6)
    write("hit.wav", hit(), 0.95)
    for raw in sorted((HERE / "raw").glob("vo-*.wav")):
        write(raw.name, master_voice(raw), 0.97)


if __name__ == "__main__":
    main()
