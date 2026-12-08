import Link from "next/link";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getProduct, resolveProductSlug, listProducts } from "@/modules/catalog";
import { getStorefrontSettings } from "@/modules/settings/service";
import { EventTracker } from "@/modules/analytics/client";
import ProductCard from "@/components/ProductCard";
import Detail from "@/components/Detail";
import RecentlyViewed from "@/components/RecentlyViewed";

type Args = { params: Promise<{ slug: string }> };
const read = cache(getProduct);

export async function generateMetadata({ params }: Args) {
  const { slug } = await params;
  const p = await read(slug);
  if (!p) return {};
  const title = p.seoTitle || p.name;
  const description = p.seoDescription || p.summary;
  return {
    title,
    description,
    alternates: { canonical: "/produtos/" + p.slug },
    openGraph: { title, description, images: p.image ? [p.image] : [] },
  };
}

export default async function Product({ params }: Args) {
  const { slug } = await params;
  const [{ flags, settings }, p] = await Promise.all([getStorefrontSettings(), read(slug)]);
  if (!flags.catalogEnabled) notFound();
  if (!p) {
    const dest = await resolveProductSlug(slug);
    if (dest && dest !== slug) permanentRedirect("/produtos/" + dest);
    notFound();
  }
  const related = (await listProducts({ category: p.categorySlug, pageSize: "5" })).items
    .filter((x) => x.id !== p.id)
    .slice(0, 4);
  const siteUrl = (settings.siteUrl || process.env.SITE_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.images.map((i) => (i.url.startsWith("http") ? i.url : siteUrl + i.url)),
    category: p.category,
    material: p.materials.join(", "),
  };
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: siteUrl + "/" },
      { "@type": "ListItem", position: 2, name: "Catálogo", item: siteUrl + "/catalogo" },
      ...(p.categorySlug
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: p.category,
              item: siteUrl + "/catalogo?category=" + encodeURIComponent(p.categorySlug),
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: p.categorySlug ? 4 : 3,
        name: p.name,
        item: siteUrl + "/produtos/" + encodeURIComponent(p.slug),
      },
    ],
  };

  return (
    <div className="wrap page">
      <nav className="crumb" aria-label="Caminho">
        <Link href="/">Início</Link>
        <ChevronRight size={13} />
        <Link href="/catalogo">Catálogo</Link>
        {p.categorySlug && (
          <>
            <ChevronRight size={13} />
            <Link href={"/catalogo?category=" + p.categorySlug}>{p.category}</Link>
          </>
        )}
        <ChevronRight size={13} />
        <span>{p.name}</span>
      </nav>
      <Detail
        p={p}
        prices={flags.showProductPrices}
        whatsapp={settings.whatsapp}
        whatsappEnabled={flags.whatsappEnabled}
        quotesEnabled={flags.quoteRequestsEnabled}
        custom={flags.customOrdersEnabled}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbSchema).replace(/</g, "\\u003c"),
        }}
      />
      {!p.demo && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      )}
      <EventTracker event={{ type: "product_view", productSlug: slug }} />
      {related.length > 0 && (
        <section className="home-section">
          <h2>Na mesma categoria</h2>
          <div className="piece-grid related">
            {related.map((x) => (
              <ProductCard key={x.id} item={x} prices={flags.showProductPrices} />
            ))}
          </div>
        </section>
      )}
      <RecentlyViewed excludeSlug={p.slug} prices={flags.showProductPrices} />
    </div>
  );
}
