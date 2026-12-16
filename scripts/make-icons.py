#!/usr/bin/env python3
"""Regenera public/icons/* a partir del logo azul de FreeChess (public/brand).

También optimiza el peso del logo principal (cuantización con alfa).
"""
from PIL import Image

LOGO = "public/brand/logo.png"

def load_logo() -> Image.Image:
    return Image.open(LOGO).convert("RGBA")

def on_tile(size: int, ratio: float, radius: float) -> Image.Image:
    """Logo sobre un azulejo azul con esquinas redondeadas."""
    logo = load_logo().resize((int(size * ratio), int(size * ratio)), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (7, 13, 28, 255))
    canvas.paste(logo, ((size - logo.width) // 2, (size - logo.height) // 2), logo)
    mask = Image.new("L", (size, size), 0)
    from PIL import ImageDraw
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    canvas.putalpha(mask)
    return canvas

# Iconos cuadrados (esquinas redondeadas, 20%).
on_tile(192, 0.72, 42).save("public/icons/icon-192.png", optimize=True)
on_tile(512, 0.72, 112).save("public/icons/icon-512.png", optimize=True)

# Maskable: logo al 62% dentro de zona segura.
logo = load_logo().resize((318, 318), Image.LANCZOS)
maskable = Image.new("RGBA", (512, 512), (7, 13, 28, 255))
maskable.paste(logo, ((512 - 318) // 2, (512 - 318) // 2), logo)
maskable.save("public/icons/icon-maskable-512.png", optimize=True)

# Favicon pequeño.
load_logo().resize((32, 32), Image.LANCZOS).save("public/icons/favicon-32.png", optimize=True)

# Optimiza el logo principal (496 KB -> cuantizado con alfa).
logo = load_logo()
quant = logo.quantize(colors=192, method=Image.FASTOCTREE).convert("RGBA")
quant.save("public/brand/logo.png", optimize=True)

print("icons regenerated")
