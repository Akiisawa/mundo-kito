"use client";
import { useState } from "react";
import {
  RefreshCw,
  ArrowUpRight,
  Eye,
  MessageCircle,
  Sparkles,
  Search,
  Package,
  TrendingUp,
} from "lucide-react";
import { avail, LoadState, useLoad } from "./shared";

type DailyPoint = { day: string; views: number; whatsapp: number; searches: number; quotes: number };
type RankItem = { name: string; total: number; color?: string };
type DashboardData = {
  products: number;
  published: number;
  drafts: number;
  archived: number;
  unavailable: number;
  productViews: number;
  categoryViews: number;
  whatsappClicks: number;
  quotes: number;
  projects: number;
  searches: number;
  emptySearches: number;
  availabilityBreakdown: { availability: string; total: number }[];
  topProducts: RankItem[];
  topCategories: RankItem[];
  productsByCategory: RankItem[];
  dailyActivity: DailyPoint[];
  quotesByStatus: { status: string; total: number }[];
};

const SERIES_META = [
  { key: "views" as const, label: "Visualizações", color: "#16B4BA" },
  { key: "whatsapp" as const, label: "WhatsApp", color: "#88B81F" },
  { key: "searches" as const, label: "Pesquisas", color: "#142D50" },
  { key: "quotes" as const, label: "Solicitações", color: "#F59E0B" },
];

const AVAIL_COLORS: Record<string, string> = {
  ready: "#88B81F",
  made_to_order: "#16B4BA",
  inquire: "#142D50",
  unavailable: "#F59E0B",
  discontinued: "#94A3B8",
};

const QUOTE_PIPELINE = [
  { status: "Recebida", short: "Rec", color: "#16B4BA" },
  { status: "Em análise", short: "Anál", color: "#2563EB" },
  { status: "Aguardando informações", short: "Aguard", color: "#F59E0B" },
  { status: "Orçamento enviado", short: "Orç", color: "#8B5CF6" },
  { status: "Aprovada", short: "Aprov", color: "#88B81F" },
  { status: "Em produção", short: "Prod", color: "#142D50" },
  { status: "Concluída", short: "Conc", color: "#10B981" },
  { status: "Recusada", short: "Recus", color: "#EF4444" },
  { status: "Cancelada", short: "Canc", color: "#94A3B8" },
];

function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

function buildSmoothPath(pts: { x: number; y: number }[]) {
  if (!pts.length) return "";
  if (pts.length === 1) return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

export function Dashboard({ onNavigate }: { onNavigate: (section: string) => void }) {
  const { data, error, reload } = useLoad<DashboardData>("dashboard");
  const [range, setRange] = useState<7 | 14>(14);
  const [series, setSeries] = useState<"all" | "views" | "whatsapp" | "searches" | "quotes">("all");
  const [hoverDay, setHoverDay] = useState<number | null>(null);
  const [donutMode, setDonutMode] = useState<"status" | "availability">("status");
  const [hoverSlice, setHoverSlice] = useState<number | null>(null);
  const [hoverStage, setHoverStage] = useState<number | null>(null);
  const [rankTab, setRankTab] = useState<"catalog" | "products" | "categories">("catalog");

  if (!data) return <LoadState error={error} reload={reload} />;

  const totalViews = data.productViews + data.categoryViews;
  const publishedPct = data.products > 0 ? Math.round((data.published / data.products) * 100) : 0;
  const miniR = 34;
  const miniCirc = 2 * Math.PI * miniR;

  // Smooth spline activity chart
  const activity = (data.dailyActivity || []).slice(-range);
  const activeSeries = series === "all" ? SERIES_META : SERIES_META.filter((s) => s.key === series);
  const dayTotals = activity.map((d) =>
    series === "all" ? d.views + d.whatsapp + d.searches + d.quotes : d[series]
  );
  const maxVal = Math.max(4, ...dayTotals);
  const totalInRange = dayTotals.reduce((a, b) => a + b, 0);
  const activeDay = hoverDay !== null ? activity[hoverDay] : activity[activity.length - 1];

  const chartW = 580;
  const chartH = 205;
  const padL = 28;
  const padR = 14;
  const padT = 18;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const stepX = activity.length > 1 ? plotW / (activity.length - 1) : plotW;

  const points = activity.map((d, i) => {
    const val = dayTotals[i];
    const x = padL + (activity.length > 1 ? i * stepX : plotW / 2);
    const y = padT + plotH - (val / maxVal) * plotH;
    return { x, y, val, d };
  });

  const linePath = buildSmoothPath(points);
  const areaPath = points.length
    ? `${linePath} L${points[points.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${points[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
    : "";
  const strokeColor = series === "all" ? "#16B4BA" : activeSeries[0].color;

  // Donut breakdown
  const donutSegments =
    donutMode === "status"
      ? [
          { label: "Publicados", value: data.published, color: "#88B81F" },
          { label: "Rascunhos", value: data.drafts, color: "#FFC329" },
          { label: "Arquivados", value: data.archived || 0, color: "#94A3B8" },
        ]
      : Object.entries(avail).map(([key, label]) => ({
          label,
          value: data.availabilityBreakdown?.find((x) => x.availability === key)?.total || 0,
          color: AVAIL_COLORS[key] || "#142D50",
        }));

  const donutTotal = donutSegments.reduce((s, x) => s + x.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let accOffset = 0;
  const arcs = donutSegments
    .filter((s) => s.value > 0)
    .map((seg) => {
      const fraction = donutTotal > 0 ? seg.value / donutTotal : 0;
      const dash = fraction * circumference;
      const offset = accOffset;
      accOffset += dash;
      return { ...seg, dash, offset, pct: Math.round(fraction * 100) };
    });
  const focusedArc = hoverSlice !== null ? arcs[hoverSlice] : null;

  // Rankings
  const rankItems: RankItem[] =
    rankTab === "catalog"
      ? data.productsByCategory || []
      : rankTab === "products"
        ? data.topProducts || []
        : data.topCategories || [];
  const maxRank = Math.max(1, ...rankItems.map((r) => r.total));

  // Quote vertical bar pipeline
  const quoteMap = Object.fromEntries((data.quotesByStatus || []).map((q) => [q.status, q.total]));
  const maxQuoteStage = Math.max(1, ...QUOTE_PIPELINE.map((q) => quoteMap[q.status] || 0));
  const focusedStage = hoverStage !== null ? QUOTE_PIPELINE[hoverStage] : null;

  return (
    <div className="ka-bento">
      {/* Main Left Column */}
      <div className="ka-bento-main">
        {/* Top Row: Featured Brand Gradient Card + Publication/Quotes Ring Card */}
        <div className="ka-hero-row">
          <section className="ka-card ka-featured-wrap" aria-label="Resumo do catálogo">
            <div className="ka-featured-split">
              <button
                type="button"
                className="ka-hero-metric"
                onClick={() => onNavigate("products")}
              >
                <span className="ka-hero-kicker">
                  <Package size={15} /> Catálogo ativo
                </span>
                <strong>{data.products}</strong>
                <small>peças cadastradas no ateliê</small>
                <div className="ka-hero-subrow">
                  <div>
                    <span>Publicadas</span>
                    <b>{data.published}</b>
                  </div>
                  <div>
                    <span>Rascunhos</span>
                    <b>{data.drafts}</b>
                  </div>
                </div>
              </button>

              <div className="ka-mini-stats">
                <button type="button" onClick={() => onNavigate("quotes")}>
                  <span>
                    <Sparkles size={14} /> Solicitações
                  </span>
                  <strong>{data.quotes}</strong>
                  <small>{data.projects} personalizadas</small>
                </button>
                <button type="button" onClick={() => onNavigate("settings")}>
                  <span>
                    <MessageCircle size={14} /> WhatsApp
                  </span>
                  <strong>{data.whatsappClicks}</strong>
                  <small>cliques de contato</small>
                </button>
                <button type="button" onClick={() => onNavigate("products")}>
                  <span>
                    <Search size={14} /> Pesquisas
                  </span>
                  <strong>{data.searches}</strong>
                  <small>{data.emptySearches} sem resultado</small>
                </button>
              </div>
            </div>
          </section>

          <section className="ka-card ka-gauge-card" aria-label="Vitrine e alcance">
            <div className="ka-card-head">
              <div>
                <h2>Vitrine &amp; Alcance</h2>
                <p className="ka-card-sub">Taxa publicada e acessos</p>
              </div>
              <button type="button" className="ka-refresh-dot" onClick={reload} title="Atualizar indicadores" aria-label="Atualizar indicadores">
                <RefreshCw size={15} />
              </button>
            </div>

            <div className="ka-gauge-body">
              <div className="ka-gauge-nums">
                <div>
                  <span>
                    <Eye size={14} /> Visualizações
                  </span>
                  <strong>{totalViews}</strong>
                  <small>
                    {data.productViews} peças · {data.categoryViews} cat.
                  </small>
                </div>
                <div>
                  <span>Indisponíveis</span>
                  <strong>{data.unavailable}</strong>
                  <small>fora de pronta entrega</small>
                </div>
              </div>

              <div className="ka-ring-wrap" title={`${publishedPct}% do catálogo está publicado`}>
                <svg viewBox="0 0 88 88" className="ka-mini-ring" role="img" aria-label={`${publishedPct}% publicado`}>
                  <circle cx="44" cy="44" r={miniR} fill="none" stroke="#e8efe8" strokeWidth="8" />
                  <circle
                    cx="44"
                    cy="44"
                    r={miniR}
                    fill="none"
                    stroke="url(#kitoRingGrad)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${(publishedPct / 100) * miniCirc} ${miniCirc}`}
                    transform="rotate(-90 44 44)"
                    className="ka-ring-prog"
                  />
                  <defs>
                    <linearGradient id="kitoRingGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#16B4BA" />
                      <stop offset="100%" stopColor="#A4D52A" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="ka-ring-center">
                  <b>{publishedPct}%</b>
                  <small>ativo</small>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Floating Period & Metric Pills (Reference Style) */}
        <div className="ka-filter-strip">
          <div className="ka-pill-bar" role="group" aria-label="Período do gráfico">
            {([7, 14] as const).map((days) => (
              <button
                key={days}
                type="button"
                className={range === days ? "is-active" : ""}
                onClick={() => {
                  setRange(days);
                  setHoverDay(null);
                }}
              >
                Últ. {days} dias
              </button>
            ))}
          </div>
          <div className="ka-pill-bar" role="group" aria-label="Métrica exibida">
            <button
              type="button"
              className={series === "all" ? "is-active" : ""}
              onClick={() => setSeries("all")}
            >
              Tudo
            </button>
            {SERIES_META.map((s) => (
              <button
                key={s.key}
                type="button"
                className={series === s.key ? "is-active" : ""}
                onClick={() => setSeries(s.key)}
              >
                <i className="ka-dot" style={{ background: s.color }} />
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Smooth Curved Spline Area Chart */}
        <section className="ka-card ka-spline-card" aria-label="Interações ao longo do tempo">
          <div className="ka-card-head">
            <div>
              <h2>
                <TrendingUp size={18} />
                Atividade ao longo do tempo
              </h2>
              <div className="ka-big-inline">
                <strong>{totalInRange}</strong>
                <span>eventos reais nos últimos {range} dias</span>
              </div>
            </div>
            {activeDay && (
              <div className="ka-day-badge" role="status">
                <strong>{shortDate(activeDay.day)}</strong>
                <span>{activeDay.views} vis.</span>
                <span>{activeDay.whatsapp} WA</span>
                <span>{activeDay.quotes} orç.</span>
              </div>
            )}
          </div>

          <div className="ka-svg-wrap" onMouseLeave={() => setHoverDay(null)}>
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="ka-area-svg" role="img" aria-label="Gráfico de linha curva de atividade">
              <defs>
                <linearGradient id="kitoSplineStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={series === "all" ? "#142D50" : strokeColor} />
                  <stop offset="52%" stopColor={strokeColor} />
                  <stop offset="100%" stopColor={series === "all" ? "#A4D52A" : strokeColor} />
                </linearGradient>
                <linearGradient id="kitoSplineFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 0.33, 0.66, 1].map((t) => {
                const y = padT + plotH * (1 - t);
                return (
                  <g key={t}>
                    <line x1={padL} y1={y} x2={chartW - padR} y2={y} className="ka-grid-line" />
                    <text x={padL - 7} y={y + 4} textAnchor="end" className="ka-axis-txt">
                      {Math.round(maxVal * t)}
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#kitoSplineFill)" className="ka-area-path" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="url(#kitoSplineStroke)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  className="ka-line-path"
                />
              )}

              {points.map((pt, idx) => {
                const isFocused = hoverDay === idx;
                const showLabel = range === 7 || idx === 0 || idx === points.length - 1 || idx % 2 === 0;
                return (
                  <g
                    key={pt.d.day}
                    className="ka-chart-col"
                    onMouseEnter={() => setHoverDay(idx)}
                    onClick={() => setHoverDay(idx)}
                  >
                    <rect
                      x={pt.x - Math.max(12, stepX / 2)}
                      y={padT}
                      width={Math.max(24, stepX)}
                      height={plotH}
                      fill="transparent"
                    />
                    {isFocused && (
                      <line
                        x1={pt.x}
                        y1={padT}
                        x2={pt.x}
                        y2={padT + plotH}
                        stroke={strokeColor}
                        strokeDasharray="3 3"
                        strokeOpacity="0.5"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isFocused ? 6 : 3.2}
                      fill="#fff"
                      stroke={strokeColor}
                      strokeWidth={isFocused ? 3 : 2}
                      className="ka-chart-dot"
                    />
                    {showLabel && (
                      <text x={pt.x} y={chartH - 7} textAnchor="middle" className="ka-axis-txt">
                        {shortDate(pt.d.day)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      </div>

      {/* Right Analytics Column (Reference-inspired 3 compact visual modules) */}
      <aside className="ka-bento-side" aria-label="Distribuição e rankings">
        {/* Module 1: Slim Horizontal Progress Bars */}
        <section className="ka-card">
          <div className="ka-card-head">
            <h2>Distribuição</h2>
            <div className="ka-seg" role="group" aria-label="Tipo de ranking">
              <button type="button" aria-pressed={rankTab === "catalog"} onClick={() => setRankTab("catalog")}>
                Catálogo
              </button>
              <button type="button" aria-pressed={rankTab === "products"} onClick={() => setRankTab("products")}>
                Peças
              </button>
              <button type="button" aria-pressed={rankTab === "categories"} onClick={() => setRankTab("categories")}>
                Cat.
              </button>
            </div>
          </div>

          {rankItems.length > 0 ? (
            <ul className="ka-bars ka-slim-bars">
              {rankItems.slice(0, 6).map((item, i) => {
                const pct = Math.max(6, Math.round((item.total / maxRank) * 100));
                const color = item.color || ["#16B4BA", "#88B81F", "#142D50", "#FFC329"][i % 4];
                return (
                  <li key={item.name} style={{ animationDelay: `${i * 40}ms` }}>
                    <div className="ka-bar-meta">
                      <span>{item.name}</span>
                      <strong>{item.total}</strong>
                    </div>
                    <div className="ka-bar-track">
                      <span className="ka-bar-fill" style={{ width: `${pct}%`, background: color }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="ka-empty-chart">Aguardando visualizações consentidas.</p>
          )}
        </section>

        {/* Module 2: Clean Interactive Donut */}
        <section className="ka-card">
          <div className="ka-card-head">
            <h2>Composição</h2>
            <div className="ka-seg" role="group" aria-label="Agrupamento">
              <button
                type="button"
                aria-pressed={donutMode === "status"}
                onClick={() => {
                  setDonutMode("status");
                  setHoverSlice(null);
                }}
              >
                Status
              </button>
              <button
                type="button"
                aria-pressed={donutMode === "availability"}
                onClick={() => {
                  setDonutMode("availability");
                  setHoverSlice(null);
                }}
              >
                Tipo
              </button>
            </div>
          </div>

          <div className="ka-donut-compact">
            <svg viewBox="0 0 140 140" className="ka-donut-svg-sm" role="img" aria-label="Gráfico de rosca">
              <circle cx="70" cy="70" r={radius} fill="none" stroke="#ebf1ea" strokeWidth="16" />
              {arcs.map((arc, idx) => {
                const isFocused = hoverSlice === idx;
                return (
                  <circle
                    key={arc.label}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={arc.color}
                    strokeWidth={isFocused ? 20 : 16}
                    strokeDasharray={`${Math.max(0, arc.dash - 2)} ${circumference}`}
                    strokeDashoffset={-arc.offset}
                    transform="rotate(-90 70 70)"
                    className="ka-donut-arc"
                    onMouseEnter={() => setHoverSlice(idx)}
                    onMouseLeave={() => setHoverSlice(null)}
                    onClick={() => setHoverSlice(isFocused ? null : idx)}
                  />
                );
              })}
              <text x="70" y="67" textAnchor="middle" className="ka-donut-num-sm">
                {focusedArc ? focusedArc.value : donutTotal}
              </text>
              <text x="70" y="83" textAnchor="middle" className="ka-donut-lbl">
                {focusedArc ? `${focusedArc.pct}%` : "total"}
              </text>
            </svg>

            <ul className="ka-donut-legend">
              {donutSegments.map((seg) => {
                const arcIndex = arcs.findIndex((a) => a.label === seg.label);
                const isFocused = arcIndex >= 0 && hoverSlice === arcIndex;
                return (
                  <li
                    key={seg.label}
                    className={isFocused ? "is-focused" : ""}
                    onMouseEnter={() => arcIndex >= 0 && setHoverSlice(arcIndex)}
                    onMouseLeave={() => setHoverSlice(null)}
                  >
                    <i className="ka-dot" style={{ background: seg.color }} />
                    <span>{seg.label}</span>
                    <strong>{seg.value}</strong>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Module 3: Vertical Multi-Color Pipeline Bars (Reference Bottom-Right) */}
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <h2>Solicitações por etapa</h2>
              <p className="ka-card-sub">
                {focusedStage
                  ? `${focusedStage.status}: ${quoteMap[focusedStage.status] || 0}`
                  : `${data.quotes} solicitação(ões) no total`}
              </p>
            </div>
            <button
              type="button"
              className="ka-link-btn"
              onClick={() => onNavigate("quotes")}
              aria-label="Abrir solicitações"
            >
              <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="ka-vbars" onMouseLeave={() => setHoverStage(null)}>
            {QUOTE_PIPELINE.map((stage, i) => {
              const count = quoteMap[stage.status] || 0;
              const pct = count > 0 ? Math.max(14, Math.round((count / maxQuoteStage) * 100)) : 6;
              return (
                <button
                  key={stage.status}
                  type="button"
                  className={`ka-vbar-col${hoverStage === i ? " is-active" : ""}`}
                  title={`${stage.status}: ${count}`}
                  onMouseEnter={() => setHoverStage(i)}
                  onClick={() => onNavigate("quotes")}
                >
                  <span className="ka-vbar-val">{count}</span>
                  <div className="ka-vbar-track">
                    <span
                      className="ka-vbar-fill"
                      style={{
                        height: `${pct}%`,
                        background: count > 0 ? stage.color : "#dde6df",
                        animationDelay: `${i * 35}ms`,
                      }}
                    />
                  </div>
                  <small>{stage.short}</small>
                </button>
              );
            })}
          </div>
        </section>
      </aside>
    </div>
  );
}
