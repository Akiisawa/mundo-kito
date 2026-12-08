# Contratos da API REST v1

Todas as rotas da API vivem sob `/api/v1` e retornam JSON com `Cache-Control: no-store` (ou `private, no-store` em áreas autenticadas).

---

## 1. Rotas públicas

### `GET /api/v1/products`
Lista produtos publicados respeitando `catalogEnabled`, `showProductPrices` e `hideUnavailable`.

**Query params suportados:**
- `q` (string, máx. 160): pesquisa textual e sem acentos em nome, resumo, descrição e tags.
- `category` / `subcategory` (slug): filtra recursivamente na árvore de categorias ativas.
- `material` (string): filtra por material associado.
- `color` (string): filtra por cor de variação.
- `availability` (`ready` | `made_to_order` | `inquire` | `unavailable` | `discontinued`).
- `customizable` (`1` | `true` | `0` | `false`).
- `featured` (`1` | `true`).
- `minPrice` / `maxPrice` (decimal em reais, ex. `25.50`): aplicado somente quando `showProductPrices = true`.
- `sort` (`featured` | `name` | `newest` | `price-asc` | `price-desc`).
- `page` (int ≥ 1), `pageSize` (int 1–48, padrão 12).

**Resposta `200 OK`:**
```json
{
  "total": 9,
  "totalPages": 1,
  "page": 1,
  "pageSize": 12,
  "items": [
    {
      "id": "...",
      "name": "Dragão articulado",
      "slug": "dragao-articulado",
      "summary": "...",
      "availability": "inquire",
      "customizable": true,
      "featured": true,
      "demo": true,
      "priceCents": null,
      "promoPriceCents": null,
      "image": "/assets/dragao.webp",
      "imageAlt": "...",
      "category": "Articulados",
      "categorySlug": "articulados"
    }
  ]
}
```

### `GET /api/v1/products/:slug`
Retorna os detalhes completos do produto (galeria, variações, materiais, tags, modelo 3D/vídeo).
- `200 OK`: objeto completo do produto.
- `308 Permanent Redirect`: quando `:slug` pertence a um slug histórico redirecionado.
- `404 Not Found`: produto ausente, em rascunho/arquivado ou catálogo desabilitado.

### `GET /api/v1/contact`
Redireciona (`302 Found`) para `https://wa.me/<numero>?text=<mensagem>` com texto contextualizado.
- Query params opcionais: `produto` (slug), `variacao` (nome da variação).
- Registra evento `whatsapp_click` (se o visitante consentiu).
- Retorna `404` se `whatsappEnabled = false` ou número não configurado.

### `POST /api/v1/quotes`
Recebe `multipart/form-data` do formulário de projetos personalizados ou consultas.
- Campos: `nome*`, `telefone*`, `email`, `tipo` (`consulta` | `personalizado`), `ideia*` (≥ 10 caracteres), `quantidade` (1–100000), `dimensoes`, `cor`, `finalidade`, `data` (`YYYY-MM-DD`), `observacoes`, `produto`, `variacao`, `referencias` (até 2 arquivos JPG/PNG/WebP ≤ 2 MB cada), `privacy` (`on`), `protocolo` (UUID), `emitido` (timestamp), `assinatura` (HMAC), `website` (honeypot — deve estar vazio).
- Respostas: `201 Created` (`{ id, status: "Recebida" }`), `200 OK` (reenvio idempotente), `403` (formulário expirado/origem inválida), `409` (solicitações pausadas), `422` (validação), `429` (rate limit ou cota diária atingida).

### `GET /api/v1/events` e `POST /api/v1/events`
- `GET`: retorna `{ enabled: boolean }` conforme cookie de consentimento.
- `POST { type: "consent", enabled: boolean }`: grava cookie `kito_estatisticas`.
- `POST { type, productSlug?, categorySlug?, query?, resultCount?, filterKeys? }`: registra evento anônimo deduplicado (`204 No Content`).

### `GET /api/v1/media/catalog/:id`
Serve imagem WebP enviada pelo painel administrativo. Retorna `404` se a imagem não pertencer a um produto publicado, categoria ativa ou banner ativo (exceto para administradores com permissão `catalog.manage`).

### `GET /api/v1/media/quotes/:id/:attachment`
Download autenticado de imagem de referência de um orçamento. Exige sessão com `quotes.manage`; caso contrário retorna `404` (proteção contra enumeração).

---

## 2. Rotas administrativas (`/api/v1/admin/*`)

Todas as rotas abaixo (exceto `POST /login`) exigem cookie de sessão válido e retornam `X-Robots-Tag: noindex`. Todas as mutações (`POST`/`PUT`) exigem `Origin` válido e header `x-csrf-token` obtido via `GET /session`.

| Método e Rota | Permissão | Descrição |
|---|---|---|
| `POST /api/v1/admin/login` | Pública (Origin + rate limit) | Autentica por `{ email, password }` e define cookie de sessão |
| `GET /api/v1/admin/session` | Autenticado | Retorna `{ user, csrf, timezone }` |
| `POST /api/v1/admin/logout` | Autenticado + CSRF | Encerra a sessão atual |
| `GET /api/v1/admin/dashboard` | `dashboard.read` | Indicadores reais de catálogo, buscas, cliques e solicitações |
| `GET /api/v1/admin/products` | `catalog.manage` | Lista paginada com busca (`q`) e filtro (`status`) |
| `GET /api/v1/admin/products/:id` | `catalog.manage` | Detalhes editáveis de um produto |
| `POST /api/v1/admin/products` | `catalog.manage` | Cria produto com relações, variações, opções, fotos e assets |
| `PUT /api/v1/admin/products/:id` | `catalog.manage` | Atualiza produto (com trava otimista via `updated_at`) |
| `POST /api/v1/admin/products/:id/duplicate` | `catalog.manage` | Duplica produto como rascunho com novo slug e SKUs únicos |
| `POST /api/v1/admin/products/bulk` | `catalog.manage` | Altera status em lote (`draft`, `published`, `archived`) |
| `GET /api/v1/admin/categories` | `catalog.manage` | Lista categorias e subcategorias |
| `POST / PUT /api/v1/admin/categories[/:id]` | `catalog.manage` | Cria/edita categoria com prevenção de ciclos |
| `POST /api/v1/admin/media` | `catalog.manage` | Envia imagem binária (≤ 5 MB) convertida para WebP |
| `GET /api/v1/admin/quotes` | `quotes.manage` | Lista solicitações filtráveis por `q`, `status` e `page` |
| `GET /api/v1/admin/quotes/:id` | `quotes.manage` | Detalhe da solicitação com anexos, histórico e notas internas |
| `PUT /api/v1/admin/quotes/:id` | `quotes.manage` | Atualiza status e/ou adiciona anotação interna |
| `GET / PUT /api/v1/admin/settings` | `settings.manage` | Lê e salva feature flags, dados comerciais, blocos, banners e FAQ |
| `GET / POST / PUT /api/v1/admin/accounts[/:id]` | `access.manage` | Gerencia usuários administrativos e perfis RBAC |
| `GET /api/v1/admin/audit` | `access.manage` | Últimas 200 entradas do log de auditoria |
