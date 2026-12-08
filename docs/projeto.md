# Projeto inicial

## Requisitos e fluxos

Publicar um catálogo pesquisável com produtos demonstrativos identificados. A capacidade de produção e o recebimento de solicitações são controles independentes. A empresa informa seus próprios contatos, horários, preços e prazos. O atendimento começa em uma peça ou em uma ideia livre. A aprovação comercial acontece depois da análise.

| Área | Entrada | Fluxo |
|---|---|---|
| Vitrine | / | /catalogo → /produtos/[slug] → /personalizados |
| Institucional | /sobre e /contato | consulta da empresa → canal cadastrado |
| Administração | /admin | autenticação → catálogo, conteúdo, configurações, solicitações |
| Descoberta | /catalogo?q=... | busca e filtros → página de resultados → detalhe |

## Arquitetura e arquivos

Next App Router renderiza a vitrine no servidor. src/app concentra rotas, src/components a apresentação, src/lib e src/modules os serviços. PostgreSQL concentra consistência, pesquisa e persistência. Um banco PostgreSQL incorporado via PGlite permite avaliação local sem serviço externo. As migrations em prisma/migrations descrevem a estrutura física e o schema Prisma permite introspecção. As regras comerciais são avaliadas no servidor.

## Sistema visual

Marinho #142D50 para texto e ações principais, lima #A4D52A para superfícies de destaque, turquesa #16B4BA e amarelo #FFC329 para acentos. Fundo claro, títulos arredondados e texto de leitura sem serifa. Escala de espaçamento baseada em 4 e 8 px. Galerias valorizam a textura do filamento. O foco é visível e o movimento respeita a preferência do dispositivo.

## Modelo inicial e cardinalidades

```mermaid
erDiagram
    User ||--o{ UserRole : recebe
    Role ||--o{ UserRole : agrupa
    Role ||--o{ RolePermission : permite
    Permission ||--o{ RolePermission : define
    User ||--o{ AuditLog : registra
    Product ||--o{ ProductCategory : pertence
    Category ||--o{ ProductCategory : classifica
    Category o|--o{ Category : agrupa
    Product ||--o{ ProductVariant : varia
    Product ||--o{ ProductImage : apresenta
    Product ||--o{ ProductAsset : possui
    Product ||--o{ ProductOption : oferece
    ProductOption ||--o{ ProductOptionValue : aceita
    ProductVariant ||--o{ VariantOptionValue : combina
    ProductOptionValue ||--o{ VariantOptionValue : seleciona
    Product ||--o{ ProductTag : classificado
    Tag ||--o{ ProductTag : associa
    Material ||--o{ ProductMaterial : associa
    Product ||--o{ ProductMaterial : fabricado
    CustomerContact ||--o{ QuoteRequest : solicita
    QuoteRequest ||--o{ QuoteAttachment : referencia
    QuoteRequest ||--|{ QuoteStatusHistory : transita
    QuoteRequest ||--o{ InternalNote : documenta
    Product ||--o{ ProductView : recebe
    AnalyticsEvent ||--o| SearchEvent : detalha
    AnalyticsEvent ||--o| ContactConversion : detalha
```

O schema inicial usa chave primária única por entidade, tabelas de junção nos relacionamentos muitos-para-muitos, FK obrigatória para filhos dependentes, SKU e slug únicos, preços em centavos e datas UTC. Banner, ContentBlock, FrequentlyAskedQuestion, SiteSettings e FeatureFlag controlam a apresentação. Na expansão, Customer terá endereços, carrinhos e pedidos. Os itens de pedido congelarão descrições e valores. Movimentos de estoque e ordens de produção terão ciclos independentes.

## Contratos e fases

GET /api/v1/products recebe pesquisa, filtros, ordenação e página. GET /api/v1/products/[slug] fornece detalhes públicos. POST /api/v1/quotes registra um pedido de análise. A API administrativa exige sessão e permissão de escrita para mutações. Configurações incompatíveis com os módulos disponíveis são rejeitadas.

1. Fundação e migrations.
2. Vitrine, busca e detalhe.
3. Administração e controle de acesso.
4. Orçamentos, arquivos e canais configuráveis.
5. Verificações de autorização, navegação, acessibilidade e integridade.
6. Instruções de operação, restauração e evolução.
