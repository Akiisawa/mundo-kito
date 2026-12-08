import { getProduct, resolveProductSlug } from "@/modules/catalog";

export const dynamic = "force-dynamic";
export async function GET(request: Request, context: { params: Promise<{slug:string}> }) {
  const {slug} = await context.params;
  try {
    const product = await getProduct(slug);
    if (product) return Response.json(product, { headers: { "Cache-Control": "no-store" } });
    const current = await resolveProductSlug(slug);
    if (current && current !== slug) return Response.redirect(new URL("/api/v1/products/" + encodeURIComponent(current), request.url),308);
    return Response.json({ error: "Produto não encontrado." },{ status:404 });
  } catch {
    return Response.json({ error: "Não foi possível consultar o produto." }, { status: 503 });
  }
}
