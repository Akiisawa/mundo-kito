CREATE TABLE kito_seeds(key text PRIMARY KEY);

CREATE TABLE categories (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  parent_id text REFERENCES categories(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT '#A4D52A' CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
  position integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  featured boolean NOT NULL DEFAULT false,
  demo boolean NOT NULL DEFAULT false,
  seo_title text NOT NULL DEFAULT '',
  seo_description text NOT NULL DEFAULT '',
  CHECK(parent_id IS NULL OR parent_id <> id)
);
CREATE INDEX categories_listing ON categories(active, position, name);
CREATE INDEX categories_parent ON categories(parent_id);

CREATE FUNCTION prevent_category_cycle() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    WITH RECURSIVE ancestors(id, parent_id) AS (
      SELECT id, parent_id FROM categories WHERE id = NEW.parent_id
      UNION SELECT c.id, c.parent_id FROM categories c JOIN ancestors a ON c.id = a.parent_id
    ) SELECT 1 FROM ancestors WHERE id = NEW.id
  ) THEN RAISE EXCEPTION 'Uma categoria não pode descender de si mesma' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER category_hierarchy BEFORE INSERT OR UPDATE OF parent_id ON categories
FOR EACH ROW EXECUTE FUNCTION prevent_category_cycle();

CREATE FUNCTION catalog_fold(input text) RETURNS text LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT translate(lower(input), 'áàâãäåéèêëíìîïóòôõöúùûüçñýÿ', 'aaaaaaeeeeiiiiooooouuuucnyy')
$$;

CREATE TABLE products (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sku text NOT NULL UNIQUE CHECK (btrim(sku) <> ''),
  summary text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  price_cents integer CHECK(price_cents >= 0),
  promo_price_cents integer CHECK(promo_price_cents IS NULL OR (promo_price_cents >= 0 AND price_cents IS NOT NULL AND promo_price_cents <= price_cents)),
  availability text NOT NULL DEFAULT 'inquire' CHECK(availability IN ('ready','made_to_order','inquire','unavailable','discontinued')),
  customizable boolean NOT NULL DEFAULT false,
  featured boolean NOT NULL DEFAULT false,
  demo boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
  position integer NOT NULL DEFAULT 0,
  dimensions text NOT NULL DEFAULT '',
  weight_grams integer CHECK(weight_grams >= 0),
  print_minutes integer CHECK(print_minutes >= 0),
  production_time text NOT NULL DEFAULT '',
  care text NOT NULL DEFAULT '',
  additional_info text NOT NULL DEFAULT '',
  seo_title text NOT NULL DEFAULT '',
  seo_description text NOT NULL DEFAULT '',
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX product_listing ON products(status, featured DESC, position, name);
CREATE INDEX product_price ON products((coalesce(promo_price_cents,price_cents))) WHERE status='published';
CREATE INDEX product_text ON products USING gin(to_tsvector('simple',catalog_fold(name || ' ' || summary || ' ' || description)));
CREATE FUNCTION touch_product() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER update_product_time BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION touch_product();

CREATE TABLE product_slug_redirects (
  slug text PRIMARY KEY,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE
);
CREATE INDEX redirects_by_product ON product_slug_redirects(product_id);
CREATE FUNCTION reserve_product_slug() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Both current and historical slugs remain owned by exactly one product.
  INSERT INTO product_slug_redirects(slug,product_id) VALUES (NEW.slug,NEW.id)
    ON CONFLICT(slug) DO UPDATE SET product_id=excluded.product_id
      WHERE product_slug_redirects.product_id=excluded.product_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Slug já utilizado' USING ERRCODE='23505'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER product_slug_history AFTER INSERT OR UPDATE OF slug ON products
FOR EACH ROW EXECUTE FUNCTION reserve_product_slug();

CREATE TABLE product_categories (
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  category_id text NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY(product_id, category_id)
);
CREATE INDEX category_products ON product_categories(category_id, product_id);
CREATE TABLE product_variants (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (btrim(name) <> ''),
  sku text NOT NULL UNIQUE CHECK (btrim(sku) <> ''),
  price_cents integer CHECK(price_cents >= 0),
  color text NOT NULL DEFAULT '',
  availability text NOT NULL DEFAULT 'inquire' CHECK(availability IN ('ready','made_to_order','inquire','unavailable','discontinued')),
  dimensions text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  UNIQUE(product_id,id)
);
CREATE INDEX variant_color ON product_variants(color,product_id);
CREATE TABLE catalog_skus (
  sku text PRIMARY KEY,
  product_id text UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  variant_id text UNIQUE REFERENCES product_variants(id) ON DELETE CASCADE,
  CHECK (num_nonnulls(product_id,variant_id)=1)
);
CREATE FUNCTION reserve_catalog_sku() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME='products' THEN
    INSERT INTO catalog_skus(sku,product_id) VALUES(upper(btrim(NEW.sku)),NEW.id)
      ON CONFLICT(product_id) DO UPDATE SET sku=excluded.sku;
  ELSE
    INSERT INTO catalog_skus(sku,variant_id) VALUES(upper(btrim(NEW.sku)),NEW.id)
      ON CONFLICT(variant_id) DO UPDATE SET sku=excluded.sku;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER reserve_product_sku AFTER INSERT OR UPDATE OF sku ON products FOR EACH ROW EXECUTE FUNCTION reserve_catalog_sku();
CREATE TRIGGER reserve_variant_sku AFTER INSERT OR UPDATE OF sku ON product_variants FOR EACH ROW EXECUTE FUNCTION reserve_catalog_sku();
CREATE TABLE product_images (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id text,
  url text NOT NULL,
  alt text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  FOREIGN KEY(product_id,variant_id) REFERENCES product_variants(product_id,id) ON DELETE CASCADE
);
CREATE INDEX product_gallery ON product_images(product_id,position,id);
CREATE TABLE product_options (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name text NOT NULL,
  UNIQUE(product_id,name)
);
CREATE TABLE product_option_values (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  option_id text NOT NULL REFERENCES product_options(id) ON DELETE CASCADE,
  value text NOT NULL, UNIQUE(option_id,value)
);
CREATE TABLE variant_option_values (
  variant_id text NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  option_value_id text NOT NULL REFERENCES product_option_values(id) ON DELETE CASCADE,
  PRIMARY KEY(variant_id,option_value_id)
);
CREATE FUNCTION check_variant_option() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE option_key text; option_product text; variant_product text;
BEGIN
  SELECT o.id,o.product_id INTO option_key,option_product FROM product_options o
    JOIN product_option_values ov ON ov.option_id=o.id WHERE ov.id=NEW.option_value_id;
  SELECT product_id INTO variant_product FROM product_variants WHERE id=NEW.variant_id FOR UPDATE;
  IF option_product IS DISTINCT FROM variant_product OR EXISTS (
    SELECT 1 FROM variant_option_values used JOIN product_option_values ov ON used.option_value_id=ov.id
    WHERE used.variant_id=NEW.variant_id AND ov.option_id=option_key AND ov.id<>NEW.option_value_id
  ) THEN RAISE EXCEPTION 'Opção incompatível com a variação' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER valid_variant_options BEFORE INSERT OR UPDATE ON variant_option_values FOR EACH ROW EXECUTE FUNCTION check_variant_option();
CREATE TABLE materials(id text PRIMARY KEY DEFAULT gen_random_uuid()::text, name text NOT NULL UNIQUE);
CREATE TABLE product_materials (
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  material_id text NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
  PRIMARY KEY(product_id, material_id)
);
CREATE INDEX material_products ON product_materials(material_id,product_id);
CREATE TABLE tags(id text PRIMARY KEY DEFAULT gen_random_uuid()::text, name text NOT NULL UNIQUE);
CREATE TABLE product_tags (
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  tag_id text NOT NULL REFERENCES tags(id) ON DELETE RESTRICT,
  PRIMARY KEY(product_id,tag_id)
);
CREATE INDEX tag_products ON product_tags(tag_id,product_id);
CREATE TABLE product_assets (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN ('model','video')),
  url text NOT NULL,
  UNIQUE(product_id,kind,url)
);
