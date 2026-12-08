"use client";
import { useState } from "react";
import { Heart, ShoppingBag, Check, Share2, WandSparkles, Info } from "lucide-react";
import { WhatsAppIcon } from "./BrandIcons";
import { trackEvent } from "@/modules/analytics/client";
import { useStorefrontState } from "./StorefrontState";

type Props = {
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  productCategory: string;
  productAvailability: string;
  priceCents?: number | null;
  variant?: string;
  whatsapp: string;
  whatsappEnabled: boolean;
  quotesEnabled: boolean;
  customizable?: boolean;
};

export default function ContactActions({
  productId,
  productName,
  productSlug,
  productImage,
  productCategory,
  productAvailability,
  priceCents,
  variant,
  whatsapp,
  whatsappEnabled,
  quotesEnabled,
  customizable,
}: Props) {
  const [status, setStatus] = useState("");
  const { addToBag, isInBag, openDrawer, toggleFavorite, isFavorite } = useStorefrontState();

  const params = new URLSearchParams({ produto: productSlug });
  if (variant) params.set("variacao", variant);

  const inBag = isInBag(productSlug, variant);
  const fav = isFavorite(productSlug);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: productName, url });
      else {
        await navigator.clipboard.writeText(url);
        setStatus("Link copiado.");
      }
      trackEvent({ type: "product_share", productSlug });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError"))
        setStatus("Copie o endereço desta página para compartilhar.");
    }
  }

  const whatsappReady = whatsappEnabled && Boolean(whatsapp);

  return (
    <div className="product-contact-actions">
      {whatsappReady && (
        <a className="button primary" href={"/api/v1/contact?" + params}>
          <WhatsAppIcon size={17} />
          Consultar pelo WhatsApp
        </a>
      )}
      {quotesEnabled && (
        <a className="button secondary" href={"/personalizados?" + params + "&tipo=consulta"}>
          <Info size={16} aria-hidden="true" />
          Solicitar informações
        </a>
      )}
      {quotesEnabled && customizable && (
        <a className="button secondary" href={"/personalizados?" + params + "&tipo=personalizado"}>
          <WandSparkles size={16} aria-hidden="true" />
          Solicitar personalização
        </a>
      )}

      <button
        type="button"
        className={`bag-action-btn${inBag ? " is-saved" : ""}`}
        onClick={() => {
          if (inBag) {
            openDrawer("sacola");
            return;
          }
          addToBag({
            productId,
            slug: productSlug,
            name: productName,
            image: productImage,
            category: productCategory,
            variant,
            priceCents,
            availability: productAvailability,
          });
        }}
      >
        {inBag ? <Check size={16} aria-hidden="true" /> : <ShoppingBag size={16} aria-hidden="true" />}
        {inBag ? `Na sacola (${inBag.quantity})` : "Salvar na sacola de orçamento"}
      </button>

      <button
        type="button"
        className={`fav-action-btn${fav ? " is-active" : ""}`}
        aria-pressed={fav}
        onClick={() =>
          toggleFavorite({
            id: productId,
            slug: productSlug,
            name: productName,
            image: productImage,
            category: productCategory,
            priceCents,
            availability: productAvailability,
            customizable,
          })
        }
      >
        <Heart size={16} fill={fav ? "currentColor" : "none"} aria-hidden="true" />
        {fav ? "Nos favoritos" : "Favoritar"}
      </button>

      <button type="button" onClick={share}>
        <Share2 size={16} aria-hidden="true" />
        Compartilhar peça
      </button>

      {status && <span role="status">{status}</span>}
    </div>
  );
}
