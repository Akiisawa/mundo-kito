import { listProducts } from "@/modules/catalog";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    const result = await listProducts(new URL(request.url).searchParams);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "O catálogo está temporariamente indisponível." }, { status: 503 });
  }
}
