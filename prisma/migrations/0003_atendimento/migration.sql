CREATE TABLE feature_flags (
  key text PRIMARY KEY,
  enabled boolean NOT NULL
);
INSERT INTO feature_flags VALUES
('catalogEnabled',true),('ecommerceEnabled',false),('cartEnabled',false),('checkoutEnabled',false),
('paymentsEnabled',false),('shippingEnabled',false),('customerAccountsEnabled',false),
('whatsappEnabled',true),('quoteRequestsEnabled',true),('customOrdersEnabled',true),('showProductPrices',true);
ALTER TABLE feature_flags ADD CONSTRAINT commercial_modules_disabled
  CHECK (key NOT IN ('ecommerceEnabled','cartEnabled','checkoutEnabled','paymentsEnabled','shippingEnabled','customerAccountsEnabled') OR NOT enabled);

CREATE TABLE site_settings (key text PRIMARY KEY, value text NOT NULL);
INSERT INTO site_settings VALUES
('whatsapp',''),('email',''),('phone',''),('address',''),('instagram',''),('facebook',''),('hours',''),
('businessName','Mundo Kito Personalizados 3D'),('businessInfo',''),('siteUrl',''),('timezone','America/Sao_Paulo'),
('capacityNotice',''),('dailyQuoteLimit','0'),('hideUnavailable','false'),
('privacy','Utilizamos os dados do formulário para analisar sua ideia e entrar em contato sobre a solicitação. Envie somente as informações necessárias ao projeto. As referências ficam disponíveis à equipe autorizada. As estatísticas opcionais da navegação podem ser ativadas ou desativadas nas preferências do rodapé.'),
('terms','O catálogo permite conhecer peças e solicitar informações. O envio de uma ideia é um pedido de análise. A equipe confirma a viabilidade, os valores e as condições diretamente com você.');
CREATE TABLE content_blocks (
  key text PRIMARY KEY, title text NOT NULL, body text NOT NULL DEFAULT '',
  enabled boolean NOT NULL DEFAULT true, position integer NOT NULL DEFAULT 0
);
INSERT INTO content_blocks (key,title,body,position) VALUES
('hero','Sua imaginação. Nossa impressão.','Transformamos ideias em peças únicas, presentes especiais e produtos personalizados que ganham vida através da impressão 3D.',0),
('categories','Explore o mundo Kito','Escolha uma categoria para descobrir as peças.',1),
('featured','Peças em destaque','Uma seleção de criações do catálogo.',2),
('custom','Do seu jeito','Compartilhe sua ideia e conte quais detalhes vão fazer a peça ser sua.',3),
('process','Como nasce uma ideia','Um desenho vira modelo digital. A impressora deposita o filamento camada por camada até dar forma à peça.',4),
('difference','Os detalhes da sua peça','Formato, cor e acabamento fazem parte da conversa sobre cada projeto personalizado.',5);
CREATE TABLE banners (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title text NOT NULL, body text NOT NULL DEFAULT '', image_url text NOT NULL DEFAULT '', link_url text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0, enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE frequently_asked_questions (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  question text NOT NULL, answer text NOT NULL, position integer NOT NULL DEFAULT 0, enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE customer_contacts (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, name text NOT NULL,
  phone text NOT NULL, email text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE quote_requests (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  submission_key text NOT NULL UNIQUE,
  contact_id text NOT NULL REFERENCES customer_contacts(id) ON DELETE CASCADE,
  product_id text REFERENCES products(id) ON DELETE SET NULL,
  variant text NOT NULL DEFAULT '', kind text NOT NULL CHECK (kind IN ('consulta','personalizado')),
  idea text NOT NULL, quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
  dimensions text NOT NULL DEFAULT '', color text NOT NULL DEFAULT '', purpose text NOT NULL DEFAULT '',
  desired_date date, observations text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Recebida' CHECK (status IN ('Recebida','Em análise','Aguardando informações','Orçamento enviado','Aprovada','Em produção','Concluída','Recusada','Cancelada')),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX quote_status_recent ON quote_requests(status,created_at DESC);
CREATE INDEX quote_recent ON quote_requests(created_at DESC);
CREATE INDEX quote_contact ON quote_requests(contact_id);
CREATE TABLE quote_attachments (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  quote_id text NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
  original_name text NOT NULL, media_type text NOT NULL CHECK(media_type = 'image/webp'),
  size_bytes integer NOT NULL CHECK(size_bytes > 0), content bytea NOT NULL
);
CREATE INDEX quote_attachments_parent ON quote_attachments(quote_id);
CREATE TABLE quote_status_history (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, quote_id text NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
  status text NOT NULL, user_id text REFERENCES users(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX quote_history_parent ON quote_status_history(quote_id,created_at);
CREATE TABLE internal_notes (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, quote_id text NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
  user_id text REFERENCES users(id) ON DELETE SET NULL, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX quote_notes_parent ON internal_notes(quote_id,created_at);

CREATE TABLE request_limits (
  key text PRIMARY KEY, hits integer NOT NULL DEFAULT 1, expires_at timestamptz NOT NULL
);
CREATE INDEX request_limits_expiry ON request_limits(expires_at);
CREATE TABLE analytics_events (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, type text NOT NULL,
  dedup_key text NOT NULL UNIQUE, category_id text REFERENCES categories(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX analytics_type_time ON analytics_events(type,created_at);
CREATE INDEX analytics_expiration ON analytics_events(created_at);
CREATE TABLE product_views (
  event_id text PRIMARY KEY REFERENCES analytics_events(id) ON DELETE CASCADE,
  product_id text REFERENCES products(id) ON DELETE SET NULL
);
CREATE INDEX product_views_product ON product_views(product_id);
CREATE TABLE search_events (
  event_id text PRIMARY KEY REFERENCES analytics_events(id) ON DELETE CASCADE,
  result_count integer NOT NULL CHECK(result_count>=0)
);
CREATE TABLE contact_conversions (
  event_id text PRIMARY KEY REFERENCES analytics_events(id) ON DELETE CASCADE,
  product_id text REFERENCES products(id) ON DELETE SET NULL, channel text NOT NULL CHECK(channel='whatsapp')
);
