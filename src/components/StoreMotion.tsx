"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Snowflake, Sparkles, X } from "lucide-react";
import { WhatsAppIcon } from "./BrandIcons";

const PRELOADER_SESSION_KEY = "kito:preloader-seen";
const CHRISTMAS_RIBBON_KEY = "kito:christmas-ribbon-dismissed";

export function BrandPreloader({ christmas = false }: { christmas?: boolean }) {
  const [phase, setPhase] = useState<"visible" | "leaving" | "done">("visible");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(PRELOADER_SESSION_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    if (reduced || alreadySeen) {
      setPhase("done");
      return;
    }

    try {
      window.sessionStorage.setItem(PRELOADER_SESSION_KEY, "1");
    } catch {
      // Ignore private browsing errors
    }

    const leaveTimer = window.setTimeout(() => setPhase("leaving"), 900);
    const doneTimer = window.setTimeout(() => setPhase("done"), 1340);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`kito-preloader${christmas ? " is-christmas" : ""}${phase === "leaving" ? " is-leaving" : ""}`}
      aria-hidden="true"
      onClick={() => setPhase("done")}
    >
      <div className="kito-preloader-card">
        <div className="kito-preloader-ring">
          <img
            src={christmas ? "/brand/kito-natal.webp" : "/brand/kito.webp"}
            alt=""
            width={118}
            height={118}
          />
        </div>
        <div className="kito-preloader-wordmark">
          <strong>Mundo Kito</strong>
          <span>
            {christmas
              ? "BOAS FESTAS · CRIATIVIDADE EM 3D"
              : "UM MUNDO ONDE A CRIATIVIDADE GANHA FORMA"}
          </span>
        </div>
        <div className="kito-preloader-bar">
          <span />
        </div>
      </div>
    </div>
  );
}

type FlakeLayer = "far" | "mid" | "near";
type FlakeSpec = {
  left: string;
  size: number;
  fall: string;
  sway: string;
  delay: string;
  drift: string;
  opacity: number;
  layer: FlakeLayer;
  variant: 0 | 1 | 2 | 3;
};

const HERO_SNOWFLAKES: FlakeSpec[] = [
  // Far misty micro-flakes (depth background)
  { left: "2%", size: 8, fall: "17s", sway: "5.4s", delay: "-2.1s", drift: "22px", opacity: 0.36, layer: "far", variant: 3 },
  { left: "7%", size: 9, fall: "19s", sway: "6.1s", delay: "-11.4s", drift: "-18px", opacity: 0.32, layer: "far", variant: 2 },
  { left: "14%", size: 7, fall: "16.5s", sway: "5.0s", delay: "-5.8s", drift: "20px", opacity: 0.38, layer: "far", variant: 3 },
  { left: "21%", size: 10, fall: "18.2s", sway: "5.8s", delay: "-14.2s", drift: "-24px", opacity: 0.34, layer: "far", variant: 1 },
  { left: "27%", size: 8, fall: "20.1s", sway: "6.4s", delay: "-7.3s", drift: "16px", opacity: 0.3, layer: "far", variant: 3 },
  { left: "34%", size: 9, fall: "17.4s", sway: "5.2s", delay: "-3.9s", drift: "-20px", opacity: 0.38, layer: "far", variant: 2 },
  { left: "41%", size: 7, fall: "19.6s", sway: "6.0s", delay: "-12.6s", drift: "24px", opacity: 0.33, layer: "far", variant: 3 },
  { left: "49%", size: 10, fall: "16.8s", sway: "5.5s", delay: "-8.5s", drift: "-16px", opacity: 0.4, layer: "far", variant: 1 },
  { left: "55%", size: 8, fall: "18.9s", sway: "5.9s", delay: "-1.7s", drift: "22px", opacity: 0.35, layer: "far", variant: 3 },
  { left: "62%", size: 9, fall: "17.2s", sway: "5.3s", delay: "-10.1s", drift: "-20px", opacity: 0.36, layer: "far", variant: 2 },
  { left: "69%", size: 7, fall: "20.4s", sway: "6.5s", delay: "-6.4s", drift: "18px", opacity: 0.3, layer: "far", variant: 3 },
  { left: "76%", size: 10, fall: "16.9s", sway: "5.1s", delay: "-13.8s", drift: "-22px", opacity: 0.38, layer: "far", variant: 0 },
  { left: "83%", size: 8, fall: "18.5s", sway: "5.7s", delay: "-4.5s", drift: "20px", opacity: 0.34, layer: "far", variant: 3 },
  { left: "90%", size: 9, fall: "17.8s", sway: "5.6s", delay: "-9.7s", drift: "-18px", opacity: 0.36, layer: "far", variant: 2 },
  { left: "96%", size: 8, fall: "19.3s", sway: "6.2s", delay: "-15.1s", drift: "16px", opacity: 0.32, layer: "far", variant: 3 },

  // Mid-ground detailed dendritic crystals
  { left: "4%", size: 15, fall: "12.4s", sway: "4.3s", delay: "-1.4s", drift: "28px", opacity: 0.72, layer: "mid", variant: 0 },
  { left: "10%", size: 17, fall: "11.2s", sway: "3.9s", delay: "-6.8s", drift: "-24px", opacity: 0.78, layer: "mid", variant: 1 },
  { left: "16%", size: 13, fall: "13.6s", sway: "4.7s", delay: "-3.2s", drift: "22px", opacity: 0.64, layer: "mid", variant: 2 },
  { left: "24%", size: 18, fall: "10.9s", sway: "3.8s", delay: "-9.4s", drift: "-28px", opacity: 0.76, layer: "mid", variant: 0 },
  { left: "31%", size: 14, fall: "13.1s", sway: "4.5s", delay: "-5.1s", drift: "26px", opacity: 0.68, layer: "mid", variant: 1 },
  { left: "38%", size: 16, fall: "11.8s", sway: "4.1s", delay: "-11.2s", drift: "-22px", opacity: 0.74, layer: "mid", variant: 2 },
  { left: "45%", size: 15, fall: "12.7s", sway: "4.4s", delay: "-2.6s", drift: "30px", opacity: 0.7, layer: "mid", variant: 0 },
  { left: "52%", size: 19, fall: "10.6s", sway: "3.7s", delay: "-7.9s", drift: "-26px", opacity: 0.8, layer: "mid", variant: 1 },
  { left: "59%", size: 14, fall: "13.4s", sway: "4.6s", delay: "-4.3s", drift: "24px", opacity: 0.66, layer: "mid", variant: 2 },
  { left: "66%", size: 17, fall: "11.5s", sway: "4.0s", delay: "-10.5s", drift: "-30px", opacity: 0.76, layer: "mid", variant: 0 },
  { left: "72%", size: 15, fall: "12.9s", sway: "4.4s", delay: "-1.9s", drift: "22px", opacity: 0.7, layer: "mid", variant: 1 },
  { left: "79%", size: 18, fall: "11.1s", sway: "3.9s", delay: "-8.2s", drift: "-26px", opacity: 0.78, layer: "mid", variant: 2 },
  { left: "86%", size: 14, fall: "13.3s", sway: "4.5s", delay: "-5.7s", drift: "28px", opacity: 0.68, layer: "mid", variant: 0 },
  { left: "93%", size: 16, fall: "12.0s", sway: "4.2s", delay: "-10.9s", drift: "-22px", opacity: 0.74, layer: "mid", variant: 1 },

  // Near foreground hero crystals (intricate & softly glowing)
  { left: "6%", size: 25, fall: "9.4s", sway: "3.5s", delay: "-3.6s", drift: "34px", opacity: 0.88, layer: "near", variant: 0 },
  { left: "19%", size: 22, fall: "10.1s", sway: "3.7s", delay: "-7.8s", drift: "-32px", opacity: 0.82, layer: "near", variant: 1 },
  { left: "35%", size: 24, fall: "9.7s", sway: "3.6s", delay: "-1.1s", drift: "30px", opacity: 0.85, layer: "near", variant: 2 },
  { left: "54%", size: 27, fall: "9.1s", sway: "3.4s", delay: "-5.5s", drift: "-36px", opacity: 0.9, layer: "near", variant: 0 },
  { left: "68%", size: 23, fall: "9.9s", sway: "3.7s", delay: "-8.7s", drift: "32px", opacity: 0.84, layer: "near", variant: 1 },
  { left: "82%", size: 26, fall: "9.3s", sway: "3.5s", delay: "-2.3s", drift: "-34px", opacity: 0.88, layer: "near", variant: 0 },
  { left: "94%", size: 22, fall: "10.2s", sway: "3.8s", delay: "-6.4s", drift: "28px", opacity: 0.82, layer: "near", variant: 2 },
];

function SnowflakeGlyph({ variant, size }: { variant: 0 | 1 | 2 | 3; size: number }) {
  if (variant === 0) {
    // Classic 6-arm dendritic snowflake with double V branches & center hex
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <g>
          <line x1="16" y1="2.5" x2="16" y2="29.5" />
          <path d="M13.2 5.6L16 8.4l2.8-2.8M12.4 9.5L16 12.6l3.6-3.1M13.2 26.4L16 23.6l2.8 2.8M12.4 22.5L16 19.4l3.6 3.1" />
        </g>
        <g transform="rotate(60 16 16)">
          <line x1="16" y1="2.5" x2="16" y2="29.5" />
          <path d="M13.2 5.6L16 8.4l2.8-2.8M12.4 9.5L16 12.6l3.6-3.1M13.2 26.4L16 23.6l2.8 2.8M12.4 22.5L16 19.4l3.6 3.1" />
        </g>
        <g transform="rotate(120 16 16)">
          <line x1="16" y1="2.5" x2="16" y2="29.5" />
          <path d="M13.2 5.6L16 8.4l2.8-2.8M12.4 9.5L16 12.6l3.6-3.1M13.2 26.4L16 23.6l2.8 2.8M12.4 22.5L16 19.4l3.6 3.1" />
        </g>
        <circle cx="16" cy="16" r="2.2" fill="currentColor" fillOpacity="0.25" />
      </svg>
    );
  }
  if (variant === 1) {
    // Star-plate hexagonal crystal with diamond tips
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="16,10.8 20.5,13.4 20.5,18.6 16,21.2 11.5,18.6 11.5,13.4" fill="currentColor" fillOpacity="0.16" />
        <g>
          <line x1="16" y1="3" x2="16" y2="29" />
          <path d="M13.6 6.2L16 3.6l2.4 2.6M13.6 25.8L16 28.4l2.4-2.6" />
        </g>
        <g transform="rotate(60 16 16)">
          <line x1="16" y1="3" x2="16" y2="29" />
          <path d="M13.6 6.2L16 3.6l2.4 2.6M13.6 25.8L16 28.4l2.4-2.6" />
        </g>
        <g transform="rotate(120 16 16)">
          <line x1="16" y1="3" x2="16" y2="29" />
          <path d="M13.6 6.2L16 3.6l2.4 2.6M13.6 25.8L16 28.4l2.4-2.6" />
        </g>
      </svg>
    );
  }
  if (variant === 2) {
    // Delicate fern-like 8-point nordic crystal
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2.5v23M2.5 14h23M5.8 5.8l16.4 16.4M22.2 5.8L5.8 22.2" />
        <path d="M11.6 5.4L14 7.8l2.4-2.4M11.6 22.6L14 20.2l2.4 2.4M5.4 11.6L7.8 14l-2.4 2.4M22.6 11.6L20.2 14l2.4 2.4" />
        <circle cx="14" cy="14" r="2" />
      </svg>
    );
  }
  // Tiny crisp 6-ray micro-flake for far layer
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M8 1.5v13M2.37 4.75l11.26 6.5M13.63 4.75L2.37 11.25" />
    </svg>
  );
}

export function HeroSnowfall({ enabled }: { enabled: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState(1);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    function updateOnScroll() {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const height = Math.max(1, rect.height);
      // When bottom of hero approaches top of viewport, fade smoothly to 0 and pause
      const visibleRatio = Math.max(0, Math.min(1, (rect.bottom - 60) / (height * 0.65)));
      setFade(Number(visibleRatio.toFixed(3)));
      setPaused(rect.bottom <= 40);
    }

    updateOnScroll();
    window.addEventListener("scroll", updateOnScroll, { passive: true });
    window.addEventListener("resize", updateOnScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateOnScroll);
      window.removeEventListener("resize", updateOnScroll);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={stageRef}
      className={`kito-hero-snow${paused ? " is-paused" : ""}`}
      style={{ opacity: fade }}
      aria-hidden="true"
    >
      {HERO_SNOWFLAKES.map((flake, i) => (
        <span
          key={i}
          className={`kito-flake is-${flake.layer}`}
          style={{
            left: flake.left,
            animationDuration: flake.fall,
            animationDelay: flake.delay,
            ["--flake-opacity" as string]: flake.opacity,
            ["--flake-drift" as string]: flake.drift,
          }}
        >
          <span
            className="kito-flake-spin"
            style={{
              animationDuration: flake.sway,
              animationDelay: flake.delay,
            }}
          >
            <SnowflakeGlyph variant={flake.variant} size={flake.size} />
          </span>
        </span>
      ))}
    </div>
  );
}

export function ChristmasThemeEffects({
  active,
  bannerText,
  customEnabled,
}: {
  active: boolean;
  snowEnabled?: boolean;
  bannerText?: string;
  customEnabled: boolean;
}) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!active) {
      delete document.documentElement.dataset.theme;
      return;
    }
    document.documentElement.dataset.theme = "natal";
    try {
      if (window.sessionStorage.getItem(CHRISTMAS_RIBBON_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // Ignore
    }
    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, [active]);

  if (!active) return null;

  const message =
    bannerText?.trim() ||
    "Edição Especial de Natal — Encomende presentes 3D personalizados com antecedência!";

  return (
    <>
      {!dismissed && (
        <div className="kito-xmas-ribbon" role="region" aria-label="Aviso especial de Natal">
          <div className="wrap kito-xmas-ribbon-inner">
            <span className="kito-xmas-ribbon-msg">
              <Snowflake size={15} aria-hidden="true" />
              <span>{message}</span>
              {customEnabled && (
                <Link href="/personalizados" className="kito-xmas-ribbon-link">
                  <Sparkles size={13} aria-hidden="true" />
                  Encomendar presente
                </Link>
              )}
            </span>
            <button
              type="button"
              className="kito-xmas-ribbon-close"
              aria-label="Fechar aviso de Natal"
              onClick={() => {
                setDismissed(true);
                try {
                  window.sessionStorage.setItem(CHRISTMAS_RIBBON_KEY, "1");
                } catch {
                  // Ignore
                }
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = pathname + (searchParams?.toString() ? "?" + searchParams.toString() : "");
  const [navigating, setNavigating] = useState(false);

  useEffect(() => {
    setNavigating(false);
  }, [routeKey]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = (event.target as HTMLElement | null)?.closest("a");
      if (!target || target.target === "_blank" || target.hasAttribute("download")) return;
      const href = target.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("/api/")
      ) {
        return;
      }
      try {
        const dest = new URL(target.href, window.location.origin);
        if (
          dest.origin === window.location.origin &&
          (dest.pathname !== window.location.pathname || dest.search !== window.location.search)
        ) {
          setNavigating(true);
        }
      } catch {
        // Ignore invalid URLs.
      }
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      <div className={`kito-route-bar${navigating ? " is-active" : ""}`} aria-hidden="true" />
      <div key={pathname} className="kito-page-enter">
        {children}
      </div>
    </>
  );
}

export function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -60px 0px", threshold: 0.06 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`kito-reveal${shown ? " is-visible" : ""}${className ? " " + className : ""}`}>
      {children}
    </div>
  );
}

export function FloatingWhatsApp({ configured }: { configured: boolean }) {
  const href = configured ? "/api/v1/contact" : "/contato";
  return (
    <a
      href={href}
      className="kito-wa-fab"
      aria-label={configured ? "Conversar pelo WhatsApp" : "Falar com a Mundo Kito"}
      title={configured ? "Conversar pelo WhatsApp" : "Falar com a Mundo Kito"}
    >
      <span className="kito-wa-pulse" aria-hidden="true" />
      <WhatsAppIcon size={28} />
      <span className="kito-wa-tip" aria-hidden="true">
        WhatsApp
      </span>
    </a>
  );
}
