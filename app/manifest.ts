import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Einkaufsliste",
    short_name: "Einkauf",
    lang: "de",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f6f1",
    theme_color: "#f4f6f1",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
