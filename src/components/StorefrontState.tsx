"use client";
import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Heart,
  X,
  Plus,
  Minus,
  Trash2,
  WandSparkles,
  ArrowRight,
  Box,
} from "lucide-react";
import { WhatsAppIcon } from "./BrandIcons";

export type BagItem = {
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  category: string;
  variant?: string;
  priceCents?: number | null;
  availability: string;
  quantity: number;
};

export type FavoriteItem = {
  id: string;
  slug: string;
  name: string;
  image: string;
  category: string;
  priceCents?: number | null;
  availability: string;
  customizable?: boolean;
};

export type RecentProduct = {
  id: string;
  slug: string;
  name: string;
  image: string;
  category: string;
  priceCents?: number | null;
  availability: string;
  customizable?: boolean;
  demo?: boolean;
};

type DrawerTab = "sacola" | "favoritos";

type StorefrontContextValue = {
  bag: BagItem[];
  favorites: FavoriteItem[];
  recent: RecentProduct[];
  bagCount: number;
  drawerOpen: boolean;
  drawerTab: DrawerTab;
  openDrawer: (tab?: DrawerTab) => void;
  closeDrawer: () => void;
  setDrawerTab: (tab: DrawerTab) => void;
  addToBag: (item: Omit<BagItem, "key" | "quantity">, qty?: number) => void;
  removeFromBag: (key: string) => void;
  updateBagQty: (key: string, delta: number) => void;
  clearBag: () => void;
  isInBag: (slug: string, variant?: string) => BagItem | undefined;
  toggleFavorite: (item: FavoriteItem) => void;
  isFavorite: (slug: string) => boolean;
  trackRecent: (item: RecentProduct) => void;
  clearRecent: () => void;
};

const BAG_KEY = "kito:quote-bag:v1";
const FAV_KEY = "kito:favorites:v1";
const RECENT_KEY = "kito:recent:v1";

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

function makeBagKey(slug: string, variant?: string) {
  return `${slug}::${(variant || "").trim().toLowerCase()}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

function formatBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
}

export function StorefrontStateProvider({
  children,
  prices,
  whatsappConfigured,
  quotesEnabled,
  customEnabled,
}: {
  children: React.ReactNode;
  prices: boolean;
  whatsappConfigured: boolean;
  quotesEnabled: boolean;
  customEnabled: boolean;
}) {
  const [bag, setBag] = useState<BagItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [recent, setRecent] = useState<RecentProduct[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("sacola");
  const [toast, setToast] = useState<{ text: string; action?: DrawerTab } | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((text: string, action?: DrawerTab) => {
    setToast({ text, action });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => {
    setBag(readJson<BagItem[]>(BAG_KEY, []));
    setFavorites(readJson<FavoriteItem[]>(FAV_KEY, []));
    setRecent(readJson<RecentProduct[]>(RECENT_KEY, []));
    setHydrated(true);

    function onStorage(e: StorageEvent) {
      if (e.key === BAG_KEY) setBag(readJson<BagItem[]>(BAG_KEY, []));
      if (e.key === FAV_KEY) setFavorites(readJson<FavoriteItem[]>(FAV_KEY, []));
      if (e.key === RECENT_KEY) setRecent(readJson<RecentProduct[]>(RECENT_KEY, []));
    }
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(BAG_KEY, bag);
  }, [bag, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(FAV_KEY, favorites);
  }, [favorites, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(RECENT_KEY, recent);
  }, [recent, hydrated]);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  const openDrawer = useCallback((tab: DrawerTab = "sacola") => {
    setDrawerTab(tab);
    setDrawerOpen(true);
    setToast(null);
  }, []);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const addToBag = useCallback(
    (item: Omit<BagItem, "key" | "quantity">, qty = 1) => {
      const key = makeBagKey(item.slug, item.variant);
      setBag((prev) => {
        const idx = prev.findIndex((x) => x.key === key);
        if (idx >= 0) {
          return prev.map((x, i) =>
            i === idx ? { ...x, quantity: Math.min(999, x.quantity + qty) } : x
          );
        }
        return [...prev, { ...item, key, quantity: Math.max(1, qty) }];
      });
      showToast(`"${item.name}" adicionada à sacola de orçamento.`, "sacola");
    },
    [showToast]
  );

  const removeFromBag = useCallback((key: string) => {
    setBag((prev) => prev.filter((x) => x.key !== key));
  }, []);

  const updateBagQty = useCallback((key: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((x) => (x.key === key ? { ...x, quantity: x.quantity + delta } : x))
        .filter((x) => x.quantity > 0)
    );
  }, []);

  const clearBag = useCallback(() => setBag([]), []);

  const isInBag = useCallback(
    (slug: string, variant?: string) => {
      const key = makeBagKey(slug, variant);
      return bag.find((x) => x.key === key);
    },
    [bag]
  );

  const toggleFavorite = useCallback(
    (item: FavoriteItem) => {
      setFavorites((prev) => {
        const exists = prev.some((x) => x.slug === item.slug);
        if (exists) {
          showToast(`"${item.name}" removida dos favoritos.`);
          return prev.filter((x) => x.slug !== item.slug);
        }
        showToast(`"${item.name}" salva nos favoritos.`, "favoritos");
        return [item, ...prev.slice(0, 39)];
      });
    },
    [showToast]
  );

  const isFavorite = useCallback(
    (slug: string) => favorites.some((x) => x.slug === slug),
    [favorites]
  );

  const trackRecent = useCallback((item: RecentProduct) => {
    setRecent((prev) => [item, ...prev.filter((x) => x.slug !== item.slug)].slice(0, 8));
  }, []);

  const clearRecent = useCallback(() => setRecent([]), []);

  const bagCount = bag.reduce((sum, x) => sum + x.quantity, 0);

  const whatsappBagHref = (() => {
    if (!whatsappConfigured || bag.length === 0) return "/contato";
    const serialized = bag
      .slice(0, 12)
      .map((item) => `${item.slug}|${item.variant || ""}|${item.quantity}`)
      .join(";");
    return "/api/v1/contact?" + new URLSearchParams({ itens: serialized }).toString();
  })();

  const estimatedTotal =
    prices && bag.length > 0 && bag.every((x) => typeof x.priceCents === "number")
      ? bag.reduce((sum, x) => sum + (x.priceCents || 0) * x.quantity, 0)
      : null;

  return (
    <StorefrontContext.Provider
      value={{
        bag,
        favorites,
        recent,
        bagCount,
        drawerOpen,
        drawerTab,
        openDrawer,
        closeDrawer,
        setDrawerTab,
        addToBag,
        removeFromBag,
        updateBagQty,
        clearBag,
        isInBag,
        toggleFavorite,
        isFavorite,
        trackRecent,
        clearRecent,
      }}
    >
      {children}

      {toast && (
        <div className="kito-toast" role="status" aria-live="polite">
          <span>{toast.text}</span>
          {toast.action && (
            <button type="button" onClick={() => openDrawer(toast.action)}>
              {toast.action === "sacola" ? "Ver sacola" : "Ver favoritos"}
            </button>
          )}
        </div>
      )}

      {drawerOpen && (
        <div
          className="kito-drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDrawer();
          }}
        >
          <aside
            className="kito-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Sacola de orçamento e favoritos"
          >
            <div className="kito-drawer-head">
              <div>
                <h2>Sua lista</h2>
                <p>Salve peças para pedir orçamento juntas, sem precisar criar conta.</p>
              </div>
              <button
                type="button"
                className="kito-drawer-close"
                onClick={closeDrawer}
                aria-label="Fechar sua lista"
              >
                <X size={20} />
              </button>
            </div>

            <div className="kito-drawer-tabs" role="tablist" aria-label="Alternar entre sacola e favoritos">
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === "sacola"}
                className={drawerTab === "sacola" ? "is-active" : ""}
                onClick={() => setDrawerTab("sacola")}
              >
                <ShoppingBag size={16} />
                Sacola ({bagCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === "favoritos"}
                className={drawerTab === "favoritos" ? "is-active" : ""}
                onClick={() => setDrawerTab("favoritos")}
              >
                <Heart size={16} />
                Favoritos ({favorites.length})
              </button>
            </div>

            <div className="kito-drawer-body">
              {drawerTab === "sacola" ? (
                bag.length === 0 ? (
                  <div className="kito-drawer-empty">
                    <ShoppingBag size={36} />
                    <h3>Sua sacola de orçamento está vazia</h3>
                    <p>
                      Adicione peças do catálogo para enviar tudo de uma vez para nossa equipe analisar.
                    </p>
                    <Link className="btn navy" href="/catalogo" onClick={closeDrawer}>
                      Explorar catálogo
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                ) : (
                  <ul className="kito-bag-list">
                    {bag.map((item) => (
                      <li key={item.key} className="kito-bag-item">
                        <Link
                          href={"/produtos/" + item.slug}
                          className="kito-bag-thumb"
                          onClick={closeDrawer}
                        >
                          {item.image ? (
                            <img src={item.image} alt={item.name} />
                          ) : (
                            <Box size={26} />
                          )}
                        </Link>
                        <div className="kito-bag-info">
                          <Link href={"/produtos/" + item.slug} onClick={closeDrawer}>
                            <strong>{item.name}</strong>
                          </Link>
                          <small>
                            {item.variant ? `Variação: ${item.variant}` : item.category}
                          </small>
                          {prices && typeof item.priceCents === "number" && (
                            <span className="kito-bag-price">
                              {formatBRL(item.priceCents * item.quantity)}
                            </span>
                          )}
                          <div className="kito-bag-controls">
                            <div className="kito-qty" aria-label={`Quantidade de ${item.name}`}>
                              <button
                                type="button"
                                aria-label={`Diminuir quantidade de ${item.name}`}
                                onClick={() => updateBagQty(item.key, -1)}
                              >
                                <Minus size={14} />
                              </button>
                              <span>{item.quantity}</span>
                              <button
                                type="button"
                                aria-label={`Aumentar quantidade de ${item.name}`}
                                onClick={() => updateBagQty(item.key, 1)}
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            <button
                              type="button"
                              className="kito-bag-remove"
                              aria-label={`Remover ${item.name} da sacola`}
                              onClick={() => removeFromBag(item.key)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )
              ) : favorites.length === 0 ? (
                <div className="kito-drawer-empty">
                  <Heart size={36} />
                  <h3>Nenhum favorito salvo ainda</h3>
                  <p>
                    Toque no coração em qualquer peça do catálogo para guardar suas favoritas aqui.
                  </p>
                  <Link className="btn navy" href="/catalogo" onClick={closeDrawer}>
                    Ver peças do catálogo
                    <ArrowRight size={16} />
                  </Link>
                </div>
              ) : (
                <ul className="kito-bag-list">
                  {favorites.map((item) => (
                    <li key={item.slug} className="kito-bag-item">
                      <Link
                        href={"/produtos/" + item.slug}
                        className="kito-bag-thumb"
                        onClick={closeDrawer}
                      >
                        {item.image ? (
                          <img src={item.image} alt={item.name} />
                        ) : (
                          <Box size={26} />
                        )}
                      </Link>
                      <div className="kito-bag-info">
                        <Link href={"/produtos/" + item.slug} onClick={closeDrawer}>
                          <strong>{item.name}</strong>
                        </Link>
                        <small>{item.category}</small>
                        {prices && typeof item.priceCents === "number" && (
                          <span className="kito-bag-price">{formatBRL(item.priceCents)}</span>
                        )}
                        <div className="kito-bag-controls">
                          <button
                            type="button"
                            className="kito-mini-pill"
                            onClick={() => {
                              addToBag({
                                productId: item.id,
                                slug: item.slug,
                                name: item.name,
                                image: item.image,
                                category: item.category,
                                priceCents: item.priceCents,
                                availability: item.availability,
                              });
                              setDrawerTab("sacola");
                            }}
                          >
                            <ShoppingBag size={13} />
                            Colocar na sacola
                          </button>
                          <button
                            type="button"
                            className="kito-bag-remove"
                            aria-label={`Remover ${item.name} dos favoritos`}
                            onClick={() => toggleFavorite(item)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {drawerTab === "sacola" && bag.length > 0 && (
              <div className="kito-drawer-foot">
                {estimatedTotal !== null && (
                  <div className="kito-drawer-total">
                    <span>Estimativa de referência</span>
                    <strong>{formatBRL(estimatedTotal)}</strong>
                  </div>
                )}
                <p className="kito-drawer-note">
                  Os valores finais, cores e prazos são confirmados com a equipe no atendimento.
                </p>
                <div className="kito-drawer-actions">
                  {whatsappConfigured && (
                    <a
                      href={whatsappBagHref}
                      className="btn lime"
                      onClick={closeDrawer}
                    >
                      <WhatsAppIcon size={17} />
                      Enviar lista pelo WhatsApp
                    </a>
                  )}
                  {quotesEnabled && customEnabled && (
                    <Link
                      href="/personalizados?origem=sacola"
                      className="btn navy"
                      onClick={closeDrawer}
                    >
                      <WandSparkles size={17} />
                      Solicitar orçamento da sacola
                    </Link>
                  )}
                  <button type="button" className="kito-clear-link" onClick={clearBag}>
                    Limpar sacola
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </StorefrontContext.Provider>
  );
}

const noopState: StorefrontContextValue = {
  bag: [],
  favorites: [],
  recent: [],
  bagCount: 0,
  drawerOpen: false,
  drawerTab: "sacola",
  openDrawer: () => {},
  closeDrawer: () => {},
  setDrawerTab: () => {},
  addToBag: () => {},
  removeFromBag: () => {},
  updateBagQty: () => {},
  clearBag: () => {},
  isInBag: () => undefined,
  toggleFavorite: () => {},
  isFavorite: () => false,
  trackRecent: () => {},
  clearRecent: () => {},
};

export function useStorefrontState() {
  return useContext(StorefrontContext) ?? noopState;
}
