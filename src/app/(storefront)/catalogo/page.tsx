import Link from "next/link";
import {notFound} from "next/navigation";
import { Search, ChevronRight, SearchX } from "lucide-react";
import { getCatalogFacets,listCategories,listProducts } from "@/modules/catalog";
import {getStorefrontSettings} from "@/modules/settings/service";
import {EventTracker} from "@/modules/analytics/client";
import ProductCard from "@/components/ProductCard";
import CatalogFilters, { CatalogSort } from "@/components/CatalogFilters";
export const metadata={title:"Catálogo de peças 3D",alternates:{canonical:"/catalogo"}};
type Params={searchParams:Promise<Record<string,string|string[]|undefined>>};
export default async function Catalog({searchParams}:Params){
 const params=await searchParams;const vals=Object.fromEntries(Object.entries(params).flatMap(([k,v])=>typeof v==="string"&&v?[[k,v]]:[]));
 const [{flags},cats,facets,result]=await Promise.all([getStorefrontSettings(),listCategories(),getCatalogFacets(),listProducts({...vals,pageSize:"12"})]);if(!flags.catalogEnabled)notFound();
 const category=cats.find(c=>c.slug===vals.category);const href=(p:number)=>"/catalogo?"+new URLSearchParams({...vals,page:String(p)});const keys=Object.keys(vals).filter(k=>!["q","page","sort","pageSize"].includes(k));
 return <div className="wrap page"><nav aria-label="Caminho" className="crumb"><Link href="/">Início</Link><ChevronRight size={13}/>Catálogo</nav><h1>{category?.name||"Catálogo de peças"}</h1><p className="lede">{category?.description||"Explore formas, materiais e possibilidades de personalização."}</p>
 <form id="busca-catalogo" className="catalog-search" action="/catalogo" role="search"><Search size={20}/><input name="q" defaultValue={vals.q} placeholder="Buscar no catálogo" aria-label="Buscar no catálogo" maxLength={140}/>{Object.entries(vals).filter(([k])=>!["q","page"].includes(k)).map(([k,v])=><input type="hidden" name={k} value={v} key={k}/>)}<button className="btn navy">Buscar</button></form>
 <div className="catalog-organic"><CatalogFilters values={vals} categories={cats} facets={facets} prices={flags.showProductPrices}/><div className="catalog-results"><div className="result-bar"><p>{result.total} {result.total===1?"peça encontrada":"peças encontradas"}</p><CatalogSort values={vals} prices={flags.showProductPrices}/></div>
 {result.items.length?<div className="piece-grid">{result.items.map(p=><ProductCard key={p.id} item={p} prices={flags.showProductPrices}/>)}</div>:<div className="empty"><SearchX size={36}/><h2>Nenhuma peça por aqui</h2><p>Tente outra palavra ou ajuste os filtros.</p><Link className="btn outline" href="/catalogo">Ver catálogo completo</Link></div>}
 {result.totalPages>1&&<nav className="pages" aria-label="Paginação">{result.page>1&&<Link href={href(result.page-1)}>Anterior</Link>}<span>Página {result.page} de {result.totalPages}</span>{result.page<result.totalPages&&<Link href={href(result.page+1)}>Próxima</Link>}</nav>}</div></div>
 {category&&<EventTracker event={{type:"category_view",categorySlug:category.slug}}/>}{vals.q&&<EventTracker event={{type:"search",query:vals.q,resultCount:result.total}}/>}{keys.length>0&&<EventTracker event={{type:"filters_applied",filterKeys:keys}}/>}</div>
}
