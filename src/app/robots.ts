import type { MetadataRoute } from "next";
import { getStorefrontSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  let base = process.env.SITE_URL || "http://localhost:3000";
  try {
    const { settings } = await getStorefrontSettings();
    if (settings.siteUrl) base = settings.siteUrl;
  } catch {
    // Fallback to environment URL if DB is unavailable during static probe.
  }
  base = base.replace(/\/+$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
