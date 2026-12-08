import { randomUUID } from "node:crypto";
import { query } from "@/lib/db";
import { AdminError } from "./security";
import { type Data, record, text, flag, integer, choice, list, slug, mediaUrl } from "./input";

export type Tx={query:typeof query};
export const states=["draft","published","archived"] as const;
export const availability=["ready","made_to_order","inquire","unavailable","discontinued"] as const;
export async function audit(tx:Tx,user:string,action:string,resource:string,id?:string) {
  await tx.query("INSERT INTO audit_log(user_id,action,resource,resource_id) VALUES ($1,$2,$3,$4)",[user,action,resource,id||null]);
}
function pageIndex(v:string|null) {return Math.max(1,Math.min(100000,parseInt(v||"1",10)||1));}
export async function listAdminProducts(params:URLSearchParams) {
  const term=text(params.get("q"),150);
  const state=params.get("status") || "";
  if (state && !states.some(x=>x===state)) throw new AdminError(400,"Status inválido.");
  const page=pageIndex(params.get("page"));
  const where=" WHERE ($1='' OR concat_ws(' ',p.name,p.sku,p.slug) ILIKE '%'||$1||'%') AND ($2='' OR p.status=$2)";
  const [items,count]=await Promise.all([
    query(`SELECT p.id,p.name,p.sku,p.slug,p.status,p.availability,p.featured,p.customizable,p.demo,p.position,p.price_cents,
      coalesce(img.url,'') AS image,
      (SELECT count(*)::int FROM product_variants v WHERE v.product_id=p.id) AS variant_count
      FROM products p
      LEFT JOIN LATERAL (SELECT url FROM product_images i WHERE i.product_id=p.id ORDER BY (i.variant_id IS NOT NULL),i.position,i.id LIMIT 1) img ON true`
      +where+" ORDER BY p.position,p.name LIMIT 30 OFFSET $3",[term,state,(page-1)*30]),
    query<{total:number}>("SELECT count(*)::int AS total FROM products p"+where,[term,state])
  ]);
  return {items,total:count[0].total,page};
}
export async function getAdminProduct(id:string,db:Tx={query}) {
 const [product]=await db.query<Data>("SELECT * FROM products WHERE id=$1",[id]);
 if(!product) throw new AdminError(404,"Produto não encontrado.");
 const [categories,images,variants,materials,tags,assets]=await Promise.all([
 db.query<{category_id:string}>("SELECT category_id FROM product_categories WHERE product_id=$1 ORDER BY position",[id]),
 db.query("SELECT id,url,alt,position,variant_id FROM product_images WHERE product_id=$1 ORDER BY position,id",[id]),
 db.query(`SELECT v.*,COALESCE((SELECT json_agg(json_build_object('name',o.name,'value',ov.value) ORDER BY o.name) FROM variant_option_values vv JOIN product_option_values ov ON ov.id=vv.option_value_id JOIN product_options o ON o.id=ov.option_id WHERE vv.variant_id=v.id),'[]') AS options FROM product_variants v WHERE v.product_id=$1 ORDER BY v.position,v.id`,[id]),
 db.query<{name:string}>("SELECT name FROM materials m JOIN product_materials pm ON pm.material_id=m.id WHERE pm.product_id=$1 ORDER BY name",[id]),
 db.query<{name:string}>("SELECT name FROM tags t JOIN product_tags pt ON pt.tag_id=t.id WHERE pt.product_id=$1 ORDER BY name",[id]),
 db.query("SELECT kind,url FROM product_assets WHERE product_id=$1 ORDER BY kind,id",[id])]);
 return {...product,category_ids:categories.map(c=>c.category_id),images,variants,materials:materials.map(m=>m.name),tags:tags.map(t=>t.name),assets};
}
async function namedRelations(tx:Tx,product:string,value:unknown,kind:"materials"|"tags") {
  const relation=kind==="materials"?"product_materials":"product_tags";
  const key=kind==="materials"?"material_id":"tag_id";
  await tx.query("DELETE FROM "+relation+" WHERE product_id=$1",[product]);
  for(const name of new Set(list(value,40).map(v=>text(v,100,true)))) {
    const [m]=await tx.query<{id:string}>("INSERT INTO "+kind+"(name) VALUES ($1) ON CONFLICT(name) DO UPDATE SET name=excluded.name RETURNING id",[name]);
    await tx.query("INSERT INTO "+relation+"(product_id,"+key+") VALUES ($1,$2)",[product,m.id]);
  }
}
async function saveOptions(tx:Tx,product:string,variant:string,options:unknown) {
 const used=new Set<string>();
 for(const obj of list(options,12)) {
   const item=record(obj), name=text(item.name,80,true), value=text(item.value,120,true);
   if(used.has(name)) throw new AdminError(400,"Uma opção só pode ocorrer uma vez por variação.");
   used.add(name);
   const [o]=await tx.query<{id:string}>("INSERT INTO product_options(product_id,name) VALUES ($1,$2) ON CONFLICT(product_id,name) DO UPDATE SET name=excluded.name RETURNING id",[product,name]);
   const [v]=await tx.query<{id:string}>("INSERT INTO product_option_values(option_id,value) VALUES ($1,$2) ON CONFLICT(option_id,value) DO UPDATE SET value=excluded.value RETURNING id",[o.id,value]);
   await tx.query("INSERT INTO variant_option_values(variant_id,option_value_id) VALUES ($1,$2)",[variant,v.id]);
 }
}
async function writeRelations(tx:Tx,id:string,input:Data) {
  await tx.query("DELETE FROM product_categories WHERE product_id=$1",[id]);
  const categories=[...new Set(list(input.category_ids,50).map(v=>text(v,80,true)))];
  for(const [position,cid] of categories.entries()) await tx.query("INSERT INTO product_categories(product_id,category_id,position) VALUES ($1,$2,$3)",[id,cid,position]);
  await namedRelations(tx,id,input.materials,"materials");
  await namedRelations(tx,id,input.tags,"tags");
  await tx.query("DELETE FROM product_images WHERE product_id=$1",[id]);
  await tx.query("DELETE FROM product_assets WHERE product_id=$1",[id]);
  await tx.query("DELETE FROM product_options WHERE product_id=$1",[id]);
  const existing=new Set((await tx.query<{id:string}>("SELECT id FROM product_variants WHERE product_id=$1",[id])).map(v=>v.id));
  const saved=new Map<string,string>();
  for(const [pos,obj] of list(input.variants,100).entries()) {
    const v=record(obj), key=text(v.id,80)||randomUUID();
    const keep=existing.has(key);
    const variantId=keep?key:randomUUID();
    if (saved.has(key)) throw new AdminError(400,"Variação duplicada.");
    const arr=[variantId,id,text(v.name,150,true),text(v.sku,100,true),integer(v.price_cents),text(v.color,100),choice(v.availability,availability,"inquire"),text(v.dimensions,150),pos];
    if(keep) await tx.query("UPDATE product_variants SET name=$3,sku=$4,price_cents=$5,color=$6,availability=$7,dimensions=$8,position=$9 WHERE id=$1 AND product_id=$2",arr);
    else await tx.query("INSERT INTO product_variants(id,product_id,name,sku,price_cents,color,availability,dimensions,position) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",arr);
    existing.delete(key); saved.set(key,variantId);
    await saveOptions(tx,id,variantId,v.options);
  }
  for (const key of existing) await tx.query("DELETE FROM product_variants WHERE id=$1 AND product_id=$2",[key,id]);
  for(const [pos,obj] of list(input.images,30).entries()) {
    const im=record(obj), key=text(im.variant_id,80);
    if (key && !saved.has(key)) throw new AdminError(400,"A variação escolhida para a imagem não existe.");
    await tx.query("INSERT INTO product_images(product_id,url,alt,position,variant_id) VALUES ($1,$2,$3,$4,$5)",[id,mediaUrl(im.url),text(im.alt,300,true),pos,key?saved.get(key):null]);
  }
  for(const obj of list(input.assets,10)) {
    const a=record(obj);
    await tx.query("INSERT INTO product_assets(product_id,kind,url) VALUES ($1,$2,$3)",[id,choice(a.kind,["model","video"],"model"),mediaUrl(a.url)]);
  }
}
export async function saveProduct(tx:Tx,id:string|null,input:Data) {
 const values:Data={
   name:text(input.name,180,true),slug:slug(input.slug),sku:text(input.sku,100,true),summary:text(input.summary,600),description:text(input.description,16000),
   price_cents:integer(input.price_cents),promo_price_cents:integer(input.promo_price_cents),availability:choice(input.availability,availability,"inquire"),
   customizable:flag(input.customizable),featured:flag(input.featured),demo:flag(input.demo),status:choice(input.status,states,"draft"),position:integer(input.position)||0,
   dimensions:text(input.dimensions,160),weight_grams:integer(input.weight_grams),print_minutes:integer(input.print_minutes),production_time:text(input.production_time,150),
   care:text(input.care),additional_info:text(input.additional_info),seo_title:text(input.seo_title,200),seo_description:text(input.seo_description,400)
 };
 if(values.promo_price_cents!==null && (values.price_cents===null || Number(values.promo_price_cents)>Number(values.price_cents))) throw new AdminError(400,"O preço promocional deve ser igual ou inferior ao preço base.");
 const keys=Object.keys(values), args=Object.values(values);
 if (id) {
   const [row]=await tx.query<{updated_at:Date|string}>("SELECT updated_at FROM products WHERE id=$1 FOR UPDATE",[id]);
   if(!row) throw new AdminError(404,"Produto não encontrado.");
   if(input.updated_at && new Date(row.updated_at).getTime()!==new Date(String(input.updated_at)).getTime()) throw new AdminError(409,"O produto foi editado em outra sessão. Reabra antes de salvar.");
   await tx.query("UPDATE products SET "+keys.map((k,i)=>k+"=$"+(i+1)).join(",")+",updated_at=now() WHERE id=$"+(args.length+1),[...args,id]);
 } else {
   const [row]=await tx.query<{id:string}>("INSERT INTO products("+keys.join(",")+") VALUES ("+keys.map((_,i)=>"$"+(i+1)).join(",")+") RETURNING id",args);
   id=row.id;
 }
 await writeRelations(tx,id,input);
 return id;
}
export async function duplicateProduct(tx:Tx,id:string) {
 const p:Data=await getAdminProduct(id,tx);
 const suffix=randomUUID().slice(0,8);
 return saveProduct(tx,null,{...p,name:String(p.name).slice(0,165)+" (cópia)",slug:String(p.slug).slice(0,145).replace(/-+$/,"")+"-"+suffix,sku:"COP-"+suffix,status:"draft",featured:false,
 variants:(p.variants as Data[]).map((v,i)=>({...v,sku:"COP-"+suffix+"-"+i}))});
}
export async function bulkState(tx:Tx,input:Data) {
 const status=choice(input.status,states,"draft");
 const ids=[...new Set(list(input.ids,100).map(v=>text(v,80,true)))];
 if(!ids.length) throw new AdminError(400,"Selecione pelo menos um produto.");
 const rows=await tx.query("UPDATE products SET status=$1,updated_at=now() WHERE id=ANY($2::text[]) RETURNING id",[status,ids]);
 if(rows.length!==ids.length) throw new AdminError(409,"A seleção inclui produtos ausentes.");
 return ids;
}
export async function saveCategory(tx:Tx,id:string|null,p:Data) {
 const color=text(p.color,7)||"#A4D52A";
 if(!/^#[0-9a-f]{6}$/i.test(color)) throw new AdminError(400,"Cor inválida.");
 const parent=text(p.parent_id,80)||null;
 await tx.query("LOCK TABLE categories IN SHARE ROW EXCLUSIVE MODE");
 if(parent && id) {
   const cycle=await tx.query(`WITH RECURSIVE ancestry AS (SELECT id,parent_id FROM categories WHERE id=$1 UNION SELECT c.id,c.parent_id FROM categories c JOIN ancestry a ON c.id=a.parent_id) SELECT id FROM ancestry WHERE id=$2`,[parent,id]);
   if(cycle.length) throw new AdminError(400,"Uma categoria não pode ser sua própria descendente.");
 }
 const vals=[text(p.name,150,true),slug(p.slug),text(p.description),mediaUrl(p.image,false),color,parent,integer(p.position)||0,flag(p.active,true),flag(p.featured),flag(p.demo),text(p.seo_title,200),text(p.seo_description,400)];
 const cols=["name","slug","description","image","color","parent_id","position","active","featured","demo","seo_title","seo_description"];
 const sql=id?"UPDATE categories SET "+cols.map((k,i)=>k+"=$"+(i+1)).join(",")+" WHERE id=$13 RETURNING id":"INSERT INTO categories("+cols.join(",")+") VALUES ("+cols.map((_,i)=>"$"+(i+1)).join(",")+") RETURNING id";
 const [result]=await tx.query<{id:string}>(sql,id?[...vals,id]:vals);
 if(!result) throw new AdminError(404,"Categoria não encontrada.");
 return result.id;
}
