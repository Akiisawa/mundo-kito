import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { getStorefrontSettings } from "@/modules/settings/service";
import { digest } from "@/modules/quotes/http";
import QuoteForm from "./QuoteForm";
import styles from "./quote.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Projetos personalizados | Mundo Kito",
  description:
    "Compartilhe sua ideia de impressão 3D com o Mundo Kito e solicite uma análise da equipe.",
  alternates: { canonical: "/personalizados" },
};

export default async function Personalizados({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const config = await getStorefrontSettings();
  const param = (key: string) =>
    typeof params[key] === "string" ? String(params[key]).slice(0, 180) : "";

  const slug = param("produto");
  const variant = param("variacao");
  const origin = param("origem");
  const kind = param("tipo") === "consulta" ? "consulta" : "personalizado";

  const product =
    slug && config.flags.catalogEnabled
      ? (
          await query<{ id: string; name: string; availability: string; customizable: boolean }>(
            "SELECT id,name,availability,customizable FROM products WHERE slug=$1 AND status='published'",
            [slug]
          )
        )[0]
      : null;

  if (
    slug &&
    (!product ||
      (config.settings.hideUnavailable === "true" &&
        ["unavailable", "discontinued"].includes(product.availability)))
  ) {
    notFound();
  }

  const selectedVariant =
    product && variant
      ? (
          await query<{ name: string }>(
            "SELECT name FROM product_variants WHERE product_id=$1 AND name=$2",
            [product.id, variant]
          )
        )[0]?.name || ""
      : "";

  const active =
    config.flags.quoteRequestsEnabled &&
    (kind === "consulta" || (config.flags.customOrdersEnabled && (!product || product.customizable)));

  const whatsappReady =
    config.flags.whatsappEnabled && /^\+?[1-9]\d{7,14}$/.test(config.settings.whatsapp || "");

  const id = randomUUID();
  const stamp = String(Date.now());
  const signature = digest("form:" + id + ":" + stamp);

  return (
    <section className={styles.shell}>
      <nav className={styles.crumb} aria-label="Caminho">
        <Link href="/">Início</Link> / <span>{kind === "consulta" ? "Consulta" : "Personalizados"}</span>
      </nav>
      <div className={styles.layout}>
        <div>
          <h1>{kind === "consulta" ? "Fale sobre a peça" : "Qual é a sua ideia?"}</h1>
          <p className={styles.lead}>
            {kind === "consulta"
              ? "Conte o que gostaria de saber. A equipe vai analisar sua consulta e responder pelo contato informado."
              : "Conte o que você imagina para a peça. A equipe analisa os detalhes e entra em contato para conversar sobre a produção."}
          </p>
          {active ? (
            <QuoteForm
              id={id}
              stamp={stamp}
              signature={signature}
              productSlug={slug}
              productName={product?.name || ""}
              variant={selectedVariant}
              kind={kind}
              fromBag={origin === "sacola"}
              whatsappReady={whatsappReady}
            />
          ) : (
            <section className={styles.confirmation}>
              <h2>Solicitações pausadas</h2>
              <p>O recebimento deste tipo de solicitação está temporariamente fechado.</p>
              <Link href="/contato">Ver canais de contato</Link>
            </section>
          )}
        </div>
        <aside className={styles.aside}>
          <img
            src="/assets/personalizados.webp"
            width="440"
            height="300"
            alt="Exemplo demonstrativo de peça personalizada por impressão 3D"
          />
          <div>
            <h2>Da conversa à peça</h2>
            <ol>
              <li>Você compartilha sua ideia e as referências.</li>
              <li>A equipe avalia o formato, o material e a viabilidade.</li>
              <li>Vocês combinam os detalhes da personalização.</li>
              <li>Com a aprovação, o projeto ganha forma.</li>
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
}
