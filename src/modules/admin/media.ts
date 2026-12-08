import sharp from "sharp";
import { query, transaction } from "@/lib/db";
import { audit } from "./catalog";
import { readBytes } from "./input";
import { AdminError, getAdmin } from "./security";

export async function uploadImage(req:Request,actor:string) {
  const raw=await readBytes(req,5*1024*1024);
  let bytes:Buffer;
  try {
    const img=sharp(raw,{limitInputPixels:24000000,failOn:"error"});
    const metadata=await img.metadata();
    if(!metadata.format || !["png","webp","jpeg","avif","heif"].includes(metadata.format) || (metadata.pages||1)>1) throw Error();
    bytes=await img.rotate().resize({width:1800,height:1800,fit:"inside",withoutEnlargement:true}).webp({quality:86}).toBuffer();
  } catch {throw new AdminError(400,"Envie uma fotografia JPEG, PNG, WebP ou AVIF com até 5 MB e 24 megapixels.");}
  const id=await transaction(async tx=>{
    const [m]=await tx.query<{id:string}>("INSERT INTO catalog_media(media_type,data) VALUES ('image/webp',$1) RETURNING id",[bytes]);
    await audit(tx,actor,"enviar","catalog_media",m.id);
    return m.id;
  });
  return {url:"/api/v1/media/catalog/"+id};
}
export async function serveImage(req:Request,id:string) {
  const url="/api/v1/media/catalog/"+id;
  const admin=await getAdmin(req,"catalog.manage");
  const [media]=await query<{data:Uint8Array}>(`SELECT m.data FROM catalog_media m WHERE m.id=$1 AND ($3 OR EXISTS(SELECT 1 FROM product_images i JOIN products p ON p.id=i.product_id WHERE i.url=$2 AND p.status='published') OR EXISTS(SELECT 1 FROM categories c WHERE c.image=$2 AND c.active) OR EXISTS(SELECT 1 FROM banners b WHERE b.image_url=$2 AND b.enabled) OR EXISTS(SELECT 1 FROM site_settings s WHERE s.key='heroImage' AND s.value=$2) OR EXISTS(SELECT 1 FROM site_settings s WHERE s.key='showcaseProjects' AND strpos(s.value, $2) > 0))`,[id,url,Boolean(admin)]);
  if(!media) return new Response(null,{status:404});
  return new Response(new Uint8Array(media.data),{headers:{"Content-Type":"image/webp","X-Content-Type-Options":"nosniff","Cache-Control":admin?"private, no-store":"public, max-age=300"}});
}
