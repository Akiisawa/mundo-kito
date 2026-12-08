import { query, transaction } from "@/lib/db";

export const featureKeys = [
  "catalogEnabled",
  "ecommerceEnabled",
  "cartEnabled",
  "checkoutEnabled",
  "paymentsEnabled",
  "shippingEnabled",
  "customerAccountsEnabled",
  "whatsappEnabled",
  "quoteRequestsEnabled",
  "customOrdersEnabled",
  "showProductPrices",
] as const;

export const settingKeys = [
  "whatsapp",
  "email",
  "phone",
  "address",
  "instagram",
  "facebook",
  "hours",
  "businessName",
  "businessInfo",
  "siteUrl",
  "timezone",
  "capacityNotice",
  "dailyQuoteLimit",
  "hideUnavailable",
  "privacy",
  "terms",
  "heroImage",
  "christmasMode",
  "christmasSnowEnabled",
  "christmasBannerText",
  "showcaseProjects",
  "testimonials",
] as const;

export type FeatureKey = (typeof featureKeys)[number];
export type SettingKey = (typeof settingKeys)[number];
export type DbClient = { query: typeof query };
export type ContentBlock = { key: string; title: string; body: string; enabled: boolean; position: number };
export type Banner = {
  id: string;
  title: string;
  body: string;
  image_url: string;
  link_url: string;
  enabled: boolean;
  position: number;
};
export type Faq = { id: string; question: string; answer: string; enabled: boolean; position: number };
export type Configuration = {
  flags: Record<FeatureKey, boolean>;
  settings: Record<SettingKey, string>;
  blocks: ContentBlock[];
  banners: Banner[];
  faqs: Faq[];
};
type ConfigurationPatch = Partial<{
  flags: Partial<Configuration["flags"]>;
  settings: Partial<Configuration["settings"]>;
  blocks: ContentBlock[];
  banners: (Omit<Banner, "id"> & { id?: string })[];
  faqs: (Omit<Faq, "id"> & { id?: string })[];
}>;

export class InputError extends Error {
  constructor(
    message: string,
    readonly status = 422
  ) {
    super(message);
  }
}

export async function getStorefrontSettings(db: DbClient = { query }): Promise<Configuration> {
  const [flags, settings, blocks, banners, faqs] = await Promise.all([
    db.query<{ key: FeatureKey; enabled: boolean }>("SELECT key,enabled FROM feature_flags"),
    db.query<{ key: SettingKey; value: string }>("SELECT key,value FROM site_settings"),
    db.query<ContentBlock>("SELECT * FROM content_blocks ORDER BY position,key"),
    db.query<Banner>("SELECT * FROM banners ORDER BY position,id"),
    db.query<Faq>("SELECT * FROM frequently_asked_questions ORDER BY position,id"),
  ]);
  return {
    flags: Object.fromEntries(flags.map((x) => [x.key, x.enabled])) as Configuration["flags"],
    settings: Object.fromEntries(settings.map((x) => [x.key, x.value])) as Configuration["settings"],
    blocks,
    banners,
    faqs,
  };
}

export function safePublicUrl(value: string, allowRelative = true): boolean {
  if (!value) return true;
  if (/[\\\s\u0000-\u001f]/u.test(value)) return false;
  if (allowRelative && value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validateSetting(key: string, value: unknown) {
  const maxLen = key === "showcaseProjects" || key === "testimonials" ? 40000 : 12000;
  if (!(settingKeys as readonly string[]).includes(key) || typeof value !== "string" || value.length > maxLen) {
    throw new InputError("Configuração inválida.");
  }
  const v = value.trim();
  if (key === "whatsapp" && v && !/^\+?[1-9]\d{7,14}$/.test(v)) {
    throw new InputError("Informe o WhatsApp com código de país e DDD, usando apenas dígitos.");
  }
  if (key === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
    throw new InputError("Confira o e-mail de contato.");
  }
  if (["siteUrl", "instagram", "facebook"].includes(key) && !safePublicUrl(v, false)) {
    throw new InputError("Use um endereço HTTPS válido.");
  }
  if (key === "heroImage" && !safePublicUrl(v, true)) {
    throw new InputError("Use uma imagem enviada ou um endereço HTTPS válido para o destaque inicial.");
  }
  if (key === "dailyQuoteLimit" && !/^\d{1,5}$/.test(v)) {
    throw new InputError("O limite diário deve ser um número inteiro de 0 a 99999.");
  }
  if (["hideUnavailable", "christmasMode", "christmasSnowEnabled"].includes(key) && v && !["true", "false"].includes(v)) {
    throw new InputError("Valor booleano inválido para configuração.");
  }
  if (key === "christmasBannerText" && v.length > 240) {
    throw new InputError("A mensagem de Natal deve ter até 240 caracteres.");
  }
  if (key === "showcaseProjects" && v) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(v);
    } catch {
      throw new InputError("Formato inválido para a galeria de projetos entregues.");
    }
    if (!Array.isArray(parsed) || parsed.length > 30) {
      throw new InputError("A galeria aceita até 30 projetos entregues.");
    }
    for (const item of parsed) {
      if (!item || typeof item !== "object") throw new InputError("Projeto entregue inválido.");
      const row = item as Record<string, unknown>;
      const img = typeof row.imageUrl === "string" ? row.imageUrl.trim() : "";
      if (img && !safePublicUrl(img, true)) {
        throw new InputError("Use uma imagem enviada ou endereço HTTPS válido nos projetos entregues.");
      }
    }
  }
  if (key === "testimonials" && v) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(v);
    } catch {
      throw new InputError("Formato inválido para os depoimentos.");
    }
    if (!Array.isArray(parsed) || parsed.length > 30) {
      throw new InputError("Limite de até 30 depoimentos.");
    }
  }
  if (key === "timezone") {
    try {
      new Intl.DateTimeFormat("pt-BR", { timeZone: v }).format();
    } catch {
      throw new InputError("Fuso horário inválido.");
    }
  }
  return v;
}

const future = new Set([
  "ecommerceEnabled",
  "cartEnabled",
  "checkoutEnabled",
  "paymentsEnabled",
  "shippingEnabled",
  "customerAccountsEnabled",
]);

export function validateFlag(key: string, value: unknown) {
  if (!(featureKeys as readonly string[]).includes(key) || typeof value !== "boolean") {
    throw new InputError("Configuração de módulo inválida.");
  }
  if (future.has(key) && value) {
    throw new InputError("Este módulo comercial aguarda implementação e configuração.", 409);
  }
}

function limitedText(v: unknown, max: number, required = false) {
  if (typeof v !== "string" || v.length > max || (required && !v.trim())) {
    throw new InputError("Confira o conteúdo dos campos.");
  }
  return v.trim();
}

function validateRow(row: { position: number; enabled: boolean }) {
  if (!row || typeof row.enabled !== "boolean" || !Number.isInteger(row.position) || Math.abs(row.position) > 99999) {
    throw new InputError("Ordem ou visibilidade inválida.");
  }
}

export async function saveConfiguration(input: ConfigurationPatch, client?: DbClient) {
  if (
    !input ||
    typeof input !== "object" ||
    Object.keys(input).some((key) => !["settings", "flags", "blocks", "banners", "faqs"].includes(key))
  ) {
    throw new InputError("Configuração inválida.");
  }
  async function save(db: DbClient) {
    for (const [key, value] of Object.entries(input.settings ?? {})) {
      await db.query(
        "INSERT INTO site_settings(key,value) VALUES($1,$2) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        [key, validateSetting(key, value)]
      );
    }
    for (const [key, value] of Object.entries(input.flags ?? {})) {
      validateFlag(key, value);
      await db.query("UPDATE feature_flags SET enabled=$2 WHERE key=$1", [key, value]);
    }
    for (const rows of [input.blocks, input.banners, input.faqs]) {
      if (rows !== undefined && (!Array.isArray(rows) || rows.length > 100)) {
        throw new InputError("Limite de 100 itens por seção.");
      }
    }
    if (input.blocks) {
      await db.query("DELETE FROM content_blocks");
      for (const row of input.blocks) {
        validateRow(row);
        if (!/^[a-z][a-z0-9_-]{0,47}$/i.test(row.key)) throw new InputError("Chave de bloco inválida.");
        await db.query(
          "INSERT INTO content_blocks(key,title,body,enabled,position) VALUES($1,$2,$3,$4,$5)",
          [row.key, limitedText(row.title, 250, true), limitedText(row.body, 12000), row.enabled, row.position]
        );
      }
    }
    if (input.banners) {
      await db.query("DELETE FROM banners");
      for (const row of input.banners) {
        validateRow(row);
        const image = limitedText(row.image_url, 2048);
        const link = limitedText(row.link_url, 2048);
        if (!safePublicUrl(image) || !safePublicUrl(link)) throw new InputError("Endereço de banner inválido.");
        await db.query(
          "INSERT INTO banners(id,title,body,image_url,link_url,enabled,position) VALUES(COALESCE($1,gen_random_uuid()::text),$2,$3,$4,$5,$6,$7)",
          [row.id || null, limitedText(row.title, 250, true), limitedText(row.body, 2000), image, link, row.enabled, row.position]
        );
      }
    }
    if (input.faqs) {
      await db.query("DELETE FROM frequently_asked_questions");
      for (const row of input.faqs) {
        validateRow(row);
        await db.query(
          "INSERT INTO frequently_asked_questions(id,question,answer,enabled,position) VALUES(COALESCE($1,gen_random_uuid()::text),$2,$3,$4,$5)",
          [
            row.id || null,
            limitedText(row.question, 500, true),
            limitedText(row.answer, 5000, true),
            row.enabled,
            row.position,
          ]
        );
      }
    }
  }
  return client ? save(client) : transaction(save);
}
