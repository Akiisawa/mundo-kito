import { getAdmin } from "@/modules/admin/security";
import { readAttachment } from "@/modules/quotes/service";

export async function GET(request:Request,{params}:{params:Promise<{id:string;attachment:string}>}) {
  const privateHeaders={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
  if (!await getAdmin(request,"quotes.manage")) return new Response(null,{status:404,headers:privateHeaders});
  const {id,attachment}=await params;
  const file=await readAttachment(id,attachment);
  if (!file) return new Response(null,{status:404,headers:privateHeaders});
  return new Response(new Uint8Array(file.content),{headers:{...privateHeaders,"Content-Type":file.media_type,"Content-Disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(file.original_name),"Content-Security-Policy":"default-src 'none'; sandbox"}});
}
