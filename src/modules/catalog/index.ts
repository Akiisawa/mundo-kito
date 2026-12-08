import { query, transaction, type Executor } from "../../lib/db";
import type { CatalogInput, Category, ProductCard, ProductDetail, ProductImage, ProductVariant } from "./types";
export * from "./types";

const controls = `SELECT
  coalesce((SELECT enabled FROM feature_flags WHERE key='catalogEnabled'), false) AS active,
  coalesce((SELECT enabled FROM feature_flags WHERE key='showProductPrices'), false) AS prices,
  coalesce((SELECT value='true' FROM site_settings WHERE key='hideUnavailable'),false) AS hide`;
const visible = "p.status='published' AND cfg.active AND (NOT cfg.hide OR p.availability NOT IN ('unavailable','discontinued'))";
const imageFields = `LEFT JOIN LATERAL (SELECT i.url,i.alt FROM product_images i WHERE i.product_id=p.id
  ORDER BY (i.variant_id IS NOT NULL),i.position,i.id LIMIT 1) photo ON true`;
const categoryFields = `LEFT JOIN LATERAL (
  SELECT c.name,c.slug FROM product_categories pc JOIN categories c ON c.id=pc.category_id
  WHERE pc.product_id=p.id AND c.active ORDER BY pc.position,c.position,c.slug LIMIT 1
) cat ON true`;
const card = `p.id,p.name,p.slug,p.summary,p.description,p.availability,p.customizable,p.featured,p.demo,
  CASE WHEN cfg.prices THEN p.price_cents END AS "priceCents",
  CASE WHEN cfg.prices THEN p.promo_price_cents END AS "promoPriceCents",
  coalesce(photo.url,'') AS image,coalesce(NULLIF(photo.alt,''),p.name) AS "imageAlt",
  coalesce(cat.name,'') AS category,coalesce(cat.slug,'') AS "categorySlug"`;
const price = "coalesce(p.promo_price_cents,p.price_cents)";
const sortOptions: Record<string,string> = {
  featured: "p.featured DESC,p.position,p.name,p.id",
  name: "p.name,p.id",
  newest: "p.created_at DESC,p.id",
  "price-asc": `CASE WHEN cfg.prices THEN ${price} END ASC NULLS LAST,p.name,p.id`,
  "price-desc": `CASE WHEN cfg.prices THEN ${price} END DESC NULLS LAST,p.name,p.id`,
};

function readFilter(input: CatalogInput, key: string) {
  const value = input instanceof URLSearchParams ? input.get(key) : input[key];
  return String(Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim().slice(0, 160);
}
function parsePositive(value: string, fallback: number, maximum: number) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback;
}
function filters(input: CatalogInput) {
  const get = (key: string) => readFilter(input,key);
  const params: unknown[] = [];
  const bind = (value: unknown) => { params.push(value); return "$" + params.length; };
  const clauses = [visible];
  const keyword = get("q");
  if (keyword) {
    const term = bind(keyword);
    const source = "catalog_fold(p.name || ' ' || p.summary || ' ' || p.description)";
    clauses.push(`(to_tsvector('simple',${source}) @@ plainto_tsquery('simple',catalog_fold(${term}))
      OR strpos(${source},catalog_fold(${term}))>0
      OR EXISTS (SELECT 1 FROM product_tags pt JOIN tags t ON t.id=pt.tag_id
        WHERE pt.product_id=p.id AND strpos(catalog_fold(t.name),catalog_fold(${term}))>0))`);
  }
  for (const key of ["category","subcategory"]) {
    const slug = get(key);
    if (slug) clauses.push(`EXISTS (WITH RECURSIVE tree(id) AS (
      SELECT id FROM categories WHERE slug=${bind(slug)} AND active
      UNION SELECT c.id FROM categories c JOIN tree ON c.parent_id=tree.id WHERE c.active
    ) SELECT 1 FROM tree JOIN product_categories pc ON pc.category_id=tree.id WHERE pc.product_id=p.id)`);
  }
  const material=get("material"), color=get("color"), availability=get("availability"), custom=get("customizable");
  if (material) clauses.push(`EXISTS(SELECT 1 FROM product_materials pm JOIN materials m ON m.id=pm.material_id
    WHERE pm.product_id=p.id AND catalog_fold(m.name)=catalog_fold(${bind(material)}))`);
  if (color) clauses.push(`EXISTS(SELECT 1 FROM product_variants v WHERE v.product_id=p.id
    AND catalog_fold(v.color)=catalog_fold(${bind(color)}))`);
  if (availability) clauses.push("p.availability="+bind(availability));
  if (["1","true","0","false"].includes(custom)) clauses.push("p.customizable="+bind(["1","true"].includes(custom)));
  if (["1","true"].includes(get("featured"))) clauses.push("p.featured");
  for (const [key,comparison] of [["minPrice",">="],["maxPrice","<="]]) {
    const amount=get(key).replace(",",".");
    if (/^\d{1,8}(\.\d{1,2})?$/.test(amount)) clauses.push(
      `(NOT cfg.prices OR ${price} ${comparison} ${bind(Math.round(Number(amount)*100))}::bigint)`,
    );
  }
  return { where: clauses.join(" AND "), params, order: Object.hasOwn(sortOptions,get("sort")) ? sortOptions[get("sort")] : sortOptions.featured };
}

export async function listProducts(input: CatalogInput = {}) {
  const { where,params,order }=filters(input);
  const requestedPage=parsePositive(readFilter(input,"page"),1,1000000);
  const pageSize=parsePositive(readFilter(input,"pageSize"),12,48);
  const sql=`WITH cfg AS (${controls}), eligible AS MATERIALIZED (
      SELECT p.id,row_number() OVER (ORDER BY ${order}) AS rank FROM products p,cfg WHERE ${where}
    ), stats AS (
      SELECT count(*)::integer AS total,ceil(count(*)::numeric/${pageSize})::integer AS pages FROM eligible
    ), bounds AS (
      SELECT total,pages,least(${requestedPage},greatest(1,pages)) AS page FROM stats
    ), selected AS (
      SELECT e.id,e.rank FROM eligible e,bounds b WHERE e.rank>(b.page-1)*${pageSize}
        AND e.rank<=b.page*${pageSize}
    ) SELECT b.total,b.pages AS "totalPages",b.page,
      coalesce((SELECT json_agg(row_to_json(tile) ORDER BY s.rank) FROM selected s
        JOIN products p ON p.id=s.id CROSS JOIN cfg ${imageFields} ${categoryFields}
        CROSS JOIN LATERAL (SELECT ${card}) tile),'[]'::json) AS items FROM bounds b`;
  const [result] = await query<{total:number;totalPages:number;page:number;items:ProductCard[]}>(sql,params);
  return { ...result,pageSize };
}

export async function listCategories(): Promise<Category[]> {
  return query<Category>(`WITH RECURSIVE cfg AS (${controls}), live AS (
    SELECT c.* FROM categories c,cfg WHERE c.parent_id IS NULL AND c.active AND cfg.active
    UNION ALL SELECT c.* FROM categories c JOIN live ON live.id=c.parent_id WHERE c.active
  ) SELECT id,name,slug,description,image,color,parent_id AS "parentId",featured,demo,
    seo_title AS "seoTitle",seo_description AS "seoDescription" FROM live ORDER BY position,name`);
}

export async function getCatalogFacets() {
  const [result] = await query<{materials:string[];colors:string[]}>(`WITH cfg AS (${controls}),
    live AS (SELECT p.id FROM products p,cfg WHERE ${visible})
    SELECT ARRAY(SELECT DISTINCT m.name FROM materials m JOIN product_materials pm ON pm.material_id=m.id
      JOIN live ON live.id=pm.product_id ORDER BY m.name) AS materials,
      ARRAY(SELECT DISTINCT v.color FROM product_variants v JOIN live ON live.id=v.product_id
        WHERE v.color<>'' ORDER BY v.color) AS colors`);
  return result;
}

export async function resolveProductSlug(slug: string): Promise<string | null> {
  const [result] = await query<{slug:string}>(`WITH cfg AS (${controls})
    SELECT p.slug FROM product_slug_redirects r JOIN products p ON p.id=r.product_id CROSS JOIN cfg
    WHERE r.slug=$1 AND ${visible}`,[slug]);
  return result?.slug ?? null;
}

async function readProduct(tx: Executor, slug: string): Promise<ProductDetail | null> {
  const [product] = await tx.query<Omit<ProductDetail,"images"|"variants"|"materials"|"tags">>(`
    WITH cfg AS (${controls}) SELECT ${card},p.dimensions,p.production_time AS "productionTime",
      p.care,p.additional_info AS "additionalInfo",p.seo_title AS "seoTitle",p.seo_description AS "seoDescription",
      coalesce((SELECT url FROM product_assets a WHERE a.product_id=p.id AND a.kind='model' ORDER BY a.id LIMIT 1),'') AS "modelUrl",
      coalesce((SELECT url FROM product_assets a WHERE a.product_id=p.id AND a.kind='video' ORDER BY a.id LIMIT 1),'') AS "videoUrl"
    FROM products p CROSS JOIN cfg ${imageFields} ${categoryFields} WHERE p.slug=$1 AND ${visible}`, [slug]);
  if (!product) return null;
  const params=[product.id];
  const images=await tx.query<ProductImage>(`SELECT url,alt FROM product_images WHERE product_id=$1
    ORDER BY (variant_id IS NOT NULL),position,id`,params);
  const variants=await tx.query<ProductVariant>(`WITH cfg AS (${controls}) SELECT v.id,v.name,v.sku,v.color,v.availability,v.dimensions,
    CASE WHEN cfg.prices THEN v.price_cents END AS "priceCents",coalesce((SELECT url FROM product_images i
    WHERE i.variant_id=v.id ORDER BY i.position,i.id LIMIT 1),'') AS image
    FROM product_variants v,cfg WHERE product_id=$1 AND (NOT cfg.hide OR v.availability NOT IN ('unavailable','discontinued'))
    ORDER BY v.position,v.name`,params);
  const [attributes]=await tx.query<{materials:string[];tags:string[]}>(`
    SELECT ARRAY(SELECT m.name FROM materials m JOIN product_materials pm ON pm.material_id=m.id
      WHERE pm.product_id=$1 ORDER BY m.name) AS materials,
    ARRAY(SELECT t.name FROM tags t JOIN product_tags pt ON pt.tag_id=t.id
      WHERE pt.product_id=$1 ORDER BY t.name) AS tags`,params);
  return { ...product,images,variants,...attributes };
}
export async function getProduct(slug:string): Promise<ProductDetail|null> {
  return transaction(tx => readProduct(tx,slug));
}
