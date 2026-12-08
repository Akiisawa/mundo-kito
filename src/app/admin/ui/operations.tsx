"use client";
import { useState } from "react";
import {
  Search,
  Lock,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Paperclip,
  ArrowLeft,
  Pencil,
  Check,
  Snowflake,
  Sparkles,
} from "lucide-react";
import {
  parseShowcaseProjects,
  parseTestimonials,
  type ShowcaseProject,
  type Testimonial,
} from "@/modules/settings/showcase";
import {
  FieldGrid,
  FormActions,
  Panel,
  Upload,
  LoadState,
  Pagination,
  simple,
  useApi,
  useLoad,
  useSubmit,
  type Fields,
  type FieldSpec,
} from "./shared";

type Config = {
  flags: Record<string, boolean>;
  settings: Record<string, string>;
  blocks: Fields[];
  banners: Fields[];
  faqs: Fields[];
};

const settingLabels: Record<string, string> = {
  businessName: "Nome comercial",
  businessInfo: "Informações comerciais",
  whatsapp: "WhatsApp com país e DDD",
  email: "E-mail de contato",
  phone: "Telefone",
  address: "Endereço",
  hours: "Horário de atendimento",
  instagram: "Instagram (HTTPS)",
  facebook: "Facebook (HTTPS)",
  siteUrl: "Endereço público (HTTPS)",
  timezone: "Fuso horário",
  capacityNotice: "Aviso de capacidade ou prazo",
  dailyQuoteLimit: "Solicitações por dia (0 para ilimitado)",
  privacy: "Política de privacidade",
  terms: "Termos de uso",
};

const flagItems: { key: string; label: string; desc: string }[] = [
  { key: "catalogEnabled", label: "Catálogo ativo", desc: "Exibe categorias, busca e páginas de produtos na vitrine pública." },
  { key: "whatsappEnabled", label: "Contato pelo WhatsApp", desc: "Habilita o botão de WhatsApp contextualizado com nome da peça e variação." },
  { key: "quoteRequestsEnabled", label: "Receber consultas e orçamentos", desc: "Permite o envio de formulários de atendimento pelo site." },
  { key: "customOrdersEnabled", label: "Receber projetos personalizados", desc: "Habilita a página /personalizados para ideias sob medida." },
  { key: "showProductPrices", label: "Exibir preços cadastrados", desc: "Mostra preços e filtro de faixa de valor quando informados no produto." },
];

const futureModules = [
  "Carrinho de compras",
  "Checkout online",
  "Pagamentos (Pix / Cartão)",
  "Cálculo de frete",
  "Contas de clientes",
];

const features = ["Catálogo e capacidade", "Empresa e contatos", "Blocos, banners e FAQ", "Galeria e Depoimentos"];

const move = <T,>(rows: T[], index: number, delta: number) => {
  const target = index + delta;
  if (target < 0 || target >= rows.length) return rows;
  const copy = [...rows];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy.map((item, i) => ({ ...(item as Fields), position: i } as T));
};

export function Configuration() {
  const { data, error, reload } = useLoad<Config>("settings");
  return data ? <SettingsEditor initial={data} /> : <LoadState error={error} reload={reload} />;
}

function SettingsEditor({ initial }: { initial: Config }) {
  const [conf, setConf] = useState(initial);
  const [tab, setTab] = useState(features[0]);
  const [projects, setProjects] = useState<ShowcaseProject[]>(() =>
    parseShowcaseProjects(initial.settings.showcaseProjects)
  );
  const [testimonials, setTestimonials] = useState<Testimonial[]>(() =>
    parseTestimonials(initial.settings.testimonials)
  );
  const [xmasBusy, setXmasBusy] = useState(false);
  const [xmasNotice, setXmasNotice] = useState("");
  const [xmasError, setXmasError] = useState("");
  const api = useApi();
  const submit = useSubmit();

  const christmasActive = conf.settings.christmasMode === "true";
  const christmasSnow = conf.settings.christmasSnowEnabled !== "false";

  async function persistChristmasPatch(patch: Record<string, string>, successMsg: string) {
    setXmasBusy(true);
    setXmasError("");
    setXmasNotice("");
    const prevSettings = conf.settings;
    setConf((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    try {
      await api("settings", "PUT", { settings: patch });
      setXmasNotice(successMsg);
    } catch (e) {
      setConf((prev) => ({ ...prev, settings: prevSettings }));
      setXmasError((e as Error).message || "Não foi possível atualizar o tema de Natal.");
    } finally {
      setXmasBusy(false);
    }
  }

  const setKeys = (keys: string[]) =>
    keys.map(
      (k) =>
        ({
          key: k,
          label: settingLabels[k],
          type: ["businessInfo", "capacityNotice", "privacy", "terms"].includes(k)
            ? "area"
            : k === "email"
              ? "email"
              : k === "dailyQuoteLimit"
                ? "number"
                : undefined,
        }) as FieldSpec
    );

  const setRows = (kind: "blocks" | "faqs" | "banners", rows: Fields[]) => setConf((p) => ({ ...p, [kind]: rows }));

  const renderRows = (kind: "blocks" | "faqs" | "banners", title: string, fields: FieldSpec[], empty: Fields) => (
    <Panel title={`${title} (${conf[kind].length})`} open={kind === "blocks"}>
      {conf[kind].map((row, index) => (
        <fieldset key={index} className="ka-subcard">
          <legend>{String(row.title || row.question || title + " " + (index + 1))}</legend>
          <FieldGrid
            specs={fields}
            value={row}
            change={(k, v) => setRows(kind, conf[kind].map((r, i) => (i === index ? { ...r, [k]: v } : r)))}
          />
          <div className="ka-actions">
            <button type="button" disabled={index === 0} onClick={() => setRows(kind, move(conf[kind], index, -1))}>
              <ArrowUp size={14} /> Subir
            </button>
            <button
              type="button"
              disabled={index === conf[kind].length - 1}
              onClick={() => setRows(kind, move(conf[kind], index, 1))}
            >
              <ArrowDown size={14} /> Descer
            </button>
            <button
              type="button"
              className="ka-danger"
              onClick={() => setRows(kind, conf[kind].filter((_, i) => i !== index))}
            >
              <Trash2 size={14} /> Remover
            </button>
          </div>
        </fieldset>
      ))}
      <button
        type="button"
        className="ka-icon-btn"
        onClick={() => setRows(kind, [...conf[kind], { ...empty, enabled: true, position: conf[kind].length }])}
      >
        <Plus size={15} />
        Adicionar item
      </button>
    </Panel>
  );

  const order = [simple("position", "Ordem", "number"), simple("enabled", "Visível", "check")];

  return (
    <form
      className="ka-editor-card"
      onSubmit={(e) => {
        e.preventDefault();
        void submit.run(async () => {
          const payload: Config = {
            ...conf,
            settings: {
              ...conf.settings,
              showcaseProjects: JSON.stringify(projects),
              testimonials: JSON.stringify(testimonials),
            },
          };
          await api("settings", "PUT", payload);
        }, "Configurações salvas com sucesso.");
      }}
    >
      <div className="ka-tabs" role="tablist">
        {features.map((t) => (
          <button type="button" key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === features[0] ? (
        <>
          <h2>Operação do catálogo</h2>
          <div className="ka-switch-list">
            {flagItems.map((item) => (
              <label key={item.key} className="ka-switch-row">
                <div>
                  <strong>{item.label}</strong>
                  <small>{item.desc}</small>
                </div>
                <span className="ka-switch">
                  <input
                    type="checkbox"
                    checked={!!conf.flags[item.key]}
                    onChange={(e) => setConf({ ...conf, flags: { ...conf.flags, [item.key]: e.target.checked } })}
                  />
                  <i />
                </span>
              </label>
            ))}

            <label className="ka-switch-row">
              <div>
                <strong>Ocultar peças indisponíveis</strong>
                <small>Esconde automaticamente produtos marcados como indisponíveis ou descontinuados.</small>
              </div>
              <span className="ka-switch">
                <input
                  type="checkbox"
                  checked={conf.settings.hideUnavailable === "true"}
                  onChange={(e) =>
                    setConf({ ...conf, settings: { ...conf.settings, hideUnavailable: String(e.target.checked) } })
                  }
                />
                <i />
              </span>
            </label>
          </div>

          <h3>Capacidade produtiva</h3>
          <FieldGrid
            specs={setKeys(["capacityNotice", "dailyQuoteLimit"])}
            value={conf.settings}
            change={(k, v) => setConf({ ...conf, settings: { ...conf.settings, [k]: String(v ?? "") } })}
          />

          <div className={`ka-xmas-card${christmasActive ? " is-active" : ""}`}>
            <div className="ka-xmas-head">
              <div className="ka-xmas-brand">
                <img
                  src={christmasActive ? "/brand/kito-natal.webp" : "/brand/kito.webp"}
                  alt={christmasActive ? "Logo de Natal Mundo Kito" : "Logo padrão Mundo Kito"}
                  width={68}
                  height={68}
                />
                <div>
                  <span className="ka-xmas-eyebrow">
                    <Snowflake size={14} /> TEMA SAZONAL DA VITRINE
                  </span>
                  <h3>Versão de Natal</h3>
                  <p>
                    Ative ou desative o visual natalino da vitrine pública: troca a logo para a versão de Natal, aplica a
                    paleta festiva, faixa no topo e flocos suaves de neve. A ativação é aplicada imediatamente.
                  </p>
                </div>
              </div>
              <span className={`ka-pill ${christmasActive ? "ka-st-published" : "ka-st-archived"}`}>
                {xmasBusy ? "Aplicando…" : christmasActive ? "Natal ativo" : "Visual padrão"}
              </span>
            </div>

            <div className="ka-switch-list">
              <label className="ka-switch-row">
                <div>
                  <strong>Ativar versão de Natal na vitrine</strong>
                  <small>
                    Troca a logo para a versão natalina, aplica paleta de Natal, faixa especial no topo e selo festivo.
                  </small>
                </div>
                <span className="ka-switch">
                  <input
                    type="checkbox"
                    disabled={xmasBusy}
                    checked={christmasActive}
                    onChange={(e) => {
                      const next = e.target.checked;
                      void persistChristmasPatch(
                        {
                          christmasMode: String(next),
                          christmasSnowEnabled: conf.settings.christmasSnowEnabled || "true",
                        },
                        next
                          ? "Versão de Natal ativada na vitrine pública!"
                          : "Visual padrão restaurado na vitrine pública."
                      );
                    }}
                  />
                  <i />
                </span>
              </label>

              {christmasActive && (
                <label className="ka-switch-row">
                  <div>
                    <strong>Efeito suave de neve na tela</strong>
                    <small>Flocos leves e discretos no fundo (respeita automaticamente a preferência de movimento reduzido).</small>
                  </div>
                  <span className="ka-switch">
                    <input
                      type="checkbox"
                      disabled={xmasBusy}
                      checked={christmasSnow}
                      onChange={(e) => {
                        const next = e.target.checked;
                        void persistChristmasPatch(
                          { christmasSnowEnabled: String(next) },
                          next ? "Efeito de neve ativado." : "Efeito de neve desativado."
                        );
                      }}
                    />
                    <i />
                  </span>
                </label>
              )}
            </div>

            {christmasActive && (
              <label style={{ marginTop: 12 }}>
                Texto da faixa especial de Natal (clique em &ldquo;Salvar configurações&rdquo; após editar o texto)
                <input
                  maxLength={240}
                  value={conf.settings.christmasBannerText || ""}
                  placeholder="Edição Especial de Natal — Encomende presentes 3D personalizados com antecedência!"
                  onChange={(e) =>
                    setConf({
                      ...conf,
                      settings: { ...conf.settings, christmasBannerText: e.target.value },
                    })
                  }
                />
              </label>
            )}

            {xmasError && (
              <p role="alert" className="ka-error" style={{ marginTop: 10 }}>
                {xmasError}
              </p>
            )}
            {xmasNotice && (
              <p role="status" className="ka-notice" style={{ marginTop: 10 }}>
                {xmasNotice}
              </p>
            )}
          </div>

          <div className="ka-locked-box">
            <strong>
              <Lock size={15} /> Módulos reservados para a fase E-commerce
            </strong>
            <p>Protegidos no banco de dados e no servidor até a implantação comercial:</p>
            <div className="ka-locked-tags">
              {futureModules.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
          </div>
        </>
      ) : tab === features[1] ? (
        <>
          <h2>Empresa e contatos</h2>
          <FieldGrid
            specs={setKeys([
              "businessName",
              "businessInfo",
              "whatsapp",
              "email",
              "phone",
              "address",
              "hours",
              "instagram",
              "facebook",
              "siteUrl",
              "timezone",
              "privacy",
              "terms",
            ])}
            value={conf.settings}
            change={(k, v) => setConf({ ...conf, settings: { ...conf.settings, [k]: String(v ?? "") } })}
          />
        </>
      ) : tab === features[2] ? (
        <>
          <fieldset className="ka-subcard">
            <legend>Imagem principal do Hero (página inicial)</legend>
            <div className="ka-photo-edit-row">
              <div className="ka-hero-preview">
                <img
                  src={conf.settings.heroImage || "/assets/dragao.webp"}
                  alt="Prévia da imagem do Hero"
                />
              </div>
              <div style={{ flex: 1, minWidth: 220 }}>
                <label>
                  Endereço da imagem do Hero (deixe vazio para usar o Dragão padrão)
                  <input
                    value={conf.settings.heroImage || ""}
                    placeholder="/assets/dragao.webp"
                    onChange={(e) =>
                      setConf({ ...conf, settings: { ...conf.settings, heroImage: e.target.value } })
                    }
                  />
                </label>
                <div className="ka-actions">
                  <Upload
                    onUpload={(url) =>
                      setConf((p) => ({ ...p, settings: { ...p.settings, heroImage: url } }))
                    }
                  />
                  {conf.settings.heroImage && (
                    <button
                      type="button"
                      onClick={() =>
                        setConf({ ...conf, settings: { ...conf.settings, heroImage: "" } })
                      }
                    >
                      Restaurar Dragão padrão
                    </button>
                  )}
                </div>
              </div>
            </div>
          </fieldset>
          {renderRows(
            "blocks",
            "Blocos de conteúdo",
            [simple("key", "Chave do bloco"), simple("title", "Título"), simple("body", "Texto", "area"), ...order],
            { key: "", title: "", body: "" }
          )}
          {renderRows(
            "banners",
            "Banners",
            [
              simple("title", "Título"),
              simple("body", "Texto", "area"),
              simple("image_url", "Endereço da imagem"),
              simple("link_url", "Destino do link"),
              ...order,
            ],
            { title: "", body: "", image_url: "", link_url: "" }
          )}
          {renderRows(
            "faqs",
            "Perguntas frequentes",
            [simple("question", "Pergunta"), simple("answer", "Resposta", "area"), ...order],
            { question: "", answer: "" }
          )}
        </>
      ) : (
        <>
          <h2>Galeria de projetos entregues e depoimentos</h2>
          <p className="ka-muted">
            Mostre fotografias reais de peças finalizadas pelo ateliê e comentários de clientes na página inicial.
          </p>

          <Panel title={`Projetos entregues (${projects.length})`} open>
            {projects.map((proj, index) => (
              <fieldset key={proj.id || index} className="ka-subcard">
                <legend>{proj.title || `Projeto ${index + 1}`}</legend>
                <div className="ka-photo-edit-row">
                  <div className="ka-hero-preview">
                    {proj.imageUrl ? (
                      <img src={proj.imageUrl} alt={`Prévia de ${proj.title || "projeto"}`} />
                    ) : (
                      <Sparkles size={24} />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <label>
                      Título do projeto *
                      <input
                        maxLength={140}
                        value={proj.title}
                        onChange={(e) =>
                          setProjects((prev) =>
                            prev.map((p, i) => (i === index ? { ...p, title: e.target.value } : p))
                          )
                        }
                      />
                    </label>
                    <div className="ka-grid">
                      <label>
                        Ocasião / categoria
                        <input
                          maxLength={80}
                          value={proj.category}
                          placeholder="Presente personalizado, Corporativo..."
                          onChange={(e) =>
                            setProjects((prev) =>
                              prev.map((p, i) => (i === index ? { ...p, category: e.target.value } : p))
                            )
                          }
                        />
                      </label>
                      <label>
                        Material usado
                        <input
                          maxLength={60}
                          value={proj.material}
                          placeholder="PLA Silk, PETG..."
                          onChange={(e) =>
                            setProjects((prev) =>
                              prev.map((p, i) => (i === index ? { ...p, material: e.target.value } : p))
                            )
                          }
                        />
                      </label>
                    </div>
                    <label>
                      Descrição curta
                      <textarea
                        rows={2}
                        maxLength={400}
                        value={proj.caption}
                        onChange={(e) =>
                          setProjects((prev) =>
                            prev.map((p, i) => (i === index ? { ...p, caption: e.target.value } : p))
                          )
                        }
                      />
                    </label>
                    <label>
                      Endereço da foto
                      <input
                        value={proj.imageUrl}
                        placeholder="/assets/personalizados.webp"
                        onChange={(e) =>
                          setProjects((prev) =>
                            prev.map((p, i) => (i === index ? { ...p, imageUrl: e.target.value } : p))
                          )
                        }
                      />
                    </label>
                    <div className="ka-actions">
                      <Upload
                        onUpload={(url) =>
                          setProjects((prev) =>
                            prev.map((p, i) => (i === index ? { ...p, imageUrl: url } : p))
                          )
                        }
                      />
                      <label className="ka-check" style={{ margin: 0 }}>
                        <input
                          type="checkbox"
                          checked={proj.enabled}
                          onChange={(e) =>
                            setProjects((prev) =>
                              prev.map((p, i) => (i === index ? { ...p, enabled: e.target.checked } : p))
                            )
                          }
                        />
                        Visível
                      </label>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => setProjects((prev) => move(prev, index, -1))}
                      >
                        <ArrowUp size={14} /> Subir
                      </button>
                      <button
                        type="button"
                        disabled={index === projects.length - 1}
                        onClick={() => setProjects((prev) => move(prev, index, 1))}
                      >
                        <ArrowDown size={14} /> Descer
                      </button>
                      <button
                        type="button"
                        className="ka-danger"
                        onClick={() => setProjects((prev) => prev.filter((_, i) => i !== index))}
                      >
                        <Trash2 size={14} /> Remover
                      </button>
                    </div>
                  </div>
                </div>
              </fieldset>
            ))}
            <button
              type="button"
              className="ka-icon-btn"
              onClick={() =>
                setProjects((prev) => [
                  ...prev,
                  {
                    id: `proj-${Date.now()}`,
                    title: "",
                    category: "Personalizado",
                    caption: "",
                    imageUrl: "",
                    material: "PLA",
                    enabled: true,
                  },
                ])
              }
            >
              <Plus size={15} />
              Adicionar projeto entregue
            </button>
          </Panel>

          <Panel title={`Depoimentos de clientes (${testimonials.length})`} open>
            {testimonials.map((t, index) => (
              <fieldset key={t.id || index} className="ka-subcard">
                <legend>{t.author || `Depoimento ${index + 1}`}</legend>
                <div className="ka-grid">
                  <label>
                    Nome do cliente *
                    <input
                      maxLength={80}
                      value={t.author}
                      placeholder="Ex.: Camila R."
                      onChange={(e) =>
                        setTestimonials((prev) =>
                          prev.map((x, i) => (i === index ? { ...x, author: e.target.value } : x))
                        )
                      }
                    />
                  </label>
                  <label>
                    Ocasião / contexto
                    <input
                      maxLength={100}
                      value={t.context}
                      placeholder="Ex.: Presente de aniversário"
                      onChange={(e) =>
                        setTestimonials((prev) =>
                          prev.map((x, i) => (i === index ? { ...x, context: e.target.value } : x))
                        )
                      }
                    />
                  </label>
                  <label>
                    Peça / projeto
                    <input
                      maxLength={100}
                      value={t.project}
                      placeholder="Ex.: Dragão articulado"
                      onChange={(e) =>
                        setTestimonials((prev) =>
                          prev.map((x, i) => (i === index ? { ...x, project: e.target.value } : x))
                        )
                      }
                    />
                  </label>
                  <label>
                    Avaliação (1 a 5)
                    <select
                      value={String(t.rating)}
                      onChange={(e) =>
                        setTestimonials((prev) =>
                          prev.map((x, i) => (i === index ? { ...x, rating: Number(e.target.value) || 5 } : x))
                        )
                      }
                    >
                      <option value="5">5 estrelas</option>
                      <option value="4">4 estrelas</option>
                      <option value="3">3 estrelas</option>
                      <option value="2">2 estrelas</option>
                      <option value="1">1 estrela</option>
                    </select>
                  </label>
                </div>
                <label>
                  Depoimento *
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={t.quote}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x, i) => (i === index ? { ...x, quote: e.target.value } : x))
                      )
                    }
                  />
                </label>
                <div className="ka-actions">
                  <label className="ka-check" style={{ margin: 0 }}>
                    <input
                      type="checkbox"
                      checked={t.enabled}
                      onChange={(e) =>
                        setTestimonials((prev) =>
                          prev.map((x, i) => (i === index ? { ...x, enabled: e.target.checked } : x))
                        )
                      }
                    />
                    Visível
                  </label>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => setTestimonials((prev) => move(prev, index, -1))}
                  >
                    <ArrowUp size={14} /> Subir
                  </button>
                  <button
                    type="button"
                    disabled={index === testimonials.length - 1}
                    onClick={() => setTestimonials((prev) => move(prev, index, 1))}
                  >
                    <ArrowDown size={14} /> Descer
                  </button>
                  <button
                    type="button"
                    className="ka-danger"
                    onClick={() => setTestimonials((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <Trash2 size={14} /> Remover
                  </button>
                </div>
              </fieldset>
            ))}
            <button
              type="button"
              className="ka-icon-btn"
              onClick={() =>
                setTestimonials((prev) => [
                  ...prev,
                  {
                    id: `dep-${Date.now()}`,
                    author: "",
                    context: "Cliente Mundo Kito",
                    quote: "",
                    rating: 5,
                    project: "",
                    enabled: true,
                  },
                ])
              }
            >
              <Plus size={15} />
              Adicionar depoimento
            </button>
          </Panel>
        </>
      )}

      {submit.feedback}
      <div className="ka-actions">
        <button className="ka-primary" disabled={submit.busy}>
          {submit.busy ? "Salvando…" : "Salvar configurações"}
        </button>
      </div>
    </form>
  );
}

const quoteStates = [
  "Recebida",
  "Em análise",
  "Aguardando informações",
  "Orçamento enviado",
  "Aprovada",
  "Em produção",
  "Concluída",
  "Recusada",
  "Cancelada",
];

type Quote = {
  id: string;
  name: string;
  phone: string;
  email: string;
  idea: string;
  kind: string;
  status: string;
  created_at: string;
  product_name: string;
  variant: string;
  quantity: number;
  dimensions: string;
  color: string;
  purpose: string;
  desired_date: string;
  observations: string;
  attachments: { id: string; original_name: string }[];
  history: { status: string; created_at: string }[];
  notes: { body: string; created_at: string }[];
};

export function Quotes() {
  const [id, setId] = useState("");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const { data, error, reload } = useLoad<{ total: number; items: Quote[] }>(
    "quotes?" + new URLSearchParams({ q: term, status, page: String(page) })
  );

  if (id)
    return (
      <QuoteDetails
        id={id}
        close={() => {
          setId("");
          reload();
        }}
      />
    );

  return (
    <>
      <div className="ka-toolbar">
        <form
          className="ka-search-form"
          onSubmit={(e) => {
            e.preventDefault();
            setTerm(q);
            setPage(1);
          }}
        >
          <label>
            Pesquisar solicitações
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, telefone ou ideia" />
          </label>
          <button className="ka-icon-btn">
            <Search size={15} />
            Pesquisar
          </button>
        </form>
      </div>

      <div className="ka-chip-row" role="group" aria-label="Filtrar por status da solicitação">
        {["", ...quoteStates].map((s) => (
          <button
            key={s || "all"}
            type="button"
            className={`ka-chip${status === s ? " is-active" : ""}`}
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
          >
            {s || "Todas"}
          </button>
        ))}
      </div>

      {data ? (
        <>
          <div className="ka-table">
            <table>
              <thead>
                <tr>
                  <th>Contato</th>
                  <th>Tipo</th>
                  <th>Resumo da ideia</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.name}</b>
                      <small>{item.phone}</small>
                    </td>
                    <td>
                      <span className="ka-pill ka-kind">
                        {item.kind === "personalizado" ? "Personalizado" : "Consulta"}
                      </span>
                    </td>
                    <td className="ka-clip-cell">{item.idea}</td>
                    <td>
                      <span className="ka-pill ka-st-quote">{item.status}</span>
                    </td>
                    <td>
                      <button className="ka-mini-btn" onClick={() => setId(item.id)}>
                        Abrir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.items.length && <p className="ka-empty-chart">Nenhuma solicitação encontrada.</p>}
          <Pagination page={page} total={data.total} size={30} onChange={setPage} />
        </>
      ) : (
        <LoadState error={error} reload={reload} />
      )}
    </>
  );
}

function QuoteDetails({ id, close }: { id: string; close: () => void }) {
  const { data, error, reload } = useLoad<Quote>("quotes/" + id);
  const session = useLoad<{ timezone: string }>("session");
  const api = useApi();
  const submit = useSubmit();
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");

  const date = (d: string) =>
    new Date(d).toLocaleString("pt-BR", { timeZone: session.data?.timezone || "America/Sao_Paulo" });

  if (!data) return <LoadState error={error} reload={reload} />;

  const d = data;
  const activeStatus = status || d.status;
  const info = [
    ["Telefone", d.phone],
    ["E-mail", d.email],
    ["Recebida em", date(d.created_at)],
    ["Produto", d.product_name],
    ["Variação", d.variant],
    ["Quantidade", d.quantity],
    ["Dimensões", d.dimensions],
    ["Cor", d.color],
    ["Finalidade", d.purpose],
    ["Data desejada", d.desired_date?.split("-").reverse().join("/")],
    ["Observações", d.observations],
  ];

  return (
    <div className="ka-editor-card">
      <div className="ka-editor-head">
        <div>
          <button type="button" className="ka-icon-btn" onClick={close}>
            <ArrowLeft size={15} />
            Voltar às solicitações
          </button>
          <h2>{d.name}</h2>
        </div>
        <span className="ka-pill ka-st-quote">{d.status}</span>
      </div>

      <p className="ka-pre ka-idea-box">{d.idea}</p>

      <dl className="ka-info">
        {info
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={String(k)}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>

      {d.attachments.length > 0 && (
        <section>
          <h3>Referências enviadas</h3>
          <div className="ka-attach-grid">
            {d.attachments.map((a) => (
              <a
                key={a.id}
                className="ka-attach-card"
                href={"/api/v1/media/quotes/" + id + "/" + a.id}
              >
                <Paperclip size={16} />
                <span>{a.original_name}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <form
        className="ka-subcard"
        onSubmit={(e) => {
          e.preventDefault();
          void submit.run(async () => {
            await api("quotes/" + id, "PUT", { status: activeStatus, note });
            setNote("");
            setStatus("");
            reload();
          }, "Solicitação atualizada.");
        }}
      >
        <h3>Atualizar etapa</h3>
        <div className="ka-chip-row" role="radiogroup" aria-label="Selecionar nova etapa">
          {quoteStates.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={activeStatus === s}
              className={`ka-chip${activeStatus === s ? " is-active" : ""}`}
              onClick={() => setStatus(s)}
            >
              {activeStatus === s && <Check size={13} />}
              {s}
            </button>
          ))}
        </div>

        <label>
          Nova anotação interna (opcional)
          <textarea
            maxLength={2000}
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex.: Orçamento enviado via WhatsApp com prazo estimado de 5 dias."
          />
        </label>
        {submit.feedback}
        <button className="ka-primary" disabled={submit.busy}>
          {submit.busy ? "Salvando…" : "Salvar acompanhamento"}
        </button>
      </form>

      <div className="ka-grid">
        <section>
          <h3>Histórico de etapas</h3>
          <ol className="ka-timeline">
            {d.history.map((h, i) => (
              <li key={i}>
                <strong>{h.status}</strong>
                <small>{date(h.created_at)}</small>
              </li>
            ))}
          </ol>
        </section>
        {d.notes.length > 0 && (
          <section>
            <h3>Anotações internas</h3>
            <ul className="ka-timeline">
              {d.notes.map((n, i) => (
                <li key={i}>
                  <span>{n.body}</span>
                  <small>{date(n.created_at)}</small>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

type Account = Fields & { id: string; email: string; active: boolean; role: string };
const roleLabels: Record<string, string> = {
  owner: "Proprietário",
  editor: "Editor de catálogo",
  support: "Atendimento",
};

export function Accounts() {
  const { data, error, reload } = useLoad<Account[]>("accounts");
  const [edit, setEdit] = useState<Account | null>(null);
  const api = useApi();
  const submit = useSubmit();

  if (!data) return <LoadState error={error} reload={reload} />;

  if (edit) {
    return (
      <form
        className="ka-editor-card"
        onSubmit={(e) => {
          e.preventDefault();
          void submit.run(async () => {
            await api("accounts" + (edit.id ? "/" + edit.id : ""), edit.id ? "PUT" : "POST", edit);
            setEdit(null);
            reload();
          });
        }}
      >
        <div className="ka-editor-head">
          <h2>{edit.id ? "Editar acesso" : "Criar acesso"}</h2>
          <button type="button" onClick={() => setEdit(null)}>
            Voltar à lista
          </button>
        </div>
        <FieldGrid
          specs={[
            { key: "email", label: "Usuário ou e-mail", required: true },
            { key: "role", label: "Perfil", type: "select", options: roleLabels },
            {
              key: "password",
              label: edit.id ? "Nova senha (opcional)" : "Senha (mínimo de 4 caracteres)",
              type: "password",
              required: !edit.id,
            },
            simple("active", "Acesso ativo", "check"),
          ]}
          value={edit}
          change={(k, v) => setEdit({ ...edit, [k]: v })}
        />
        {submit.feedback}
        <FormActions busy={submit.busy} cancel={() => setEdit(null)} />
      </form>
    );
  }

  return (
    <>
      <div className="ka-toolbar">
        <p className="ka-muted">{data.length} conta(s) administrativa(s)</p>
        <button
          className="ka-primary ka-icon-btn"
          onClick={() => setEdit({ id: "", email: "", active: true, role: "editor" })}
        >
          <Plus size={16} />
          Criar acesso
        </button>
      </div>
      <div className="ka-table">
        <table>
          <thead>
            <tr>
              <th>Usuário / E-mail</th>
              <th>Perfil</th>
              <th>Estado</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id}>
                <td>
                  <b>{u.email}</b>
                </td>
                <td>
                  <span className={`ka-pill ka-role-${u.role}`}>{roleLabels[u.role]}</span>
                </td>
                <td>
                  <span className={`ka-pill ${u.active ? "ka-st-published" : "ka-st-archived"}`}>
                    {u.active ? "Ativo" : "Desativado"}
                  </span>
                </td>
                <td>
                  <button className="ka-mini-btn" onClick={() => setEdit({ ...u, password: "" })}>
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

export function Log() {
  const { data, error, reload } = useLoad<
    { action: string; resource: string; resource_id: string; email: string; created_at: string }[]
  >("audit");
  const session = useLoad<{ timezone: string }>("session");
  const [filter, setFilter] = useState("");

  if (!data) return <LoadState error={error} reload={reload} />;

  const term = filter.trim().toLowerCase();
  const rows = term
    ? data.filter((r) =>
        `${r.email || "instalação"} ${r.action} ${r.resource} ${r.resource_id || ""}`.toLowerCase().includes(term)
      )
    : data;

  return (
    <>
      <div className="ka-toolbar">
        <label style={{ maxWidth: 340, flex: 1 }}>
          Filtrar histórico
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Responsável, ação ou recurso"
          />
        </label>
        <p className="ka-muted">Exibindo {rows.length} de {data.length} registros recentes</p>
      </div>

      <div className="ka-table">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Responsável</th>
              <th>Ação</th>
              <th>Recurso</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>
                  {new Date(r.created_at).toLocaleString("pt-BR", {
                    timeZone: session.data?.timezone || "America/Sao_Paulo",
                  })}
                </td>
                <td>{r.email || "Instalação"}</td>
                <td>
                  <span className="ka-pill ka-kind">{r.action}</span>
                </td>
                <td>
                  <b>{r.resource}</b>
                  {r.resource_id && <small>{r.resource_id}</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
