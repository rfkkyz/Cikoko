USE cikoko_collection;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS variants_managed TINYINT(1) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS product_color_variants (
  id INT NOT NULL AUTO_INCREMENT,
  product_id INT NOT NULL,
  color_name VARCHAR(80) NOT NULL,
  color_hex CHAR(7) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY product_color_name (product_id, color_name),
  KEY product_id (product_id),
  CONSTRAINT fk_product_color_variants_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE product_color_variants
  ADD COLUMN IF NOT EXISTS stock INT NOT NULL DEFAULT 0 AFTER color_hex;

CREATE TABLE IF NOT EXISTS product_variant_images (
  id INT NOT NULL AUTO_INCREMENT,
  variant_id INT NOT NULL,
  image_path VARCHAR(500) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY variant_id (variant_id),
  CONSTRAINT fk_product_variant_images_variant
    FOREIGN KEY (variant_id) REFERENCES product_color_variants (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
