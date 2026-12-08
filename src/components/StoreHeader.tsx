"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X, Search, MessageCircle, ChevronDown, ShoppingBag } from "lucide-react";
import { WhatsAppIcon } from "./BrandIcons";
import { useStorefrontState } from "./StorefrontState";

export function Brand({ christmas = false }: { christmas?: boolean }) {
  return (
    <Link href="/" aria-label="Mundo Kito, início" className="brand">
      <span className="brand-mark-wrap">
        <img
          src={christmas ? "/brand/kito-natal.webp" : "/brand/kito.webp"}
          alt=""
          width="64"
          height="64"
        />
      </span>
      <span>
        Mundo Kito
        <small>{christmas ? "ESPECIAL DE NATAL 3D" : "PERSONALIZADOS 3D"}</small>
      </span>
    </Link>
  );
}

export default function StoreHeader({
  whatsapp,
  categories,
  catalog,
  custom,
  christmas = false,
}: {
  whatsapp: boolean;
  categories: { slug: string; name: string }[];
  catalog: boolean;
  custom: boolean;
  christmas?: boolean;
}) {
  const pathname = usePathname();
  const [panel, setPanel] = useState("");
  const root = useRef<HTMLElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const { bagCount, favorites, openDrawer } = useStorefrontState();

  useEffect(() => {
    setPanel("");
  }, [pathname]);

  useEffect(() => {
    if (panel === "search") search.current?.focus();
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setPanel("");
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setPanel("");
        root.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [panel]);

  const flip = (name: string) => setPanel(panel === name ? "" : name);
  const nav = (url: string, title: string) => (
    <Link
      href={url}
      onClick={() => setPanel("")}
      className={pathname === url ? "active" : ""}
      aria-current={pathname === url ? "page" : undefined}
    >
      {title}
    </Link>
  );

  const savedTotal = bagCount + favorites.length;

  return (
    <header className="topbar" ref={root}>
      <a href="#principal" className="skip">
        Pular para o conteúdo
      </a>
      <div className="wrap header-row">
        <Brand christmas={christmas} />
        <nav aria-label="Principal" className="desktop-nav">
          {nav("/", "Início")}
          {catalog && nav("/catalogo", "Catálogo")}
          {catalog && (
            <button aria-expanded={panel === "categories"} onClick={() => flip("categories")}>
              Categorias <ChevronDown size={14} />
            </button>
          )}
          {custom && nav("/personalizados", "Personalizados")}
          {nav("/sobre", "Sobre")}
        </nav>
        <div className="head-actions">
          {catalog && (
            <button
              className="icon-button"
              onClick={() => flip("search")}
              aria-expanded={panel === "search"}
              aria-label="Pesquisar no catálogo"
            >
              <Search size={21} />
            </button>
          )}
          {catalog && (
            <button
              type="button"
              className="icon-button bag-trigger-btn"
              onClick={() => {
                setPanel("");
                openDrawer(bagCount > 0 ? "sacola" : favorites.length > 0 ? "favoritos" : "sacola");
              }}
              aria-label={
                savedTotal > 0
                  ? `Abrir sacola de orçamento e favoritos (${savedTotal} itens salvos)`
                  : "Abrir sacola de orçamento e favoritos"
              }
              title="Sacola de orçamento e favoritos"
            >
              <ShoppingBag size={20} />
              {savedTotal > 0 && (
                <span className="bag-badge" aria-hidden="true">
                  {savedTotal > 99 ? "99+" : savedTotal}
                </span>
              )}
            </button>
          )}
          <Link href={whatsapp ? "/api/v1/contact" : "/contato"} className="header-contact">
            {whatsapp ? <WhatsAppIcon size={18} /> : <MessageCircle size={18} />}
            <span>{whatsapp ? "WhatsApp" : "Contato"}</span>
          </Link>
          <button
            className="icon-button menu-button"
            aria-label="Menu de navegação"
            aria-expanded={panel === "menu"}
            onClick={() => flip("menu")}
          >
            {panel === "menu" ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {panel && (
        <div className="header-panel">
          <div className="wrap">
            {panel === "search" ? (
              <form action="/catalogo" role="search" onSubmit={() => setPanel("")}>
                <Search size={20} />
                <input
                  ref={search}
                  name="q"
                  placeholder="Buscar por peça, material ou ideia"
                  aria-label="Pesquisar peças"
                  maxLength={140}
                />
                <button className="btn navy">Pesquisar</button>
              </form>
            ) : panel === "categories" ? (
              <nav className="panel-links" aria-label="Categorias">
                {categories.map((c) => (
                  <Link
                    key={c.slug}
                    href={"/catalogo?category=" + encodeURIComponent(c.slug)}
                    onClick={() => setPanel("")}
                  >
                    {c.name}
                  </Link>
                ))}
              </nav>
            ) : (
              <nav className="panel-links" aria-label="Navegação mobile">
                {nav("/", "Início")}
                {catalog && nav("/catalogo", "Catálogo")}
                {catalog && nav("/#categorias", "Categorias")}
                {custom && nav("/personalizados", "Personalizados")}
                {nav("/sobre", "Sobre")}
                {nav("/contato", "Contato")}
              </nav>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
