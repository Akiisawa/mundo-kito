export type ShowcaseProject = {
  id: string;
  title: string;
  category: string;
  caption: string;
  imageUrl: string;
  material: string;
  enabled: boolean;
};

export type Testimonial = {
  id: string;
  author: string;
  context: string;
  quote: string;
  rating: number;
  project: string;
  enabled: boolean;
};

export const defaultShowcaseProjects: ShowcaseProject[] = [
  {
    id: "proj-dragao",
    title: "Dragão Articulado em PLA Silk Arco-íris",
    category: "Presente personalizado",
    caption: "Acabamento multicolorido com articulações fluidas e inspeção detalhada antes da entrega.",
    imageUrl: "/assets/dragao-arcoiris.webp",
    material: "PLA Silk",
    enabled: true,
  },
  {
    id: "proj-personalizados",
    title: "Peças sob medida com nome e cor do cliente",
    category: "Sob encomenda",
    caption: "Modelagem ajustada para presente exclusivo, com paleta escolhida junto ao cliente.",
    imageUrl: "/assets/personalizados.webp",
    material: "PLA Premium",
    enabled: true,
  },
  {
    id: "proj-corporativos",
    title: "Kit de brindes e identificação corporativa",
    category: "Corporativo",
    caption: "Lote personalizado em relevo 3D para ações internas, eventos e kits de boas-vindas.",
    imageUrl: "/assets/corporativos.webp",
    material: "PLA / PETG",
    enabled: true,
  },
  {
    id: "proj-decoracao",
    title: "Decoração geométrica em camadas",
    category: "Decoração",
    caption: "Textura orgânica de impressão 3D valorizando ambientes com leveza e precisão.",
    imageUrl: "/assets/decoracao.webp",
    material: "PLA Fosco",
    enabled: true,
  },
];

export const defaultTestimonials: Testimonial[] = [
  {
    id: "dep-1",
    author: "Camila R.",
    context: "Presente de aniversário",
    quote:
      "Pedi um dragão articulado com cor personalizada e o acabamento surpreendeu demais. O atendimento tirou todas as minhas dúvidas antes de imprimir.",
    rating: 5,
    project: "Dragão articulado",
    enabled: true,
  },
  {
    id: "dep-2",
    author: "Rafael M.",
    context: "Evento corporativo",
    quote:
      "Encomendamos chaveiros e peças personalizadas para nossa equipe. Chegaram no prazo combinado, todos uniformes e muito bem embalados.",
    rating: 5,
    project: "Brindes personalizados",
    enabled: true,
  },
  {
    id: "dep-3",
    author: "Juliana S.",
    context: "Decoração de escritório",
    quote:
      "Enviei uma referência simples e eles ajudaram a definir tamanho e cor. Ficou exatamente como eu imaginava na minha mesa!",
    rating: 5,
    project: "Projeto sob medida",
    enabled: true,
  },
];

export function parseShowcaseProjects(raw?: string): ShowcaseProject[] {
  if (!raw || !raw.trim()) return defaultShowcaseProjects;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultShowcaseProjects;
    return parsed
      .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
      .map((x, idx) => ({
        id: typeof x.id === "string" && x.id.trim() ? x.id.trim() : `proj-${idx + 1}`,
        title: typeof x.title === "string" ? x.title.trim().slice(0, 140) : "",
        category: typeof x.category === "string" ? x.category.trim().slice(0, 80) : "",
        caption: typeof x.caption === "string" ? x.caption.trim().slice(0, 400) : "",
        imageUrl: typeof x.imageUrl === "string" ? x.imageUrl.trim().slice(0, 1024) : "",
        material: typeof x.material === "string" ? x.material.trim().slice(0, 60) : "",
        enabled: x.enabled !== false,
      }))
      .filter((x) => x.title);
  } catch {
    return defaultShowcaseProjects;
  }
}

export function parseTestimonials(raw?: string): Testimonial[] {
  if (!raw || !raw.trim()) return defaultTestimonials;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultTestimonials;
    return parsed
      .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
      .map((x, idx) => ({
        id: typeof x.id === "string" && x.id.trim() ? x.id.trim() : `dep-${idx + 1}`,
        author: typeof x.author === "string" ? x.author.trim().slice(0, 80) : "",
        context: typeof x.context === "string" ? x.context.trim().slice(0, 100) : "",
        quote: typeof x.quote === "string" ? x.quote.trim().slice(0, 600) : "",
        rating: Math.min(5, Math.max(1, Math.round(Number(x.rating) || 5))),
        project: typeof x.project === "string" ? x.project.trim().slice(0, 100) : "",
        enabled: x.enabled !== false,
      }))
      .filter((x) => x.author && x.quote);
  } catch {
    return defaultTestimonials;
  }
}
