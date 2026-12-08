import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { closeDatabase, migrateDatabase, query, seedDatabase, transaction } from "../src/lib/db";
import { hashPassword } from "../src/modules/admin/password";
import { cookieName, csrf, getAdmin, login, logout } from "../src/modules/admin/security";
import { GET as adminGET, POST as adminPOST, PUT as adminPUT } from "../src/app/api/v1/admin/[[...path]]/route";
import { serveImage } from "../src/modules/admin/media";
import { getProduct } from "../src/modules/catalog";
import { getStorefrontSettings } from "../src/modules/settings/service";

const ORIGIN = "http://localhost:3000";

async function createUser(email: string, password: string, role: "owner" | "editor" | "support") {
  const hash = await hashPassword(password);
  await transaction(async (tx) => {
    const [u] = await tx.query<{ id: string }>(
      "INSERT INTO users(email,password_hash) VALUES ($1,$2) RETURNING id",
      [email, hash]
    );
    await tx.query("INSERT INTO user_roles(user_id,role_id) VALUES ($1,$2)", [u.id, role]);
  });
}

function callAdmin(
  method: "GET" | "POST" | "PUT",
  pathParts: string[],
  options: { token?: string; csrfToken?: string; body?: unknown; rawBody?: Uint8Array; contentType?: string; origin?: string | null; queryString?: string } = {}
) {
  const url = `${ORIGIN}/api/v1/admin/${pathParts.join("/")}${options.queryString ? "?" + options.queryString : ""}`;
  const headers = new Headers();
  if (options.token) headers.set("cookie", `${cookieName}=${options.token}`);
  if (options.csrfToken) headers.set("x-csrf-token", options.csrfToken);
  if (options.origin !== null) headers.set("origin", options.origin ?? ORIGIN);
  let body: BodyInit | undefined;
  if (options.rawBody) {
    headers.set("content-type", options.contentType || "image/png");
    body = Buffer.from(options.rawBody);
  } else if (options.body !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(options.body);
  }
  const req = new Request(url, { method, headers, body });
  const ctx = { params: Promise.resolve({ path: pathParts }) };
  if (method === "GET") return adminGET(req, ctx);
  if (method === "POST") return adminPOST(req, ctx);
  return adminPUT(req, ctx);
}

before(async () => {
  delete process.env.DATABASE_URL;
  delete process.env.SITE_URL;
  process.env.KITO_DATA_DIR = "memory://";
  process.env.KITO_DEMO_SEED = "false";
  await migrateDatabase();
  await seedDatabase();
  await createUser("dona@mundokito.test", "SenhaForteOwner!123", "owner");
  await createUser("editor@mundokito.test", "SenhaForteEditor!123", "editor");
  await createUser("atendimento@mundokito.test", "SenhaForteSupport!123", "support");
});

after(closeDatabase);

test("autenticação, proteção CSRF/Origin, sessão e logout", async () => {
  const unauth = await callAdmin("GET", ["dashboard"]);
  assert.equal(unauth.status, 401);

  const badOrigin = await callAdmin("POST", ["login"], {
    origin: "https://evil.example",
    body: { email: "dona@mundokito.test", password: "SenhaForteOwner!123" },
  });
  assert.equal(badOrigin.status, 403);

  const badPass = await callAdmin("POST", ["login"], {
    body: { email: "dona@mundokito.test", password: "senha-incorreta-aqui" },
  });
  assert.equal(badPass.status, 401);

  const token = await login("dona@mundokito.test", "SenhaForteOwner!123");
  assert.match(token, /^[a-f0-9]{64}$/);

  const sessionRes = await callAdmin("GET", ["session"], { token });
  assert.equal(sessionRes.status, 200);
  const sessionData = await sessionRes.json();
  assert.equal(sessionData.user.email, "dona@mundokito.test");
  assert.equal(sessionData.csrf, csrf(token));
  assert.equal(sessionData.timezone, "America/Sao_Paulo");

  // Mutação sem CSRF deve ser bloqueada
  const noCsrf = await callAdmin("POST", ["products", "bulk"], {
    token,
    body: { ids: [], status: "published" },
  });
  assert.equal(noCsrf.status, 403);

  // Logout invalida a sessão
  const out = await callAdmin("POST", ["logout"], { token, csrfToken: csrf(token) });
  assert.equal(out.status, 200);
  const afterLogout = await getAdmin(new Request(ORIGIN, { headers: { cookie: `${cookieName}=${token}` } }));
  assert.equal(afterLogout, null);
  await logout(new Request(ORIGIN));
});

test("controle de acesso por perfil (RBAC) bloqueia áreas não autorizadas", async () => {
  const editorToken = await login("editor@mundokito.test", "SenhaForteEditor!123");
  const supportToken = await login("atendimento@mundokito.test", "SenhaForteSupport!123");

  assert.equal((await callAdmin("GET", ["products"], { token: editorToken })).status, 200);
  assert.equal((await callAdmin("GET", ["settings"], { token: editorToken })).status, 403);
  assert.equal((await callAdmin("GET", ["accounts"], { token: editorToken })).status, 403);
  assert.equal((await callAdmin("GET", ["quotes"], { token: editorToken })).status, 403);

  assert.equal((await callAdmin("GET", ["quotes"], { token: supportToken })).status, 200);
  assert.equal((await callAdmin("GET", ["products"], { token: supportToken })).status, 403);
  assert.equal((await callAdmin("GET", ["settings"], { token: supportToken })).status, 403);
  assert.equal((await callAdmin("GET", ["audit"], { token: supportToken })).status, 403);
});

test("acesso inicial padrão admin / admin autentica como proprietário e carrega gráficos reais do dashboard", async () => {
  const token = await login("admin", "admin");
  const sessionRes = await callAdmin("GET", ["session"], { token });
  assert.equal(sessionRes.status, 200);
  const data = await sessionRes.json();
  assert.equal(data.user.email, "admin");
  assert.ok(data.user.permissions.includes("access.manage"));

  const dashRes = await callAdmin("GET", ["dashboard"], { token });
  assert.equal(dashRes.status, 200);
  const dash = await dashRes.json();
  assert.equal(dash.dailyActivity.length, 14);
  assert.ok(Array.isArray(dash.availabilityBreakdown));
  assert.ok(Array.isArray(dash.productsByCategory));
  assert.ok(dash.productsByCategory.length >= 1);
  assert.ok(Array.isArray(dash.quotesByStatus));
});

test("rate limiting no login bloqueia após excesso de tentativas falhas", async () => {
  for (let i = 0; i < 8; i++) {
    await assert.rejects(() => login("bloqueado@mundokito.test", "errada-123456"), /Usuário ou senha inválidos/);
  }
  await assert.rejects(() => login("bloqueado@mundokito.test", "errada-123456"), /Tente novamente em 15 minutos/);
});

test("CRUD de produto, variações, duplicação, publicação em lote, upload de imagem e auditoria", async () => {
  const token = await login("dona@mundokito.test", "SenhaForteOwner!123");
  const tokenCsrf = csrf(token);

  // Upload de imagem válida
  const png = await sharp({
    create: { width: 64, height: 64, channels: 3, background: { r: 164, g: 213, b: 42 } },
  }).png().toBuffer();

  const uploadRes = await callAdmin("POST", ["media"], {
    token,
    csrfToken: tokenCsrf,
    rawBody: png,
    contentType: "image/png",
  });
  assert.equal(uploadRes.status, 201);
  const { url: mediaUrl } = (await uploadRes.json()) as { url: string };
  assert.match(mediaUrl, /^\/api\/v1\/media\/catalog\//);
  const mediaId = mediaUrl.split("/").pop()!;

  // Imagem ainda não publicada não pode ser lida anonimamente, mas admin consegue
  const anonDraft = await serveImage(new Request(ORIGIN + mediaUrl), mediaId);
  assert.equal(anonDraft.status, 404);
  const adminDraft = await serveImage(
    new Request(ORIGIN + mediaUrl, { headers: { cookie: `${cookieName}=${token}` } }),
    mediaId
  );
  assert.equal(adminDraft.status, 200);

  // Upload inválido deve falhar
  const badUpload = await callAdmin("POST", ["media"], {
    token,
    csrfToken: tokenCsrf,
    rawBody: Buffer.from("not-an-image"),
    contentType: "image/png",
  });
  assert.equal(badUpload.status, 400);

  // Criar produto em rascunho com variação e imagem
  const [cat] = await query<{ id: string }>("SELECT id FROM categories WHERE slug='chaveiros'");
  const variantId = crypto.randomUUID();
  const createRes = await callAdmin("POST", ["products"], {
    token,
    csrfToken: tokenCsrf,
    body: {
      name: "Chaveiro Papagaio Kito",
      slug: "chaveiro-papagaio-kito",
      sku: "KITO-PAP-01",
      summary: "Chaveiro em relevo inspirado no mascote.",
      description: "Produzido em camadas de filamento com destaque colorido.",
      status: "draft",
      availability: "made_to_order",
      price_cents: 2990,
      promo_price_cents: 2490,
      customizable: true,
      featured: false,
      demo: false,
      category_ids: [cat.id],
      materials: ["PLA", "PETG"],
      tags: ["mascote", "chaveiro"],
      variants: [
        {
          id: variantId,
          name: "Verde-limão",
          sku: "KITO-PAP-01-V1",
          color: "Verde-limão",
          price_cents: 2490,
          availability: "made_to_order",
          dimensions: "5 x 4 cm",
          options: [{ name: "Cor", value: "Verde-limão" }],
        },
      ],
      images: [{ url: mediaUrl, alt: "Chaveiro Papagaio Kito", variant_id: variantId }],
      assets: [],
    },
  });
  assert.equal(createRes.status, 201);
  const { id: productId } = (await createRes.json()) as { id: string };
  assert.equal(await getProduct("chaveiro-papagaio-kito"), null);

  // Publicar em lote
  const bulkRes = await callAdmin("POST", ["products", "bulk"], {
    token,
    csrfToken: tokenCsrf,
    body: { ids: [productId], status: "published" },
  });
  assert.equal(bulkRes.status, 200);

  const published = await getProduct("chaveiro-papagaio-kito");
  assert.ok(published);
  assert.equal(published.priceCents, 2990);
  assert.equal(published.promoPriceCents, 2490);
  assert.equal(published.variants.length, 1);
  assert.deepEqual(published.materials, ["PETG", "PLA"]);

  // Agora a imagem publicada fica acessível ao público
  const anonPub = await serveImage(new Request(ORIGIN + mediaUrl), mediaId);
  assert.equal(anonPub.status, 200);

  // Duplicar produto cria rascunho independente com novo SKU
  const dupRes = await callAdmin("POST", ["products", productId, "duplicate"], {
    token,
    csrfToken: tokenCsrf,
    body: {},
  });
  assert.equal(dupRes.status, 201);
  const { id: dupId } = (await dupRes.json()) as { id: string };
  const [dupRow] = await query<{ status: string; sku: string }>("SELECT status,sku FROM products WHERE id=$1", [dupId]);
  assert.equal(dupRow.status, "draft");
  assert.notEqual(dupRow.sku, "KITO-PAP-01");

  // Logs de auditoria registrados
  const auditRes = await callAdmin("GET", ["audit"], { token });
  assert.equal(auditRes.status, 200);
  const auditRows = (await auditRes.json()) as { action: string; resource: string }[];
  assert.ok(auditRows.some((r) => r.resource === "products" && r.action === "criar"));
  assert.ok(auditRows.some((r) => r.resource === "products" && r.action === "duplicate"));
});

test("categorias bloqueiam hierarquia cíclica", async () => {
  const token = await login("dona@mundokito.test", "SenhaForteOwner!123");
  const tokenCsrf = csrf(token);
  const aRes = await callAdmin("POST", ["categories"], {
    token,
    csrfToken: tokenCsrf,
    body: { name: "Cat A", slug: "cat-a", color: "#16B4BA", active: true, position: 10 },
  });
  assert.equal(aRes.status, 201);
  const { id: idA } = (await aRes.json()) as { id: string };

  const bRes = await callAdmin("POST", ["categories"], {
    token,
    csrfToken: tokenCsrf,
    body: { name: "Cat B", slug: "cat-b", color: "#FFC329", parent_id: idA, active: true, position: 11 },
  });
  assert.equal(bRes.status, 201);
  const { id: idB } = (await bRes.json()) as { id: string };

  // Tornar A filho de B deve falhar com 400
  const cycleRes = await callAdmin("PUT", ["categories", idA], {
    token,
    csrfToken: tokenCsrf,
    body: { name: "Cat A", slug: "cat-a", color: "#16B4BA", parent_id: idB, active: true, position: 10 },
  });
  assert.equal(cycleRes.status, 400);
});

test("ativação e desativação imediata do tema de Natal via API administrativa", async () => {
  const token = await login("dona@mundokito.test", "SenhaForteOwner!123");
  const tokenCsrf = csrf(token);

  const onRes = await callAdmin("PUT", ["settings"], {
    token,
    csrfToken: tokenCsrf,
    body: { settings: { christmasMode: "true", christmasSnowEnabled: "true" } },
  });
  assert.equal(onRes.status, 200);
  assert.equal((await getStorefrontSettings()).settings.christmasMode, "true");

  const offRes = await callAdmin("PUT", ["settings"], {
    token,
    csrfToken: tokenCsrf,
    body: { settings: { christmasMode: "false" } },
  });
  assert.equal(offRes.status, 200);
  assert.equal((await getStorefrontSettings()).settings.christmasMode, "false");
});
