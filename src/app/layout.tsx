import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { RouterBridge } from "@/lib/client-page";

export const metadata: Metadata = {
  title: "GO Bunker!",
  description: "Sistema de gestão da GO Bunker! Mídia e Tecnologia",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/app-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "GO Bunker!", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#e4e6eb" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      data-theme="studio"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <RouterBridge />
        {children}
      </body>
    </html>
  );
}
