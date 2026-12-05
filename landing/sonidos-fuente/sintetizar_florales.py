"""Melodic florist-only sounds for MACA (landing and app), synthesized from scratch:
no samples, no third-party licenses.

Replaces dry/harsh textures with warm floral kalimba/dewdrop tones, soft linen envelopes,
silk ribbon swooshes, botanical transition swells, and gentle review chimes.
Run:
    python sintetizar_florales.py <output folder>
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sintetizar import RATE, Filter, fade_out, normalize, write  # noqa: E402


def _bell_tone(t, freq, decay, attack=0.008, harmonic2=0.18, harmonic3=0.04):
    """Warm, soft botanical chime tone without metallic harshness."""
    if t < 0:
        return 0.0
    att = min(t / attack, 1.0)
    # Smooth half-sine attack curve to eliminate clicks
    att = math.sin(att * math.pi * 0.5)
    body = math.sin(2 * math.pi * freq * t) * math.exp(-t * decay)
    over2 = harmonic2 * math.sin(2 * math.pi * freq * 2.0 * t) * math.exp(-t * decay * 1.45)
    over3 = harmonic3 * math.sin(2 * math.pi * freq * 3.0 * t) * math.exp(-t * decay * 2.1)
    return att * (body + over2 + over3)


def petalo(seed, freq, low=1100, high=3200, total=0.25):
    """Melodic petal touch: soft kalimba/dewdrop note kissed with a velvety petal brush."""
    random.seed(seed)
    shape = Filter(low, high)
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        tone = _bell_tone(t, freq, decay=11.5, attack=0.008, harmonic2=0.18, harmonic3=0.04)
        rustle_env = min(t / 0.012, 1.0) * math.exp(-t * 28.0)
        rustle = shape(random.uniform(-1, 1)) * rustle_env
        out.append(tone * 0.82 + rustle * 0.22)
    return fade_out(normalize(out, -17), 24)


def roce(seed, freq, total=0.115):
    """Delicate silk-paper brush with a faint, warm muted pitch for filters and thumbnails."""
    random.seed(seed)
    shape = Filter(1500, 4200)
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        swish_env = math.sin(math.pi * min(t / total, 1.0)) ** 1.4
        swish = shape(random.uniform(-1, 1)) * swish_env
        whisper_tone = _bell_tone(t, freq, decay=24.0, attack=0.007, harmonic2=0.10, harmonic3=0.0)
        out.append(swish * 0.42 + whisper_tone * 0.58)
    return fade_out(normalize(out, -19), 14)


def sobre(seed, f1, f2, total=0.44):
    """Linen envelope & wrapping paper opening with a warm two-note floral sigh."""
    random.seed(seed)
    shape = Filter(1200, 5600)
    crinkles = sorted(random.uniform(0.0, total * 0.65) for _ in range(28))
    out = []
    idx = 0
    for n in range(int(RATE * total)):
        t = n / RATE
        swell = math.sin(math.pi * min(t / total, 1.0)) ** 1.5
        amp = 0.16 * swell
        while idx < len(crinkles) and crinkles[idx] < t - 0.022:
            idx += 1
        for start in crinkles[idx:idx + 4]:
            local = t - start
            if 0.0 <= local < 0.022:
                amp += math.exp(-local * 260.0) * random.uniform(0.28, 0.75)
        paper = shape(random.uniform(-1, 1)) * amp
        note1 = _bell_tone(t, f1, decay=8.5, attack=0.012, harmonic2=0.16, harmonic3=0.03)
        note2 = _bell_tone(t - 0.055, f2, decay=7.5, attack=0.012, harmonic2=0.16, harmonic3=0.03)
        out.append(paper * 0.34 + (note1 * 0.62 + note2 * 0.72) * 0.55)
    return fade_out(normalize(out, -15), 34)


def transicion(seed, freqs, total=0.48, spacing=0.068):
    """Lush botanical silk-breeze swell with a 3-note rising harp arpeggio between landings."""
    random.seed(seed)
    shape = Filter(700, 3800)
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        breeze = shape(random.uniform(-1, 1)) * (math.sin(math.pi * t / total) ** 1.7)
        arp = 0.0
        for i, f in enumerate(freqs):
            arp += _bell_tone(t - i * spacing, f, decay=7.0, attack=0.014, harmonic2=0.20, harmonic3=0.05) * (0.78 + 0.1 * i)
        out.append(breeze * 0.25 + arp * 0.52)
    return fade_out(normalize(out, -15), 42)


def resena(seed, f1, f2, total=0.34):
    """Gentle warm music-box petal chime for favorite hearts and review filters."""
    random.seed(seed)
    shape = Filter(1300, 3800)
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        tap = shape(random.uniform(-1, 1)) * min(t / 0.006, 1.0) * math.exp(-t * 45.0)
        n1 = _bell_tone(t, f1, decay=10.0, attack=0.006, harmonic2=0.22, harmonic3=0.06)
        n2 = _bell_tone(t - 0.072, f2, decay=8.5, attack=0.008, harmonic2=0.20, harmonic3=0.05)
        out.append(tap * 0.14 + (n1 * 0.72 + n2 * 0.85) * 0.62)
    return fade_out(normalize(out, -16), 28)


def liston():
    """Satin ribbon glide rising with a warm golden Fmaj9 shimmer for WhatsApp CTAs."""
    random.seed(41)
    total = 0.54
    out = []
    shapes = [Filter(650 + 140 * k, 2200 + 420 * k) for k in range(10)]
    shimmer_freqs = (698.46, 880.00, 1046.50, 1567.98)
    for n in range(int(RATE * total)):
        t = n / RATE
        stage = min(int(t / total * len(shapes)), len(shapes) - 1)
        env = math.sin(math.pi * t / total) ** 1.3
        x = random.uniform(-1, 1)
        values = [shape(x) for shape in shapes]
        ribbon = values[stage] * env
        chord = sum(
            _bell_tone(t - idx * 0.052, freq, decay=6.5, attack=0.015, harmonic2=0.16, harmonic3=0.04)
            for idx, freq in enumerate(shimmer_freqs)
        )
        out.append(ribbon * 0.48 + chord * 0.36)
    return fade_out(normalize(out, -15), 42)


def gota():
    """Crystal dewdrop plip sweetened with a warm harmonic echo for enabling Sound."""
    total = 0.34
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        value = 0.0
        for start, amp, f0, f1 in ((0.0, 1.0, 680, 1480), (0.125, 0.42, 920, 1860)):
            local = t - start
            if local >= 0:
                phase = 2 * math.pi * (f0 * local + (f1 - f0) * (local + (math.exp(-local * 56) - 1) / 56))
                drop = amp * (math.sin(phase) + 0.16 * math.sin(phase * 2.0)) * math.exp(-local * 24) * min(local / 0.004, 1.0)
                value += drop
        value += _bell_tone(t - 0.02, 1046.50, decay=11.0, attack=0.01, harmonic2=0.12, harmonic3=0.0) * 0.28
        out.append(value)
    return fade_out(normalize(out, -16), 24)


def hojas():
    """Gentle foliage rustle with an airy harmonic breath for Zones & Visit sections."""
    random.seed(7)
    total = 0.46
    shape = Filter(800, 3600)
    bursts = sorted(random.uniform(0, total * 0.65) for _ in range(7))
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        amp = 0.0
        for start in bursts:
            if t >= start:
                local = t - start
                amp += (local / 0.012 if local < 0.012 else math.exp(-(local - 0.012) * 20)) * random.uniform(0.5, 0.95)
        leaf = shape(random.uniform(-1, 1)) * min(amp, 1.3)
        breath = _bell_tone(t, 698.46, decay=6.5, attack=0.025, harmonic2=0.14, harmonic3=0.0) * 0.22
        breath += _bell_tone(t - 0.08, 880.00, decay=6.0, attack=0.025, harmonic2=0.14, harmonic3=0.0) * 0.20
        out.append(leaf * 0.65 + breath)
    return fade_out(normalize(out, -17), 32)


def brisa():
    """Ruido filtrado con un barrido lento y un empalme continuo."""
    rng = random.Random(422)
    length = round(RATE * 3.4)
    overlap = round(RATE * 0.25)
    mellow, airy = Filter(115, 580), Filter(420, 1500)
    signal = []
    for n in range(length + overlap):
        noise = rng.uniform(-1, 1)
        sweep = 0.48 + 0.30 * math.sin(2 * math.pi * n / length)
        signal.append(mellow(noise) * (1 - sweep) + airy(noise) * sweep)
    for n in range(overlap):
        mix = 0.5 - 0.5 * math.cos(math.pi * n / overlap)
        signal[n] = signal[length + n] * (1 - mix) + signal[n] * mix
    return normalize(signal[:length], -10)


def pluma():
    """Tres trazos suaves de lápiz sobre papel."""
    rng = random.Random(531)
    shape = Filter(690, 3950)
    raw = []
    for n in range(round(RATE * 0.34)):
        t = n / RATE
        pressure = 0.0
        for start, duration, weight in ((0.0, 0.14, 1), (0.12, 0.13, 0.71), (0.22, 0.115, 0.43)):
            local = (t - start) / duration
            if 0 <= local <= 1:
                pressure += math.sin(math.pi * local) ** 1.7 * weight
        grain = 0.68 + 0.32 * math.sin(t * 2 * math.pi * 78)
        raw.append(shape(rng.uniform(-1, 1)) * pressure * grain)
    return fade_out(normalize(raw, -12), 28)


SOUNDS = {
    'petalo-1': lambda: petalo(101, 698.46, 1100, 3100),   # F5
    'petalo-2': lambda: petalo(102, 783.99, 1150, 3200),   # G5
    'petalo-3': lambda: petalo(103, 880.00, 1200, 3300),   # A5
    'petalo-4': lambda: petalo(104, 1046.50, 1250, 3400),  # C6
    'petalo-5': lambda: petalo(105, 1174.66, 1300, 3500),  # D6
    'petalo-6': lambda: petalo(106, 1318.51, 1350, 3600),  # E6
    'roce':     lambda: roce(201, 880.00),
    'roce-1':   lambda: roce(201, 880.00),
    'roce-2':   lambda: roce(202, 1046.50),
    'roce-3':   lambda: roce(203, 1174.66),
    'papel':    lambda: sobre(301, 698.46, 880.00),
    'sobre-1':  lambda: sobre(301, 698.46, 880.00),
    'sobre-2':  lambda: sobre(302, 783.99, 1046.50),
    'sobre-3':  lambda: sobre(303, 880.00, 1174.66),
    'transicion-1': lambda: transicion(401, (698.46, 880.00, 1046.50)),
    'transicion-2': lambda: transicion(402, (783.99, 1046.50, 1174.66)),
    'transicion-3': lambda: transicion(403, (880.00, 1046.50, 1318.51)),
    'resena-1': lambda: resena(501, 1046.50, 1318.51),
    'resena-2': lambda: resena(502, 1174.66, 1396.91),
    'resena-3': lambda: resena(503, 880.00, 1046.50),
    'liston':   liston,
    'gota':     gota,
    'hojas':    hojas,
}

SCROLL_SOUNDS = {"brisa": brisa, "pluma": pluma}
CURTAIN_VARIANTS = {
    "transicion-4": lambda: transicion(404, (698.46, 880.00, 1046.50), spacing=0.054),
    "transicion-5": lambda: transicion(405, (783.99, 1046.50, 1174.66), spacing=0.085),
}

if __name__ == '__main__':
    folder = sys.argv[1]
    os.makedirs(folder, exist_ok=True)
    sounds = SOUNDS
    if "--scroll" in sys.argv[2:]:
        sounds = SCROLL_SOUNDS
    elif "--cortina" in sys.argv[2:]:
        sounds = CURTAIN_VARIANTS
    for name, make in sounds.items():
        path = os.path.join(folder, f'{name}.wav')
        write(path, make())
        print('listo', name, os.path.getsize(path))
