USE cikoko_collection;

ALTER TABLE services
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;

ALTER TABLE gallery
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;

INSERT IGNORE INTO site_settings (key_name, value_text, description) VALUES
  ('hero_content', '{}', 'Konten Hero dan slide beranda dalam format JSON'),
  ('promo_content', '{}', 'Konten banner promo dalam format JSON'),
  ('gallery_content', '{}', 'Judul dan profil bagian galeri dalam format JSON'),
  ('services_content', '{}', 'Judul dan tombol bagian layanan dalam format JSON'),
  ('store_status', '{"mode":"auto","note":""}', 'Mode status buka/tutup toko dalam format JSON');
