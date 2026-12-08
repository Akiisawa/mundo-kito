-- Variações de cores demonstrativas adicionais (incluindo Arco-íris) e modelo 3D de teste.
-- Idempotente: só insere se o produto demonstrativo existir e o SKU ainda não estiver cadastrado.

-- Dragão articulado (Turquesa já existe como DEMO-001-01)
INSERT INTO product_variants(product_id,name,sku,color,position)
SELECT p.id,v.name,v.sku,v.color,v.pos
FROM products p
JOIN (VALUES
  ('Verde-limão','DEMO-001-02','Verde-limão',1),
  ('Dourado','DEMO-001-03','Dourado',2),
  ('Roxo','DEMO-001-04','Roxo',3),
  ('Preto','DEMO-001-05','Preto',4),
  ('Arco-íris','DEMO-001-06','Arco-íris',5)
) AS v(name,sku,color,pos) ON true
WHERE p.slug='dragao-articulado' AND p.demo
ON CONFLICT(sku) DO NOTHING;

-- Chaveiro Kito (Verde já existe como DEMO-002-01)
INSERT INTO product_variants(product_id,name,sku,color,position)
SELECT p.id,v.name,v.sku,v.color,v.pos
FROM products p
JOIN (VALUES
  ('Turquesa','DEMO-002-02','Turquesa',1),
  ('Amarelo','DEMO-002-03','Amarelo',2),
  ('Rosa','DEMO-002-04','Rosa',3),
  ('Azul marinho','DEMO-002-05','Azul marinho',4),
  ('Arco-íris','DEMO-002-06','Arco-íris',5)
) AS v(name,sku,color,pos) ON true
WHERE p.slug='chaveiro-kito' AND p.demo
ON CONFLICT(sku) DO NOTHING;

-- Astronauta colecionável (Branco já existe como DEMO-003-01)
INSERT INTO product_variants(product_id,name,sku,color,position)
SELECT p.id,v.name,v.sku,v.color,v.pos
FROM products p
JOIN (VALUES
  ('Prata','DEMO-003-02','Prata',1),
  ('Azul','DEMO-003-03','Azul',2),
  ('Preto','DEMO-003-04','Preto',3),
  ('Arco-íris','DEMO-003-05','Arco-íris',4)
) AS v(name,sku,color,pos) ON true
WHERE p.slug='astronauta-colecionavel' AND p.demo
ON CONFLICT(sku) DO NOTHING;

-- Vaso espiral (Terracota já existe como DEMO-004-01)
INSERT INTO product_variants(product_id,name,sku,color,position)
SELECT p.id,v.name,v.sku,v.color,v.pos
FROM products p
JOIN (VALUES
  ('Branco','DEMO-004-02','Branco',1),
  ('Verde menta','DEMO-004-03','Verde menta',2),
  ('Amarelo','DEMO-004-04','Amarelo',3),
  ('Preto','DEMO-004-05','Preto',4)
) AS v(name,sku,color,pos) ON true
WHERE p.slug='vaso-espiral' AND p.demo
ON CONFLICT(sku) DO NOTHING;

-- Dinossauro articulado (Verde já existe como DEMO-005-01)
INSERT INTO product_variants(product_id,name,sku,color,position)
SELECT p.id,v.name,v.sku,v.color,v.pos
FROM products p
JOIN (VALUES
  ('Turquesa','DEMO-005-02','Turquesa',1),
  ('Laranja','DEMO-005-03','Laranja',2),
  ('Arco-íris','DEMO-005-04','Arco-íris',3)
) AS v(name,sku,color,pos) ON true
WHERE p.slug='dinossauro-articulado' AND p.demo
ON CONFLICT(sku) DO NOTHING;

-- Caixa coração (Rosa já existe como DEMO-006-01)
INSERT INTO product_variants(product_id,name,sku,color,position)
SELECT p.id,v.name,v.sku,v.color,v.pos
FROM products p
JOIN (VALUES
  ('Vermelho','DEMO-006-02','Vermelho',1),
  ('Lilás','DEMO-006-03','Lilás',2),
  ('Branco','DEMO-006-04','Branco',3)
) AS v(name,sku,color,pos) ON true
WHERE p.slug='caixa-coracao' AND p.demo
ON CONFLICT(sku) DO NOTHING;

-- Suporte de celular (Turquesa já existe como DEMO-007-01)
INSERT INTO product_variants(product_id,name,sku,color,position)
SELECT p.id,v.name,v.sku,v.color,v.pos
FROM products p
JOIN (VALUES
  ('Azul marinho','DEMO-007-02','Azul marinho',1),
  ('Preto','DEMO-007-03','Preto',2),
  ('Branco','DEMO-007-04','Branco',3)
) AS v(name,sku,color,pos) ON true
WHERE p.slug='suporte-de-celular' AND p.demo
ON CONFLICT(sku) DO NOTHING;

-- Letra K personalizada (Amarelo já existe como DEMO-008-01)
INSERT INTO product_variants(product_id,name,sku,color,position)
SELECT p.id,v.name,v.sku,v.color,v.pos
FROM products p
JOIN (VALUES
  ('Verde-limão','DEMO-008-02','Verde-limão',1),
  ('Turquesa','DEMO-008-03','Turquesa',2),
  ('Rosa','DEMO-008-04','Rosa',3),
  ('Roxo','DEMO-008-05','Roxo',4),
  ('Arco-íris','DEMO-008-06','Arco-íris',5)
) AS v(name,sku,color,pos) ON true
WHERE p.slug='letra-k-personalizada' AND p.demo
ON CONFLICT(sku) DO NOTHING;

-- Porta-cartões (Azul já existe como DEMO-009-01)
INSERT INTO product_variants(product_id,name,sku,color,position)
SELECT p.id,v.name,v.sku,v.color,v.pos
FROM products p
JOIN (VALUES
  ('Preto','DEMO-009-02','Preto',1),
  ('Branco','DEMO-009-03','Branco',2),
  ('Grafite','DEMO-009-04','Grafite',3)
) AS v(name,sku,color,pos) ON true
WHERE p.slug='porta-cartoes' AND p.demo
ON CONFLICT(sku) DO NOTHING;

-- Sincroniza opções de Cor para todas as variações demonstrativas
INSERT INTO product_options(product_id,name)
SELECT id,'Cor' FROM products WHERE demo
ON CONFLICT(product_id,name) DO NOTHING;

INSERT INTO product_option_values(option_id,value)
SELECT DISTINCT o.id,v.color
FROM product_options o
JOIN product_variants v ON v.product_id=o.product_id
WHERE o.name='Cor' AND v.color<>''
ON CONFLICT(option_id,value) DO NOTHING;

INSERT INTO variant_option_values(variant_id,option_value_id)
SELECT v.id,ov.id
FROM product_variants v
JOIN product_options o ON o.product_id=v.product_id AND o.name='Cor'
JOIN product_option_values ov ON ov.option_id=o.id AND ov.value=v.color
ON CONFLICT(variant_id,option_value_id) DO NOTHING;

-- Modelo 3D demonstrativo interativo (GLB local) para teste no visualizador 3D
INSERT INTO product_assets(product_id,kind,url)
SELECT id,'model','/assets/cubo-kito.glb'
FROM products
WHERE slug IN ('dragao-articulado','chaveiro-kito','letra-k-personalizada') AND demo
ON CONFLICT(product_id,kind,url) DO NOTHING;

-- Fotos individuais por variação de cor do Dragão articulado (troca automática ao selecionar a bolinha)
INSERT INTO product_images(product_id,variant_id,url,alt,position)
SELECT p.id,v.id,m.url,m.alt,m.pos
FROM products p
JOIN product_variants v ON v.product_id=p.id
JOIN (VALUES
  ('DEMO-001-01','/assets/dragao.webp','Dragão articulado — cor Turquesa',0),
  ('DEMO-001-02','/assets/dragao-lima.webp','Dragão articulado — cor Verde-limão',1),
  ('DEMO-001-03','/assets/dragao-dourado.webp','Dragão articulado — cor Dourado',2),
  ('DEMO-001-04','/assets/dragao-roxo.webp','Dragão articulado — cor Roxo',3),
  ('DEMO-001-05','/assets/dragao-preto.webp','Dragão articulado — cor Preto',4),
  ('DEMO-001-06','/assets/dragao-arcoiris.webp','Dragão articulado — cor Arco-íris',5)
) AS m(sku,url,alt,pos) ON m.sku=v.sku
WHERE p.slug='dragao-articulado' AND p.demo
  AND NOT EXISTS (SELECT 1 FROM product_images i WHERE i.product_id=p.id AND i.variant_id=v.id);

