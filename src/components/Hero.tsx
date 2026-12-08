import Link from "next/link";
import { Boxes, WandSparkles, Box, Snowflake } from "lucide-react";
import { HeroSnowfall } from "./StoreMotion";

type HeroProps = {
  title: string;
  body: string;
  image: string;
  badgeName?: string;
  badgeSlug?: string;
  catalog: boolean;
  custom: boolean;
  christmas?: boolean;
  snow?: boolean;
};

export default function Hero({
  title,
  body,
  image,
  badgeName,
  badgeSlug,
  catalog,
  custom,
  christmas = false,
  snow = false,
}: HeroProps) {
  const split = title.indexOf(". ");
  const head = split >= 0 ? title.slice(0, split + 1) : title;
  const tail = split >= 0 ? title.slice(split + 2) : "";
  const heroSrc = image || "/assets/dragao.webp";
  const isDefaultDragon = heroSrc === "/assets/dragao.webp";

  return (
    <section className={`hero${christmas ? " is-christmas" : ""}`} aria-label="Apresentação">
      <HeroSnowfall enabled={christmas && snow} />
      <div className="wrap hero-stage">
        <div className="hero-copy">
          <div className="kicker hero-kicker">
            <span />
            {christmas ? (
              <>
                <Snowflake size={13} aria-hidden="true" />
                EDIÇÃO ESPECIAL DE NATAL · ATELIÊ 3D
              </>
            ) : (
              "ATELIÊ DE IMPRESSÃO 3D"
            )}
          </div>
          <h1>
            {head}
            {tail && (
              <>
                <br />
                <em>{tail}</em>
              </>
            )}
          </h1>
          <p>{body}</p>
          <div className="hero-buttons">
            {catalog && (
              <Link className="btn lime" href="/catalogo">
                <Boxes size={18} />
                Explorar catálogo
              </Link>
            )}
            {custom && (
              <Link className="btn outline-light" href="/personalizados">
                <WandSparkles size={17} />
                Personalizar minha ideia
              </Link>
            )}
          </div>
        </div>

        <div className={`hero-visual blend ${isDefaultDragon ? "is-wide" : "is-wide"}`}>
          {badgeSlug ? (
            <Link href={"/produtos/" + badgeSlug} aria-label={"Ver " + (badgeName || "peça em destaque")}>
              <img
                className="hero-fg"
                fetchPriority="high"
                src={heroSrc}
                alt={badgeName || "Mundo Kito Personalizados 3D"}
                width="1440"
                height="960"
              />
            </Link>
          ) : (
            <img
              className="hero-fg"
              fetchPriority="high"
              src={heroSrc}
              alt={badgeName || "Mundo Kito Personalizados 3D"}
              width="1440"
              height="960"
            />
          )}
        </div>

        {badgeName && badgeSlug && (
          <div className="exhibit">
            <Link href={"/produtos/" + badgeSlug}>
              <Box size={17} />
              <span>{badgeName}</span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
