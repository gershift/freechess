import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SettingsProvider } from "@/lib/hooks/useSettings";
import { AppShell } from "@/components/layout/AppShell";
import { PwaRegister } from "@/components/layout/PwaRegister";

export const metadata: Metadata = {
  title: {
    default: "FreeChess — Ajedrez libre",
    template: "%s · FreeChess",
  },
  description:
    "Aprende, entrena y analiza ajedrez gratis. Tablero completo, Stockfish, puzles, aperturas y revisión de partidas, sin registro y sin anuncios.",
  applicationName: "FreeChess",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/brand/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/logo-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/brand/logo-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FreeChess",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#070d1c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body>
        <SettingsProvider>
          <AppShell>{children}</AppShell>
          <PwaRegister />
        </SettingsProvider>
      </body>
    </html>
  );
}
