import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    ignores: [".next/**", "node_modules/**", "public/**", "next-env.d.ts", "skills/**", "scripts/**", "out/**", ".zcode-site/**"],
  },
  {
    rules: {
      // Las piezas y los iconos son recursos SVG/PNG locales y pequeños.
      "@next/next/no-img-element": "off",
    },
  },
]);
