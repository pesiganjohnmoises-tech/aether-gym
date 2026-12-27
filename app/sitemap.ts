import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://aethergym-tagudin.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/rates", "/about", "/join", "/privacy", "/terms"];
  const lastModified = new Date();
  return pages.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
