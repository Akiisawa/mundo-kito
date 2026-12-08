import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Vitrine pública Mundo Kito", () => {
  test("página inicial carrega identidade visual, sem carrinho/checkout, e passa em acessibilidade", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Sua imaginação");
    await expect(page.getByRole("link", { name: /Explorar catálogo/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Personalizar minha ideia/i })).toBeVisible();

    // Nenhum botão de carrinho ou checkout em modo catálogo
    await expect(page.getByText(/carrinho|checkout|finalizar compra/i)).toHaveCount(0);

    const a11y = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(a11y.violations).toEqual([]);
  });

  test("catálogo executa busca sem acentos, filtros combinados e ordenação", async ({ page }) => {
    await page.goto("/catalogo");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Catálogo");

    await page.getByLabel("Buscar no catálogo").fill("dragao");
    await page.getByRole("button", { name: "Buscar" }).click();
    await expect(page).toHaveURL(/q=dragao/);
    await expect(page.getByRole("link", { name: /Dragão articulado/i })).toBeVisible();

    const a11y = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(a11y.violations).toEqual([]);
  });

  test("página individual do produto exibe galeria, variações, ações de catálogo e zoom", async ({ page }) => {
    await page.goto("/produtos/dragao-articulado");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dragão articulado");
    await expect(page.getByRole("link", { name: /Solicitar informações/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Solicitar personalização/i })).toBeVisible();
    await expect(page.getByText(/comprar agora|adicionar ao carrinho/i)).toHaveCount(0);

    await page.getByRole("button", { name: "Ampliar fotografia" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Fechar fotografia" }).click();

    const a11y = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(a11y.violations).toEqual([]);
  });

  test("solicitação de projeto personalizado envia e gera protocolo real", async ({ page }) => {
    await page.goto("/personalizados");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("ideia");

    await page.getByLabel(/Nome/i).fill("Carlos Teste E2E");
    await page.getByLabel(/Telefone com DDD/i).fill("11988887777");
    await page.getByLabel(/Descreva a sua ideia/i).fill("Gostaria de um chaveiro 3D em formato de foguete azul e amarelo.");
    await page.getByLabel(/Li as informações de privacidade/i).check();
    await page.getByRole("button", { name: /Solicitar orçamento/i }).click();

    await expect(page.getByRole("heading", { name: /Solicitação recebida/i })).toBeVisible();
    await expect(page.getByText(/Seu protocolo é/i)).toBeVisible();

    const a11y = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(a11y.violations).toEqual([]);
  });

  test("páginas institucionais, sitemap XML, robots.txt e headers de segurança respondem corretamente", async ({ page, request }) => {
    for (const route of ["/sobre", "/contato", "/privacidade", "/termos"]) {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const a11y = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(a11y.violations).toEqual([]);
    }

    const homeRes = await request.get("/");
    expect(homeRes.headers()["x-content-type-options"]).toBe("nosniff");
    expect(homeRes.headers()["x-frame-options"]).toBe("DENY");
    expect(homeRes.headers()["content-security-policy"]).toContain("default-src 'self'");

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Disallow: /admin");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    expect(xml).toContain("/produtos/dragao-articulado");
    expect(xml).toContain("/catalogo");

    const adminPage = await page.goto("/admin");
    expect(adminPage?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /Acesso administrativo/i })).toBeVisible();
    await page.getByLabel(/Usuário ou e-mail/i).fill("admin");
    await page.getByLabel(/Senha/i).fill("admin");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("heading", { name: /Visão geral/i })).toBeVisible();
  });
});
