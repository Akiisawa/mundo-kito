"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Boxes, Search, WandSparkles, MessageCircle } from "lucide-react";

type Props = {
  catalog: boolean;
  custom: boolean;
};

export default function MobileNav({ catalog, custom }: Props) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  return (
    <nav className="mobile-bottom-nav" aria-label="Navegação rápida">
      <Link href="/" className={isActive("/") ? "active" : ""} aria-current={isActive("/") ? "page" : undefined}>
        <Home size={20} />
        <span>Início</span>
      </Link>
      {catalog && (
        <Link href="/catalogo" className={isActive("/catalogo") || isActive("/produtos") ? "active" : ""} aria-current={isActive("/catalogo") ? "page" : undefined}>
          <Boxes size={20} />
          <span>Catálogo</span>
        </Link>
      )}
      {catalog && (
        <Link href="/catalogo#busca-catalogo" className={pathname === "/catalogo" ? "" : ""}>
          <Search size={20} />
          <span>Pesquisa</span>
        </Link>
      )}
      {custom && (
        <Link href="/personalizados" className={isActive("/personalizados") ? "active" : ""} aria-current={isActive("/personalizados") ? "page" : undefined}>
          <WandSparkles size={20} />
          <span>Sob medida</span>
        </Link>
      )}
      <Link href="/contato" className={isActive("/contato") ? "active" : ""} aria-current={isActive("/contato") ? "page" : undefined}>
        <MessageCircle size={20} />
        <span>Contato</span>
      </Link>
    </nav>
  );
}
