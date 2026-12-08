import sharp from "sharp";
import { query,transaction } from "@/lib/db";
import { InputError, type DbClient } from "@/modules/settings/service";
import { digest } from "./http";
import { maxFileBytes,maxFiles,type QuoteInput } from "./validation";

export const quoteStatuses=["Recebida","Em análise","Aguardando informações","Orçamento enviado","Aprovada","Em produção","Concluída","Recusada","Cancelada"] as const;
type Attachment={original_name:string;content:Buffer};
export async function decodeReferences(entries:FormDataEntryValue[]):Promise<Attachment[]> {
  const files=entries.filter(v=>typeof v==="string" || v.size>0);
  if (files.length>maxFiles) throw new InputError("Envie até duas referências.");
  const out:Attachment[]=[];
  for (const file of files) {
    if (typeof file==="string" || file.size>maxFileBytes) throw new InputError("Cada referência pode ter até 2 MB.",413);
    try {
      const input=Buffer.from(await file.arrayBuffer());
      const converter=sharp(input,{limitInputPixels:16_000_000,failOn:"error"});
      const meta=await converter.metadata();
      if (!["jpeg","png","webp"].includes(meta.format || "") || (meta.pages ?? 1)>1) throw new Error("Formato inválido");
      const content=await converter.rotate().resize({width:1800,height:1800,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer();
      const basename=(file.name.split(/[\\/]/).pop() || "referencia").replace(/\.[^.]*$/,"").replace(/[^\p{L}\p{N} _-]/gu,"").slice(0,100);
      out.push({original_name:(basename || "referencia") + ".webp",content});
    } catch { throw new InputError("Use uma imagem JPG, PNG ou WebP válida, com até 16 megapixels."); }
  }
  return out;
}

export async function createQuote(input:QuoteInput,files:Attachment[]) {
  return transaction(async(db)=>{
    // Uma única trava serializa a leitura da cota e a criação, inclusive entre réplicas.
    const [gate]=await db.query<{enabled:boolean}>("SELECT enabled FROM feature_flags WHERE key='quoteRequestsEnabled' FOR UPDATE");
    const key=digest(input.submissionId + "|" + input.phone);
    const [old]=await db.query<{id:string}>("SELECT id FROM quote_requests WHERE submission_key=$1",[key]);
    if (old) return {id:old.id,created:false};
    if (!gate?.enabled) throw new InputError("O recebimento de novas solicitações está pausado.",409);
    if (input.kind==="personalizado") {
      const [custom]=await db.query<{enabled:boolean}>("SELECT enabled FROM feature_flags WHERE key='customOrdersEnabled' FOR SHARE");
      if (!custom?.enabled) throw new InputError("Os projetos personalizados estão pausados.",409);
    }
    const limits=await db.query<{key:string;value:string}>("SELECT key,value FROM site_settings WHERE key IN ('timezone','dailyQuoteLimit','hideUnavailable') FOR SHARE");
    const settings=Object.fromEntries(limits.map(x=>[x.key,x.value]));
    if (Number(settings.dailyQuoteLimit)>0) {
      const [count]=await db.query<{used:number}>(`SELECT count(*)::int AS used FROM quote_requests
        WHERE created_at >= (date_trunc('day',now() AT TIME ZONE $1) AT TIME ZONE $1)`,[settings.timezone]);
      if (count.used>=Number(settings.dailyQuoteLimit)) throw new InputError("A capacidade de atendimento de hoje foi atingida. Tente em outro dia.",429);
    }
    let productId:string|null=null;
    if (input.productSlug) {
      const [product]=await db.query<{id:string;availability:string;customizable:boolean}>(`SELECT p.id,p.availability,p.customizable FROM products p
        JOIN feature_flags f ON f.key='catalogEnabled' AND f.enabled
        WHERE p.slug=$1 AND p.status='published'`,[input.productSlug]);
      if (!product || (settings.hideUnavailable==="true" && ["unavailable","discontinued"].includes(product.availability))) throw new InputError("A peça selecionada não está disponível no catálogo.",404);
      if (input.kind==="personalizado" && !product.customizable) throw new InputError("A peça selecionada recebe apenas consultas.");
      if (input.variant) {
        const [valid]=await db.query("SELECT id FROM product_variants WHERE product_id=$1 AND name=$2",[product.id,input.variant]);
        if (!valid) throw new InputError("A variação selecionada mudou. Confira a página da peça.");
      }
      productId=product.id;
    } else if (input.variant) throw new InputError("Selecione uma peça para informar a variação.");
    const [contact]=await db.query<{id:string}>("INSERT INTO customer_contacts(name,phone,email) VALUES($1,$2,$3) RETURNING id",[input.name,input.phone,input.email]);
    const [quote]=await db.query<{id:string}>(`INSERT INTO quote_requests(submission_key,contact_id,product_id,variant,kind,idea,quantity,dimensions,color,purpose,desired_date,observations)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
      [key,contact.id,productId,input.variant,input.kind,input.idea,input.quantity,input.dimensions,input.color,input.purpose,input.desiredDate || null,input.observations]);
    for (const file of files) await db.query("INSERT INTO quote_attachments(quote_id,original_name,media_type,size_bytes,content) VALUES($1,$2,'image/webp',$3,$4)",[quote.id,file.original_name,file.content.byteLength,file.content]);
    await db.query("INSERT INTO quote_status_history(quote_id,status) VALUES($1,'Recebida')",[quote.id]);
    return {id:quote.id,created:true};
  });
}

type QuoteRow = {
  id:string;name:string;phone:string;email:string;status:string;kind:string;idea:string;product_slug:string|null;
  product_name:string|null;created_at:string;quantity:number;dimensions:string;color:string;purpose:string;
  desired_date:string|null;observations:string;variant:string;
};
const selectQuote=`SELECT q.id,c.name,c.phone,c.email,q.status,q.kind,q.idea,p.slug AS product_slug,
  p.name AS product_name,q.created_at,q.quantity,q.dimensions,q.color,q.purpose,q.desired_date::text,q.observations,q.variant
  FROM quote_requests q JOIN customer_contacts c ON c.id=q.contact_id LEFT JOIN products p ON p.id=q.product_id`;
export async function listQuotes({status="",page=1,q=""}:{status?:string;page?:number;q?:string}={}) {
  page=Number.isFinite(page)?Math.max(1,Math.min(100000,Math.floor(page))):1;
  const where="WHERE ($1='' OR q.status=$1) AND ($2='' OR position(lower($2) IN lower(c.name || ' ' || c.phone || ' ' || q.idea))>0)";
  const params=[status,q.slice(0,160)];
  const [counts,items]=await Promise.all([
    query<{total:number}>(`SELECT count(*)::int AS total FROM quote_requests q JOIN customer_contacts c ON c.id=q.contact_id ${where}`,params),
    query<QuoteRow>(`${selectQuote} ${where} ORDER BY q.created_at DESC,q.id LIMIT 30 OFFSET $3`,[...params,(page-1)*30]),
  ]);
  return {items,total:counts[0].total,page};
}
export async function getQuote(id:string) {
  const [row]=await query<QuoteRow>(selectQuote + " WHERE q.id=$1",[id]);
  if (!row) return null;
  const [attachments,history,notes]=await Promise.all([
    query<{id:string;original_name:string;media_type:string;size_bytes:number}>("SELECT id,original_name,media_type,size_bytes FROM quote_attachments WHERE quote_id=$1 ORDER BY id",[id]),
    query<{status:string;created_at:string}>("SELECT status,created_at FROM quote_status_history WHERE quote_id=$1 ORDER BY created_at,id",[id]),
    query<{body:string;created_at:string}>("SELECT body,created_at FROM internal_notes WHERE quote_id=$1 ORDER BY created_at,id",[id]),
  ]);
  return {...row,attachments,history,notes};
}
export async function updateQuote(id:string,input:{status?:string;note?:string},actorId:string,client?:DbClient) {
  if (input.status!==undefined && !(quoteStatuses as readonly string[]).includes(input.status)) throw new InputError("Status inválido.");
  if (input.note!==undefined && (typeof input.note!=="string" || input.note.length>2000)) throw new InputError("Nota inválida.");
  async function update(db:DbClient) {
    const [quote]=await db.query<{status:string}>("SELECT status FROM quote_requests WHERE id=$1 FOR UPDATE",[id]);
    if (!quote) throw new InputError("Solicitação não encontrada.",404);
    if (input.status && input.status!==quote.status) {
      await db.query("UPDATE quote_requests SET status=$2,updated_at=now() WHERE id=$1",[id,input.status]);
      await db.query("INSERT INTO quote_status_history(quote_id,status,user_id) VALUES($1,$2,$3)",[id,input.status,actorId]);
    }
    if (input.note?.trim()) await db.query("INSERT INTO internal_notes(quote_id,user_id,body) VALUES($1,$2,$3)",[id,actorId,input.note.trim()]);
  }
  return client ? update(client) : transaction(update);
}
export async function readAttachment(quote:string,id:string) {
  const [row]=await query<{content:Uint8Array;original_name:string;media_type:string}>("SELECT content,original_name,media_type FROM quote_attachments WHERE quote_id=$1 AND id=$2",[quote,id]);
  return row || null;
}
