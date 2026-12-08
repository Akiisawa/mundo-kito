"use client";
import { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  MessageSquareText,
  Sliders,
  Users,
  History,
  ExternalLink,
  LogOut,
  User as UserIcon,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  ArrowLeft,
} from "lucide-react";
import { ApiContext, LoadState, useSubmit } from "./shared";
import { Dashboard } from "./dashboard";
import { Products, Categories } from "./catalog";
import { Configuration, Quotes, Accounts, Log } from "./operations";

type User = { id: string; email: string; permissions: string[] };
type Session = { user: User; csrf: string; timezone?: string };

const sections = [
  { id: "dashboard", label: "Visão geral", perm: "dashboard.read", icon: LayoutDashboard },
  { id: "products", label: "Produtos", perm: "catalog.manage", icon: Package },
  { id: "categories", label: "Categorias", perm: "catalog.manage", icon: FolderTree },
  { id: "quotes", label: "Solicitações", perm: "quotes.manage", icon: MessageSquareText },
  { id: "settings", label: "Site e capacidade", perm: "settings.manage", icon: Sliders },
  { id: "accounts", label: "Acessos", perm: "access.manage", icon: Users },
  { id: "audit", label: "Histórico", perm: "access.manage", icon: History },
] as const;

function formatUserName(identifier: string) {
  const base = identifier.includes("@") ? identifier.split("@")[0] : identifier;
  return base
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "Administrador";
}

async function request(path: string, method = "GET", body?: unknown, token = "") {
  const headers: Record<string, string> = {};
  if (token) headers["x-csrf-token"] = token;
  if (body !== undefined) headers["Content-Type"] = body instanceof File ? body.type : "application/json";
  const resp = await fetch("/api/v1/admin/" + path, {
    method,
    headers,
    body: body === undefined ? undefined : body instanceof File ? body : JSON.stringify(body),
    credentials: "same-origin",
    cache: "no-store",
  });
  const obj = await resp.json();
  if (!resp.ok) {
    const err = Object.assign(Error(obj.message || "Não foi possível acessar o painel."), { status: resp.status });
    throw err;
  }
  return obj;
}

export function AdminApp() {
  const [auth, setAuth] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [section, setSection] = useState("dashboard");
  const [welcome, setWelcome] = useState<"off" | "show" | "fade">("off");

  const refresh = useCallback(async (showWelcome = false) => {
    setError("");
    setLoading(true);
    try {
      const sessionData = (await request("session")) as Session;
      setAuth(sessionData);
      if (showWelcome) {
        const reduced =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduced) {
          setWelcome("show");
        }
      }
    } catch (e) {
      setAuth(null);
      if ((e as { status: number }).status !== 401) setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (welcome !== "show") return;
    const fadeTimer = window.setTimeout(() => setWelcome("fade"), 1350);
    const doneTimer = window.setTimeout(() => setWelcome("off"), 1920);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [welcome]);

  useEffect(() => {
    void refresh(false);
    const update = () => setSection(location.hash.slice(1) || "dashboard");
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, [refresh]);

  const api = useCallback(
    async (path: string, method = "GET", body?: unknown) => {
      try {
        return await request(path, method, body, auth?.csrf);
      } catch (e) {
        if ((e as { status: number }).status === 401) setAuth(null);
        throw e;
      }
    },
    [auth]
  );

  const navigate = useCallback((target: string) => {
    if (typeof window !== "undefined") window.location.hash = target;
    setSection(target);
  }, []);

  if (loading && !auth) {
    return (
      <main className="ka-login">
        <div className="ka-login-loading">
          <img src="/brand/kito.webp" alt="" width={78} height={78} />
          <p role="status">Carregando painel…</p>
        </div>
      </main>
    );
  }
  if (error && !auth) {
    return (
      <main className="ka-login">
        <div className="ka-login-error-card">
          <LoadState error={error} reload={() => void refresh(false)} />
        </div>
      </main>
    );
  }
  if (!auth) return <Login success={() => refresh(true)} />;

  const allowed = sections.filter((s) => auth.user.permissions.includes(s.perm));
  const current = allowed.find((s) => s.id === section) || allowed[0];
  const userName = formatUserName(auth.user.email);

  return (
    <ApiContext.Provider value={api}>
      {welcome !== "off" && (
        <div
          className={`ka-welcome-overlay${welcome === "fade" ? " is-fading" : ""}`}
          role="status"
          aria-live="polite"
        >
          <div className="ka-welcome-card">
            <div className="ka-welcome-ring">
              <img src="/brand/kito.webp" alt="" width={104} height={104} />
            </div>
            <p className="ka-welcome-kicker">MUNDO KITO · PAINEL ADMINISTRATIVO</p>
            <h2 className="ka-welcome-title">
              Bem-vindo, <span>{userName}</span>
            </h2>
            <div className="ka-welcome-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <p className="ka-welcome-sub">Preparando seu espaço de gestão…</p>
          </div>
        </div>
      )}

      <div className="ka-stage">
        <div className="ka-shell">
          <aside>
            <a className="ka-brand" href="/">
              <img src="/brand/kito.webp" alt="" width={44} height={44} />
              <span>
                Mundo <strong>Kito</strong>
                <small>ESTÚDIO ADMIN</small>
              </span>
            </a>

            <nav aria-label="Painel administrativo">
              {allowed.map((s) => {
                const Icon = s.icon;
                return (
                  <a
                    href={"#" + s.id}
                    aria-current={s === current ? "page" : undefined}
                    key={s.id}
                  >
                    <Icon size={18} />
                    <span>{s.label}</span>
                  </a>
                );
              })}
            </nav>

            <div className="ka-side-foot">
              <a className="ka-visit-link" href="/" target="_blank" rel="noopener noreferrer">
                <ExternalLink size={15} />
                Visitar vitrine
              </a>
              <a
                className="ka-dot-credit"
                href="https://dotsoftware.com.br/"
                target="_blank"
                rel="noopener noreferrer"
                title="Desenvolvido por DOT — Design, Operação e Tecnologia"
              >
                <img src="/brand/dot-light.webp" alt="" width={18} height={18} />
                <span>
                  Desenvolvido por <strong>DOT</strong>
                </span>
              </a>
            </div>
          </aside>

          <main className="ka-canvas">
            <header className="ka-topbar">
              <div>
                <small className="ka-topbar-sub">Mundo Kito Personalizados 3D</small>
                <h1>{current?.label || "Administração"}</h1>
              </div>
              <div className="ka-topbar-actions">
                <div className="ka-user-chip">
                  <span className="ka-avatar" aria-hidden="true">
                    {userName.charAt(0)}
                  </span>
                  <div>
                    <strong>{userName}</strong>
                    <small>{auth.user.email}</small>
                  </div>
                </div>
                <button
                  type="button"
                  className="ka-icon-btn ka-logout-btn"
                  onClick={async () => {
                    try {
                      await api("logout", "POST");
                      setWelcome("off");
                      setAuth(null);
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  <LogOut size={15} />
                  Sair
                </button>
              </div>
            </header>

            <div key={current?.id || "none"} className="ka-view-enter">
              {current?.id === "dashboard" ? (
                <Dashboard onNavigate={navigate} />
              ) : current?.id === "products" ? (
                <Products />
              ) : current?.id === "categories" ? (
                <Categories />
              ) : current?.id === "quotes" ? (
                <Quotes />
              ) : current?.id === "settings" ? (
                <Configuration />
              ) : current?.id === "accounts" ? (
                <Accounts />
              ) : current?.id === "audit" ? (
                <Log />
              ) : (
                <p>Nenhuma permissão atribuída.</p>
              )}
            </div>
          </main>
        </div>
      </div>
    </ApiContext.Provider>
  );
}

function Login({ success }: { success: () => Promise<void> }) {
  const submit = useSubmit();
  const [showPass, setShowPass] = useState(false);

  return (
    <main className="ka-login">
      <div className="ka-login-shell">
        <section className="ka-login-art" aria-hidden="true">
          <div className="ka-login-orb">
            <img src="/brand/kito.webp" alt="" width={132} height={132} />
          </div>
          <div className="ka-login-tagline">
            <strong>Mundo Kito</strong>
            <span>Um mundo onde a criatividade ganha forma.</span>
          </div>
          <div className="ka-login-pills">
            <span>
              <Sparkles size={13} /> Catálogo 3D
            </span>
            <span>Orçamentos</span>
            <span>Capacidade</span>
          </div>
        </section>

        <section className="ka-login-panel">
          <div className="ka-login-mobile-brand">
            <img src="/brand/kito.webp" alt="" width={52} height={52} />
            <strong>Mundo Kito</strong>
          </div>
          <span className="ka-login-eyebrow">ÁREA RESTRITA</span>
          <h1>Acesso administrativo</h1>
          <p className="ka-login-desc">
            Entre com sua conta para gerenciar catálogo, cores, modelos 3D e solicitações.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void submit.run(async () => {
                await request("login", "POST", {
                  email: f.get("email"),
                  password: f.get("password"),
                });
                await success();
              });
            }}
          >
            <label>
              Usuário ou e-mail
              <div className="ka-input-icon">
                <UserIcon size={17} />
                <input
                  required
                  name="email"
                  type="text"
                  autoComplete="username"
                  placeholder="admin ou seu@email.com"
                />
              </div>
            </label>

            <label>
              Senha
              <div className="ka-input-icon">
                <Lock size={17} />
                <input
                  required
                  name="password"
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  className="ka-eye-btn"
                  aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setShowPass((v) => !v)}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {submit.feedback}

            <button className="ka-primary ka-login-submit" disabled={submit.busy}>
              {submit.busy ? "Validando acesso…" : "Entrar"}
            </button>
          </form>

          <div className="ka-login-foot">
            <a className="ka-login-back" href="/">
              <ArrowLeft size={15} />
              Voltar ao catálogo público
            </a>
            <a
              className="ka-login-dot"
              href="https://dotsoftware.com.br/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Tecnologia DOT Software"
              title="Desenvolvido por DOT — dotsoftware.com.br"
            >
              <span>Tecnologia</span>
              <img src="/brand/dot-dark.webp" alt="" width={18} height={18} />
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
