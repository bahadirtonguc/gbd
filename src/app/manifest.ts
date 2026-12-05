import type { MetadataRoute } from "next";

// Lets members add the portal to their phone's home screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GBD Üye Portalı",
    short_name: "GBD Portal",
    description: "Gemi Brokerleri Derneği üye portalı",
    lang: "tr",
    start_url: "/portal",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#262e67",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
