import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Layers3, WandSparkles, Boxes, Sparkles, MessageCircle } from "lucide-react";
import { getStorefrontSettings } from "@/modules/settings/service";

export const metadata: Metadata = {
  title: "Sobre a Mundo Kito",
  description: "Conheça o universo criativo da Mundo Kito Personalizados 3D e como ideias viram objetos reais por impressão 3D.",
  alternates: { canonical: "/sobre" },
};

export default async function SobrePage() {
  const { flags, settings, blocks } = await getStorefrontSettings();
  const block = (key: string) => blocks.find((b) => b.key === key);
  const businessName = settings.businessName || "Mundo Kito Personalizados 3D";
  const aboutBlock = block("about");
  const processBlock = block("process");
  const diffBlock = block("difference");
  const customBlock = block("custom");

  return (
    <div className="wrap page">
      <nav aria-label="Caminho" className="crumb">
        <Link href="/">Início</Link>
        <ChevronRight size={13} />
        <span>Sobre</span>
      </nav>

      <div className="about-hero">
        <div className="about-intro">
          <div className="kicker">
            <span /> NOSSO UNIVERSO
          </div>
          <h1>Um mundo onde a criatividade ganha forma.</h1>
          <p className="lede">
            {aboutBlock?.body ||
              `${businessName} transforma ideias em peças reais através da impressão 3D — do primeiro rascunho ao acabamento final, combinando tecnologia, personalização e proximidade em cada projeto.`}
          </p>
          <div className="about-actions">
            {flags.catalogEnabled && (
              <Link className="btn navy" href="/catalogo">
                <Boxes size={18} />
                Explorar catálogo
              </Link>
            )}
            {flags.customOrdersEnabled && flags.quoteRequestsEnabled && (
              <Link className="btn lime" href="/personalizados">
                <WandSparkles size={18} />
                Personalizar minha ideia
              </Link>
            )}
            <Link className="btn outline" href="/contato">
              <MessageCircle size={18} />
              Falar com a equipe
            </Link>
          </div>
        </div>
        <div className="about-badge">
          <img
            src={settings.christmasMode === "true" ? "/brand/kito-natal.webp" : "/brand/kito.webp"}
            alt={`Identidade visual ${businessName}`}
            width={240}
            height={240}
          />
        </div>
      </div>

      <section className="info-cards" aria-label="Como trabalhamos">
        <article className="info-card">
          <Layers3 size={24} />
          <h2>{processBlock?.title || "Como nasce uma ideia"}</h2>
          <p>
            {processBlock?.body ||
              "Um desenho vira modelo digital. A impressora deposita o filamento camada por camada até dar forma, volume e textura à peça."}
          </p>
        </article>

        <article className="info-card">
          <WandSparkles size={24} />
          <h2>{customBlock?.title || "Do seu jeito"}</h2>
          <p>
            {customBlock?.body ||
              "Cada projeto começa com uma conversa. Avaliamos formato, dimensões, cores e acabamento para que a peça represente a sua ideia."}
          </p>
        </article>

        <article className="info-card">
          <Sparkles size={24} />
          <h2>{diffBlock?.title || "Atenção à fabricação"}</h2>
          <p>
            {diffBlock?.body ||
              "Operamos inicialmente em formato de catálogo digital para acompanhar cada solicitação com cuidado e respeitar nossa capacidade de produção."}
          </p>
        </article>
      </section>

      {settings.businessInfo && (
        <section className="prose about-business">
          <h2>Informações da empresa</h2>
          <p>{settings.businessInfo}</p>
        </section>
      )}
    </div>
  );
}
