import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { LiquidGlass } from "@/components/liquid-glass";
import { RouterBridge } from "@/lib/client-page";

export const metadata: Metadata = {
  title: "GO Bunker!",
  description: "Sistema de gestão da GO Bunker! Mídia e Tecnologia",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/app-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "GO Bunker!", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#fae04b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <RouterBridge />
        {children}
        <LiquidGlass />
      </body>
    </html>
  );
}
