#!/usr/bin/env python3
"""Genera los recursos de marca de FreeChess a partir del logo enviado.

- Recorta el logo y lo integrado en un cuadrado con esquinas redondeadas.
- Cambia el fondo verde a azul oscuro (nueva identidad de marca).
- Exporta iconos 512/192, variante maskable y favicon.
"""
import numpy as np
from PIL import Image, ImageDraw

SRC = "upload/Gemini_Generated_Image_2c130e580263c55a.png"

img = Image.open(SRC).convert("RGBA")
arr = np.array(img).astype(np.float32) / 255.0

# 1. Recorte: bounding box de píxeles claramente no negros.
g, r, b = arr[..., 1], arr[..., 0], arr[..., 2]
green_mask = (g > r * 1.1) & (g > b * 1.1) & (g > 0.25)
ys, xs = np.where(green_mask)
y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
pad = int((y1 - y0) * 0.045)
arr = arr[y0 + pad : y1 - pad, x0 + pad : x1 - pad]

# 2. Cambio de verde a azul oscuro (mantener blancos del caballo).
r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
mx = arr[..., :3].max(axis=2)
mn = arr[..., :3].min(axis=2)
sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
is_green = (g > r * 1.05) & (g > b * 1.05) & (sat > 0.12) & (mx > 0.08)

# Nuevo color navy según la luminosidad original del verde.
v = mx
navy_dark = np.array([0.075, 0.145, 0.310])  # #132547 aprox
navy_light = np.array([0.145, 0.265, 0.520])  # #25436D aprox
t = np.clip((v - 0.08) / 0.55, 0, 1)
target = navy_dark + (navy_light - navy_dark) * t[..., None]
for c in range(3):
    channel = arr[..., c]
    arr[..., c] = np.where(is_green, target[..., c], channel)

out = (np.clip(arr, 0, 1) * 255).astype(np.uint8)
logo = Image.fromarray(out, "RGBA")

# 3. Máscara de esquinas redondeadas sobre fondo transparente.
size = logo.size[0]
logo = logo.resize((size, size)) if logo.size[0] != logo.size[1] else logo
mask_img = Image.new("L", (size, size), 0)
d = ImageDraw.Draw(mask_img)
d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.24), fill=255)
logo.putalpha(mask_img)

logo.save("public/brand/logo.png")

for name, px in [("logo-192", 192)]:
    logo.resize((px, px), Image.LANCZOS).save(f"public/brand/{name}.png")

# Maskable: logo centrado con margen (zona segura 80%).
canvas = Image.new("RGBA", (512, 512), (10, 18, 38, 255))
inner = logo.resize((410, 410), Image.LANCZOS)
canvas.paste(inner, ((512 - 410) // 2, (512 - 410) // 2), inner)
canvas.save("public/brand/icon-maskable-512.png")

# Favicon.
favicon = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
small = logo.resize((32, 32), Image.LANCZOS)
favicon.paste(small, (0, 0), small)
favicon.save("public/brand/favicon-32.png")

print("brand assets ok", logo.size)
