"use client";
import { useState, useRef, useEffect, useCallback, createElement } from "react";
import {
  ZoomIn,
  X,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  WandSparkles,
} from "lucide-react";
import { WhatsAppIcon } from "./BrandIcons";
import type { ProductDetail } from "@/modules/catalog";
import { resolveColorSwatch } from "@/lib/colors";
import { availability, reais } from "./ProductCard";
import ContactActions from "./ContactActions";
import { useStorefrontState } from "./StorefrontState";

export default function Detail({
  p,
  whatsapp,
  whatsappEnabled,
  quotesEnabled,
  custom,
  prices,
}: {
  p: ProductDetail;
  whatsapp: string;
  whatsappEnabled: boolean;
  quotesEnabled: boolean;
  custom: boolean;
  prices: boolean;
}) {
  const [variant, setVariant] = useState(p.variants[0]?.id || "");
  const v = p.variants.find((x) => x.id === variant);
  const [selected, setSelected] = useState(0);
  const [manualPhoto, setManualPhoto] = useState(false);
  const gallery = p.images.length ? p.images : p.image ? [{ url: p.image, alt: p.name }] : [];
  const current = gallery[selected];
  const [model, setModel] = useState(false);
  const [error, setError] = useState("");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const actionsAnchor = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const { trackRecent, addToBag, isInBag, openDrawer } = useStorefrontState();

  const price = v?.priceCents ?? p.promoPriceCents ?? p.priceCents;
  const src = (!manualPhoto && v?.image) || current?.url || p.image;
  const srcAlt = (!manualPhoto && v?.image ? `${p.name} — ${v.name}` : current?.alt) || p.name;
  const hasAnyColorSwatch = p.variants.some((x) => resolveColorSwatch(x.color, x.name).isColor);

  const activeIndex = Math.max(
    0,
    gallery.findIndex((g) => g.url === src)
  );

  // Record product in recently viewed list
  useEffect(() => {
    trackRecent({
      id: p.id,
      slug: p.slug,
      name: p.name,
      image: p.image,
      category: p.category,
      priceCents: p.promoPriceCents ?? p.priceCents,
      availability: p.availability,
      customizable: p.customizable,
      demo: p.demo,
    });
  }, [
    trackRecent,
    p.id,
    p.slug,
    p.name,
    p.image,
    p.category,
    p.promoPriceCents,
    p.priceCents,
    p.availability,
    p.customizable,
    p.demo,
  ]);

  // Observe main contact actions to toggle mobile sticky bar smoothly
  useEffect(() => {
    const el = actionsAnchor.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setStickyVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const selectGalleryIndex = useCallback(
    (idx: number) => {
      if (gallery.length === 0) return;
      const normalized = ((idx % gallery.length) + gallery.length) % gallery.length;
      setSelected(normalized);
      setManualPhoto(true);
      const targetUrl = gallery[normalized]?.url;
      const matchingVar = p.variants.find((x) => x.image === targetUrl);
      if (matchingVar) {
        setVariant(matchingVar.id);
        setManualPhoto(false);
      }
    },
    [gallery, p.variants]
  );

  const stepPhoto = useCallback(
    (delta: number) => {
      if (gallery.length <= 1) return;
      selectGalleryIndex(activeIndex + delta);
    },
    [gallery.length, activeIndex, selectGalleryIndex]
  );

  // Keyboard navigation while zoom lightbox is open
  useEffect(() => {
    if (!zoomOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepPhoto(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepPhoto(1);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoomOpen, stepPhoto]);

  function openZoom() {
    dialog.current?.showModal();
    setZoomOpen(true);
  }

  function closeZoom() {
    dialog.current?.close();
    setZoomOpen(false);
  }

  async function openModel() {
    try {
      await import("@google/model-viewer");
      setModel(true);
    } catch {
      setError("O visualizador não carregou. Tente novamente.");
    }
  }

  function pickVariant(nextId: string) {
    setVariant(nextId);
    setManualPhoto(false);
    const chosen = p.variants.find((x) => x.id === nextId);
    if (chosen?.image) {
      const idx = gallery.findIndex((g) => g.url === chosen.image);
      if (idx >= 0) setSelected(idx);
    }
  }

  const whatsappReady = whatsappEnabled && Boolean(whatsapp);
  const contactParams = new URLSearchParams({ produto: p.slug });
  if (v?.name) contactParams.set("variacao", v.name);
  const inBag = isInBag(p.slug, v?.name);

  return (
    <>
      <div className="detail-grid">
        <div>
          <div className="gallery-main">
            {src ? (
              <button aria-label="Ampliar fotografia" onClick={openZoom}>
                <img key={src + "-bg"} className="photo-bg" src={src} alt="" aria-hidden="true" />
                <img key={src} className="photo-fg gallery-swap" src={src} alt={srcAlt} />
                <span>
                  <ZoomIn size={21} />
                </span>
              </button>
            ) : (
              <Box size={72} />
            )}
          </div>
          {gallery.length > 1 && (
            <div className="thumbs">
              {gallery.map((g, i) => (
                <button
                  key={g.url + i}
                  aria-pressed={src === g.url}
                  onClick={() => selectGalleryIndex(i)}
                >
                  <img src={g.url} alt={g.alt || "Foto " + (i + 1)} />
                </button>
              ))}
            </div>
          )}

          <dialog
            ref={dialog}
            className="zoom-dialog"
            aria-label={p.name}
            onClose={() => setZoomOpen(false)}
            onClick={(e) => {
              if (e.target === dialog.current) closeZoom();
            }}
          >
            <div className="zoom-dialog-inner">
              <div className="zoom-dialog-top">
                <div className="zoom-dialog-meta">
                  <strong>{srcAlt}</strong>
                  {gallery.length > 1 && (
                    <span className="zoom-counter">
                      {activeIndex + 1} / {gallery.length}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="close-dialog"
                  onClick={closeZoom}
                  aria-label="Fechar fotografia"
                >
                  <X />
                </button>
              </div>

              <div
                className="zoom-stage"
                onTouchStart={(e) => {
                  touchStartX.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  const start = touchStartX.current;
                  touchStartX.current = null;
                  if (start == null || gallery.length <= 1) return;
                  const end = e.changedTouches[0]?.clientX ?? start;
                  const diff = end - start;
                  if (Math.abs(diff) > 42) {
                    stepPhoto(diff < 0 ? 1 : -1);
                  }
                }}
              >
                {gallery.length > 1 && (
                  <button
                    type="button"
                    className="zoom-nav prev"
                    aria-label="Foto anterior"
                    onClick={() => stepPhoto(-1)}
                  >
                    <ChevronLeft size={24} />
                  </button>
                )}
                {src && <img key={src} className="gallery-swap" src={src} alt={srcAlt} />}
                {gallery.length > 1 && (
                  <button
                    type="button"
                    className="zoom-nav next"
                    aria-label="Próxima foto"
                    onClick={() => stepPhoto(1)}
                  >
                    <ChevronRight size={24} />
                  </button>
                )}
              </div>

              {gallery.length > 1 && (
                <div className="zoom-thumbs" aria-label="Miniaturas da galeria">
                  {gallery.map((g, i) => (
                    <button
                      type="button"
                      key={g.url + i}
                      aria-label={`Ver foto ${i + 1}`}
                      aria-pressed={i === activeIndex}
                      onClick={() => selectGalleryIndex(i)}
                    >
                      <img src={g.url} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </dialog>

          {p.modelUrl &&
            (model ? (
              <div className="model-stage">
                {createElement("model-viewer", {
                  src: p.modelUrl,
                  alt: "Modelo 3D de " + p.name,
                  "camera-controls": true,
                  "auto-rotate": true,
                  "rotation-per-second": "24deg",
                  "shadow-intensity": "0.9",
                  "interaction-prompt": "auto",
                  ar: true,
                  "ar-modes": "webxr scene-viewer quick-look",
                  style: { width: "100%", height: "380px", display: "block" },
                })}
                <small className="model-hint">
                  Arraste para girar em 360° · Use o scroll ou pinça para aproximar
                </small>
              </div>
            ) : (
              <button onClick={openModel} className="btn outline model-launch">
                <Box size={19} />
                Visualizar em 3D
              </button>
            ))}
          {error && <p role="alert">{error}</p>}
          {p.videoUrl && <video src={p.videoUrl} controls preload="none" />}
        </div>

        <div className="detail-copy">
          <div className="kicker">
            <span />
            {p.category}
          </div>
          <h1>{p.name}</h1>
          <p>{p.summary}</p>
          {p.demo && <small className="demo-note">Peça demonstrativa do catálogo</small>}
          <div className="availability">{availability[v?.availability || p.availability]}</div>
          {prices && price != null && <strong className="detail-price">{reais(price)}</strong>}

          {p.variants.length > 0 && (
            <div className="variant-picker">
              <span className="variant-heading" id="variant-group-label">
                {hasAnyColorSwatch ? "Cor" : "Variação"}
                {v && (
                  <>
                    :{" "}
                    <strong>
                      {v.color && v.color !== v.name ? `${v.name} (${v.color})` : v.name}
                    </strong>
                  </>
                )}
              </span>
              <div
                className="swatch-group"
                role="radiogroup"
                aria-labelledby="variant-group-label"
              >
                {p.variants.map((x) => {
                  const swatch = resolveColorSwatch(x.color, x.name);
                  const active = x.id === variant;
                  const label = x.color && x.color !== x.name ? `${x.name} — ${x.color}` : x.name;
                  if (swatch.isColor) {
                    return (
                      <button
                        key={x.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={label}
                        title={label}
                        className={`swatch-btn${active ? " is-active" : ""}${swatch.isLight ? " is-light" : ""}`}
                        onClick={() => pickVariant(x.id)}
                      >
                        <span
                          className="swatch-dot"
                          style={{ background: swatch.background }}
                        >
                          {active && <Check size={16} strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  }
                  return (
                    <button
                      key={x.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`variant-pill${active ? " is-active" : ""}`}
                      onClick={() => pickVariant(x.id)}
                    >
                      {x.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div ref={actionsAnchor}>
            <ContactActions
              productId={p.id}
              productName={p.name}
              productSlug={p.slug}
              productImage={src || p.image}
              productCategory={p.category}
              productAvailability={v?.availability || p.availability}
              priceCents={price}
              variant={v?.name}
              whatsapp={whatsapp}
              whatsappEnabled={whatsappEnabled}
              quotesEnabled={quotesEnabled}
              customizable={custom && p.customizable}
            />
          </div>

          <h2>Sobre a peça</h2>
          <p>{p.description}</p>
          <dl className="specs">
            {[
              ["Material", p.materials.join(", ")],
              ["Dimensões", v?.dimensions || p.dimensions],
              [
                "Cores disponíveis",
                [...new Set(p.variants.map((x) => x.color).filter(Boolean))].join(", "),
              ],
              ["Prazo estimado", p.productionTime],
              ["Conservação", p.care],
              ["Outras informações", p.additionalInfo],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
        </div>
      </div>

      {/* Sticky mobile action bar */}
      <div
        className={`mobile-product-bar${stickyVisible ? " is-visible" : ""}`}
        aria-label="Ações rápidas desta peça"
      >
        <div className="mobile-product-bar-info">
          <strong>{p.name}</strong>
          <span>
            {v?.name ? v.name : availability[p.availability]}
            {prices && price != null ? ` · ${reais(price)}` : ""}
          </span>
        </div>
        <div className="mobile-product-bar-actions">
          <button
            type="button"
            className={`mobile-bar-bag${inBag ? " is-saved" : ""}`}
            aria-label={inBag ? "Ver sacola de orçamento" : "Salvar na sacola de orçamento"}
            onClick={() => {
              if (inBag) {
                openDrawer("sacola");
              } else {
                addToBag({
                  productId: p.id,
                  slug: p.slug,
                  name: p.name,
                  image: src || p.image,
                  category: p.category,
                  variant: v?.name,
                  priceCents: price,
                  availability: v?.availability || p.availability,
                });
              }
            }}
          >
            {inBag ? <Check size={17} /> : <ShoppingBag size={17} />}
          </button>
          {whatsappReady ? (
            <a className="mobile-bar-cta lime" href={"/api/v1/contact?" + contactParams}>
              <WhatsAppIcon size={16} />
              WhatsApp
            </a>
          ) : quotesEnabled ? (
            <a
              className="mobile-bar-cta navy"
              href={
                "/personalizados?" +
                contactParams +
                (custom && p.customizable ? "&tipo=personalizado" : "&tipo=consulta")
              }
            >
              <WandSparkles size={16} aria-hidden="true" />
              Orçamento
            </a>
          ) : null}
        </div>
      </div>
    </>
  );
}
