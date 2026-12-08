import { Suspense } from "react";
import Link from "next/link";
import StoreHeader, { Brand } from "./StoreHeader";
import MobileNav from "./MobileNav";
import {
  BrandPreloader,
  ChristmasThemeEffects,
  FloatingWhatsApp,
  PageTransition,
} from "./StoreMotion";
import { StorefrontStateProvider } from "./StorefrontState";
import { FacebookIcon, InstagramIcon } from "./BrandIcons";
import { listCategories } from "@/modules/catalog";
import { getStorefrontSettings } from "@/modules/settings/service";
import AnalyticsConsent from "@/modules/analytics/client";

export default async function StoreShell({ children }: { children: React.ReactNode }) {
  const [{ settings, flags }, categories] = await Promise.all([
    getStorefrontSettings(),
    listCategories(),
  ]);

  const customActive = flags.customOrdersEnabled && flags.quoteRequestsEnabled;
  const whatsappConfigured = Boolean(settings.whatsapp && flags.whatsappEnabled);
  const christmasMode = settings.christmasMode === "true";
  const christmasSnow = christmasMode && settings.christmasSnowEnabled !== "false";

  const instagramHref = settings.instagram || "/contato";
  const facebookHref = settings.facebook || "/contato";

  return (
    <StorefrontStateProvider
      prices={flags.showProductPrices}
      whatsappConfigured={whatsappConfigured}
      quotesEnabled={flags.quoteRequestsEnabled}
      customEnabled={customActive}
    >
      <div className="kito-store-root" data-theme={christmasMode ? "natal" : undefined}>
        <BrandPreloader christmas={christmasMode} />
        <ChristmasThemeEffects
          active={christmasMode}
          snowEnabled={christmasSnow}
          bannerText={settings.christmasBannerText}
          customEnabled={customActive}
        />
        <StoreHeader
          whatsapp={whatsappConfigured}
          catalog={flags.catalogEnabled}
          custom={customActive}
          christmas={christmasMode}
          categories={categories.filter((c) => !c.parentId)}
        />
        {settings.capacityNotice && <div className="capacity">{settings.capacityNotice}</div>}
        <main id="principal">
          <Suspense fallback={children}>
            <PageTransition>{children}</PageTransition>
          </Suspense>
        </main>
        <footer>
          <div className="wrap footer-grid">
            <div>
              <Brand christmas={christmasMode} />
              <p>Um mundo onde a criatividade ganha forma.</p>
              <div className="footer-socials" aria-label="Redes sociais">
                <a
                  href={instagramHref}
                  target={settings.instagram ? "_blank" : undefined}
                  rel={settings.instagram ? "noopener noreferrer" : undefined}
                  aria-label="Instagram da Mundo Kito"
                  title="Instagram"
                  className="footer-social-btn"
                >
                  <InstagramIcon size={18} />
                </a>
                <a
                  href={facebookHref}
                  target={settings.facebook ? "_blank" : undefined}
                  rel={settings.facebook ? "noopener noreferrer" : undefined}
                  aria-label="Facebook da Mundo Kito"
                  title="Facebook"
                  className="footer-social-btn"
                >
                  <FacebookIcon size={17} />
                </a>
              </div>
            </div>
            <div>
              <h2>Explore</h2>
              {flags.catalogEnabled && <Link href="/catalogo">Catálogo</Link>}
              {customActive && <Link href="/personalizados">Personalizados</Link>}
              <Link href="/sobre">Sobre a Mundo Kito</Link>
            </div>
            <div>
              <h2>Categorias</h2>
              {flags.catalogEnabled &&
                categories
                  .filter((c) => !c.parentId)
                  .slice(0, 4)
                  .map((c) => (
                    <Link href={"/catalogo?category=" + c.slug} key={c.id}>
                      {c.name}
                    </Link>
                  ))}
            </div>
            <div>
              <h2>Atendimento</h2>
              <Link href="/contato">Entre em contato</Link>
              {settings.hours && <p>{settings.hours}</p>}
              {settings.email && <a href={"mailto:" + settings.email}>{settings.email}</a>}
            </div>
          </div>
          <div className="wrap footline">
            <small>{settings.businessInfo || "Mundo Kito Personalizados 3D"}</small>
            <Link href="/privacidade">Privacidade</Link>
            <Link href="/termos">Termos de uso</Link>
            <AnalyticsConsent />
            <a
              href="https://dotsoftware.com.br/"
              target="_blank"
              rel="noopener noreferrer"
              className="dot-footer-mark"
              aria-label="Desenvolvido por DOT Software"
              title="Desenvolvido por DOT — dotsoftware.com.br"
            >
              <img src="/brand/dot-dark.webp" alt="" width={22} height={22} loading="lazy" />
            </a>
          </div>
        </footer>
        {flags.whatsappEnabled && <FloatingWhatsApp configured={whatsappConfigured} />}
        <MobileNav catalog={flags.catalogEnabled} custom={customActive} />
      </div>
    </StorefrontStateProvider>
  );
}
