import { AdminError } from "./security";

export type Data = Record<string,unknown>;
export function record(value:unknown):Data {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new AdminError(400,"Objeto inválido.");
  return value as Data;
}
export function text(value:unknown, max=4000, required=false) {
  if (value == null) value="";
  if (typeof value !== "string" || value.length > max || (required && !value.trim())) throw new AdminError(400,"Revise os campos de texto obrigatórios e seus limites.");
  return value.trim();
}
export function flag(value:unknown, fallback=false) {
  if (value == null) return fallback;
  if (typeof value !== "boolean") throw new AdminError(400,"Opção inválida.");
  return value;
}
export function integer(value:unknown,max=2147483647):number|null {
  if (value == null || value === "") return null;
  if (typeof value!=="number" || !Number.isSafeInteger(value) || value<0 || value>max) throw new AdminError(400,"Informe um número inteiro positivo ou zero.");
  return value;
}
export function choice<T extends string>(value:unknown, options:readonly T[], fallback:T):T {
  const normalized = value == null ? fallback : value;
  if (!options.includes(normalized as T)) throw new AdminError(400,"Valor fora das opções disponíveis.");
  return normalized as T;
}
export function list(value:unknown,limit=100):unknown[] {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length>limit) throw new AdminError(400,"A lista excede o limite ou está inválida.");
  return value;
}
export function slug(value:unknown) {
  const s = text(value,160,true);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) throw new AdminError(400,"Use letras minúsculas, números e hífens no endereço.");
  return s;
}
export function mediaUrl(value:unknown, required=true) {
  const u=text(value,1800,required);
  if (!u) return "";
  if (/^\/(?:assets|brand|api\/v1\/media\/catalog)\/[a-zA-Z0-9_.\/-]+$/.test(u) && !u.includes("..")) return u;
  try { const parsed=new URL(u); if(parsed.protocol==="https:" && !parsed.username && !parsed.password) return u; } catch {}
  throw new AdminError(400,"Use uma imagem enviada ou um endereço HTTPS de mídia.");
}
export async function readBytes(req:Request,limit:number) {
  if (Number(req.headers.get("content-length")) > limit) throw new AdminError(413,"O arquivo excede o tamanho permitido.");
  const stream=req.body?.getReader();
  if (!stream) throw new AdminError(400,"Conteúdo ausente.");
  const chunks:Uint8Array[]=[];
  let size=0;
  while(true) {
    const {done,value}=await stream.read();
    if(done) break;
    size+=value.length;
    if (size>limit) {await stream.cancel();throw new AdminError(413,"O conteúdo excede o tamanho permitido.");}
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
export async function readJson(req:Request) {
  if(!req.headers.get("content-type")?.startsWith("application/json")) throw new AdminError(415,"Envie JSON.");
  const bytes=await readBytes(req,256*1024);
  try {return record(JSON.parse(bytes.toString("utf8")));} catch {throw new AdminError(400,"JSON inválido.");}
}
