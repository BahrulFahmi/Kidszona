import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dunia Main & Kreasi",
    short_name: "Dunia Main",
    description: "Tempat bermain dan berkreasi yang aman untuk anak 3–9 tahun.",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#FFFDF7",
    theme_color: "#FF8A3D",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
