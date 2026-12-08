import { randomUUID,timingSafeEqual } from "node:crypto";
import { query,transaction } from "@/lib/db";
import { digest } from "@/modules/quotes/http";
import { InputError } from "@/modules/settings/service";

export const eventTypes=["product_view","category_view","search","filters_applied","whatsapp_click","product_share","quote_start","quote_submit"] as const;
export type EventType=typeof eventTypes[number];
export type EventInput={ type:EventType;productSlug?:string;categorySlug?:string;query?:string;resultCount?:number;filterKeys?:string[] };
export function consentCookie(enabled:boolean,secure:boolean) {
  const id=randomUUID(),value=enabled?id+"."+digest("consent:"+id):"off";
  return "kito_estatisticas="+value+"; Path=/; HttpOnly; SameSite=Lax; Max-Age="+(enabled?30*86400:180*86400)+(secure?"; Secure":"");
}
export function consentId(request:Request) {
  const raw=(request.headers.get("cookie") || "").match(/(?:^|;\s*)kito_estatisticas=([^;]*)/)?.[1] || "";
  const match=raw.match(/^([0-9a-f-]{36})\.([0-9a-f]{64})$/);
  if (!match || !timingSafeEqual(Buffer.from(match[2]),Buffer.from(digest("consent:"+match[1])))) return null;
  return match[1];
}

export async function recordEvent(request:Request,input:EventInput) {
  const visitor=consentId(request);
  if (!visitor) return;
  if (!input || !eventTypes.includes(input.type)) throw new InputError("Evento inválido.");
  for (const value of [input.productSlug,input.categorySlug,input.query]) if (value!==undefined && (typeof value!=="string" || value.length>250)) throw new InputError("Evento inválido.");
  const filters=input.filterKeys || [];
  if (!Array.isArray(filters) || filters.length>20 || filters.some(key=>typeof key!=="string" || key.length>48)) throw new InputError("Filtros inválidos.");
  const resultCount=input.resultCount ?? 0;
  if (!Number.isInteger(resultCount) || resultCount<0 || resultCount>1_000_000) throw new InputError("Contagem inválida.");
  if (input.type==="product_view" && !input.productSlug || input.type==="category_view" && !input.categorySlug || input.type==="search" && !input.query?.trim()) return;
  // O termo contribui apenas para a chave de deduplicação, nunca fica armazenado.
  const key=digest(JSON.stringify([visitor,Math.floor(Date.now()/1_800_000),input.type,input.productSlug,input.categorySlug,input.query?.trim().toLocaleLowerCase(),[...filters].sort()]));
  await transaction(async db=>{
    let productId:string|null=null,categoryId:string|null=null;
    if (input.productSlug) {
      const [p]=await db.query<{id:string}>("SELECT id FROM products WHERE slug=$1 AND status='published'",[input.productSlug]);
      if (!p) return;
      productId=p.id;
    }
    if (input.categorySlug) {
      const [c]=await db.query<{id:string}>("SELECT id FROM categories WHERE slug=$1 AND active",[input.categorySlug]);
      if (!c) return;
      categoryId=c.id;
    }
    const [e]=await db.query<{id:string}>("INSERT INTO analytics_events(type,dedup_key,category_id) VALUES($1,$2,$3) ON CONFLICT(dedup_key) DO NOTHING RETURNING id",[input.type,key,categoryId]);
    if (!e) return;
    if (input.type==="product_view") await db.query("INSERT INTO product_views(event_id,product_id) VALUES($1,$2)",[e.id,productId]);
    if (input.type==="search") await db.query("INSERT INTO search_events(event_id,result_count) VALUES($1,$2)",[e.id,resultCount]);
    if (input.type==="whatsapp_click") await db.query("INSERT INTO contact_conversions(event_id,product_id,channel) VALUES($1,$2,'whatsapp')",[e.id,productId]);
  });
}

export async function getAnalytics() {
  const [counts,search,quotes,topProducts,topCategories,dailyEvents,dailyQuotes,quotesByStatus,productsByCategory]=await Promise.all([
    query<{type:string;n:number}>("SELECT type,count(*)::int AS n FROM analytics_events GROUP BY type"),
    query<{n:number}>("SELECT count(*)::int AS n FROM search_events WHERE result_count=0"),
    query<{n:number;projects:number}>("SELECT count(*)::int AS n,count(*) FILTER (WHERE kind='personalizado')::int AS projects FROM quote_requests"),
    query<{name:string;total:number}>("SELECT p.name,count(*)::int AS total FROM product_views v JOIN products p ON p.id=v.product_id GROUP BY p.id,p.name ORDER BY total DESC,p.name LIMIT 8"),
    query<{name:string;total:number}>("SELECT c.name,count(*)::int AS total FROM analytics_events e JOIN categories c ON c.id=e.category_id WHERE e.type='category_view' GROUP BY c.id,c.name ORDER BY total DESC,c.name LIMIT 8"),
    query<{day:string;views:number;whatsapp:number;searches:number}>(`
      WITH days AS (
        SELECT generate_series(current_date - interval '13 days', current_date, interval '1 day')::date AS d
      )
      SELECT to_char(days.d, 'YYYY-MM-DD') AS day,
        count(e.id) FILTER (WHERE e.type IN ('product_view','category_view'))::int AS views,
        count(e.id) FILTER (WHERE e.type = 'whatsapp_click')::int AS whatsapp,
        count(e.id) FILTER (WHERE e.type = 'search')::int AS searches
      FROM days
      LEFT JOIN analytics_events e ON e.created_at::date = days.d
      GROUP BY days.d ORDER BY days.d
    `),
    query<{day:string;total:number}>(`
      SELECT to_char(created_at::date, 'YYYY-MM-DD') AS day, count(*)::int AS total
      FROM quote_requests
      WHERE created_at >= current_date - interval '13 days'
      GROUP BY created_at::date
    `),
    query<{status:string;total:number}>("SELECT status,count(*)::int AS total FROM quote_requests GROUP BY status"),
    query<{name:string;color:string;total:number}>(`
      SELECT c.name, c.color, count(pc.product_id)::int AS total
      FROM categories c
      LEFT JOIN product_categories pc ON pc.category_id = c.id
      WHERE c.parent_id IS NULL
      GROUP BY c.id, c.name, c.color, c.position
      ORDER BY total DESC, c.position, c.name
      LIMIT 8
    `),
  ]);
  const c=Object.fromEntries(counts.map(x=>[x.type,x.n]));
  const quotesDayMap=Object.fromEntries(dailyQuotes.map(x=>[x.day,x.total]));
  const dailyActivity=dailyEvents.map(d=>({...d,quotes:quotesDayMap[d.day]||0}));
  return {
    productViews:c.product_view || 0,
    categoryViews:c.category_view || 0,
    whatsappClicks:c.whatsapp_click || 0,
    searches:c.search || 0,
    emptySearches:search[0].n,
    quotes:quotes[0].n,
    projects:quotes[0].projects,
    topProducts,
    topCategories,
    dailyActivity,
    quotesByStatus,
    productsByCategory,
  };
}
export async function purgeExpiredData() {
  return transaction(async db=>{
    await db.query("DELETE FROM request_limits WHERE expires_at<now()");
    await db.query("DELETE FROM analytics_events WHERE created_at<now()-interval '90 days'");
    await db.query("DELETE FROM quote_requests WHERE status IN ('Concluída','Cancelada','Recusada') AND updated_at<now()-interval '365 days'");
    await db.query("DELETE FROM customer_contacts c WHERE NOT EXISTS (SELECT 1 FROM quote_requests q WHERE q.contact_id=c.id)");
  });
}
