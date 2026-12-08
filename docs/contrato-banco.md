# Contrato do catálogo

As chaves dos objetos são UUIDs em campos PostgreSQL `text`. Entidades de catálogo possuem os seguintes nomes físicos.

| Tabela | Colunas |
|---|---|
| products | id, name, slug, sku, summary, description, price_cents, promo_price_cents, availability, customizable, featured, demo, status, position, dimensions, weight_grams, print_minutes, production_time, care, additional_info, seo_title, seo_description, created_at, updated_at |
| categories | id, name, slug, description, image, color, parent_id, position, active, featured, demo, seo_title, seo_description |
| product_categories | product_id, category_id, position |
| product_images | id, product_id, url, alt, position, variant_id |
| product_variants | id, product_id, name, sku, price_cents, color, availability, dimensions, position |
| product_options | id, product_id, name |
| product_option_values | id, option_id, value |
| variant_option_values | variant_id, option_value_id |
| materials, tags | id, name |
| product_materials | product_id, material_id |
| product_tags | product_id, tag_id |
| product_assets | id, product_id, kind (model/video), url |
| product_slug_redirects | slug, product_id |

Todos os campos descritivos de texto são não nulos com padrão vazio, exceto FKs opcionais, valores monetários, peso e tempo. Nome e slug de categorias e produtos e SKU de produtos e variantes devem ser fornecidos. Datas de auditoria são geradas no banco. Status válidos são draft, published e archived. Disponibilidades válidas são ready, made_to_order, inquire, unavailable e discontinued. O banco registra redirecionamentos automaticamente quando há troca de slug. Um trigger verifica a titularidade global de slugs históricos e atuais.

O serviço público `@/modules/catalog` exporta listProducts, getProduct, listCategories, getCatalogFacets e resolveProductSlug. Os limites de página e filtros de publicação são aplicados no servidor. A camada de persistência `@/lib/db` fornece query e transaction. Cada transação recebe um objeto com o mesmo método query; a conexão pertence à transação até o commit ou rollback.
