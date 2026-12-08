import { consentCookie,consentId,recordEvent } from "@/modules/analytics/service";
import { clientNetworkKey,consumeLimit,errorResponse,jsonBody,sameOrigin } from "@/modules/quotes/http";
import { InputError } from "@/modules/settings/service";

export async function GET(request:Request) {
  return Response.json({enabled:!!consentId(request)},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(request:Request) {
  try {
    sameOrigin(request);
    const input=await jsonBody(request);
    if (input?.type==="consent") {
      if (typeof input.enabled!=="boolean") throw new InputError("Preferência inválida.");
      if (input.enabled) {
        const network=clientNetworkKey(request);
        await consumeLimit("consent:"+(network || "shared"),network?20:300,600);
      }
      return Response.json({enabled:input.enabled},{headers:{"Set-Cookie":consentCookie(input.enabled,new URL(process.env.PUBLIC_ORIGIN || request.url).protocol==="https:"),"Cache-Control":"no-store"}});
    }
    const visitor=consentId(request);
    if (visitor) {
      await consumeLimit("event:"+visitor,150,600);
      if (!input || ["whatsapp_click","quote_submit"].includes(input.type)) throw new InputError("Evento inválido.");
      await recordEvent(request,input);
    }
    return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
  } catch(error) {return errorResponse(error);}
}
