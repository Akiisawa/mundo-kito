import Link from "next/link";
import {
  PencilRuler,
  ScanLine,
  Layers3,
  Box,
  WandSparkles,
  Shapes,
  Lightbulb,
  Cpu,
  PackageCheck,
  ArrowRight,
} from "lucide-react";
import { getProduct, listCategories, listProducts } from "@/modules/catalog";
import { getStorefrontSettings } from "@/modules/settings/service";
import { parseShowcaseProjects, parseTestimonials } from "@/modules/settings/showcase";
import Hero from "@/components/Hero";
import CategoryRail from "@/components/CategoryRail";
import ProductCard from "@/components/ProductCard";
import RecentlyViewed from "@/components/RecentlyViewed";
import ShowcaseGallery from "@/components/ShowcaseGallery";
import { Reveal } from "@/components/StoreMotion";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/" } };

const processStages = [
  {
    num: "01",
    icon: Lightbulb,
    title: "Ideia e conceito",
    desc: "Tudo começa com uma referência, um esboço ou o presente especial que você imaginou.",
  },
  {
    num: "02",
    icon: Cpu,
    title: "Modelagem digital 3D",
    desc: "Definimos proporções, encaixes, escala e cores no software de preparação de camadas.",
  },
  {
    num: "03",
    icon: Layers3,
    title: "Impressão camada a camada",
    desc: "O filamento é depositado com precisão milimétrica até revelar o volume e a textura real.",
  },
  {
    num: "04",
    icon: PackageCheck,
    title: "Acabamento e revisão",
    desc: "Cada detalhe passa por inspeção cuidadosa para sair do ateliê pronto para encantar.",
  },
];

export default async function Home() {
  const [{ flags, settings, blocks, banners, faqs }, categories, picks] = await Promise.all([
    getStorefrontSettings(),
    listCategories(),
    listProducts({ featured: "1", pageSize: "8" }),
  ]);
  const block = (key: string) => blocks.find((b) => b.key === key);
  const enabled = (key: string) => block(key)?.enabled !== false;
  const dragon = flags.catalogEnabled ? await getProduct("dragao-articulado") : null;
  const customHeroImage = settings.heroImage || "";
  const christmasMode = settings.christmasMode === "true";
  const christmasSnow = christmasMode && settings.christmasSnowEnabled !== "false";
  const showcaseProjects = parseShowcaseProjects(settings.showcaseProjects);
  const testimonials = parseTestimonials(settings.testimonials);
  const siteUrl = (settings.siteUrl || process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const sameAs = [settings.instagram, settings.facebook].filter(Boolean);
  const orgSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": settings.address ? "LocalBusiness" : "Organization",
    name: settings.businessName || "Mundo Kito Personalizados 3D",
    url: siteUrl,
    logo: siteUrl + (christmasMode ? "/brand/kito-natal.webp" : "/brand/kito.webp"),
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(settings.address ? { address: settings.address } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema).replace(/</g, "\\u003c") }}
      />

      {enabled("hero") && (
        <Hero
          title={block("hero")?.title || "Sua imaginação. Nossa impressão."}
          body={
            block("hero")?.body ||
            "Transformamos ideias em peças únicas, presentes especiais e produtos personalizados que ganham vida através da impressão 3D."
          }
          image={customHeroImage || "/assets/dragao.webp"}
          badgeName={!customHeroImage ? dragon?.name : undefined}
          badgeSlug={!customHeroImage ? dragon?.slug : undefined}
          catalog={flags.catalogEnabled}
          custom={flags.customOrdersEnabled && flags.quoteRequestsEnabled}
          christmas={christmasMode}
          snow={christmasSnow}
        />
      )}

      {banners
        .filter((b) => b.enabled)
        .map((b) => (
          <Reveal key={b.id}>
            <section className="wrap content-banner">
              {b.image_url && <img src={b.image_url} alt="" loading="lazy" />}
              <h2>{b.title}</h2>
              <p>{b.body}</p>
              {b.link_url && (
                <a className="btn outline" href={b.link_url}>
                  Saiba mais
                </a>
              )}
            </section>
          </Reveal>
        ))}

      {flags.catalogEnabled && enabled("categories") && (
        <Reveal>
          <CategoryRail
            items={categories.filter((c) => !c.parentId)}
            title={block("categories")?.title || "Explore o mundo Kito"}
          />
        </Reveal>
      )}

      {flags.catalogEnabled && <RecentlyViewed prices={flags.showProductPrices} />}

      {flags.catalogEnabled && enabled("featured") && picks.items.length > 0 && (
        <Reveal>
          <section className="wrap home-section featured">
            <div className="section-heading">
              <div>
                <div className="kicker">
                  <span /> SELEÇÃO DO ATELIÊ
                </div>
                <h2>{block("featured")?.title || "Peças em destaque"}</h2>
              </div>
              <Link className="text-link" href="/catalogo">
                Ver catálogo completo
              </Link>
            </div>
            <div className="piece-grid">
              {picks.items.slice(0, 4).map((p) => (
                <ProductCard key={p.id} item={p} prices={flags.showProductPrices} />
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {enabled("custom") && flags.customOrdersEnabled && (
        <Reveal>
          <section className="custom-section">
            <div className="wrap custom-grid">
              <div>
                <div className="kicker">
                  <span /> PERSONALIZAÇÃO
                </div>
                <h2>{block("custom")?.title || "Do seu jeito"}</h2>
                <p>
                  {block("custom")?.body ||
                    "Conte o que você imaginou. Juntos, exploramos as formas, cores e dimensões da sua peça."}
                </p>
                {flags.quoteRequestsEnabled && (
                  <Link className="btn navy" href="/personalizados">
                    <WandSparkles size={18} />
                    Solicitar orçamento
                  </Link>
                )}
              </div>
              <ol className="steps">
                {[
                  [PencilRuler, "Você compartilha sua ideia."],
                  [ScanLine, "A equipe analisa a produção."],
                  [Layers3, "A peça é personalizada."],
                  [Box, "Seu projeto ganha forma."],
                ].map(([Icon, text], i) => {
                  const Symbol = Icon as typeof Box;
                  return (
                    <li key={i}>
                      <Symbol size={26} />
                      <span>{text as string}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        </Reveal>
      )}

      <Reveal>
        <ShowcaseGallery
          projects={showcaseProjects}
          testimonials={testimonials}
          customEnabled={flags.customOrdersEnabled && flags.quoteRequestsEnabled}
        />
      </Reveal>

      {enabled("process") && (
        <Reveal>
          <section className="wrap home-section process-showcase" id="como-nasce">
            <div className="process-header">
              <div>
                <div className="kicker">
                  <span /> IMPRESSÃO 3D NA PRÁTICA
                </div>
                <h2>{block("process")?.title || "Como nasce uma ideia"}</h2>
                <p className="process-lead">
                  {block("process")?.body ||
                    "Um desenho vira modelo digital. A impressora deposita o filamento camada por camada até dar forma, volume e textura à peça."}
                </p>
              </div>
              <div className="process-badge-wrap">
                <img
                  src={christmasMode ? "/brand/kito-natal.webp" : "/brand/kito.webp"}
                  alt="Mundo Kito Personalizados 3D"
                  width={116}
                  height={116}
                  loading="lazy"
                />
              </div>
            </div>

            <ol className="process-stages">
              {processStages.map((stage) => {
                const Icon = stage.icon;
                return (
                  <li key={stage.num} className="process-stage-card">
                    <div className="process-stage-top">
                      <span className="process-num">{stage.num}</span>
                      <span className="process-icon">
                        <Icon size={20} />
                      </span>
                    </div>
                    <h3>{stage.title}</h3>
                    <p>{stage.desc}</p>
                  </li>
                );
              })}
            </ol>

            <div className="process-footer">
              <Link className="btn outline" href="/sobre">
                Conheça o ateliê
                <ArrowRight size={16} />
              </Link>
              {flags.customOrdersEnabled && flags.quoteRequestsEnabled && (
                <Link className="btn lime" href="/personalizados">
                  <WandSparkles size={17} />
                  Dar forma à minha ideia
                </Link>
              )}
            </div>
          </section>
        </Reveal>
      )}

      {enabled("difference") && block("difference")?.body && (
        <Reveal>
          <section className="wrap difference">
            <Shapes />
            <div>
              <h2>{block("difference")?.title}</h2>
              <p>{block("difference")?.body}</p>
            </div>
          </section>
        </Reveal>
      )}

      {faqs.some((f) => f.enabled) && (
        <Reveal>
          <section className="wrap home-section">
            <h2>Perguntas frequentes</h2>
            {faqs
              .filter((f) => f.enabled)
              .map((f) => (
                <details className="info-detail" key={f.id}>
                  <summary>{f.question}</summary>
                  <p>{f.answer}</p>
                </details>
              ))}
          </section>
        </Reveal>
      )}
    </>
  );
}
