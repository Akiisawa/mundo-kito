"use client";
import { useRef,useState,useEffect } from "react";
import Link from "next/link";
import { ChevronLeft,ChevronRight, LayoutGrid } from "lucide-react";
type Item={name:string;slug:string;image:string;color:string};
export default function CategoryRail({items,title}:{items:Item[];title:string}){
 const rail=useRef<HTMLDivElement>(null);const [ends,setEnds]=useState([true,false]);
 const measure=()=>{const n=rail.current;if(n)setEnds([n.scrollLeft<2,n.scrollLeft+n.clientWidth>=n.scrollWidth-2])};
 useEffect(()=>{const node=rail.current;if(!node)return;const o=new ResizeObserver(measure);o.observe(node);measure();return()=>o.disconnect()},[]);
 function step(d:number){const n=rail.current;if(n)n.scrollBy({left:d*((n.firstElementChild as HTMLElement).offsetWidth+18),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})}
 if(!items.length)return null;
 return <section className="wrap home-section" id="categorias"><div className="section-heading"><div><div className="kicker"><span/> CATEGORIAS</div><h2>{title}</h2></div><div className="rail-controls"><button aria-label="Categorias anteriores" disabled={ends[0]} onClick={()=>step(-1)}><ChevronLeft size={19}/></button><button aria-label="Próximas categorias" disabled={ends[1]} onClick={()=>step(1)}><ChevronRight size={19}/></button></div></div><div className="category-rail" ref={rail} onScroll={measure}>{items.map((c,i)=><Link className={"category-tile cat-"+i%4} key={c.slug} href={"/catalogo?category="+c.slug} style={{backgroundColor:c.color}}>{c.image?<><img className="photo-bg" src={c.image} alt="" aria-hidden="true" loading="lazy"/><img className="photo-fg" src={c.image} alt="" loading="lazy" width="380" height="508"/></>:<LayoutGrid/>}<span>{c.name}</span></Link>)}</div></section>
}
