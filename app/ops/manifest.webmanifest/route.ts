import type { MetadataRoute } from "next";

const manifest: MetadataRoute.Manifest = {
  name: "Aether Gym Ops",
  short_name: "Gym Ops",
  description: "Aether Gym staff operations — desk, coaching, members, inventory, reports.",
  start_url: "/ops",
  scope: "/ops",
  display: "standalone",
  orientation: "portrait",
  background_color: "#0b0b0a",
  theme_color: "#0b0b0a",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
  ],
};

export function GET() {
  return Response.json(manifest, {
    headers: {
      "Content-Type": "application/manifest+json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
