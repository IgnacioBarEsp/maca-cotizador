"""Original UI sounds for MACA (landing and app), synthesized from scratch: no samples, no third-party licenses.

Each sound is short, soft and below -12 dBFS, so it accompanies a gesture without startling. Run:
    python sintetizar.py <output folder>
"""
import math
import os
import random
import struct
import sys
import wave

RATE = 44100


def envelope(n, attack, decay_rate, total):
    t = n / RATE
    if t < attack:
        return t / attack
    return math.exp(-(t - attack) * decay_rate) * (1 if t < total else 0)


class Filter:
    """One-pole band shaping: a low-pass followed by a high-pass, enough to color noise like paper or leaves."""

    def __init__(self, low_cut, high_cut):
        self.a_low = math.exp(-2 * math.pi * high_cut / RATE)
        self.a_high = math.exp(-2 * math.pi * low_cut / RATE)
        self.low = 0.0
        self.high_prev_in = 0.0
        self.high = 0.0

    def __call__(self, x):
        self.low = (1 - self.a_low) * x + self.a_low * self.low
        y = self.a_high * (self.high + self.low - self.high_prev_in)
        self.high_prev_in = self.low
        self.high = y
        return y


def normalize(samples, peak_db):
    peak = max(abs(s) for s in samples) or 1.0
    target = 10 ** (peak_db / 20)
    return [s / peak * target for s in samples]


def fade_out(samples, ms=12):
    n = int(RATE * ms / 1000)
    for i in range(n):
        samples[-1 - i] *= i / n
    return samples


def petalo(seed=3):
    """A petal brushing paper: a soft, airy swish with a tiny bright glint."""
    random.seed(seed)
    total = 0.16
    shape = Filter(1800, 5200)
    out = []
    for n in range(int(RATE * total)):
        env = envelope(n, 0.012, 26, total)
        noise = shape(random.uniform(-1, 1))
        glint = 0.18 * math.sin(2 * math.pi * 3520 * n / RATE) * math.exp(-n / RATE * 60)
        out.append((noise * 0.9 + glint) * env)
    return fade_out(normalize(out, -16))


def hojas(seed=7):
    """Leaves rustling: a few overlapping micro-swishes of filtered noise."""
    random.seed(seed)
    total = 0.42
    shape = Filter(900, 4200)
    bursts = sorted(random.uniform(0, total * 0.7) for _ in range(6))
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        amp = 0.0
        for start in bursts:
            if t >= start:
                local = t - start
                amp += (local / 0.01 if local < 0.01 else math.exp(-(local - 0.01) * 22)) * random.uniform(0.55, 1.0)
        out.append(shape(random.uniform(-1, 1)) * min(amp, 1.4))
    return fade_out(normalize(out, -18))


def campanita():
    """A small, warm bell for opening a bouquet: inharmonic partials with their own decays."""
    total = 1.1
    partials = [(1046.5, 1.0, 4.2), (2093.0, 0.42, 6.5), (2889.0, 0.25, 8.0), (5650.0, 0.1, 14.0)]
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        attack = min(t / 0.004, 1)
        value = sum(a * math.sin(2 * math.pi * f * t) * math.exp(-t * d) for f, a, d in partials)
        out.append(value * attack)
    return fade_out(normalize(out, -15), 40)


def tic():
    """A soft wooden tap for − and +, short enough for a quick series of taps."""
    random.seed(11)
    total = 0.045
    shape = Filter(600, 3000)
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        body = math.sin(2 * math.pi * 1180 * t) * math.exp(-t * 95)
        click = shape(random.uniform(-1, 1)) * math.exp(-t * 260)
        out.append(body * 0.8 + click * 0.5)
    return fade_out(normalize(out, -17), 6)


def enviado():
    """Two rising notes when a quote is sent: success, but calm."""
    total = 0.75
    notes = [(1318.5, 0.0), (1975.5, 0.11)]
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        value = 0.0
        for freq, start in notes:
            if t >= start:
                local = t - start
                attack = min(local / 0.005, 1)
                value += attack * math.exp(-local * 5.5) * (math.sin(2 * math.pi * freq * local) + 0.25 * math.sin(2 * math.pi * freq * 2 * local))
        out.append(value)
    return fade_out(normalize(out, -15), 40)


def aviso():
    """A gentle low two-tone for something that needs attention; never harsh."""
    total = 0.5
    notes = [(523.25, 0.0), (440.0, 0.14)]
    out = []
    for n in range(int(RATE * total)):
        t = n / RATE
        value = 0.0
        for freq, start in notes:
            if t >= start:
                local = t - start
                value += min(local / 0.01, 1) * math.exp(-local * 7) * math.sin(2 * math.pi * freq * local)
        out.append(value)
    return fade_out(normalize(out, -18), 30)


def write(path, samples):
    with wave.open(path, 'wb') as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(RATE)
        handle.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, s)) * 32767)) for s in samples))


SOUNDS = {
    'petalo': (petalo, 'Tocar un ramo o una tarjeta'),
    'hojas': (hojas, 'Filtrar o cambiar de sección'),
    'campanita': (campanita, 'Abrir el detalle de un ramo'),
    'tic': (tic, 'Botones − y + (app)'),
    'enviado': (enviado, 'Cotización enviada o pedido listo'),
    'aviso': (aviso, 'Algo necesita atención'),
}

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    out_dir = sys.argv[1]
    os.makedirs(out_dir, exist_ok=True)
    for name, (make, use) in SOUNDS.items():
        path = os.path.join(out_dir, f'{name}.wav')
        write(path, make())
        print(f'{name}.wav  {os.path.getsize(path) // 1024} KB  · {use}')
