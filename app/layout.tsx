import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@thojank/rausch-vianne-tokens/fonts.css";
import "@thojank/rausch-vianne-tokens/system.css";
import "./theme/einkaufsapp-basic.css";
import "@thojank/rausch-vianne-react/styles.css";
import "./globals.css";
import { ColorScheme, VianneProvider } from "./vianne";

export const metadata: Metadata = {
  title: "Einkaufsliste",
  description: "Gemeinsame Einkaufsliste",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Einkauf", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Wie die Kopfleiste. Hier sind keine CSS-Variablen möglich.
  themeColor: "#000000",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    // Das Farbschema setzt ein Skript vor React, daher suppressHydrationWarning.
    <html lang="de" data-vianne-design="einkaufsapp-basic" suppressHydrationWarning>
      <head>
        <ColorScheme />
      </head>
      <body>
        <VianneProvider design="einkaufsapp-basic">{children}</VianneProvider>
      </body>
    </html>
  );
}
