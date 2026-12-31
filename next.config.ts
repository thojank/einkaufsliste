import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Fotos kommen verkleinert an, brauchen aber mehr als das übliche eine Megabyte.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Verhindert, dass jemand die Zustimmungsseite in eine fremde Seite einbettet.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default config;
