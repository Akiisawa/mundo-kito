"use client";
import Link from "next/link";
import { Clock, Trash2, Box, WandSparkles } from "lucide-react";
import { useStorefrontState } from "./StorefrontState";
import { availability, reais } from "./ProductCard";

export default function RecentlyViewed({
  excludeSlug,
  prices,
  title = "Vistos recentemente",
}: {
  excludeSlug?: string;
  prices: boolean;
  title?: string;
}) {
  const { recent, clearRecent } = useStorefrontState();
  const items = recent.filter((item) => item.slug !== excludeSlug).slice(0, 4);

  if (items.length === 0) return null;

  return (
    <section className="wrap home-section recent-section" aria-label={title}>
      <div className="section-heading">
        <div>
          <div className="kicker">
            <span /> CONTINUE EXPLORANDO
          </div>
          <h2>{title}</h2>
        </div>
        <button type="button" className="recent-clear-btn" onClick={clearRecent}>
          <Trash2 size={14} aria-hidden="true" />
          Limpar histórico
        </button>
      </div>

      <div className="recent-grid">
        {items.map((item) => (
          <article key={item.slug} className="recent-card">
            <Link href={"/produtos/" + item.slug}>
              <div className="recent-thumb">
                {item.image ? (
                  <>
                    <img className="photo-bg" src={item.image} alt="" aria-hidden="true" loading="lazy" />
                    <img className="photo-fg" src={item.image} alt={item.name} loading="lazy" />
                  </>
                ) : (
                  <Box size={34} />
                )}
              </div>
              <div className="recent-copy">
                <small>
                  <Clock size={12} aria-hidden="true" />
                  {item.category}
                </small>
                <h3>{item.name}</h3>
                <div className="recent-meta">
                  <span>{availability[item.availability] || item.availability}</span>
                  {item.customizable && (
                    <span className="recent-custom">
                      <WandSparkles size={12} aria-hidden="true" /> Personalizável
                    </span>
                  )}
                </div>
                {prices && item.priceCents != null && <strong>{reais(item.priceCents)}</strong>}
              </div>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
