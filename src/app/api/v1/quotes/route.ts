import { boundedBody,clientNetworkKey,consumeLimit,digest,errorResponse,sameOrigin } from "@/modules/quotes/http";
import { createQuote, decodeReferences } from "@/modules/quotes/service";
import { maxFileBytes,maxFiles,parseQuote } from "@/modules/quotes/validation";
import { InputError } from "@/modules/settings/service";
import { timingSafeEqual } from "node:crypto";
import { recordEvent } from "@/modules/analytics/service";

export const runtime="nodejs";
export async function POST(request:Request) {
  try {
    sameOrigin(request);
    const network=clientNetworkKey(request);
    await consumeLimit("quote-request:"+(network || "shared"),network?16:200,600);
    const type=request.headers.get("content-type") || "";
    if (!type.toLowerCase().startsWith("multipart/form-data;")) throw new InputError("Envie os campos como formulário multipart.",415);
    const raw=await boundedBody(request,maxFiles*maxFileBytes+32*1024);
    let form:FormData;
    try { form=await new Response(new Uint8Array(raw),{headers:{"content-type":type}}).formData(); }
    catch { throw new InputError("Não foi possível ler o formulário.",400); }
    const input=parseQuote(form);
    const stamp=String(form.get("emitido") || ""), signature=String(form.get("assinatura") || "");
    const age=Date.now()-Number(stamp);
    const wanted=digest("form:"+input.submissionId+":"+stamp);
    if (!/^\d{13}$/.test(stamp) || age<0 || age>12*3600_000 || !/^[a-f0-9]{64}$/.test(signature) || !timingSafeEqual(Buffer.from(signature),Buffer.from(wanted))) throw new InputError("O formulário expirou. Recarregue a página para enviar.",403);
    await consumeLimit("quote-phone:"+input.phone.replace(/^\+/,""),5,3600);
    const files=await decodeReferences(form.getAll("referencias"));
    const result=await createQuote(input,files);
    if (result.created) await recordEvent(request,{type:"quote_submit",productSlug:input.productSlug || undefined}).catch(()=>{});
    return Response.json({id:result.id,status:"Recebida"},{status:result.created?201:200,headers:{"Cache-Control":"no-store"}});
  } catch(error) {return errorResponse(error);}
}
