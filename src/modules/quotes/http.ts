import { createHmac, randomBytes } from "node:crypto";
import { query } from "@/lib/db";
import { InputError } from "@/modules/settings/service";

const runtime = globalThis as typeof globalThis & { kitoPrivacyKey?: Buffer };
export function digest(value: string) {
  const key = process.env.PRIVACY_SECRET || process.env.AUTH_SECRET || (runtime.kitoPrivacyKey ??= randomBytes(32));
  return createHmac("sha256",key).update(value).digest("hex");
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expected = new URL(process.env.PUBLIC_ORIGIN || request.url).origin;
  if ((origin && origin !== expected) || request.headers.get("sec-fetch-site")==="cross-site") throw new InputError("Origem da solicitação inválida.",403);
}

export async function boundedBody(request: Request, limit: number) {
  if (!request.body) throw new InputError("Envie os dados da solicitação.",400);
  if (Number(request.headers.get("content-length") || 0) > limit) throw new InputError("Os dados excedem o tamanho permitido.",413);
  const reader = request.body.getReader(), chunks:Buffer[]=[];
  let length = 0;
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length>limit) {
        await reader.cancel();
        throw new InputError("Os dados excedem o tamanho permitido.",413);
      }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks,length);
}

export async function jsonBody(request:Request,limit=4096) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new InputError("Envie dados JSON.",415);
  const bytes=await boundedBody(request,limit);
  try { return JSON.parse(bytes.toString("utf8")); } catch { throw new InputError("JSON inválido.",400); }
}

export function clientNetworkKey(request: Request) {
  const header = process.env.TRUSTED_IP_HEADER;
  // Configure somente um cabeçalho sobrescrito pelo proxy de entrada.
  return header ? request.headers.get(header)?.split(",")[0].trim().slice(0,80) || "" : "";
}
export async function consumeLimit(key:string, maximum:number, seconds:number) {
  const rows=await query<{hits:number}>(`INSERT INTO request_limits(key,hits,expires_at)
    VALUES($1,1,now()+$2 * interval '1 second') ON CONFLICT(key) DO UPDATE
    SET hits=CASE WHEN request_limits.expires_at<=now() THEN 1 ELSE request_limits.hits+1 END,
        expires_at=CASE WHEN request_limits.expires_at<=now() THEN excluded.expires_at ELSE request_limits.expires_at END
    WHERE request_limits.expires_at<=now() OR request_limits.hits<$3 RETURNING hits`,[digest(key),seconds,maximum]);
  if (!rows.length) throw new InputError("Muitas tentativas. Aguarde antes de tentar novamente.",429);
}

export function errorResponse(error:unknown) {
  if (error instanceof InputError) return Response.json({error:error.message},{status:error.status,headers:{"Cache-Control":"no-store"}});
  console.error("Falha no serviço de atendimento", error instanceof Error ? error.name : "erro");
  return Response.json({error:"O serviço está temporariamente indisponível. Tente novamente."},{status:503,headers:{"Cache-Control":"no-store"}});
}
