# Modelo relacional e manutenção

O arquivo [schema.prisma](../prisma/schema.prisma) contém as entidades ativas e os relacionamentos. As migrations em [prisma/migrations](../prisma/migrations) também definem as constraints, índices de expressão e triggers de integridade que o schema declarativo não representa. O [diagrama inicial](projeto.md) e o [dicionário de catálogo](contrato-banco.md) ajudam a localizar as entidades.

## Chaves e regras de escrita

Produtos e variantes têm identidades independentes. Um registro de SKU é reservado em uma única tabela de unicidade, inclusive em atualizações concorrentes. Alterar o slug de um produto reserva o endereço anterior e encaminha consultas para o atual. Cada foto opcional de variação referencia também a identidade do produto. A chave composta impede que uma foto seja associada a uma variação de outra peça.

Produtos podem pertencer a várias categorias e usar vários materiais. A posição define a ordem de apresentação. A árvore de categorias rejeita ciclos. Opção, valor e variação são entidades separadas. As associações de valores verificam o produto proprietário e a seleção única de cada opção.

Valores inteiros em centavos preservam precisão monetária. Uma promoção exige um preço de referência. Datas operacionais são instantes com fuso de origem, normalizados pelo PostgreSQL. O campo de data desejada do cliente contém apenas o dia. A configuração timezone define a apresentação administrativa.

Arquivar preserva identidade, versões históricas de slug e vínculos de atendimento. A exclusão física de um produto remove relações exclusivamente dependentes, enquanto pedidos de análise e métricas já existentes preservam seus próprios registros. Categorias e materiais usados exigem reassociação antes da exclusão.

## Leitura pública

As consultas parametrizadas executam no servidor. As regras de publicação, visibilidade dos indisponíveis e exibição de preços são avaliadas no banco, inclusive na API. Uma única consulta busca o total e a página limitada de produtos. A página de detalhe usa uma transação com número constante de consultas por produto. O índice GIN textual utiliza a mesma expressão normalizada empregada na pesquisa sem acentos. Uma comparação de substring complementa a busca por palavras inteiras. Termos e tags são parâmetros e recebem limite de comprimento.

## Migrations e ambientes

O comando `npm run db:migrate` aplica as migrations ordenadas em transação. O executor bloqueia migrations concorrentes em PostgreSQL e registra o checksum SHA-256 dos arquivos. Altere o banco com uma nova migration e mantenha as anteriores intactas. Use o schema Prisma para consulta e geração de cliente. A aplicação executa a pesquisa, as transações e as regras de integridade em PostgreSQL com SQL parametrizado. O executor deste projeto mantém seu próprio histórico em kito_migrations. Use apenas esse executor para aplicar as migrations deste repositório.

Em uma instância PostgreSQL nova, `npm run db:seed` carrega opcionalmente o catálogo de demonstração com nove peças, oito categorias e exemplos de materiais, tags e variações. O controle em kito_seeds evita repetir registros e preserva alterações administrativas ao reiniciar. Registros demonstrativos são identificados individualmente. Num catálogo em produção, cadastre a coleção da empresa em uma base sem o seed.

Sem DATABASE_URL, uma instância PGlite usa os mesmos arquivos SQL e persiste o diretório .data/postgres sob a pasta atual. O seed é automático nesse modo, salvo com KITO_DEMO_SEED=false. Essa configuração serve para avaliação por um único processo. Encerre o servidor antes de executar outro processo que abra o mesmo diretório. Para múltiplos processos, containers ou funções serverless, conecte todos a um PostgreSQL persistente via DATABASE_URL. Disponibilize TLS e credenciais exclusivas ao serviço.

## Cópia e restauração

Programe um dump lógico diário fora do host da aplicação. Proteja e criptografe o destino, porque os orçamentos incluem dados de contato e arquivos privados. Como os arquivos enviados ficam em bytea, o dump cobre registros e conteúdo binário. As imagens estáticas e migrations são versionadas com o código.

```sh
pg_dump --format=custom --no-owner --no-acl --file=mundo-kito.dump "$DATABASE_URL"
pg_restore --list mundo-kito.dump
```

Para ensaiar uma restauração, crie um banco isolado vazio e forneça a URL dele em RESTORE_DATABASE_URL. Execute a restauração com falha atômica. A conta de restauração precisa de privilégios para criar o schema. Antes de liberar tráfego, verifique contagens, abra um produto e confira um anexo com uma sessão administrativa autorizada.

```sh
pg_restore --single-transaction --exit-on-error --no-owner --no-acl --dbname="$RESTORE_DATABASE_URL" mundo-kito.dump
psql "$RESTORE_DATABASE_URL" -c "SELECT count(*) FROM products"
psql "$RESTORE_DATABASE_URL" -c "SELECT count(*) FROM quote_requests"
```

Para backup local do PGlite, encerre o único processo e copie integralmente KITO_DATA_DIR para outro diretório. Teste a cópia apontando KITO_DATA_DIR para ela. Para recuperar produção, ensaie primeiro a restauração em outro banco, valide o ponto de recuperação e então ajuste a conexão da aplicação. Mantenha o ambiente anterior disponível durante a verificação.
