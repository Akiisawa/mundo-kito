# Mundo Kito Personalizados 3D

**Um mundo onde a criatividade ganha forma.**

Plataforma web modular da **Mundo Kito Personalizados 3D**, projetada inicialmente como **catálogo digital profissional com solicitação de projetos personalizados e painel administrativo completo**, já arquitetada em PostgreSQL + Next.js App Router para evoluir para e-commerce completo sem reconstruir a aplicação ou o banco de dados.

---

## Principais funcionalidades

- **Vitrine pública editorial**: página inicial com identidade visual própria, categorias, peças em destaque, processo de personalização ("Do seu jeito"), "Como nasce uma ideia", diferenciais, FAQ e banners administráveis.
- **Catálogo pesquisável no servidor**: pesquisa textual e tolerante a acentos (PostgreSQL), filtros por categoria, subcategoria, material, cor, disponibilidade, personalização e faixa de preço, ordenação, paginação e URLs compartilháveis.
- **Página individual do produto**: galeria com ampliação (lightbox), variações, especificações técnicas, produtos relacionados, visualizador 3D sob demanda (`@google/model-viewer` para GLB/GLTF), compartilhamento e WhatsApp contextualizado.
- **Projetos personalizados e consultas (`/personalizados`)**: formulário com upload seguro de imagens de referência (conversão WebP via `sharp`), honeypot, assinatura HMAC com expiração, limite diário configurável e protocolos únicos.
- **Painel administrativo (`/admin`)**: dashboard com métricas reais (sem números fictícios), CRUD de produtos/variações/opções/imagens/SEO, duplicação e ações em lote, categorias hierárquicas com proteção contra ciclos, gestão de solicitações (9 status + histórico + notas internas + download autenticado de anexos), conteúdo/banners/FAQ, configurações comerciais, controle de capacidade produtiva, feature flags, gestão de acessos RBAC (`owner`, `editor`, `support`) e log de auditoria.
- **Feature flags com proteção real**: modo catálogo ativo por padrão; módulos comerciais futuros (`ecommerceEnabled`, `cartEnabled`, `checkoutEnabled`, `paymentsEnabled`, `shippingEnabled`, `customerAccountsEnabled`) são bloqueados no frontend, na API e por constraint `CHECK` no PostgreSQL.
- **SEO, Segurança, Acessibilidade e LGPD**: `sitemap.xml`, `robots.txt`, Open Graph, JSON-LD (`Organization`/`LocalBusiness`, `Product`, `BreadcrumbList`), redirecionamento 308 ao alterar slugs, CSP e headers de segurança, sessões HttpOnly/SameSite=Strict, CSRF, rate limiting e estatísticas anônimas opt-in.

---

## Requisitos locais

- **Node.js** 20+ (recomendado 22 LTS)
- **npm** 10+
- **Docker** (opcional — o ambiente local funciona imediatamente sem Docker graças ao PostgreSQL embarcado via PGlite, ou conectado a um PostgreSQL 16 via `DATABASE_URL`)

---

## Instalação rápida (modo local sem serviços externos)

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

Sem `DATABASE_URL`, a aplicação inicializa automaticamente uma instância PostgreSQL embarcada (PGlite) em `.data/postgres`, aplica todas as migrations SQL e carrega o catálogo demonstrativo (identificado como demonstrativo).

### Acesso administrativo inicial

Ao iniciar pela primeira vez (modo local ou via `npm run db:seed`), o sistema cria automaticamente a conta inicial de proprietário:

- **Endereço:** [http://localhost:3000/admin](http://localhost:3000/admin)
- **Usuário:** `admin`
- **Senha:** `admin`

> **Importante:** Altere a senha em **Acessos** no painel administrativo antes de publicar em produção (e defina `KITO_DEFAULT_ADMIN=false` no servidor de produção).

Para criar outras contas pelo terminal:

**PowerShell (Windows):**
```powershell
$env:ADMIN_PASSWORD="SuaSenhaSegura"
npm run admin:create -- contato@mundokito.com.br owner
Remove-Item Env:ADMIN_PASSWORD
```

**Bash (Linux/macOS):**
```bash
ADMIN_PASSWORD="SuaSenhaSegura" npm run admin:create -- contato@mundokito.com.br owner
```

---

## Executando com PostgreSQL via Docker Compose

1. Copie `.env.example` para `.env.local` (ou `.env`) e configure `PRIVACY_SECRET` e `DATABASE_URL`.
2. Suba o banco de dados:
   ```bash
   docker compose up -d postgres
   ```
3. Aplique as migrations e (opcionalmente, para avaliação) o seed demonstrativo:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
4. Crie sua conta proprietária (`npm run admin:create`) e inicie a aplicação:
   ```bash
   npm run dev
   ```

Para subir tudo em containers (`postgres` + `web`):
```bash
docker compose up --build -d
docker compose exec web npm run db:migrate
```

---

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o servidor de desenvolvimento Next.js |
| `npm run build` | Gera o build de produção |
| `npm run start` | Executa o build de produção |
| `npm run typecheck` | Verifica tipagem TypeScript (`strict: true`) |
| `npm run db:migrate` | Aplica migrations SQL versionadas com lock transacional e checksum SHA-256 |
| `npm run db:seed` | Insere dados demonstrativos idempotentes (não sobrescreve alterações) |
| `npm run admin:create` | Cria conta administrativa (`owner`, `editor` ou `support`) |
| `npm test` | Executa testes unitários e de integração (catálogo, auth/RBAC, CRUD, orçamentos, flags) |
| `npm run test:e2e` | Executa testes end-to-end, mobile e acessibilidade WCAG com Playwright + axe-core |

---

## Documentação completa

- [docs/projeto.md](docs/projeto.md) — Análise de requisitos, fluxos, diagrama ER e fases do projeto
- [docs/arquitetura.md](docs/arquitetura.md) — Arquitetura modular, design system, segurança, SEO e LGPD
- [docs/modelo.md](docs/modelo.md) — Modelo relacional, migrations, regras de integridade, backup e restauração
- [docs/contrato-banco.md](docs/contrato-banco.md) — Dicionário físico das tabelas do catálogo
- [docs/api.md](docs/api.md) — Contratos completos da API REST v1 (pública e administrativa)
- [docs/manual-admin.md](docs/manual-admin.md) — Manual de operação do painel administrativo
- [docs/deploy.md](docs/deploy.md) — Guia de deploy (Vercel + Supabase / Docker) e manutenção
- [docs/evolucao-ecommerce.md](docs/evolucao-ecommerce.md) — Plano técnico de expansão para e-commerce e fila de produção 3D
