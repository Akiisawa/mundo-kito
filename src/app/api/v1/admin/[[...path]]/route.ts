import { revalidatePath } from "next/cache";
import { query,transaction } from "@/lib/db";
import { getAdmin, login, logout, sessionCookie, sessionToken, csrf, AdminError, verifyOrigin, verifyMutation } from "@/modules/admin/security";
import { audit, listAdminProducts, saveCategory, getAdminProduct, saveProduct, duplicateProduct, bulkState } from "@/modules/admin/catalog";
import { text,readJson } from "@/modules/admin/input";
import { uploadImage } from "@/modules/admin/media";
import { saveAccount } from "@/modules/admin/accounts";
import { getStorefrontSettings,saveConfiguration } from "@/modules/settings/service";
import { getAnalytics } from "@/modules/analytics/service";
import { listQuotes,getQuote,updateQuote } from "@/modules/quotes/service";

export const dynamic="force-dynamic";
const access:Record<string,string>={dashboard:"dashboard.read",products:"catalog.manage",categories:"catalog.manage",media:"catalog.manage",quotes:"quotes.manage",settings:"settings.manage",accounts:"access.manage",audit:"access.manage"};
const json=(data:unknown,status=200,headers:Record<string,string>={})=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex",...headers}});
async function dispatch(req:Request,{params}:{params:Promise<{path?:string[]}>}) {
 const [resource="",id="",action="",...rest]=(await params).path||[];
 try {
   if(rest.length) throw new AdminError(404,"Recurso não encontrado.");
   if(resource==="login" && !id && req.method==="POST") {
     verifyOrigin(req);
     const body=await readJson(req);
     const token=await login(text(body.email,254,true).toLowerCase(),typeof body.password==="string"?body.password:"");
     return json({ok:true},200,{"Set-Cookie":sessionCookie(token)});
   }
   const user=await getAdmin(req);
   if(!user) throw new AdminError(401,"Entre para acessar o painel.");
   if(req.method!=="GET") verifyMutation(req);
   if(resource==="session" && req.method==="GET" && !id) {
     const [tz]=await query<{value:string}>("SELECT value FROM site_settings WHERE key='timezone'");
     return json({user,csrf:csrf(sessionToken(req)),timezone:tz?.value||"America/Sao_Paulo"});
   }
   if(resource==="logout" && req.method==="POST" && !id) {await logout(req);return json({ok:true},200,{"Set-Cookie":sessionCookie("")});}
   const permission=access[resource];
   if(!permission) throw new AdminError(404,"Recurso não encontrado.");
   if(!user.permissions.includes(permission)) throw new AdminError(403,"Seu perfil não tem permissão para esta área.");
   const params=new URL(req.url).searchParams;
   if(req.method==="GET" && !action) {
     if(resource==="dashboard" && !id) {
       const [stats,availabilityRows,analytics]=await Promise.all([
         query("SELECT count(*)::int AS products,count(*) FILTER(WHERE status='published')::int AS published,count(*) FILTER(WHERE status='draft')::int AS drafts,count(*) FILTER(WHERE status='archived')::int AS archived,count(*) FILTER(WHERE availability IN ('unavailable','discontinued'))::int AS unavailable FROM products"),
         query<{availability:string;total:number}>("SELECT availability,count(*)::int AS total FROM products GROUP BY availability"),
         getAnalytics()
       ]);
       return json({...stats[0],availabilityBreakdown:availabilityRows,...analytics});
     }
     if(resource==="categories" && !id) return json(await query("SELECT c.*,(SELECT count(*)::int FROM product_categories pc WHERE pc.category_id=c.id) AS product_count FROM categories c ORDER BY c.position,c.name"));
     if(resource==="products") return json(id?await getAdminProduct(id):await listAdminProducts(params));
     if(resource==="settings" && !id) return json(await getStorefrontSettings());
     if(resource==="quotes") return json(id?await getQuote(id):await listQuotes({q:params.get("q")||"",status:params.get("status")||undefined,page:Number(params.get("page"))||1}));
     if(resource==="accounts" && !id) return json(await query("SELECT u.id,u.email,u.active,ur.role_id AS role FROM users u JOIN user_roles ur ON ur.user_id=u.id ORDER BY u.email"));
     if(resource==="audit" && !id) return json(await query("SELECT a.action,a.resource,a.resource_id,a.created_at,u.email FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 200"));
   }
   if(resource==="media" && req.method==="POST" && !id) return json(await uploadImage(req,user.id),201);
   const input=await readJson(req);
   const response=await transaction(async tx=>{
     let saved:string|null=null;
     if(resource==="products" && req.method==="POST" && id==="bulk" && !action) {
       for(const pid of await bulkState(tx,input)) await audit(tx,user.id,"alterar-status","products",pid);
       return json({ok:true});
     }
     if(resource==="products" && req.method==="POST" && id && action==="duplicate") saved=await duplicateProduct(tx,id);
     else if((req.method==="POST"&&!id || req.method==="PUT"&&id) && !action && ["products","categories","accounts"].includes(resource)) {
       if(resource==="products") saved=await saveProduct(tx,id||null,input);
       if(resource==="categories") saved=await saveCategory(tx,id||null,input);
       if(resource==="accounts") saved=await saveAccount(tx,id||null,input,user.id);
     } else if(resource==="settings" && req.method==="PUT" && !id) {
       await saveConfiguration(input,tx);
     } else if(resource==="quotes" && req.method==="PUT" && id && !action) {
       await updateQuote(id,{status:input.status==null?undefined:text(input.status,80),note:input.note==null?undefined:text(input.note,4000)},user.id,tx);
       saved=id;
     } else throw new AdminError(404,"Operação não encontrada.");
     await audit(tx,user.id,action || (req.method==="POST"?"criar":"editar"),resource,saved||undefined);
     return json({id:saved,ok:true},req.method==="POST"?201:200);
   });
   if(["settings","products","categories"].includes(resource)) {
     try { revalidatePath("/", "layout"); } catch {}
   }
   return response;
 } catch(error) {
   if(error instanceof AdminError) return json({message:error.message},error.status);
   const e=error as {status?:number;statusCode?:number;code?:string;message?:string};
   const status=e.status||e.statusCode;
   if(status && status>=400 && status<500) return json({message:e.message || "Revise a solicitação."},status);
   if(e.code==="23505"||e.code==="23503"||e.code==="23514"||e.code==="23502") return json({message:"Revise SKU, endereço, campos obrigatórios e vínculos. Há um valor inválido ou já utilizado."},409);
   console.error("Falha no painel",resource,e.code||"operação");
   return json({message:"Não foi possível concluir a operação."},500);
 }
}
export { dispatch as GET, dispatch as POST, dispatch as PUT };
