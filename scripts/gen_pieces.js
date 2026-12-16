#!/usr/bin/env node
/* Genera sets de piezas rasterizados (PNG, sin depender de SVG en runtime)
 * a partir del set clásico cburnett (GPL), recoloreándolo por variantes.
 * Todo se deriva de material ya incluido: sin assets de terceros nuevos. */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const SRC = "/home/z/my-project/public/pieces";
const OUT = "/home/z/my-project/public/pieces-sets";
const PIECES = ["p", "n", "b", "r", "q", "k"];

/** Colores de relleno por variante: [blancas, negras] más un tinte global. */
const VARIANTS = {
  ivory: {
    // Marfil cálido para blancas y madera oscura para negras.
    whiteFill: "#f4e7c8",
    blackFill: "#3a2d1f",
    strokeW: "#4a3a24",
    strokeB: "#1f1710",
  },
  carbon: {
    // Contraste alto: blancas puras brillantes, negras casi negras.
    whiteFill: "#ffffff",
    blackFill: "#111318",
    strokeW: "#000000",
    strokeB: "#8b93a5",
  },
  neon: {
    // Azul de marca para las blancas, gris azulado para las negras.
    whiteFill: "#eaf2ff",
    blackFill: "#0e1830",
    strokeW: "#20418f",
    strokeB: "#5f9bff",
  },
};

function readSvg(code) {
  return fs.readFileSync(path.join(SRC, `${code}.svg`), "utf8");
}

function recolor(svg, { whiteFill, blackFill, strokeW, strokeB }) {
  const isWhite = svg.includes('fill="#fff"');
  const fill = isWhite ? whiteFill : blackFill;
  const stroke = isWhite ? strokeW : strokeB;
  let out = svg.replace(/fill="#fff"/g, `fill="${whiteFill}"`);
  out = out.replace(/fill="#000"/g, `fill="${blackFill}"`);
  out = out.replace(/stroke="#000"/g, `stroke="${stroke}"`);
  out = out.replace(/stroke="#fff"/g, `stroke="${isWhite ? whiteFill : strokeB}"`);
  return { out, fill, stroke, isWhite };
}

async function main() {
  for (const [variant, colors] of Object.entries(VARIANTS)) {
    const dir = path.join(OUT, variant);
    fs.mkdirSync(dir, { recursive: true });
    for (const color of ["w", "b"]) {
      for (const type of PIECES) {
        const code = `${color}${type.toUpperCase()}`;
        const svg = readSvg(code);
        const { out } = recolor(svg, colors);
        const png = await sharp(Buffer.from(out), { density: 300 })
          .resize(192, 192)
          .png({ compressionLevel: 9 })
          .toBuffer();
        fs.writeFileSync(path.join(dir, `${code}.png`), png);
      }
    }
    console.log(variant, "listo");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
