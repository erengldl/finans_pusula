import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Enflasyon Karnesi",
    short_name: "Enflasyon Karnesi",
    description:
      "Kenara koyduğun para bugün ne kadar eder, enflasyon tahminleri ne kadar tuttu?",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#dfece6",
    theme_color: "#0d3f35",
    icons: [
      {
        src: "/icon.png",
        sizes: "any",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
