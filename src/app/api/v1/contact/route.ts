import { recordEvent } from "@/modules/analytics/service";
import { getStorefrontSettings, InputError } from "@/modules/settings/service";
import { errorResponse } from "@/modules/quotes/http";
import { query } from "@/lib/db";

const UUID_RE = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  try {
    const config = await getStorefrontSettings();
    const { whatsapp, siteUrl } = config.settings;
    if (!config.flags.whatsappEnabled || !/^\+?[1-9]\d{7,14}$/.test(whatsapp)) {
      throw new InputError("O WhatsApp está indisponível.", 404);
    }

    const url = new URL(request.url);
    const slug = url.searchParams.get("produto") || "";
    const variant = url.searchParams.get("variacao") || "";
    const itensParam = url.searchParams.get("itens") || "";
    const protocoloParam = url.searchParams.get("protocolo") || "";

    let message = "Olá, Mundo Kito! Gostaria de informações sobre os personalizados 3D.";

    if (protocoloParam && UUID_RE.test(protocoloParam)) {
      const [quote] = await query<{ id: string; kind: string }>(
        "SELECT id, kind FROM quote_requests WHERE id=$1",
        [protocoloParam]
      );
      if (quote) {
        message = `Olá, Mundo Kito! Acabei de enviar uma solicitação pelo site (${quote.kind === "consulta" ? "consulta" : "projeto personalizado"}). Protocolo: ${quote.id}`;
      }
    } else if (itensParam && config.flags.catalogEnabled) {
      const parsed = itensParam
        .split(";")
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .slice(0, 12)
        .map((chunk) => {
          const [itemSlug = "", itemVariant = "", rawQty = "1"] = chunk.split("|");
          const qty = Math.min(999, Math.max(1, Math.trunc(Number(rawQty) || 1)));
          return { slug: itemSlug.slice(0, 160), variant: itemVariant.slice(0, 120), qty };
        })
        .filter((x) => x.slug);

      if (parsed.length > 0) {
        const slugs = [...new Set(parsed.map((x) => x.slug))];
        const rows = await query<{ id: string; slug: string; name: string; availability: string }>(
          "SELECT id, slug, name, availability FROM products WHERE slug = ANY($1::text[]) AND status='published'",
          [slugs]
        );
        const bySlug = new Map(
          rows
            .filter(
              (r) =>
                !(
                  config.settings.hideUnavailable === "true" &&
                  ["discontinued", "unavailable"].includes(r.availability)
                )
            )
            .map((r) => [r.slug, r])
        );

        const lines: string[] = [];
        for (const item of parsed) {
          const prod = bySlug.get(item.slug);
          if (!prod) continue;
          let matchedVariant = "";
          if (item.variant) {
            const [v] = await query<{ name: string }>(
              "SELECT name FROM product_variants WHERE name=$1 AND product_id=$2",
              [item.variant, prod.id]
            );
            matchedVariant = v?.name || "";
          }
          lines.push(
            `• ${item.qty}x ${prod.name}${matchedVariant ? ` (${matchedVariant})` : ""}`
          );
        }

        if (lines.length > 0) {
          message = `Olá, Mundo Kito! Montei minha sacola de orçamento no site e gostaria de consultar estas peças:\n${lines.join("\n")}`;
        }
      }
    } else if (slug) {
      const [p] = await query<{ id: string; name: string; availability: string }>(
        "SELECT id,name,availability FROM products WHERE slug=$1 AND status='published'",
        [slug]
      );
      if (
        !config.flags.catalogEnabled ||
        !p ||
        (config.settings.hideUnavailable === "true" &&
          ["discontinued", "unavailable"].includes(p.availability))
      ) {
        throw new InputError("Peça não encontrada.", 404);
      }
      const options = variant
        ? await query<{ name: string }>(
            "SELECT name FROM product_variants WHERE name=$1 AND product_id=$2",
            [variant, p.id]
          )
        : [];
      const source = new URL(
        "/produtos/" + encodeURIComponent(slug),
        siteUrl || process.env.PUBLIC_ORIGIN || url.origin
      );
      message =
        "Olá, Mundo Kito! Gostaria de consultar a disponibilidade de " +
        p.name +
        (options[0] ? " (variação " + options[0].name + ")" : "") +
        ". " +
        source.href;
    }

    await recordEvent(request, { type: "whatsapp_click", productSlug: slug || undefined }).catch(
      () => {}
    );
    const dest = new URL("https://wa.me/" + whatsapp.replace(/^\+/, ""));
    dest.searchParams.set("text", message);
    return new Response(null, {
      status: 302,
      headers: {
        Location: dest.href,
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
