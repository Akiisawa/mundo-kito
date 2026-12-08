"use client";
import { useState } from "react";
import {
  Plus,
  Search,
  Copy,
  Pencil,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Trash2,
  Star,
  Image as ImageIcon,
} from "lucide-react";
import { hexToRgb, resolveColorSwatch, rgbToHex } from "@/lib/colors";
import {
  avail,
  states,
  simple,
  FieldGrid,
  Panel,
  Upload,
  Pagination,
  FormActions,
  LoadState,
  useApi,
  useLoad,
  useSubmit,
  type FieldSpec,
  type Fields,
  type FormValue,
} from "./shared";

type Category = Fields & { id: string; name: string; product_count?: number };
type Variant = Fields & { id: string; name: string };
type Picture = Fields & { url: string; alt: string };
type Option = { name: string; value: string };
type VariantRow = { fields: Variant; options: Option[] };
type ProductDTO = {
  id?: string;
  category_ids: string[];
  materials: string[];
  tags: string[];
  images: Picture[];
  variants: (Variant & { options: Option[] })[];
  assets: { kind: string; url: string }[];
};
type ProductRow = {
  id: string;
  name: string;
  sku: string;
  slug?: string;
  status: string;
  availability?: string;
  featured: boolean;
  position: number;
  price_cents?: number | null;
  image?: string;
  variant_count?: number;
};

const PRESET_FILAMENTS = [
  "Turquesa",
  "Verde",
  "Verde-limão",
  "Amarelo",
  "Azul",
  "Azul marinho",
  "Vermelho",
  "Rosa",
  "Roxo",
  "Laranja",
  "Terracota",
  "Branco",
  "Preto",
  "Cinza",
  "Arco-íris",
];

const CATEGORY_COLORS = ["#A4D52A", "#16B4BA", "#FFC329", "#142D50", "#F2B69E", "#E8ABB9", "#D0BBE4", "#A2D7E9"];

const base: Fields = {
  status: "draft",
  availability: "inquire",
  position: 0,
  featured: false,
  demo: false,
  customizable: false,
};
const required = (key: string, label: string): FieldSpec => ({ key, label, required: true });
const availField: FieldSpec = { key: "availability", label: "Disponibilidade", type: "select", options: avail };
const statusField: FieldSpec = { key: "status", label: "Status", type: "select", options: states };
const flags: FieldSpec[] = [
  simple("customizable", "Permite personalização", "check"),
  simple("featured", "Exibir em destaque", "check"),
  simple("demo", "Conteúdo demonstrativo", "check"),
];
const imageInfo = [required("url", "Endereço da foto"), required("alt", "Descrição acessível")];
const extra = [
  simple("price_cents", "Preço (R$)", "currency"),
  simple("promo_price_cents", "Promocional (R$)", "currency"),
  simple("dimensions", "Dimensões"),
  simple("weight_grams", "Peso (g)", "number"),
  simple("print_minutes", "Impressão (min)", "number"),
  simple("production_time", "Prazo de produção"),
  simple("care", "Cuidados", "area"),
  simple("additional_info", "Outras informações", "area"),
];
const seo = [simple("seo_title", "Título para busca"), simple("seo_description", "Descrição para busca", "area")];

const update = <T,>(rows: T[], index: number, value: T) => rows.map((r, i) => (i === index ? value : r));
const move = <T,>(rows: T[], index: number, delta: number) => {
  const target = index + delta;
  if (target < 0 || target >= rows.length) return rows;
  const copy = [...rows];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
};
const names = (val: string) => [...new Set(val.split(",").map((v) => v.trim()).filter(Boolean))];
const toSlug = (val: string) =>
  val
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
const fmtPrice = (cents?: number | null) =>
  cents == null ? "—" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);

export function Products() {
  const [edit, setEdit] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState("published");

  const params = new URLSearchParams({ q: term, status, page: String(page) });
  const { data, error, reload } = useLoad<{ items: ProductRow[]; total: number }>("products?" + params);
  const cats = useLoad<Category[]>("categories");
  const api = useApi();
  const action = useSubmit();

  const close = () => {
    setEdit(null);
    setSelected([]);
    reload();
  };

  if (edit && cats.data) {
    return edit === "new" ? (
      <ProductEditor cats={cats.data} close={close} />
    ) : (
      <EditLoaded id={edit} cats={cats.data} close={close} />
    );
  }

  return (
    <>
      <div className="ka-toolbar">
        <form
          className="ka-search-form"
          onSubmit={(e) => {
            e.preventDefault();
            setTerm(q);
            setPage(1);
            setSelected([]);
          }}
        >
          <label>
            Pesquisar produto
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, slug ou SKU" />
          </label>
          <button className="ka-icon-btn">
            <Search size={15} />
            Pesquisar
          </button>
        </form>

        <button className="ka-primary ka-icon-btn" disabled={!cats.data} onClick={() => setEdit("new")}>
          <Plus size={16} />
          Novo produto
        </button>
      </div>

      <div className="ka-chip-row" role="group" aria-label="Filtrar por status">
        {[["", "Todos"], ...Object.entries(states)].map(([k, label]) => (
          <button
            key={k || "all"}
            type="button"
            className={`ka-chip${status === k ? " is-active" : ""}`}
            onClick={() => {
              setStatus(k);
              setPage(1);
              setSelected([]);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {action.feedback}
      {cats.error && <LoadState error={cats.error} reload={cats.reload} />}

      {selected.length > 0 && (
        <div className="ka-bulk-bar">
          <strong>{selected.length} produto(s) selecionado(s)</strong>
          <label>
            Alterar status para
            <select value={bulk} onChange={(e) => setBulk(e.target.value)}>
              {Object.entries(states).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <button
            className="ka-primary"
            disabled={action.busy}
            onClick={() =>
              void action.run(async () => {
                await api("products/bulk", "POST", { ids: selected, status: bulk });
                close();
              }, "Status atualizado.")
            }
          >
            Aplicar status
          </button>
          <button type="button" onClick={() => setSelected([])}>
            Limpar seleção
          </button>
        </div>
      )}

      {!data ? (
        <LoadState error={error} reload={reload} />
      ) : (
        <>
          <div className="ka-table">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input
                      aria-label="Selecionar página"
                      type="checkbox"
                      checked={!!data.items.length && data.items.every((p) => selected.includes(p.id))}
                      onChange={(e) => setSelected(e.target.checked ? data.items.map((p) => p.id) : [])}
                    />
                  </th>
                  <th>Produto</th>
                  <th>Status</th>
                  <th>Disponibilidade</th>
                  <th>Preço</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={"Selecionar " + p.name}
                        checked={selected.includes(p.id)}
                        onChange={(e) =>
                          setSelected(e.target.checked ? [...selected, p.id] : selected.filter((i) => i !== p.id))
                        }
                      />
                    </td>
                    <td>
                      <div className="ka-prod-cell">
                        <div className="ka-thumb">
                          {p.image ? <img src={p.image} alt="" loading="lazy" /> : <ImageIcon size={18} />}
                        </div>
                        <div>
                          <b>
                            {p.name}
                            {p.featured && (
                              <Star size={13} className="ka-star" aria-label="Destaque" />
                            )}
                          </b>
                          <small>
                            {p.sku}
                            {typeof p.variant_count === "number" && p.variant_count > 0
                              ? ` · ${p.variant_count} var.`
                              : ""}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`ka-pill ka-st-${p.status}`}>{states[p.status]}</span>
                    </td>
                    <td>{p.availability ? avail[p.availability] : "—"}</td>
                    <td>{fmtPrice(p.price_cents)}</td>
                    <td>
                      <div className="ka-row-actions">
                        <button
                          className="ka-mini-btn"
                          disabled={!cats.data}
                          onClick={() => setEdit(p.id)}
                          title="Editar produto"
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          className="ka-mini-btn"
                          disabled={action.busy}
                          title={p.status === "published" ? "Mover para rascunho" : "Publicar na vitrine"}
                          onClick={() =>
                            void action.run(async () => {
                              const nextStatus = p.status === "published" ? "draft" : "published";
                              await api("products/bulk", "POST", { ids: [p.id], status: nextStatus });
                              reload();
                            }, p.status === "published" ? "Movido para rascunho." : "Produto publicado.")
                          }
                        >
                          {p.status === "published" ? <EyeOff size={14} /> : <Eye size={14} />}
                          {p.status === "published" ? "Ocultar" : "Publicar"}
                        </button>
                        <button
                          className="ka-mini-btn"
                          disabled={action.busy}
                          title="Duplicar como rascunho"
                          onClick={() =>
                            void action.run(async () => {
                              const r = (await api("products/" + p.id + "/duplicate", "POST", {})) as { id: string };
                              setEdit(r.id);
                            })
                          }
                        >
                          <Copy size={14} />
                          Duplicar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.items.length && <p className="ka-empty-chart">Nenhum produto encontrado.</p>}
          <Pagination
            page={page}
            size={30}
            total={data.total}
            onChange={(p) => {
              setPage(p);
              setSelected([]);
            }}
          />
        </>
      )}
    </>
  );
}

function EditLoaded({ id, cats, close }: { id: string; cats: Category[]; close: () => void }) {
  const { data, error, reload } = useLoad<ProductDTO>("products/" + id);
  return data ? <ProductEditor initial={data} cats={cats} close={close} /> : <LoadState error={error} reload={reload} />;
}

function ProductEditor({ initial, cats, close }: { initial?: ProductDTO; cats: Category[]; close: () => void }) {
  const api = useApi();
  const save = useSubmit();
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.id));
  const [fields, setFields] = useState<Fields>(() => ({
    ...base,
    ...(Object.fromEntries(
      Object.entries(initial || {}).filter(([, v]) => v === null || ["number", "string", "boolean"].includes(typeof v))
    ) as Fields),
  }));
  const [catIds, setCatIds] = useState(initial?.category_ids || []);
  const [materials, setMat] = useState((initial?.materials || []).join(", "));
  const [tags, setTags] = useState((initial?.tags || []).join(", "));
  const [variants, setVariants] = useState<VariantRow[]>(
    (initial?.variants || []).map((v) => {
      const { options, ...rest } = v;
      return { fields: rest as Variant, options: options || [] };
    })
  );
  const [images, setImgs] = useState<Picture[]>(initial?.images || []);
  const [assets, setAssets] = useState(initial?.assets || []);

  const change = (key: string, v: FormValue) => {
    if (key === "slug") setSlugTouched(true);
    setFields((p) => {
      const next = { ...p, [key]: v };
      if (key === "name" && !slugTouched && typeof v === "string") {
        next.slug = toSlug(v);
      }
      return next;
    });
  };

  return (
    <form
      className="ka-editor-card"
      onSubmit={(e) => {
        e.preventDefault();
        void save.run(async () => {
          await api("products" + (initial?.id ? "/" + initial.id : ""), initial ? "PUT" : "POST", {
            ...fields,
            category_ids: catIds,
            materials: names(materials),
            tags: names(tags),
            variants: variants.map((v) => ({ ...v.fields, options: v.options })),
            images,
            assets,
          });
          close();
        });
      }}
    >
      <div className="ka-editor-head">
        <h2>{initial ? "Editar produto" : "Novo produto"}</h2>
        <button type="button" onClick={close}>
          Voltar à lista
        </button>
      </div>

      <FieldGrid
        specs={[
          required("name", "Nome"),
          required("slug", "Endereço (slug)"),
          required("sku", "SKU"),
          statusField,
          availField,
          simple("position", "Ordem", "number"),
          simple("summary", "Resumo", "area"),
          simple("description", "Descrição", "area"),
          ...flags,
        ]}
        value={fields}
        change={change}
      />

      <Panel title="Classificação e fabricação" open>
        <fieldset>
          <legend>Categorias</legend>
          <div className="ka-check-grid">
            {cats.map((c) => (
              <label className="ka-check" key={c.id}>
                <input
                  type="checkbox"
                  checked={catIds.includes(c.id)}
                  onChange={(e) =>
                    setCatIds(e.target.checked ? [...catIds, c.id] : catIds.filter((id) => id !== c.id))
                  }
                />
                <i className="ka-dot" style={{ background: String(c.color || "#A4D52A") }} />
                {c.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="ka-grid">
          <label>
            Materiais separados por vírgula
            <input value={materials} onChange={(e) => setMat(e.target.value)} placeholder="PLA, PETG, Resina" />
          </label>
          <label>
            Palavras-chave separadas por vírgula
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="presente, miniatura, geek" />
          </label>
        </div>
        <FieldGrid specs={extra} value={fields} change={change} />
      </Panel>

      <Panel title={"Variações e cores (" + variants.length + ")"} open={variants.length > 0}>
        {variants.map((v, i) => {
          const preview = resolveColorSwatch(String(v.fields.color || ""), String(v.fields.name || ""));
          return (
            <fieldset key={v.fields.id} className="ka-subcard">
              <legend>
                {preview.isColor && <i className="ka-dot" style={{ background: preview.background }} />}
                Variação {i + 1} {v.fields.name ? `· ${v.fields.name}` : ""}
              </legend>

              <div className="ka-palette-bar">
                <span>Cor rápida:</span>
                {PRESET_FILAMENTS.map((preset) => {
                  const sw = resolveColorSwatch(preset);
                  const active = String(v.fields.color || "").toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      title={preset}
                      aria-label={"Usar cor " + preset}
                      className={`ka-swatch-mini${active ? " is-active" : ""}`}
                      style={{ background: sw.background }}
                      onClick={() =>
                        setVariants(
                          update(variants, i, {
                            ...v,
                            fields: {
                              ...v.fields,
                              color: preset,
                              name: v.fields.name || preset,
                            },
                          })
                        )
                      }
                    />
                  );
                })}
              </div>

              <div className="ka-color-tools">
                <label className="ka-wheel-label" title="Escolher qualquer cor no seletor visual">
                  <span>Seletor livre</span>
                  <input
                    type="color"
                    value={preview.hex || "#16B4BA"}
                    onChange={(e) => {
                      const hex = e.target.value.toUpperCase();
                      setVariants(
                        update(variants, i, {
                          ...v,
                          fields: { ...v.fields, color: hex, name: v.fields.name || hex },
                        })
                      );
                    }}
                  />
                </label>
                <div className="ka-rgb-inputs" aria-label="Valores RGB da cor">
                  {(["R", "G", "B"] as const).map((channel, chIdx) => {
                    const currentRgb = hexToRgb(preview.hex || "#16B4BA") || [22, 180, 186];
                    return (
                      <label key={channel}>
                        <span>{channel}</span>
                        <input
                          type="number"
                          min={0}
                          max={255}
                          value={currentRgb[chIdx]}
                          onChange={(e) => {
                            const next: [number, number, number] = [...currentRgb] as [number, number, number];
                            next[chIdx] = Math.max(0, Math.min(255, Number(e.target.value) || 0));
                            const hex = rgbToHex(next[0], next[1], next[2]);
                            setVariants(
                              update(variants, i, {
                                ...v,
                                fields: { ...v.fields, color: hex, name: v.fields.name || hex },
                              })
                            );
                          }}
                        />
                      </label>
                    );
                  })}
                </div>
                <span className="ka-color-hint">
                  Aceita nome, <code>#HEX</code>, <code>rgb(r,g,b)</code>, <code>hsl(...)</code> ou <code>Arco-íris</code>
                </span>
              </div>

              <FieldGrid
                specs={[
                  required("name", "Nome"),
                  required("sku", "SKU"),
                  simple("color", "Cor (nome, #HEX, RGB ou Arco-íris)"),
                  simple("price_cents", "Preço (R$)", "currency"),
                  simple("dimensions", "Dimensões"),
                  availField,
                ]}
                value={v.fields}
                change={(k, x) => setVariants(update(variants, i, { ...v, fields: { ...v.fields, [k]: x } }))}
              />

              {v.options.map((o, j) => (
                <div className="ka-row" key={j}>
                  <label>
                    Opção
                    <input
                      value={o.name}
                      required
                      onChange={(e) =>
                        setVariants(update(variants, i, { ...v, options: update(v.options, j, { ...o, name: e.target.value }) }))
                      }
                    />
                  </label>
                  <label>
                    Valor
                    <input
                      value={o.value}
                      required
                      onChange={(e) =>
                        setVariants(update(variants, i, { ...v, options: update(v.options, j, { ...o, value: e.target.value }) }))
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setVariants(update(variants, i, { ...v, options: v.options.filter((_, k) => k !== j) }))}
                  >
                    Remover opção
                  </button>
                </div>
              ))}

              <div className="ka-actions">
                <button
                  type="button"
                  onClick={() => setVariants(update(variants, i, { ...v, options: [...v.options, { name: "", value: "" }] }))}
                >
                  Adicionar opção
                </button>
                <button
                  type="button"
                  className="ka-danger"
                  onClick={() => {
                    setVariants(variants.filter((_, k) => k !== i));
                    setImgs(images.map((im) => (im.variant_id === v.fields.id ? { ...im, variant_id: null } : im)));
                  }}
                >
                  <Trash2 size={14} />
                  Remover variação
                </button>
              </div>
            </fieldset>
          );
        })}
        <button
          type="button"
          className="ka-icon-btn"
          onClick={() =>
            setVariants([
              ...variants,
              {
                fields: {
                  id: crypto.randomUUID(),
                  name: "",
                  sku: fields.sku ? `${fields.sku}-V${variants.length + 1}` : "",
                  availability: "inquire",
                },
                options: [],
              },
            ])
          }
        >
          <Plus size={15} />
          Nova variação
        </button>
      </Panel>

      <Panel title={"Fotografias (" + images.length + ")"} open={images.length > 0}>
        {images.map((im, i) => (
          <fieldset key={i} className="ka-subcard ka-photo-item">
            <legend>{i === 0 ? "Imagem principal (capa)" : "Imagem " + (i + 1)}</legend>
            <div className="ka-photo-edit-row">
              <div className="ka-photo-preview">
                {im.url ? <img src={im.url} alt={im.alt || ""} /> : <ImageIcon size={24} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <FieldGrid
                  specs={[
                    ...imageInfo,
                    {
                      key: "variant_id",
                      label: "Variação associada",
                      type: "select",
                      options: {
                        "": "Todas",
                        ...Object.fromEntries(variants.map((v, j) => [v.fields.id, v.fields.name || "Variação " + (j + 1)])),
                      },
                    },
                  ]}
                  value={im}
                  change={(k, v) => setImgs(update(images, i, { ...im, [k]: v }))}
                />
              </div>
            </div>
            <div className="ka-actions">
              <button type="button" disabled={i === 0} onClick={() => setImgs(move(images, i, -1))}>
                <ArrowUp size={14} /> Subir
              </button>
              <button type="button" disabled={i === images.length - 1} onClick={() => setImgs(move(images, i, 1))}>
                <ArrowDown size={14} /> Descer
              </button>
              <button type="button" disabled={i === 0} onClick={() => setImgs([im, ...images.filter((_, k) => k !== i)])}>
                Tornar principal
              </button>
              <button type="button" className="ka-danger" onClick={() => setImgs(images.filter((_, k) => k !== i))}>
                <Trash2 size={14} /> Remover
              </button>
            </div>
          </fieldset>
        ))}
        <div className="ka-actions">
          <Upload onUpload={(url) => setImgs((prev) => [...prev, { url, alt: String(fields.name || "") }])} />
          <button type="button" onClick={() => setImgs([...images, { url: "", alt: String(fields.name || "") }])}>
            Adicionar por endereço
          </button>
        </div>
      </Panel>

      <Panel title="Vídeos e modelos 3D">
        {assets.map((a, i) => (
          <div className="ka-row" key={i}>
            <label>
              Tipo
              <select
                value={a.kind}
                onChange={(e) => setAssets(update(assets, i, { ...a, kind: e.target.value }))}
              >
                <option value="model">Modelo GLB/GLTF</option>
                <option value="video">Vídeo</option>
              </select>
            </label>
            <label>
              Endereço HTTPS
              <input
                required
                value={a.url}
                onChange={(e) => setAssets(update(assets, i, { ...a, url: e.target.value }))}
              />
            </label>
            <button type="button" className="ka-danger" onClick={() => setAssets(assets.filter((_, k) => k !== i))}>
              Remover
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setAssets([...assets, { kind: "model", url: "" }])}>
          Adicionar mídia
        </button>
      </Panel>

      <Panel title="Busca e compartilhamento (SEO)">
        <FieldGrid specs={seo} value={fields} change={change} />
      </Panel>

      {save.feedback}
      <FormActions busy={save.busy} cancel={close} />
    </form>
  );
}

export function Categories() {
  const [edit, setEdit] = useState<Category | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const { data, error, reload } = useLoad<Category[]>("categories");
  const api = useApi();
  const save = useSubmit();

  if (!data) return <LoadState error={error} reload={reload} />;

  if (edit) {
    return (
      <form
        className="ka-editor-card"
        onSubmit={(e) => {
          e.preventDefault();
          void save.run(async () => {
            await api("categories" + (edit.id ? "/" + edit.id : ""), edit.id ? "PUT" : "POST", edit);
            setEdit(null);
            reload();
          });
        }}
      >
        <div className="ka-editor-head">
          <h2>{edit.id ? "Editar categoria" : "Nova categoria"}</h2>
          <button type="button" onClick={() => setEdit(null)}>
            Voltar à lista
          </button>
        </div>

        <div className="ka-palette-bar">
          <span>Cores sugeridas:</span>
          {CATEGORY_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={"Cor " + hex}
              className={`ka-swatch-mini${String(edit.color).toUpperCase() === hex ? " is-active" : ""}`}
              style={{ background: hex }}
              onClick={() => setEdit({ ...edit, color: hex })}
            />
          ))}
        </div>

        <FieldGrid
          specs={[
            required("name", "Nome"),
            required("slug", "Endereço (slug)"),
            simple("description", "Descrição", "area"),
            simple("image", "Endereço da imagem"),
            simple("color", "Cor de destaque", "color"),
            {
              key: "parent_id",
              label: "Categoria superior",
              type: "select",
              options: {
                "": "Nenhuma",
                ...Object.fromEntries(data.filter((c) => c.id !== edit.id).map((c) => [c.id, c.name])),
              },
            },
            simple("position", "Ordem", "number"),
            simple("active", "Ativa", "check"),
            simple("featured", "Em destaque", "check"),
            simple("demo", "Demonstrativa", "check"),
            ...seo,
          ]}
          value={edit}
          change={(k, v) => {
            if (k === "slug") setSlugTouched(true);
            setEdit((prev) => {
              if (!prev) return prev;
              const next = { ...prev, [k]: v };
              if (k === "name" && !slugTouched && !prev.id && typeof v === "string") {
                next.slug = toSlug(v);
              }
              return next;
            });
          }}
        />
        <Upload onUpload={(image) => setEdit({ ...edit, image })} />
        {save.feedback}
        <FormActions busy={save.busy} cancel={() => setEdit(null)} />
      </form>
    );
  }

  return (
    <>
      <div className="ka-toolbar">
        <p className="ka-muted">{data.length} categoria(s) cadastrada(s)</p>
        <button
          className="ka-primary ka-icon-btn"
          onClick={() => {
            setSlugTouched(false);
            setEdit({ id: "", name: "", active: true, color: "#A4D52A", position: data.length });
          }}
        >
          <Plus size={16} />
          Nova categoria
        </button>
      </div>
      <div className="ka-table">
        <table>
          <thead>
            <tr>
              <th>Categoria</th>
              <th>Superior</th>
              <th>Peças</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="ka-prod-cell">
                    <div className="ka-thumb" style={{ background: String(c.color || "#eaf0e9") }}>
                      {c.image ? <img src={String(c.image)} alt="" loading="lazy" /> : <ImageIcon size={18} />}
                    </div>
                    <div>
                      <b>{c.name}</b>
                      <small>
                        <i className="ka-dot" style={{ background: String(c.color || "#A4D52A") }} />{" "}
                        {String(c.slug || "")}
                      </small>
                    </div>
                  </div>
                </td>
                <td>{data.find((p) => p.id === c.parent_id)?.name || "—"}</td>
                <td>{c.product_count ?? 0}</td>
                <td>
                  <span className={`ka-pill ${c.active ? "ka-st-published" : "ka-st-archived"}`}>
                    {c.active ? "Ativa" : "Oculta"}
                  </span>
                </td>
                <td>
                  <button
                    className="ka-mini-btn"
                    onClick={() => {
                      setSlugTouched(true);
                      setEdit(c);
                    }}
                  >
                    <Pencil size={14} />
                    Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
