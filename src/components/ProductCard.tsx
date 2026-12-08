import Link from "next/link";
import { WandSparkles, Box } from "lucide-react";
import type { ProductCard as Card } from "@/modules/catalog";
import FavoriteToggle from "./FavoriteToggle";

export const availability: Record<string, string> = {
  ready: "Pronta entrega",
  made_to_order: "Sob encomenda",
  inquire: "Sob consulta",
  unavailable: "Temporariamente indisponível",
  discontinued: "Descontinuado",
};

export const reais = (c: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(c / 100);

export default function ProductCard({ item, prices }: { item: Card; prices: boolean }) {
  const price = item.promoPriceCents ?? item.priceCents;

  return (
    <article className="piece">
      <FavoriteToggle
        item={{
          id: item.id,
          slug: item.slug,
          name: item.name,
          image: item.image,
          category: item.category,
          priceCents: price,
          availability: item.availability,
          customizable: item.customizable,
        }}
      />
      <Link href={"/produtos/" + item.slug}>
        <div className="piece-photo">
          {item.image ? (
            <>
              <img className="photo-bg" src={item.image} alt="" aria-hidden="true" loading="lazy" />
              <img
                className="photo-fg"
                src={item.image}
                alt={item.imageAlt || item.name}
                loading="lazy"
                width="380"
                height="508"
              />
            </>
          ) : (
            <Box size={60} />
          )}
        </div>
        <small>{item.category}</small>
        <h3>{item.name}</h3>
      </Link>
      <div className="piece-meta">
        {availability[item.availability]}
        {item.customizable && (
          <span title="Permite personalização">
            <WandSparkles size={14} /> Personalizável
          </span>
        )}
      </div>
      {prices && price != null && <strong>{reais(price)}</strong>}
      {item.demo && <small className="demo">Peça demonstrativa</small>}
    </article>
  );
}
