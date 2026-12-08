import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Mail, Phone, MapPin, Clock, WandSparkles, ExternalLink } from "lucide-react";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/BrandIcons";
import { getStorefrontSettings } from "@/modules/settings/service";

export const metadata: Metadata = {
  title: "Contato",
  description: "Entre em contato com a Mundo Kito Personalizados 3D para tirar dúvidas, consultar disponibilidade ou enviar sua ideia personalizada.",
  alternates: { canonical: "/contato" },
};

export default async function ContatoPage() {
  const { flags, settings } = await getStorefrontSettings();
  const whatsappReady = flags.whatsappEnabled && /^\+?[1-9]\d{7,14}$/.test(settings.whatsapp);
  const hasDirectChannels = Boolean(
    whatsappReady || settings.email || settings.phone || settings.address || settings.instagram || settings.facebook
  );

  return (
    <div className="wrap page">
      <nav aria-label="Caminho" className="crumb">
        <Link href="/">Início</Link>
        <ChevronRight size={13} />
        <span>Contato</span>
      </nav>

      <div className="kicker">
        <span /> ATENDIMENTO
      </div>
      <h1>Fale com a Mundo Kito</h1>
      <p className="lede">
        Tire dúvidas sobre peças do catálogo, consulte disponibilidade ou compartilhe a ideia do seu próximo projeto personalizado em impressão 3D.
      </p>

      {settings.capacityNotice && (
        <div className="notice" role="status">
          {settings.capacityNotice}
        </div>
      )}

      <div className="contact-layout">
        <section className="contact-channels" aria-label="Canais de atendimento">
          <h2>Canais disponíveis</h2>

          {whatsappReady && (
            <div className="contact-item highlight">
              <WhatsAppIcon size={22} />
              <div>
                <h3>WhatsApp</h3>
                <p>Conversa rápida para tirar dúvidas sobre peças, cores e disponibilidade.</p>
                <a className="btn lime" href="/api/v1/contact">
                  <WhatsAppIcon size={18} />
                  Iniciar conversa no WhatsApp
                </a>
              </div>
            </div>
          )}

          {settings.email && (
            <div className="contact-item">
              <Mail size={22} />
              <div>
                <h3>E-mail</h3>
                <a href={`mailto:${settings.email}`}>{settings.email}</a>
              </div>
            </div>
          )}

          {settings.phone && (
            <div className="contact-item">
              <Phone size={22} />
              <div>
                <h3>Telefone</h3>
                <a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>{settings.phone}</a>
              </div>
            </div>
          )}

          {settings.hours && (
            <div className="contact-item">
              <Clock size={22} />
              <div>
                <h3>Horário de atendimento</h3>
                <p>{settings.hours}</p>
              </div>
            </div>
          )}

          {settings.address && (
            <div className="contact-item">
              <MapPin size={22} />
              <div>
                <h3>Localização</h3>
                <p>{settings.address}</p>
              </div>
            </div>
          )}

          {(settings.instagram || settings.facebook) && (
            <div className="contact-item">
              <ExternalLink size={22} />
              <div>
                <h3>Redes sociais</h3>
                <div className="social-links">
                  {settings.instagram && (
                    <a className="social-icon-link" href={settings.instagram} target="_blank" rel="noopener noreferrer">
                      <InstagramIcon size={16} />
                      Instagram
                    </a>
                  )}
                  {settings.facebook && (
                    <a className="social-icon-link" href={settings.facebook} target="_blank" rel="noopener noreferrer">
                      <FacebookIcon size={15} />
                      Facebook
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {!hasDirectChannels && (
            <div className="notice">
              Os canais diretos da empresa ainda estão sendo configurados no painel administrativo.
              {flags.quoteRequestsEnabled && " Você já pode enviar sua mensagem pelo formulário de solicitações."}
            </div>
          )}
        </section>

        <aside className="contact-card">
          <img
            src={settings.christmasMode === "true" ? "/brand/kito-natal.webp" : "/brand/kito.webp"}
            alt="Mascote Mundo Kito"
            width={88}
            height={88}
          />
          <h2>Tem um projeto em mente?</h2>
          <p>
            Envie os detalhes da sua ideia, dimensões aproximadas e imagens de referência. Nossa equipe analisa a viabilidade e retorna pelo contato informado.
          </p>
          {flags.quoteRequestsEnabled ? (
            <div className="contact-card-actions">
              {flags.customOrdersEnabled && (
                <Link className="btn navy" href="/personalizados">
                  <WandSparkles size={18} />
                  Solicitar projeto personalizado
                </Link>
              )}
              <Link className="btn outline" href="/personalizados?tipo=consulta">
                Enviar consulta geral
              </Link>
            </div>
          ) : (
            <p className="lede">
              O recebimento de novas solicitações pelo formulário está temporariamente pausado.
            </p>
          )}
          {settings.businessInfo && <small className="business-note">{settings.businessInfo}</small>}
        </aside>
      </div>
    </div>
  );
}
