import type { MetadataRoute } from "next";
import { query } from "@/lib/db";
import { listCategories } from "@/modules/catalog";
import { getStorefrontSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { flags, settings } = await getStorefrontSettings();
  const base = (settings.siteUrl || process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/sobre`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contato`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/privacidade`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/termos`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  if (flags.quoteRequestsEnabled && flags.customOrdersEnabled) {
    entries.push({ url: `${base}/personalizados`, lastModified: now, changeFrequency: "monthly", priority: 0.8 });
  }

  if (flags.catalogEnabled) {
    entries.push({ url: `${base}/catalogo`, lastModified: now, changeFrequency: "daily", priority: 0.9 });
    const [categories, products] = await Promise.all([
      listCategories(),
      query<{ slug: string; updated_at: Date | string }>(
        `SELECT slug, updated_at FROM products
         WHERE status = 'published'
           AND ($1 = false OR availability NOT IN ('unavailable', 'discontinued'))
         ORDER BY updated_at DESC`,
        [settings.hideUnavailable === "true"]
      ),
    ]);

    for (const c of categories) {
      entries.push({
        url: `${base}/catalogo?category=${encodeURIComponent(c.slug)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const p of products) {
      entries.push({
        url: `${base}/produtos/${encodeURIComponent(p.slug)}`,
        lastModified: new Date(p.updated_at),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  return entries;
}
