import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getStorefrontSettings } from "@/modules/settings/service";

export const metadata: Metadata = {
  title: "Política de privacidade",
  description: "Saiba como a Mundo Kito Personalizados 3D trata seus dados de contato, referências enviadas e estatísticas opcionais de navegação.",
  alternates: { canonical: "/privacidade" },
};

export default async function PrivacidadePage() {
  const { settings } = await getStorefrontSettings();
  const businessName = settings.businessName || "Mundo Kito Personalizados 3D";

  return (
    <div className="wrap page">
      <nav aria-label="Caminho" className="crumb">
        <Link href="/">Início</Link>
        <ChevronRight size={13} />
        <span>Política de privacidade</span>
      </nav>

      <article className="prose">
        <div className="kicker">
          <span /> PRIVACIDADE E LGPD
        </div>
        <h1>Política de privacidade</h1>

        <p>{settings.privacy}</p>

        <h2>1. Dados coletados nas solicitações</h2>
        <p>
          Ao enviar uma consulta ou solicitação de projeto personalizado para {businessName}, coletamos apenas as informações fornecidas por você no formulário (nome, telefone, e-mail opcional, descrição da ideia e eventuais imagens de referência) com a finalidade exclusiva de analisar a viabilidade técnica e responder ao seu atendimento.
        </p>

        <h2>2. Imagens de referência e acesso restrito</h2>
        <p>
          As imagens enviadas passam por validação de formato e tamanho e ficam armazenadas em área privada, acessíveis somente pela equipe autorizada através do painel administrativo autenticado. Elas não são publicadas nem compartilhadas com terceiros.
        </p>

        <h2>3. Estatísticas opcionais de navegação</h2>
        <p>
          A medição de visualizações de peças, categorias, pesquisas e cliques em contato funciona somente mediante o seu consentimento explícito. Você pode ativar ou revogar essa preferência a qualquer momento no botão “Preferências de privacidade” no rodapé. Os termos pesquisados não são armazenados em texto aberto; registramos apenas indicadores agregados e deduplicados para melhorar o catálogo.
        </p>

        <h2>4. Retenção e exclusão</h2>
        <p>
          Eventos estatísticos anônimos são mantidos por até 90 dias. Solicitações concluídas, recusadas ou canceladas passam por rotina de expurgo após 365 dias da última atualização, juntamente com contatos sem solicitações ativas.
        </p>

        <h2>5. Seus direitos</h2>
        <p>
          Em conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018), você pode solicitar confirmação de tratamento, correção ou exclusão dos seus dados de contato a qualquer momento pelos nossos canais de atendimento.
        </p>

        <Link className="btn outline" href="/contato">
          Ir para canais de contato
        </Link>
      </article>
    </div>
  );
}
