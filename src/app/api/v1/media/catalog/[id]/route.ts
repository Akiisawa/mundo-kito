import { serveImage } from "@/modules/admin/media";
export const dynamic="force-dynamic";
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}) {
  return serveImage(req,(await params).id);
}
