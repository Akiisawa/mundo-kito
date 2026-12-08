# Guia de Deploy, Operação e Manutenção

## 1. Arquitetura recomendada para produção

- **Aplicação Web**: Vercel (Next.js App Router) ou container Docker (`Dockerfile` + `docker-compose.yml`).
- **Banco de Dados**: Supabase PostgreSQL (com connection pooling / conexão direta para migrations) ou PostgreSQL 16 gerenciado com TLS obrigatório.

> **Importante:** O modo embarcado (PGlite) é destinado apenas à avaliação local em processo único. Em produção (Vercel, Docker com réplicas ou servidores dedicados), configure sempre `DATABASE_URL` apontando para um PostgreSQL persistente.

---

## 2. Variáveis de ambiente obrigatórias em produção

| Variável | Exemplo / Observação |
|---|---|
| `DATABASE_URL` | `postgresql://usuario:senha@host:5432/mundo_kito?sslmode=require` |
| `SITE_URL` | `https://www.mundokito.com.br` |
| `PUBLIC_ORIGIN` | `https://www.mundokito.com.br` |
| `PRIVACY_SECRET` | Segredo aleatório forte (≥ 64 caracteres hex) |
| `TRUSTED_IP_HEADER` | `x-vercel-forwarded-for` (Vercel) ou cabeçalho sobrescrito pelo seu proxy |
| `NODE_ENV` | `production` |

---

## 3. Deploy com Vercel + Supabase

1. **Banco de dados (Supabase)**:
   - Crie um projeto no Supabase e obtenha a string PostgreSQL.
   - Como o acesso ao banco ocorre exclusivamente pelo servidor Next.js (com a credencial dedicada da aplicação), habilite RLS ou restrinja roles públicas (`anon`/`authenticated`) para negar acesso direto às tabelas via PostgREST/API pública do Supabase.
   - Aplique as migrations a partir do repositório:
     ```bash
     DATABASE_URL="postgresql://..." npm run db:migrate
     ```
   - *(Opcional — apenas ambiente de homologação)* Aplique o catálogo demonstrativo:
     ```bash
     DATABASE_URL="postgresql://..." npm run db:seed
     ```
   - Crie a conta proprietária:
     ```bash
     DATABASE_URL="postgresql://..." ADMIN_PASSWORD="..." npm run admin:create -- seu-email@empresa.com.br owner
     ```
2. **Hospedagem (Vercel)**:
   - Importe o repositório na Vercel (raiz do projeto: `mundo-kito`).
   - Configure as variáveis de ambiente acima.
   - O comando de build padrão (`npm run build`) gera o bundle otimizado.
   - Vincule o domínio customizado com HTTPS automático e atualize `SITE_URL` e `PUBLIC_ORIGIN`.

---

## 4. Deploy com Docker Compose (VPS / servidor próprio)

1. Copie `.env.example` para `.env`, altere `POSTGRES_PASSWORD`, `PRIVACY_SECRET`, `SITE_URL` e `PUBLIC_ORIGIN`.
2. Inicie os serviços:
   ```bash
   docker compose up --build -d
   ```
3. Aplique as migrations e crie a conta proprietária:
   ```bash
   docker compose exec web npm run db:migrate
   docker compose exec -e ADMIN_PASSWORD="SenhaForteCom12Caracteres+" web npm run admin:create -- seu-email@empresa.com.br owner
   ```
4. Coloque um proxy reverso com TLS (Caddy, Nginx ou Cloudflare) na frente da porta `3000` definindo `TRUSTED_IP_HEADER` correspondente.

---

## 5. Rotina de manutenção e limpeza (LGPD)

- **Backup diário**: siga o procedimento documentado em [docs/modelo.md](modelo.md#cópia-e-restauração) usando `pg_dump --format=custom` com armazenamento criptografado fora do host da aplicação e teste periódico de restauração em banco isolado.
- **Expurgo de dados expirados**: agende um cron semanal executando `purgeExpiredData()` (`src/modules/analytics/service.ts`) para limpar limites vencidos, estatísticas com mais de 90 dias e solicitações encerradas há mais de 365 dias.
- **Segurança contínua**: atualize dependências periodicamente (`npm audit`), monitore falhas de login no log de auditoria e rotacione `PRIVACY_SECRET` se houver suspeita de exposição.
