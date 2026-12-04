import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NEX BET · Play Beyond Limits",
    short_name: "NEX BET",
    start_url: "/",
    display: "standalone",
    background_color: "#060812",
    theme_color: "#060812",
    icons: [
      { src: "/icons/app-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/app-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
