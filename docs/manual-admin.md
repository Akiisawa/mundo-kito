# Manual Administrativo — Mundo Kito Personalizados 3D

Este guia explica como operar o painel administrativo (`/admin`) no dia a dia, sem necessidade de conhecimentos técnicos.

---

## 1. Acesso e perfis

Acesse **`/admin`** e entre com seu usuário (ou e-mail) e senha cadastrados. Na instalação inicial local, o acesso padrão é usuário **`admin`** e senha **`admin`** — recomenda-se alterar a senha em **Acessos** antes de publicar o site. A sessão expira automaticamente após **8 horas** de uso para sua segurança.

Existem três perfis de acesso:
- **Proprietário (`owner`)**: acesso total ao painel, incluindo configurações do site, acessos da equipe e histórico de alterações.
- **Editor de catálogo (`editor`)**: visualiza o painel inicial e gerencia produtos, categorias e imagens.
- **Atendimento (`support`)**: visualiza o painel inicial e acompanha solicitações de orçamento e projetos personalizados.

---

## 2. Visão geral (Dashboard)

Apresenta apenas números reais coletados pela plataforma:
- Contagem de produtos (total, publicados, rascunhos e indisponíveis);
- Visualizações de peças e categorias (de visitantes que aceitaram estatísticas);
- Cliques no WhatsApp (intenção de contato);
- Consultas de orçamento e projetos personalizados recebidos;
- Pesquisas realizadas e pesquisas sem resultados (útil para descobrir novos produtos desejados pelos clientes).

---

## 3. Gerenciando produtos

1. Abra a aba **Produtos**.
2. Clique em **Novo produto** (ou **Editar** em uma peça existente).
3. Preencha os dados básicos:
   - **Nome**, **Endereço (slug)** (ex.: `dragao-articulado`) e **SKU** (código único).
   - **Status**: comece como **Rascunho** para revisar antes de publicar. Só peças em **Publicado** aparecem na vitrine. Use **Arquivado** para retirar de circulação preservando histórico.
   - **Disponibilidade**: escolha entre *Pronta entrega*, *Sob encomenda*, *Sob consulta*, *Temporariamente indisponível* ou *Descontinuado*.
   - Desmarque **Conteúdo demonstrativo** ao cadastrar produtos reais da Mundo Kito.
4. Expanda as seções opcionais:
   - **Classificação e fabricação**: categorias, materiais (ex.: `PLA, PETG`), palavras-chave, preço/promocional, dimensões, peso, tempo estimado de impressão, prazo de produção e cuidados.
   - **Variações**: cadastre cores/tamanhos com SKU, preço e disponibilidade próprios.
   - **Fotografias**: envie imagens direto do computador (JPG, PNG, WebP ou AVIF até 5 MB) e preencha a **Descrição acessível** (texto alternativo). Clique em **Tornar principal** para definir a capa.
   - **Vídeos e modelos 3D**: opcionalmente informe o endereço HTTPS de um arquivo `.glb`/`.gltf` para ativar o botão "Visualizar em 3D" na página da peça.
   - **Busca e compartilhamento**: personalize título e descrição para o Google e redes sociais.
5. **Ações rápidas**: use **Duplicar** para criar variações de peças parecidas, ou marque várias caixas na lista para publicar/arquivar em lote.

> **Dica de SEO:** Se você alterar o *slug* de um produto já publicado, o sistema guarda o endereço antigo e redireciona visitantes automaticamente para o novo.

---

## 4. Gerenciando categorias

Na aba **Categorias**, crie ou edite categorias e subcategorias (escolhendo uma **Categoria superior**), definindo cor de destaque, imagem, ordem de exibição e visibilidade.

---

## 5. Acompanhando solicitações e projetos personalizados

Na aba **Solicitações**:
1. Filtre por status ou pesquise por nome, telefone ou descrição da ideia.
2. Clique em **Abrir** para ver detalhes, produto/variação de origem e baixar imagens de referência enviadas pelo cliente.
3. Atualize o **Status** conforme o andamento:
   - `Recebida` → `Em análise` → `Aguardando informações` → `Orçamento enviado` → `Aprovada` → `Em produção` → `Concluída` (ou `Recusada` / `Cancelada`).
4. Registre **Anotações internas** (visíveis apenas para a equipe) — todas as mudanças ficam salvas no histórico com data e hora no fuso configurado.

---

## 6. Site, capacidade produtiva e conteúdo

Na aba **Site e capacidade**, há três guias:

- **Catálogo**:
  - Ative/desative o catálogo, o WhatsApp, o recebimento de consultas/orçamentos, projetos personalizados ou a exibição de preços.
  - Marque **Ocultar peças indisponíveis** para escondê-las temporariamente da vitrine.
  - Preencha **Aviso de capacidade ou prazo** para exibir uma faixa de aviso no topo de todas as páginas (ex.: *"Agenda de produção cheia — novos orçamentos com prazo estendido"*).
  - Defina **Solicitações por dia** (`0` = ilimitado) para limitar automaticamente o volume diário do formulário.
- **Atendimento**:
  - Configure Nome comercial, WhatsApp (somente dígitos com código do país e DDD, ex.: `5511999998888`), e-mail, telefone, endereço, horário de atendimento, Instagram/Facebook (HTTPS), fuso horário, Política de privacidade e Termos de uso.
- **Aparência**:
  - Edite textos e visibilidade dos **Blocos de conteúdo** da página inicial (`hero`, `categories`, `featured`, `custom`, `process`, `difference` e opcionalmente `about`), **Banners** promocionais e **Perguntas frequentes (FAQ)**.

---

## 7. Acessos e histórico

- Em **Acessos**, o proprietário cria novas contas, altera perfis ou desativa acessos antigos.
- Em **Histórico**, acompanhe as últimas 200 ações administrativas registradas automaticamente.
