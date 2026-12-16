#!/usr/bin/env python3
"""Genera texturas procedurales para los tableros y el fondo de la app.

Todo se crea matemáticamente (ruido sinusoidal + grain): sin material de
terceros, sin copyright, y tileable (las ondas usan ciclos enteros para que
el patrón se repita sin costuras).
"""
import math
import random
from PIL import Image, ImageFilter

OUT = "/home/z/my-project/public/textures"

random.seed(7)


def lerp(a, b, t):
    return a + (b - a) * t


def value_noise_1d(n, periods, seed):
    """Ruido 1D suave y tileable (suma de senos con frecuencia entera)."""
    random.seed(seed)
    waves = []
    for p in periods:
        amp = random.uniform(0.5, 1.0) / (p ** 0.5)
        phase = random.uniform(0, math.tau)
        waves.append((p, amp, phase))
    values = []
    for i in range(n):
        x = math.tau * i / n
        v = sum(amp * math.sin(p * x + phase) for p, amp, phase in waves)
        values.append(v)
    # normalizar a [0,1]
    mn, mx = min(values), max(values)
    return [(v - mn) / (mx - mn + 1e-9) for v in values]


def wood_tile(size=256):
    """Veta de madera en escala de grises neutra (modulador para overlay):
    128 = neutro; las vetas bajan hasta ~70 y suben hasta ~170."""
    noise = value_noise_1d(size, [1, 2, 3, 5, 8], seed=11)
    fine = value_noise_1d(size, [4, 9, 20, 44], seed=12)
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            warp = noise[(x + int(fine[y] * 8)) % size]
            grain = noise[(y * 7 + x) % size]
            t = 0.55 * warp + 0.30 * fine[y] + 0.15 * grain
            t = max(0.0, min(1.0, t))
            gray = 128 + (t - 0.5) * 170  # contraste fuerte
            gray = max(40, min(220, gray))
            px[x, y] = (int(gray),) * 3
    return img.filter(ImageFilter.GaussianBlur(0.3))


def marble_tile(size=256):
    """Vetas de mármol en gris neutra (modulador overlay), tileables."""
    n1 = value_noise_1d(size, [1, 3, 7, 11], seed=21)
    n2 = value_noise_1d(size, [2, 5, 9, 13], seed=22)
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            d = n1[(x * 5 + int(n2[y] * 40)) % size] * 0.6 + n2[(y * 3) % size] * 0.4
            t = 1.0 / (1.0 + math.exp(-22 * (d - 0.62)))  # vetas finas
            gray = 128 - t * 80 + (1 - t) * 26
            gray = max(40, min(220, gray))
            px[x, y] = (int(gray),) * 3
    return img.filter(ImageFilter.GaussianBlur(0.5))


def felt_tile(size=256, strength=34):
    """Fieltro: grano fino gris neutro (modulador overlay)."""
    img = Image.new("RGB", (size, size))
    px = img.load()
    rnd = random.Random(33)
    for y in range(size):
        for x in range(size):
            n = rnd.randint(-strength, strength)
            gray = max(60, min(200, 128 + n))
            px[x, y] = (gray, gray, gray)
    return img.filter(ImageFilter.GaussianBlur(0.5))


def grain_tile(size=256, base=(20, 21, 26), strength=14):
    """Grano oscuro sutil para el fondo de tarjetas de la app."""
    img = Image.new("RGB", (size, size))
    px = img.load()
    rnd = random.Random(44)
    for y in range(size):
        for x in range(size):
            n = rnd.randint(-strength, strength)
            px[x, y] = (
                max(0, min(255, base[0] + n)),
                max(0, min(255, base[1] + n)),
                max(0, min(255, base[2] + n)),
            )
    return img.filter(ImageFilter.GaussianBlur(0.4))


import os

os.makedirs(OUT, exist_ok=True)
wood_tile().save(f"{OUT}/wood.png", optimize=True)
marble_tile().save(f"{OUT}/marble.png", optimize=True)
felt_tile().save(f"{OUT}/felt.png", optimize=True)
grain_tile().save(f"{OUT}/grain.png", optimize=True)
print("texturas generadas:", os.listdir(OUT))
