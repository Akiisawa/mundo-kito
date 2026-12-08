"use client";
import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X, Check, WandSparkles, LayoutGrid, RotateCcw } from "lucide-react";
import type { Category } from "@/modules/catalog";
import { resolveColorSwatch } from "@/lib/colors";
import { availability } from "./ProductCard";

type Props = {
  categories: Category[];
  facets: { materials: string[]; colors: string[] };
  values: Record<string, string>;
  prices: boolean;
};

function buildUrl(values: Record<string, string>, patch: Record<string, string | null>) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) {
    if (k !== "page" && v) next.set(k, v);
  }
  for (const [k, v] of Object.entries(patch)) {
    if (!v) next.delete(k);
    else next.set(k, v);
  }
  const qs = next.toString();
  return qs ? "/catalogo?" + qs : "/catalogo";
}

export default function Filters({ categories, facets, values, prices }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const topCategories = categories.filter((c) => !c.parentId);

  function submitModal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const [k, v] of form.entries()) {
      const str = String(v).trim();
      if (str) next.set(k, str);
    }
    const qs = next.toString();
    modal.current?.close();
    router.replace(qs ? "/catalogo?" + qs : "/catalogo", { scroll: false });
  }
  const activeParent = topCategories.find((c) => c.slug === values.category);
  const subCategories = activeParent
    ? categories.filter((c) => c.parentId === activeParent.id)
    : categories.filter((c) => c.parentId);

  const activeFilterCount = ["category", "subcategory", "availability", "material", "color", "customizable", "minPrice", "maxPrice"].filter(
    (k) => Boolean(values[k])
  ).length;

  const quickAvailability: [string, string][] = [
    ["ready", availability.ready],
    ["made_to_order", availability.made_to_order],
    ["inquire", availability.inquire],
  ];

  function modalFields() {
    return (
      <>
        <div className="filter-title">
          <SlidersHorizontal size={18} />
          <h2>Refinar busca</h2>
        </div>
        <label>
          Categoria
          <select name="category" defaultValue={values.category || ""}>
            <option value="">Todas as categorias</option>
            {topCategories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {categories.some((c) => c.parentId) && (
          <label>
            Subcategoria
            <select name="subcategory" defaultValue={values.subcategory || ""}>
              <option value="">Todas</option>
              {categories
                .filter((c) => c.parentId)
                .map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        <label>
          Disponibilidade
          <select name="availability" defaultValue={values.availability || ""}>
            <option value="">Todas as opções</option>
            {Object.entries(availability).map(([v, t]) => (
              <option value={v} key={v}>
                {t}
              </option>
            ))}
          </select>
        </label>
        {facets.materials.length > 0 && (
          <label>
            Material
            <select name="material" defaultValue={values.material || ""}>
              <option value="">Todos os materiais</option>
              {facets.materials.map((m) => (
                <option value={m} key={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        )}
        {facets.colors.length > 0 && (
          <label>
            Cor
            <select name="color" defaultValue={values.color || ""}>
              <option value="">Todas as cores</option>
              {facets.colors.map((c) => (
                <option value={c} key={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        )}
        {prices && (
          <fieldset>
            <legend>Faixa de preço (R$)</legend>
            <div className="range">
              <label>
                Mínimo
                <input type="number" min="0" step=".01" name="minPrice" defaultValue={values.minPrice} />
              </label>
              <label>
                Máximo
                <input type="number" min="0" step=".01" name="maxPrice" defaultValue={values.maxPrice} />
              </label>
            </div>
          </fieldset>
        )}
        <label className="check">
          <input type="checkbox" name="customizable" value="1" defaultChecked={values.customizable === "1"} />
          Permite personalização
        </label>
        <input type="hidden" name="q" value={values.q || ""} />
        <input type="hidden" name="sort" value={values.sort || ""} />
        <button className="btn navy">Aplicar filtros</button>
        <Link className="clear" href="/catalogo" scroll={false} onClick={() => modal.current?.close()}>
          Limpar filtros
        </Link>
      </>
    );
  }

  return (
    <section className="organic-filters" aria-label="Filtros do catálogo">
      {/* Visual illustrated category cards */}
      {topCategories.length > 0 && (
        <div className="cat-card-strip" role="list" aria-label="Filtrar por categoria">
          <Link
            role="listitem"
            href={buildUrl(values, { category: null, subcategory: null })}
            scroll={false}
            className={`cat-filter-card cat-filter-all${!values.category ? " is-active" : ""}`}
            aria-current={!values.category ? "true" : undefined}
          >
            <span className="cat-filter-icon">
              <LayoutGrid size={22} />
            </span>
            <strong>Todas</strong>
            {!values.category && (
              <span className="cat-filter-check" aria-hidden="true">
                <Check size={13} strokeWidth={3} />
              </span>
            )}
          </Link>

          {topCategories.map((c) => {
            const active = values.category === c.slug;
            return (
              <Link
                role="listitem"
                key={c.id}
                href={buildUrl(values, { category: active ? null : c.slug, subcategory: null })}
                scroll={false}
                className={`cat-filter-card${active ? " is-active" : ""}`}
                style={{ backgroundColor: c.color || "#eef4e8" }}
                aria-current={active ? "true" : undefined}
              >
                {c.image && <img src={c.image} alt="" loading="lazy" />}
                <strong>{c.name}</strong>
                {active && (
                  <span className="cat-filter-check" aria-hidden="true">
                    <Check size={13} strokeWidth={3} />
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {/* Subcategories if any */}
      {subCategories.length > 0 && (
        <div className="filter-pill-row" aria-label="Subcategorias">
          {subCategories.map((sub) => {
            const active = values.subcategory === sub.slug;
            return (
              <Link
                key={sub.id}
                href={buildUrl(values, { subcategory: active ? null : sub.slug })}
                scroll={false}
                className={`filter-pill${active ? " is-active" : ""}`}
              >
                {sub.name}
              </Link>
            );
          })}
        </div>
      )}

      {/* Organic visual controls: color swatches + tactile pills + refined modal */}
      <div className="organic-filter-bar">
        {facets.colors.length > 0 && (
          <div className="organic-group" aria-label="Filtrar por cor">
            <span className="organic-label">Cor</span>
            <div className="filter-swatches">
              {facets.colors.map((c) => {
                const sw = resolveColorSwatch(c);
                const active = values.color?.toLowerCase() === c.toLowerCase();
                if (sw.isColor) {
                  return (
                    <Link
                      key={c}
                      href={buildUrl(values, { color: active ? null : c })}
                      scroll={false}
                      className={`filter-swatch-dot${active ? " is-active" : ""}${sw.isLight ? " is-light" : ""}`}
                      aria-label={`Cor ${c}${active ? " (selecionada)" : ""}`}
                      title={c}
                    >
                      <span style={{ background: sw.background }}>
                        {active && <Check size={13} strokeWidth={3} />}
                      </span>
                    </Link>
                  );
                }
                return (
                  <Link
                    key={c}
                    href={buildUrl(values, { color: active ? null : c })}
                    scroll={false}
                    className={`filter-pill${active ? " is-active" : ""}`}
                  >
                    {c}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div className="organic-group" aria-label="Opções rápidas">
          <Link
            href={buildUrl(values, { customizable: values.customizable === "1" ? null : "1" })}
            scroll={false}
            className={`filter-pill${values.customizable === "1" ? " is-active" : ""}`}
          >
            <WandSparkles size={14} />
            Personalizável
          </Link>

          {quickAvailability.map(([key, label]) => {
            const active = values.availability === key;
            return (
              <Link
                key={key}
                href={buildUrl(values, { availability: active ? null : key })}
                scroll={false}
                className={`filter-pill${active ? " is-active" : ""}`}
              >
                {label}
              </Link>
            );
          })}

          {facets.materials.map((m) => {
            const active = values.material?.toLowerCase() === m.toLowerCase();
            return (
              <Link
                key={m}
                href={buildUrl(values, { material: active ? null : m })}
                scroll={false}
                className={`filter-pill${active ? " is-active" : ""}`}
              >
                {m}
              </Link>
            );
          })}

          <button
            type="button"
            className="filter-pill filter-more-btn"
            onClick={() => modal.current?.showModal()}
          >
            <SlidersHorizontal size={14} />
            Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>

          {activeFilterCount > 0 && (
            <Link
              href={values.q ? `/catalogo?q=${encodeURIComponent(values.q)}` : "/catalogo"}
              scroll={false}
              className="filter-reset"
            >
              <RotateCcw size={13} />
              Limpar
            </Link>
          )}
        </div>
      </div>

      <dialog aria-label="Filtros do catálogo" className="filter-modal" ref={modal}>
        <button
          type="button"
          className="close-dialog"
          aria-label="Fechar filtros"
          onClick={() => modal.current?.close()}
        >
          <X />
        </button>
        <form action="/catalogo" onSubmit={submitModal}>
          {modalFields()}
        </form>
      </dialog>
    </section>
  );
}

export function CatalogSort({ values, prices }: { values: Record<string, string>; prices: boolean }) {
  const router = useRouter();
  return (
    <label className="sort-control">
      Ordenar
      <select
        name="sort"
        value={values.sort || "featured"}
        onChange={(e) => {
          router.replace(buildUrl(values, { sort: e.target.value === "featured" ? null : e.target.value }), {
            scroll: false,
          });
        }}
      >
        <option value="featured">Destaques</option>
        <option value="name">Nome</option>
        <option value="newest">Mais recentes</option>
        {prices && (
          <>
            <option value="price-asc">Menor preço</option>
            <option value="price-desc">Maior preço</option>
          </>
        )}
      </select>
    </label>
  );
}

