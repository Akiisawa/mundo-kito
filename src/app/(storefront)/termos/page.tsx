import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getStorefrontSettings } from "@/modules/settings/service";

export const metadata: Metadata = {
  title: "Termos de uso",
  description: "Condições de uso do catálogo digital e do envio de solicitações de projetos personalizados na Mundo Kito Personalizados 3D.",
  alternates: { canonical: "/termos" },
};

export default async function TermosPage() {
  const { settings } = await getStorefrontSettings();
  const businessName = settings.businessName || "Mundo Kito Personalizados 3D";

  return (
    <div className="wrap page">
      <nav aria-label="Caminho" className="crumb">
        <Link href="/">Início</Link>
        <ChevronRight size={13} />
        <span>Termos de uso</span>
      </nav>

      <article className="prose">
        <div className="kicker">
          <span /> CONDIÇÕES DE USO
        </div>
        <h1>Termos de uso</h1>

        <p>{settings.terms}</p>

        <h2>1. Natureza do catálogo digital</h2>
        <p>
          Este site opera como catálogo digital da {businessName}, permitindo explorar categorias, consultar características das peças e solicitar informações ou orçamentos personalizados. Não há compra automática, carrinho ou cobrança online ativa nesta etapa.
        </p>

        <h2>2. Análise de solicitações e prazos</h2>
        <p>
          O envio de uma consulta ou ideia personalizada gera um protocolo de atendimento, mas não representa aprovação automática de fabricação ou venda. Viabilidade técnica, valores, prazos estimados de produção e entrega são confirmados diretamente pela equipe conforme a capacidade produtiva vigente.
        </p>

        <h2>3. Características da impressão 3D</h2>
        <p>
          Peças fabricadas por impressão 3D podem apresentar sutis marcas de camada e pequenas variações de tonalidade entre lotes de filamento. Peças sinalizadas como demonstrativas ilustram possibilidades de fabricação até o cadastro do catálogo definitivo da empresa.
        </p>

        <h2>4. Direitos sobre referências enviadas</h2>
        <p>
          Ao enviar imagens ou descrições de referência para personalização, você declara possuir autorização para utilizá-las na finalidade informada. A equipe reserva-se o direito de recusar projetos que violem direitos de terceiros ou limitações técnicas.
        </p>

        <Link className="btn outline" href="/contato">
          Falar com a equipe
        </Link>
      </article>
    </div>
  );
}
