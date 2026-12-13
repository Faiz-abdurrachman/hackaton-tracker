import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HackTrack — Catatan Hackathon & Lomba",
    short_name: "HackTrack",
    description:
      "Catatan cepat hackathon & lomba lintas HP dan desktop dengan sinkronisasi cloud.",
    start_url: "/",
    display: "standalone",
    background_color: "#EEF2FA",
    theme_color: "#635BFF",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
