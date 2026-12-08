CREATE TABLE users (
 id text PRIMARY KEY DEFAULT gen_random_uuid()::text, email text UNIQUE NOT NULL,
 password_hash text NOT NULL, active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), CHECK (email = lower(email))
);
CREATE TABLE roles (id text PRIMARY KEY, name text NOT NULL);
CREATE TABLE permissions (id text PRIMARY KEY, name text NOT NULL);
CREATE TABLE user_roles (user_id text REFERENCES users(id) ON DELETE CASCADE, role_id text REFERENCES roles(id) ON DELETE CASCADE, PRIMARY KEY(user_id,role_id));
CREATE TABLE role_permissions (role_id text REFERENCES roles(id) ON DELETE CASCADE, permission_id text REFERENCES permissions(id) ON DELETE CASCADE, PRIMARY KEY(role_id,permission_id));
CREATE TABLE sessions (digest text PRIMARY KEY, user_id text REFERENCES users(id) ON DELETE CASCADE NOT NULL, expires_at timestamptz NOT NULL);
CREATE INDEX sessions_expiry ON sessions(expires_at);
CREATE TABLE admin_rate_limits (bucket text PRIMARY KEY, started_at timestamptz NOT NULL DEFAULT now(), attempts int NOT NULL DEFAULT 1);
CREATE TABLE audit_log (id text PRIMARY KEY DEFAULT gen_random_uuid()::text, user_id text REFERENCES users(id) ON DELETE SET NULL, action text NOT NULL, resource text NOT NULL, resource_id text, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX audit_chronology ON audit_log(created_at DESC);
CREATE TABLE catalog_media (id text PRIMARY KEY DEFAULT gen_random_uuid()::text, media_type text NOT NULL, data bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
INSERT INTO roles VALUES ('owner','Proprietário'),('editor','Editor de catálogo'),('support','Atendimento');
INSERT INTO permissions VALUES ('dashboard.read','Consultar indicadores'),('catalog.manage','Editar catálogo'),('settings.manage','Editar configurações'),('quotes.manage','Atender solicitações'),('access.manage','Administrar acesso');
INSERT INTO role_permissions SELECT 'owner',id FROM permissions;
INSERT INTO role_permissions VALUES ('editor','dashboard.read'),('editor','catalog.manage'),('support','quotes.manage');
