import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { closeDatabase, migrateDatabase, query, seedDatabase, transaction } from "../src/lib/db";
import { getStorefrontSettings, saveConfiguration } from "../src/modules/settings/service";
import { createQuote, decodeReferences, getQuote, updateQuote } from "../src/modules/quotes/service";
import { parseQuote } from "../src/modules/quotes/validation";
import { consentCookie, getAnalytics, recordEvent } from "../src/modules/analytics/service";
import { GET as contactGET } from "../src/app/api/v1/contact/route";
import { hashPassword } from "../src/modules/admin/password";

let actorId = "";

before(async () => {
  delete process.env.DATABASE_URL;
  process.env.KITO_DATA_DIR = "memory://";
  process.env.KITO_DEMO_SEED = "false";
  await migrateDatabase();
  await seedDatabase();
  const hash = await hashPassword("SenhaForteQuotes!123");
  await transaction(async (tx) => {
    const [u] = await tx.query<{ id: string }>(
      "INSERT INTO users(email,password_hash) VALUES ($1,$2) RETURNING id",
      ["operador@mundokito.test", hash]
    );
    await tx.query("INSERT INTO user_roles(user_id,role_id) VALUES ($1,'owner')", [u.id]);
    actorId = u.id;
  });
});

after(closeDatabase);

test("feature flags bloqueiam ativação de módulos comerciais não implementados no serviço e no banco", async () => {
  for (const key of [
    "ecommerceEnabled",
    "cartEnabled",
    "checkoutEnabled",
    "paymentsEnabled",
    "shippingEnabled",
    "customerAccountsEnabled",
  ] as const) {
    await assert.rejects(
      () => saveConfiguration({ flags: { [key]: true } }),
      /aguarda implementação/
    );
    await assert.rejects(
      () => query("UPDATE feature_flags SET enabled=true WHERE key=$1", [key])
    );
  }
});

test("validação de configurações comerciais e bloqueio de entradas inválidas", async () => {
  await assert.rejects(() => saveConfiguration({ settings: { whatsapp: "abc" } }), /WhatsApp/);
  await assert.rejects(() => saveConfiguration({ settings: { instagram: "http://inseguro.com" } }), /HTTPS/);
  await assert.rejects(() => saveConfiguration({ settings: { timezone: "Invalid/Zone" } }), /Fuso horário/);

  await saveConfiguration({
    settings: {
      whatsapp: "5511999998888",
      email: "contato@mundokito.test",
      siteUrl: "https://mundokito.test",
      capacityNotice: "Prazo ajustado nesta semana.",
      dailyQuoteLimit: "5",
      heroImage: "/assets/dragao-roxo.webp",
    },
    faqs: [{ question: "Como funciona?", answer: "Envie sua ideia e analisamos.", enabled: true, position: 0 }],
  });

  const cfg = await getStorefrontSettings();
  assert.equal(cfg.settings.whatsapp, "5511999998888");
  assert.equal(cfg.settings.capacityNotice, "Prazo ajustado nesta semana.");
  assert.equal(cfg.settings.heroImage, "/assets/dragao-roxo.webp");
  assert.equal(cfg.faqs.length, 1);
});

test("validação do formulário de orçamento: honeypot, campos obrigatórios e imagens", async () => {
  const baseForm = () => {
    const fd = new FormData();
    fd.set("nome", "Maria Silva");
    fd.set("telefone", "(11) 98765-4321");
    fd.set("email", "maria@example.com");
    fd.set("ideia", "Quero um troféu personalizado em formato de foguete 3D.");
    fd.set("quantidade", "3");
    fd.set("tipo", "personalizado");
    fd.set("protocolo", crypto.randomUUID());
    fd.set("privacy", "on");
    return fd;
  };

  // Honeypot preenchido deve ser rejeitado
  const spam = baseForm();
  spam.set("website", "https://spam.example");
  assert.throws(() => parseQuote(spam), /Não foi possível validar/);

  // Sem aceite de privacidade deve falhar
  const noPrivacy = baseForm();
  noPrivacy.delete("privacy");
  assert.throws(() => parseQuote(noPrivacy), /privacidade/);

  // Descrição muito curta deve falhar
  const shortIdea = baseForm();
  shortIdea.set("ideia", "Curto");
  assert.throws(() => parseQuote(shortIdea), /10 caracteres/);

  // Formulário válido + anexo válido
  const valid = parseQuote(baseForm());
  const png = await sharp({
    create: { width: 40, height: 40, channels: 3, background: { r: 22, g: 180, b: 186 } },
  }).png().toBuffer();
  const attachments = await decodeReferences([new File([new Uint8Array(png)], "ref.png", { type: "image/png" })]);
  assert.equal(attachments.length, 1);
  assert.equal(attachments[0].original_name, "ref.webp");

  const created = await createQuote(valid, attachments);
  assert.equal(created.created, true);

  // Reenvio idempotente com mesmo protocolo + telefone retorna o mesmo ID
  const repeat = await createQuote(valid, attachments);
  assert.equal(repeat.created, false);
  assert.equal(repeat.id, created.id);

  // Atualização de status e nota interna
  await updateQuote(created.id, { status: "Em análise", note: "Avaliando tempo de impressão." }, actorId);
  const saved = await getQuote(created.id);
  assert.ok(saved);
  assert.equal(saved.status, "Em análise");
  assert.equal(saved.history.length, 2);
  assert.equal(saved.notes.length, 1);
  assert.equal(saved.attachments.length, 1);
});

test("pausa administrativa e limite diário impedem novas solicitações", async () => {
  await saveConfiguration({ flags: { quoteRequestsEnabled: false } });
  const input = {
    name: "João",
    phone: "11999990000",
    email: "",
    kind: "personalizado" as const,
    idea: "Miniatura personalizada de cachorro para presente.",
    quantity: 1,
    productSlug: "",
    variant: "",
    dimensions: "",
    color: "",
    purpose: "",
    desiredDate: "",
    observations: "",
    submissionId: crypto.randomUUID(),
  };
  await assert.rejects(() => createQuote(input, []), /pausado/);

  await saveConfiguration({ flags: { quoteRequestsEnabled: true }, settings: { dailyQuoteLimit: "1" } });
  // Já existe 1 solicitação criada hoje no teste anterior
  await assert.rejects(() => createQuote({ ...input, submissionId: crypto.randomUUID() }, []), /capacidade de atendimento de hoje/);
  await saveConfiguration({ settings: { dailyQuoteLimit: "0" } });
});

test("WhatsApp contextualizado gera link seguro e analytics respeita consentimento + deduplicação", async () => {
  const cookieHeader = consentCookie(true, false).split(";")[0];
  const req = new Request("http://localhost:3000/api/v1/contact?produto=dragao-articulado&variacao=Turquesa", {
    headers: { cookie: cookieHeader },
  });
  const res = await contactGET(req);
  assert.equal(res.status, 302);
  const location = res.headers.get("location") || "";
  assert.ok(location.startsWith("https://wa.me/5511999998888"));
  assert.ok(location.includes("Drag%C3%A3o+articulado") || location.includes("Drag%C3%A3o%20articulado"));
  assert.ok(location.includes("Turquesa"));

  // Evento sem consentimento não registra nada
  await recordEvent(new Request("http://localhost:3000"), { type: "product_view", productSlug: "dragao-articulado" });
  const beforeConsent = await getAnalytics();
  assert.equal(beforeConsent.productViews, 0);

  // Evento com consentimento registra 1 vez (deduplicado na janela de 30 min)
  const consentedReq = new Request("http://localhost:3000", { headers: { cookie: cookieHeader } });
  await recordEvent(consentedReq, { type: "product_view", productSlug: "dragao-articulado" });
  await recordEvent(consentedReq, { type: "product_view", productSlug: "dragao-articulado" });
  await recordEvent(consentedReq, { type: "search", query: "termo-inexistente", resultCount: 0 });
  const afterConsent = await getAnalytics();
  assert.equal(afterConsent.productViews, 1);
  assert.equal(afterConsent.whatsappClicks, 1);
  assert.equal(afterConsent.emptySearches, 1);
});

test("modo Natal, galeria de projetos entregues, depoimentos e WhatsApp com sacola de orçamento", async () => {
  await assert.rejects(
    () => saveConfiguration({ settings: { christmasMode: "talvez" } }),
    /booleano/
  );
  await assert.rejects(
    () =>
      saveConfiguration({
        settings: {
          showcaseProjects: JSON.stringify([{ title: "Projeto", imageUrl: "javascript:alert(1)" }]),
        },
      }),
    /HTTPS/
  );

  await saveConfiguration({
    settings: {
      christmasMode: "true",
      christmasSnowEnabled: "true",
      christmasBannerText: "Especial de Natal Mundo Kito!",
      showcaseProjects: JSON.stringify([
        {
          id: "p1",
          title: "Troféu Personalizado 3D",
          category: "Eventos",
          caption: "Entregue em PLA dourado.",
          imageUrl: "/assets/personalizados.webp",
          material: "PLA Silk",
          enabled: true,
        },
      ]),
      testimonials: JSON.stringify([
        {
          id: "t1",
          author: "Ana P.",
          context: "Presente",
          quote: "Ficou incrível!",
          rating: 5,
          project: "Dragão",
          enabled: true,
        },
      ]),
    },
  });

  const cfg = await getStorefrontSettings();
  assert.equal(cfg.settings.christmasMode, "true");
  assert.equal(cfg.settings.christmasBannerText, "Especial de Natal Mundo Kito!");
  assert.ok(cfg.settings.showcaseProjects.includes("Troféu Personalizado 3D"));
  assert.ok(cfg.settings.testimonials.includes("Ana P."));

  // WhatsApp com múltiplos itens da sacola de orçamento
  const bagReq = new Request(
    "http://localhost:3000/api/v1/contact?itens=dragao-articulado|Turquesa|2;vaso-espiral||1"
  );
  const bagRes = await contactGET(bagReq);
  assert.equal(bagRes.status, 302);
  const bagLoc = bagRes.headers.get("location") || "";
  assert.ok(bagLoc.startsWith("https://wa.me/5511999998888"));
  assert.ok(decodeURIComponent(bagLoc).includes("2x"));
  assert.ok(decodeURIComponent(bagLoc).includes("Turquesa"));
});
