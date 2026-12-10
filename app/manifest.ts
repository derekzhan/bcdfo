import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BC 三文鱼地图 · BC Salmon Map",
    short_name: "三文鱼地图",
    description: "A bilingual map of the DFO freshwater salmon rules in British Columbia.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f6f1",
    theme_color: "#0d5c49",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
    shortcuts: [
      { name: "我的渔获", short_name: "渔获", url: "/log" },
    ],
  };
}
