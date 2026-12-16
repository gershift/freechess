#!/usr/bin/env node
/**
 * FreeChess - recuperacion de binarios (assets) desde la instancia desplegada.
 * El repositorio se sube sin binarios (PNG/OGG/WASM); este script los descarga
 * desde el sitio en vivo y verifica integridad (MD5 + tamano).
 * Uso: node scripts/fetch-assets.mjs   (o: npm run assets)
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = "https://freechess-qbf2.zai-ai.site";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const FILES = [
  {"path": "public/brand/favicon-32.png", "md5": "f12cd40ba49357854ec0dedfcbd3021c", "size": 2281},
  {"path": "public/brand/icon-maskable-512.png", "md5": "aa33b5822cd403b540d2793f3ed05db7", "size": 154031},
  {"path": "public/brand/logo-192.png", "md5": "4c646f74e0ca0492fbf97f7371a7717d", "size": 38159},
  {"path": "public/brand/logo.png", "md5": "fb36410e2d3d72159a7b228800baeaf0", "size": 113370},
  {"path": "public/engine/stockfish.wasm", "md5": "c56761eebb1beb83d680f58428ed6286", "size": 1845971},
  {"path": "public/icons/favicon-32.png", "md5": "798bf741fdf0b7ec9bc08b1624277ef5", "size": 2273},
  {"path": "public/icons/icon-192.png", "md5": "29f5dd41beb7f602938005803e4b69d7", "size": 22156},
  {"path": "public/icons/icon-512.png", "md5": "fd2feea0c82099ee0d2c91283790a732", "size": 118979},
  {"path": "public/icons/icon-maskable-512.png", "md5": "ad60c3ec797df99ff74a998abb1fa71d", "size": 95284},
  {"path": "public/pieces-sets/carbon/bB.png", "md5": "b85d213f78c2c9c53797b3210c46444c", "size": 10741},
  {"path": "public/pieces-sets/carbon/bK.png", "md5": "75f736372b5c0b35a8663e0df6293159", "size": 14950},
  {"path": "public/pieces-sets/carbon/bN.png", "md5": "e2a5eb39a8dced3701366377fb82c998", "size": 11827},
  {"path": "public/pieces-sets/carbon/bP.png", "md5": "07933a948531d66dba2948d56542403c", "size": 6129},
  {"path": "public/pieces-sets/carbon/bQ.png", "md5": "ced02798721e32b7e2d3cd76c125bfb4", "size": 16589},
  {"path": "public/pieces-sets/carbon/bR.png", "md5": "d9c4d1540c59a8a98293fd65d73bb5c1", "size": 4074},
  {"path": "public/pieces-sets/carbon/wB.png", "md5": "aad7db1e171afc9e08f4df19d67379d9", "size": 6321},
  {"path": "public/pieces-sets/carbon/wK.png", "md5": "3fd3d1dec81d54d39bdb8ea60b272938", "size": 7237},
  {"path": "public/pieces-sets/carbon/wN.png", "md5": "4fa3dc5db1bfa6f30a78a55ac3c99de8", "size": 6262},
  {"path": "public/pieces-sets/carbon/wP.png", "md5": "3d61de9e0001bcf132b84b1981b09db5", "size": 4023},
  {"path": "public/pieces-sets/carbon/wQ.png", "md5": "5fa533a901121e395d01d6a3a08a1714", "size": 9965},
  {"path": "public/pieces-sets/carbon/wR.png", "md5": "19f8be7090eb1ded74a02533fd41307a", "size": 2473},
  {"path": "public/pieces-sets/ivory/bB.png", "md5": "0b3543e531671f057af1dc59995bb62f", "size": 8313},
  {"path": "public/pieces-sets/ivory/bK.png", "md5": "186ac3b1e409190c1c414b17cc8ea54c", "size": 14563},
  {"path": "public/pieces-sets/ivory/bN.png", "md5": "28f9b9c33fbb0222d2cd3f1770df1553", "size": 10461},
  {"path": "public/pieces-sets/ivory/bP.png", "md5": "89f0029a3b25a970ac311a16a1b332b5", "size": 4688},
  {"path": "public/pieces-sets/ivory/bQ.png", "md5": "a85bdfcf2c5c294cfbda7d95dc399235", "size": 14254},
  {"path": "public/pieces-sets/ivory/bR.png", "md5": "fb487255dd224398bcb6a19a5a55bc95", "size": 3551},
  {"path": "public/pieces-sets/ivory/wB.png", "md5": "653a50eb7d7698f995c0ae983cef3abb", "size": 10322},
  {"path": "public/pieces-sets/ivory/wK.png", "md5": "5aac8e9c5ff682783ddaa0d4c4ae954f", "size": 12058},
  {"path": "public/pieces-sets/ivory/wN.png", "md5": "4caf1286c64ab19063a933f6a3ee172f", "size": 10127},
  {"path": "public/pieces-sets/ivory/wP.png", "md5": "209bc079d23be085e959defb554d51ac", "size": 6309},
  {"path": "public/pieces-sets/ivory/wQ.png", "md5": "995b1bd1463f100e28b850e4c7ecb997", "size": 16013},
  {"path": "public/pieces-sets/ivory/wR.png", "md5": "2013a2ccc4364625cc4b3fe3f47575a5", "size": 3682},
  {"path": "public/pieces-sets/neon/bB.png", "md5": "087f05e393e9871b756eb94a06d4a5df", "size": 10386},
  {"path": "public/pieces-sets/neon/bK.png", "md5": "9dce39e3ab19a199dd3c8468eeefc607", "size": 15092},
  {"path": "public/pieces-sets/neon/bN.png", "md5": "74a241aae25b3767548448c6d09e5d51", "size": 11672},
  {"path": "public/pieces-sets/neon/bP.png", "md5": "67b785474e98cf742baafa34d0a738d0", "size": 5782},
  {"path": "public/pieces-sets/neon/bQ.png", "md5": "02507c4ee2942d0a3ca13358709a9826", "size": 16272},
  {"path": "public/pieces-sets/neon/bR.png", "md5": "32882ff870a6a570ea6f1b6bd2d33da8", "size": 3981},
  {"path": "public/pieces-sets/neon/wB.png", "md5": "2d405d3b96b7e0ed3353191af6546dc7", "size": 10675},
  {"path": "public/pieces-sets/neon/wK.png", "md5": "72d1a6077d39cc385bafc4b4f867f1dc", "size": 12431},
  {"path": "public/pieces-sets/neon/wN.png", "md5": "50e846f359522799a0b6d687faace903", "size": 10448},
  {"path": "public/pieces-sets/neon/wP.png", "md5": "03b4b00b81ea4dcf70694a0531e7995b", "size": 6605},
  {"path": "public/pieces-sets/neon/wQ.png", "md5": "775ce69f1ba75f78f3c93a81d7800865", "size": 16810},
  {"path": "public/pieces-sets/neon/wR.png", "md5": "999a948b157762737bba36c9e93fe0bf", "size": 3788},
  {"path": "public/sounds/Capture.ogg", "md5": "931f76974edcdf3c13e82f5affb3314a", "size": 5663},
  {"path": "public/sounds/Confirmation.ogg", "md5": "50d571180df861095d84e24361abd062", "size": 6262},
  {"path": "public/sounds/Error.ogg", "md5": "9582abf41cf5304fb2b2bf5872dced73", "size": 4302},
  {"path": "public/sounds/GenericNotify.ogg", "md5": "e95002d6bec8d290baea5994cfb3b119", "size": 8883},
  {"path": "public/sounds/LowTime.ogg", "md5": "5ccd7a4374be2f5ac7ba03ff58b9c297", "size": 4821},
  {"path": "public/sounds/Move.ogg", "md5": "98368e26f5982d8d300bd13750dc4d58", "size": 5399},
  {"path": "public/textures/felt.png", "md5": "364c9857636d6e5bdc278d32638314a5", "size": 69800},
  {"path": "public/textures/grain.png", "md5": "57401b60d41080d39e0cd2ad77ef7830", "size": 56059},
  {"path": "public/textures/marble.png", "md5": "54b7484b82504abd9bc62162c82246c7", "size": 51958},
  {"path": "public/textures/wood.png", "md5": "048f5c3981cda197be1f1812100bf9e9", "size": 23133}
];

function md5Of(p) {
  return createHash("md5").update(readFileSync(p)).digest("hex");
}

async function main() {
  let ok = 0, skipped = 0, failed = 0;
  for (const { path: rel, md5, size } of FILES) {
    const dest = join(ROOT, rel);
    try {
      if (existsSync(dest) && statSync(dest).size === size && md5Of(dest) === md5) {
        skipped++;
        continue;
      }
    } catch (e) { /* re-descargar */ }
    const url = rel.startsWith("public/") ? SITE + "/" + rel.slice(7) : SITE + "/" + rel;
    let res;
    try { res = await fetch(url); } catch (e) { console.error("X " + rel + ": " + e.message); failed++; continue; }
    if (!res.ok) { console.error("X " + rel + ": HTTP " + res.status); failed++; continue; }
    const buf = Buffer.from(await res.arrayBuffer());
    const h = createHash("md5").update(buf).digest("hex");
    if (h !== md5 || buf.length !== size) { console.error("X " + rel + ": verificacion fallida (md5/tamano)"); failed++; continue; }
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, buf);
    console.log("OK " + rel);
    ok++;
  }
  console.log("Listo: " + ok + " descargados, " + skipped + " ya correctos, " + failed + " fallidos.");
  if (failed > 0) { process.exitCode = 1; }
}

main().catch((e) => { console.error(e); process.exit(1); });
