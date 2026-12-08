import { test, expect } from "@playwright/test";

test.describe("Experiência mobile", () => {
  test("exibe barra inferior de navegação sem carrinho e sem overflow horizontal", async ({ page }) => {
    await page.goto("/");
    const bottomNav = page.getByRole("navigation", { name: "Navegação rápida" });
    await expect(bottomNav).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Início" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Catálogo" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: /Sob medida/i })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Contato" })).toBeVisible();
    await expect(bottomNav.getByText(/carrinho/i)).toHaveCount(0);

    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(hasOverflow).toBe(false);

    // Catálogo mobile abre filtros em modal
    await page.goto("/catalogo");
    await page.getByRole("button", { name: /Filtros/i }).click();
    await expect(page.getByRole("dialog", { name: /Filtros do catálogo/i })).toBeVisible();
    await page.getByRole("button", { name: /Fechar filtros/i }).click();
  });
});
