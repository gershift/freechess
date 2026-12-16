import type { NextConfig } from "next";

// BUILD_EXPORT=1 produce un export estático (out/) para desplegar FreeChess
// como sitio estático (la app es 100% cliente: IndexedDB + Web Worker).
const isExport = process.env.BUILD_EXPORT === "1";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1", "localhost", "preview-z-ai"],
  ...(isExport ? { output: "export" as const } : {}),
  ...(isExport
    ? {}
    : {
        async headers() {
          return [
            {
              source: "/engine/:path*",
              headers: [
                { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
                { key: "Content-Type", value: "application/wasm" },
              ],
            },
            {
              source: "/pieces/:path*",
              headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
          ];
        },
      }),
};

export default nextConfig;
