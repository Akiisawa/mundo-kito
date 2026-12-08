-- Conteúdo de demonstração. A operação comercial deve cadastrar os próprios dados.
INSERT INTO categories(name,slug,description,color,image,position,featured,demo) VALUES
('Chaveiros','chaveiros','Identidade em miniatura para levar com você.','#F7CD48','/assets/chaveiros.webp',0,true,true),
('Articulados','articulados','Criaturas com segmentos móveis impressos em conjunto.','#ADDB6B','/assets/articulados.webp',1,true,true),
('Colecionáveis','colecionaveis','Personagens e miniaturas para compor uma coleção.','#A2D7E9','/assets/colecionaveis.webp',2,true,true),
('Decoração','decoracao','Formas e texturas para os espaços da casa.','#F2B69E','/assets/decoracao.webp',3,true,true),
('Presentes','presentes','Pequenos objetos pensados para presentear.','#E8ABB9','/assets/presentes.webp',4,true,true),
('Acessórios','acessorios','Objetos de apoio para a rotina.','#A3D7CD','/assets/acessorios.webp',5,true,true),
('Personalizados','personalizados','Letras, nomes e projetos que partem de uma ideia.','#D0BBE4','/assets/personalizados.webp',6,true,true),
('Produtos corporativos','corporativos','Peças de apresentação e identificação para empresas.','#F4D589','/assets/corporativos.webp',7,true,true);

INSERT INTO materials(name) VALUES ('PLA') ON CONFLICT(name) DO NOTHING;

INSERT INTO products(name,slug,sku,summary,description,status,demo,featured,customizable,position)
VALUES ('Dragão articulado','dragao-articulado','DEMO-001','Um dragão com escamas em relevo e corpo segmentado.','As articulações acompanham a curva do corpo. As camadas da impressão destacam as escamas e dão textura à peça.','published',true,true,true,0);
INSERT INTO product_categories(product_id,category_id)
SELECT p.id,c.id FROM products p,categories c WHERE p.slug='dragao-articulado' AND c.slug='articulados';
INSERT INTO product_images(product_id,url,alt)
SELECT id,'/assets/dragao.webp','Ilustração demonstrativa — Dragão articulado' FROM products WHERE slug='dragao-articulado';
INSERT INTO product_materials(product_id,material_id)
SELECT p.id,m.id FROM products p,materials m WHERE p.slug='dragao-articulado' AND m.name='PLA';
INSERT INTO tags(name) VALUES ('criatura fantástica') ON CONFLICT(name) DO NOTHING;
INSERT INTO product_tags(product_id,tag_id)
SELECT p.id,t.id FROM products p,tags t WHERE p.slug='dragao-articulado' AND t.name='criatura fantástica';
INSERT INTO product_variants(product_id,name,sku,color)
SELECT id,'Turquesa','DEMO-001-01','Turquesa' FROM products WHERE slug='dragao-articulado';

INSERT INTO products(name,slug,sku,summary,description,status,demo,featured,customizable,position)
VALUES ('Chaveiro Kito','chaveiro-kito','DEMO-002','Um nome em relevo para acompanhar as chaves.','A composição em camadas permite combinar letras e cores no corpo do chaveiro.','published',true,true,true,1);
INSERT INTO product_categories(product_id,category_id)
SELECT p.id,c.id FROM products p,categories c WHERE p.slug='chaveiro-kito' AND c.slug='chaveiros';
INSERT INTO product_images(product_id,url,alt)
SELECT id,'/assets/chaveiros.webp','Ilustração demonstrativa — Chaveiro Kito' FROM products WHERE slug='chaveiro-kito';
INSERT INTO product_materials(product_id,material_id)
SELECT p.id,m.id FROM products p,materials m WHERE p.slug='chaveiro-kito' AND m.name='PLA';
INSERT INTO tags(name) VALUES ('nome') ON CONFLICT(name) DO NOTHING;
INSERT INTO product_tags(product_id,tag_id)
SELECT p.id,t.id FROM products p,tags t WHERE p.slug='chaveiro-kito' AND t.name='nome';
INSERT INTO product_variants(product_id,name,sku,color)
SELECT id,'Verde','DEMO-002-01','Verde' FROM products WHERE slug='chaveiro-kito';

INSERT INTO products(name,slug,sku,summary,description,status,demo,featured,customizable,position)
VALUES ('Astronauta colecionável','astronauta-colecionavel','DEMO-003','Uma pequena figura espacial para a coleção.','A miniatura explora o contraste entre as superfícies do capacete e os detalhes do traje.','published',true,true,true,2);
INSERT INTO product_categories(product_id,category_id)
SELECT p.id,c.id FROM products p,categories c WHERE p.slug='astronauta-colecionavel' AND c.slug='colecionaveis';
INSERT INTO product_images(product_id,url,alt)
SELECT id,'/assets/colecionaveis.webp','Ilustração demonstrativa — Astronauta colecionável' FROM products WHERE slug='astronauta-colecionavel';
INSERT INTO product_materials(product_id,material_id)
SELECT p.id,m.id FROM products p,materials m WHERE p.slug='astronauta-colecionavel' AND m.name='PLA';
INSERT INTO tags(name) VALUES ('espaço') ON CONFLICT(name) DO NOTHING;
INSERT INTO product_tags(product_id,tag_id)
SELECT p.id,t.id FROM products p,tags t WHERE p.slug='astronauta-colecionavel' AND t.name='espaço';
INSERT INTO product_variants(product_id,name,sku,color)
SELECT id,'Branco','DEMO-003-01','Branco' FROM products WHERE slug='astronauta-colecionavel';

INSERT INTO products(name,slug,sku,summary,description,status,demo,featured,customizable,position)
VALUES ('Vaso espiral','vaso-espiral','DEMO-004','Linhas que giram em torno de uma forma escultural.','A textura helicoidal deixa as camadas de filamento visíveis conforme muda a luz.','published',true,true,true,3);
INSERT INTO product_categories(product_id,category_id)
SELECT p.id,c.id FROM products p,categories c WHERE p.slug='vaso-espiral' AND c.slug='decoracao';
INSERT INTO product_images(product_id,url,alt)
SELECT id,'/assets/decoracao.webp','Ilustração demonstrativa — Vaso espiral' FROM products WHERE slug='vaso-espiral';
INSERT INTO product_materials(product_id,material_id)
SELECT p.id,m.id FROM products p,materials m WHERE p.slug='vaso-espiral' AND m.name='PLA';
INSERT INTO tags(name) VALUES ('decoração') ON CONFLICT(name) DO NOTHING;
INSERT INTO product_tags(product_id,tag_id)
SELECT p.id,t.id FROM products p,tags t WHERE p.slug='vaso-espiral' AND t.name='decoração';
INSERT INTO product_variants(product_id,name,sku,color)
SELECT id,'Terracota','DEMO-004-01','Terracota' FROM products WHERE slug='vaso-espiral';

INSERT INTO products(name,slug,sku,summary,description,status,demo,featured,customizable,position)
VALUES ('Dinossauro articulado','dinossauro-articulado','DEMO-005','Uma miniatura verde com corpo articulado.','Os segmentos móveis dão flexibilidade a esta interpretação de um dinossauro.','published',true,false,true,4);
INSERT INTO product_categories(product_id,category_id)
SELECT p.id,c.id FROM products p,categories c WHERE p.slug='dinossauro-articulado' AND c.slug='articulados';
INSERT INTO product_images(product_id,url,alt)
SELECT id,'/assets/articulados.webp','Ilustração demonstrativa — Dinossauro articulado' FROM products WHERE slug='dinossauro-articulado';
INSERT INTO product_materials(product_id,material_id)
SELECT p.id,m.id FROM products p,materials m WHERE p.slug='dinossauro-articulado' AND m.name='PLA';
INSERT INTO tags(name) VALUES ('miniatura') ON CONFLICT(name) DO NOTHING;
INSERT INTO product_tags(product_id,tag_id)
SELECT p.id,t.id FROM products p,tags t WHERE p.slug='dinossauro-articulado' AND t.name='miniatura';
INSERT INTO product_variants(product_id,name,sku,color)
SELECT id,'Verde','DEMO-005-01','Verde' FROM products WHERE slug='dinossauro-articulado';

INSERT INTO products(name,slug,sku,summary,description,status,demo,featured,customizable,position)
VALUES ('Caixa coração','caixa-coracao','DEMO-006','Uma caixa em forma de coração.','O contorno arredondado forma um pequeno recipiente para compor um presente.','published',true,false,true,5);
INSERT INTO product_categories(product_id,category_id)
SELECT p.id,c.id FROM products p,categories c WHERE p.slug='caixa-coracao' AND c.slug='presentes';
INSERT INTO product_images(product_id,url,alt)
SELECT id,'/assets/presentes.webp','Ilustração demonstrativa — Caixa coração' FROM products WHERE slug='caixa-coracao';
INSERT INTO product_materials(product_id,material_id)
SELECT p.id,m.id FROM products p,materials m WHERE p.slug='caixa-coracao' AND m.name='PLA';
INSERT INTO tags(name) VALUES ('presente') ON CONFLICT(name) DO NOTHING;
INSERT INTO product_tags(product_id,tag_id)
SELECT p.id,t.id FROM products p,tags t WHERE p.slug='caixa-coracao' AND t.name='presente';
INSERT INTO product_variants(product_id,name,sku,color)
SELECT id,'Rosa','DEMO-006-01','Rosa' FROM products WHERE slug='caixa-coracao';

INSERT INTO products(name,slug,sku,summary,description,status,demo,featured,customizable,position)
VALUES ('Suporte de celular','suporte-de-celular','DEMO-007','Uma base para apoiar o telefone na mesa.','A inclinação da base permite manter a tela visível durante o uso na mesa.','published',true,false,true,6);
INSERT INTO product_categories(product_id,category_id)
SELECT p.id,c.id FROM products p,categories c WHERE p.slug='suporte-de-celular' AND c.slug='acessorios';
INSERT INTO product_images(product_id,url,alt)
SELECT id,'/assets/acessorios.webp','Ilustração demonstrativa — Suporte de celular' FROM products WHERE slug='suporte-de-celular';
INSERT INTO product_materials(product_id,material_id)
SELECT p.id,m.id FROM products p,materials m WHERE p.slug='suporte-de-celular' AND m.name='PLA';
INSERT INTO tags(name) VALUES ('organização') ON CONFLICT(name) DO NOTHING;
INSERT INTO product_tags(product_id,tag_id)
SELECT p.id,t.id FROM products p,tags t WHERE p.slug='suporte-de-celular' AND t.name='organização';
INSERT INTO product_variants(product_id,name,sku,color)
SELECT id,'Turquesa','DEMO-007-01','Turquesa' FROM products WHERE slug='suporte-de-celular';

INSERT INTO products(name,slug,sku,summary,description,status,demo,featured,customizable,position)
VALUES ('Letra K personalizada','letra-k-personalizada','DEMO-008','Uma inicial transformada em objeto tridimensional.','A espessura da letra destaca o contraste entre a face e as camadas laterais.','published',true,false,true,7);
INSERT INTO product_categories(product_id,category_id)
SELECT p.id,c.id FROM products p,categories c WHERE p.slug='letra-k-personalizada' AND c.slug='personalizados';
INSERT INTO product_images(product_id,url,alt)
SELECT id,'/assets/personalizados.webp','Ilustração demonstrativa — Letra K personalizada' FROM products WHERE slug='letra-k-personalizada';
INSERT INTO product_materials(product_id,material_id)
SELECT p.id,m.id FROM products p,materials m WHERE p.slug='letra-k-personalizada' AND m.name='PLA';
INSERT INTO tags(name) VALUES ('inicial') ON CONFLICT(name) DO NOTHING;
INSERT INTO product_tags(product_id,tag_id)
SELECT p.id,t.id FROM products p,tags t WHERE p.slug='letra-k-personalizada' AND t.name='inicial';
INSERT INTO product_variants(product_id,name,sku,color)
SELECT id,'Amarelo','DEMO-008-01','Amarelo' FROM products WHERE slug='letra-k-personalizada';

INSERT INTO products(name,slug,sku,summary,description,status,demo,featured,customizable,position)
VALUES ('Porta-cartões','porta-cartoes','DEMO-009','Um suporte para organizar cartões de apresentação.','A abertura frontal deixa os cartões à vista sobre mesas e balcões.','published',true,false,true,8);
INSERT INTO product_categories(product_id,category_id)
SELECT p.id,c.id FROM products p,categories c WHERE p.slug='porta-cartoes' AND c.slug='corporativos';
INSERT INTO product_images(product_id,url,alt)
SELECT id,'/assets/corporativos.webp','Ilustração demonstrativa — Porta-cartões' FROM products WHERE slug='porta-cartoes';
INSERT INTO product_materials(product_id,material_id)
SELECT p.id,m.id FROM products p,materials m WHERE p.slug='porta-cartoes' AND m.name='PLA';
INSERT INTO tags(name) VALUES ('empresa') ON CONFLICT(name) DO NOTHING;
INSERT INTO product_tags(product_id,tag_id)
SELECT p.id,t.id FROM products p,tags t WHERE p.slug='porta-cartoes' AND t.name='empresa';
INSERT INTO product_variants(product_id,name,sku,color)
SELECT id,'Azul','DEMO-009-01','Azul' FROM products WHERE slug='porta-cartoes';
INSERT INTO product_options(product_id,name) SELECT id,'Cor' FROM products WHERE demo;
INSERT INTO product_option_values(option_id,value)
SELECT DISTINCT o.id,v.color FROM product_options o JOIN product_variants v ON v.product_id=o.product_id WHERE o.name='Cor' AND v.color<>'';
INSERT INTO variant_option_values(variant_id,option_value_id)
SELECT v.id,ov.id FROM product_variants v JOIN product_options o ON o.product_id=v.product_id AND o.name='Cor'
JOIN product_option_values ov ON ov.option_id=o.id AND ov.value=v.color;
