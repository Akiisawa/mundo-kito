import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { closeDatabase, migrateDatabase, query, seedDatabase, transaction } from "../src/lib/db";
import { getCatalogFacets, getProduct, listCategories, listProducts, resolveProductSlug } from "../src/modules/catalog";
import { resolveColorSwatch } from "../src/lib/colors";

before(async () => {
  // Every integration suite has its own PostgreSQL instance. Never use an operator's database.
  delete process.env.DATABASE_URL;
  process.env.KITO_DATA_DIR = "memory://";
  process.env.KITO_DEMO_SEED = "false";
  await migrateDatabase();
  await seedDatabase();
});
after(closeDatabase);

test("o seed pode ser repetido e as peças de exemplo estão identificadas", async () => {
  await seedDatabase();
  const products = await listProducts();
  assert.equal(products.total, 9);
  assert.equal(products.items.every(product => product.demo), true);
  assert.equal((await listCategories()).length, 8);
});
test("pesquisa por acentos, descrição e palavras-chave; filtros combinados e paginação", async () => {
  assert.equal((await listProducts({ q:"dragao" })).items[0].slug, "dragao-articulado");
  assert.equal((await listProducts({ q:"helicoidal" })).items[0].slug, "vaso-espiral");
  assert.equal((await listProducts({ q:"espaco" })).items[0].slug, "astronauta-colecionavel");
  const matching=await listProducts({category:"articulados",color:"Verde",material:"PLA",availability:"inquire",customizable:"1"});
  assert.deepEqual(matching.items.map(p=>p.slug), ["dinossauro-articulado"]);
  const pages = await listProducts({pageSize:"2",page:"9999"});
  assert.equal(pages.page, 5);
  assert.equal(pages.items.length,1);
  assert.deepEqual((await getCatalogFacets()).materials,["PLA"]);
});
test("edição de slug cria redirecionamento e impede reutilização por outra peça", async () => {
  await query("UPDATE products SET slug='vaso-espiral-editado' WHERE slug='vaso-espiral'");
  assert.equal(await resolveProductSlug("vaso-espiral"),"vaso-espiral-editado");
  await assert.rejects(query("UPDATE products SET slug='vaso-espiral' WHERE slug='porta-cartoes'"));
  await query("UPDATE products SET slug='vaso-espiral' WHERE slug='vaso-espiral-editado'");
});
test("mídia pertence ao produto da variação e SKUs são exclusivos no catálogo", async () => {
  const dragao = await getProduct("dragao-articulado");
  const vaso = await getProduct("vaso-espiral");
  assert.ok(dragao && vaso);
  assert.ok(dragao.images[0].url.endsWith("dragao.webp"));
  assert.ok(dragao.variants[0].id);
  await assert.rejects(query("INSERT INTO product_images(product_id,variant_id,url) VALUES ($1,$2,$3)",[vaso.id,dragao.variants[0].id,"/assets/dragao.webp"]));
  await assert.rejects(query("UPDATE products SET sku=$1 WHERE id=$2",[dragao.variants[0].sku,vaso.id]));
});
test("preços e status de publicação são protegidos no servidor",async () => {
  await query("UPDATE products SET price_cents=3200,promo_price_cents=2800 WHERE slug='dragao-articulado'");
  assert.equal((await listProducts({minPrice:"25",maxPrice:"30"})).items[0].slug, "dragao-articulado");
  await query("UPDATE feature_flags SET enabled=false WHERE key='showProductPrices'");
  assert.equal((await getProduct("dragao-articulado"))?.priceCents,null);
  assert.equal((await listProducts({minPrice:"9000"})).total,9);
  await query("UPDATE feature_flags SET enabled=true WHERE key='showProductPrices'");
  await query("UPDATE products SET status='draft' WHERE slug='dragao-articulado'");
  assert.equal(await getProduct("dragao-articulado"),null);
  assert.equal(await resolveProductSlug("dragao-articulado"),null);
  await query("UPDATE products SET status='published',price_cents=null,promo_price_cents=null WHERE slug='dragao-articulado'");
  await query("UPDATE feature_flags SET enabled=false WHERE key='catalogEnabled'");
  assert.equal((await listProducts()).total,0);
  assert.equal((await listCategories()).length,0);
  assert.equal(await getProduct("dragao-articulado"),null);
  await query("UPDATE feature_flags SET enabled=true WHERE key='catalogEnabled'");
});
test("uma falha reverte todas as operações críticas",async () => {
  await assert.rejects(transaction(async tx => {
    await tx.query("UPDATE products SET featured=false WHERE slug='dragao-articulado'");
    await tx.query("INSERT INTO materials(name) VALUES('PLA')");
  }));
  assert.equal((await getProduct("dragao-articulado"))?.featured,true);
});

test("cores aceitam HEX, RGB, HSL, nomes e arco-íris e peças demonstrativas possuem variações + modelo 3D", async () => {
  assert.equal(resolveColorSwatch("#A4D52A").hex, "#A4D52A");
  assert.equal(resolveColorSwatch("rgb(22, 180, 186)").hex, "#16B4BA");
  assert.equal(resolveColorSwatch("255, 195, 41").hex, "#FFC329");
  assert.equal(resolveColorSwatch("hsl(182, 79%, 41%)").isColor, true);
  assert.equal(resolveColorSwatch("Verde Neon (#39FF14)").hex, "#39FF14");
  assert.equal(resolveColorSwatch("Arco-íris").isRainbow, true);

  const dragao = await getProduct("dragao-articulado");
  assert.ok(dragao);
  assert.ok(dragao.variants.length >= 6);
  const rainbow = dragao.variants.find((v) => v.color === "Arco-íris");
  assert.ok(rainbow);
  assert.equal(rainbow.image, "/assets/dragao-arcoiris.webp");
  assert.equal(dragao.modelUrl, "/assets/cubo-kito.glb");
});
