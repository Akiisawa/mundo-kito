export interface ProductCard {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  priceCents: number | null;
  promoPriceCents: number | null;
  image: string;
  imageAlt: string;
  category: string;
  categorySlug: string;
  availability: string;
  customizable: boolean;
  featured: boolean;
  demo: boolean;
}
export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  color: string;
  parentId: string | null;
  featured: boolean;
  demo: boolean;
  seoTitle: string;
  seoDescription: string;
}
export interface ProductImage { url: string; alt: string }
export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  color: string;
  priceCents: number | null;
  availability: string;
  dimensions: string;
  image: string;
}
export interface ProductDetail extends ProductCard {
  images: ProductImage[];
  variants: ProductVariant[];
  materials: string[];
  tags: string[];
  dimensions: string;
  productionTime: string;
  care: string;
  additionalInfo: string;
  modelUrl: string;
  videoUrl: string;
  seoTitle: string;
  seoDescription: string;
}
export type CatalogInput = URLSearchParams | Record<string, string | string[] | undefined>;
export const availabilityNames: Record<string, string> = {
  ready: "Pronta entrega",
  made_to_order: "Sob encomenda",
  inquire: "Disponibilidade sob consulta",
  unavailable: "Temporariamente indisponível",
  discontinued: "Descontinuado",
};
