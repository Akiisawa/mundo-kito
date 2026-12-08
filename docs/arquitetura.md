# Arquitetura, Design System, Segurança e LGPD

## 1. Arquitetura modular (Monólito Modular)

A aplicação utiliza **Next.js (App Router)** com **TypeScript em modo `strict`** e **PostgreSQL** como fonte única de verdade, organizada por domínio de negócio:

```text
src/
├── app/
│   ├── (storefront)/            # Rotas públicas com StoreShell (/, /catalogo, /produtos/[slug], /sobre, /contato, /privacidade, /termos)
│   ├── personalizados/          # Solicitação de projetos personalizados e consultas
│   ├── admin/                   # Painel administrativo isolado (/admin) + layout noindex
│   ├── api/v1/                  # API REST versionada (products, quotes, contact, events, media, admin)
│   ├── sitemap.ts               # Sitemap XML dinâmico
│   └── robots.ts                # Robots.txt dinâmico
├── components/                  # Componentes de apresentação da vitrine e navegação mobile
├── lib/                         # Camada de persistência PostgreSQL / PGlite + executor transacional
└── modules/
    ├── catalog/                 # Pesquisa textual, filtros, facetas, detalhe e resolução de slug
    ├── admin/                   # Autenticação, RBAC, CSRF, mídia, CRUDs de catálogo/contas e auditoria
    ├── quotes/                  # Validação, proteção anti-spam, cotas, anexos e ciclo de atendimento
    ├── settings/                # Feature flags, configurações comerciais, blocos, banners e FAQ
    └── analytics/               # Coleta opt-in (LGPD), deduplicação e métricas reais
```

### Separação de responsabilidades
- **Rotas (`src/app`)**: apenas composição de layout, metadados SEO, parse de parâmetros e delegação para serviços.
- **Serviços (`src/modules`)**: regras de negócio, autorização, validação de entrada e SQL parametrizado.
- **Persistência (`src/lib/db.ts`)**: abstrai conexão `pg.Pool` (produção/Docker/Supabase) e `PGlite` (avaliação local sem serviços externos), garantindo transações atômicas e migrations versionadas com checksum SHA-256.

---

## 2. Design System — Identidade Mundo Kito

Baseado na logomarca oficial (`public/brand/kito.webp`), o design system traduz o conceito **"Um mundo onde a criatividade ganha forma"**:

### Tokens de cor
| Token CSS | Hex | Uso principal |
|---|---|---|
| `--navy` | `#142D50` | Títulos, ações principais, cabeçalho do painel admin, contraste AA/AAA |
| `--lime` | `#A4D52A` / `#B3E639` | Destaques criativos, botões primários sobre fundo escuro, filetes de seção |
| `--teal` | `#16B4BA` / `#0B8C88` | Links, foco acessível (`#008E9C`), acentos técnicos e badges de disponibilidade |
| Amarelo | `#FFC329` | Acento complementar em avisos e cartões institucionais |
| `--paper` | `#FBFCF8` | Fundo neutro claro com sensação tátil de papel/filamento |
| `--line` | `#DBE2DB` | Linhas sutis inspiradas nas camadas horizontais da impressão 3D |

### Tipografia
- **Títulos**: `Fredoka Variable` (auto-hospedada via `@fontsource-variable/fredoka` — sem dependência externa, zero FOUT bloqueante).
- **Textos e interfaces**: `Plus Jakarta Sans Variable` (auto-hospedada via `@fontsource-variable/plus-jakarta-sans`).

### Acessibilidade e experiência mobile
- Contraste mínimo WCAG 2.2 AA em todos os elementos interativos e textos.
- Foco visível de alto contraste (`outline: 3px solid #008e9c; outline-offset: 4px`) em links, botões, campos e summaries.
- Link de salto `Pular para o conteúdo` (`#principal`).
- Suporte integral a `prefers-reduced-motion: reduce`.
- Áreas de toque de no mínimo 42–46 px em dispositivos móveis.
- Barra inferior fixa exclusiva para mobile (`max-width: 800px`) com destinos: **Início**, **Catálogo**, **Pesquisa**, **Sob medida** e **Contato** (sem carrinho enquanto `ecommerceEnabled` estiver desabilitado).

---

## 3. Segurança aplicada em camadas

1. **Autenticação e Senhas**: senhas administrativas exigem 12–256 caracteres e usam `scrypt` com salt aleatório de 16 bytes e comparação em tempo constante (`timingSafeEqual`).
2. **Sessões e Cookies**: token aleatório de 256 bits armazenado apenas como hash SHA-256 no banco (`sessions`), expiração de 8 horas, cookie `HttpOnly; SameSite=Strict` (com prefixo `__Host-` e `Secure` em produção).
3. **RBAC (Menor Privilégio)**:
   - `owner`: `dashboard.read`, `catalog.manage`, `quotes.manage`, `settings.manage`, `access.manage`
   - `editor`: `dashboard.read`, `catalog.manage`
   - `support`: `dashboard.read`, `quotes.manage`
4. **Proteção CSRF & Origin**: todas as mutações administrativas validam `Origin`, `Sec-Fetch-Site` e header `x-csrf-token` vinculado à sessão.
5. **Rate Limiting persistido no PostgreSQL**:
   - Login administrativo: máx. 8 tentativas a cada 15 minutos por e-mail (`admin_rate_limits`).
   - Envio de solicitações e consentimento: janela móvel em `request_limits` por rede e por telefone.
6. **Uploads seguros**: leitura com limite estrito de bytes no streaming (`boundedBody`/`readBytes`), validação real de assinatura/dimensões via `sharp` (bloqueando polyglots, imagens animadas e pixel bombs) e re-encoding obrigatório para `image/webp`. Anexos de orçamento são servidos apenas para administradores autenticados com `quotes.manage`, com `Content-Disposition: attachment` e `Content-Security-Policy: default-src 'none'; sandbox`.
7. **Headers de Segurança (`next.config.ts`)**: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` e remoção de `X-Powered-By`.
8. **Proteção contra SQL Injection e XSS**: 100% das consultas usam parâmetros posicionais (`$1`, `$2`, ...); URLs de mídia/banners validam protocolo `https:` ou caminhos internos permitidos; JSON-LD escapa `<` como `\u003c`.
9. **Auditoria**: ações administrativas relevantes gravam registro em `audit_log` na mesma transação.

---

## 4. SEO técnico

- Renderização no servidor (SSR) para todas as rotas públicas.
- URLs amigáveis (`/produtos/dragao-articulado`) com tabela `product_slug_redirects` e redirecionamento permanente (`308` na API / `permanentRedirect` na página) ao alterar slugs.
- Metadados dinâmicos, `canonical`, Open Graph e Twitter Cards.
- Dados estruturados Schema.org:
  - `Organization` ou `LocalBusiness` (somente com campos reais preenchidos pelo administrador);
  - `BreadcrumbList` nas páginas de produto;
  - `Product` apenas para peças reais (`demo = false`), sem preços ou avaliações fictícias.
- `sitemap.xml` e `robots.txt` dinâmicos (bloqueando `/admin` e `/api/`).

---

## 5. Analytics e LGPD

- **Opt-in explícito**: nenhum evento é gravado sem consentimento do visitante (cookie assinado `kito_estatisticas`).
- **Taxonomia de eventos**: `product_view`, `category_view`, `search`, `filters_applied`, `whatsapp_click`, `product_share`, `quote_start`, `quote_submit`.
- **Deduplicação**: chave HMAC em janela de 30 minutos por visitante/evento impede inflação artificial de métricas.
- **Privacidade por padrão**: termos de busca nunca são salvos em texto claro (entram apenas no hash de deduplicação).
- **Retenção de dados**: `purgeExpiredData()` remove limites expirados, eventos anônimos após **90 dias** e solicitações encerradas (`Concluída`, `Cancelada`, `Recusada`) após **365 dias**, além de contatos órfãos.
