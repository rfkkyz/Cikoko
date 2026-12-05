-- phpMyAdmin SQL Dump
-- Database: cikoko_collection
-- CIKOKO COLLECTION - Bean Bag Lampung

CREATE DATABASE IF NOT EXISTS cikoko_collection DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cikoko_collection;

-- Table: site_settings
DROP TABLE IF EXISTS site_settings;
CREATE TABLE site_settings (
  id int(11) NOT NULL AUTO_INCREMENT,
  key_name varchar(100) NOT NULL,
  value_text text NOT NULL,
  description varchar(255) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY key_name (key_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO site_settings (key_name, value_text, description) VALUES
('site_name', 'CIKOKO COLLECTION – Bean Bag Lampung', 'Nama website dan brand resmi'),
('admin_user', 'admin', 'Admin username placeholder'),
('tagline', 'Bean Bag No.1 di Lampung • Produsen Tangan Pertama', 'Tagline utama'),
('address', 'Jl. Pattimura no. 12 Sumber Rejo Kemiling, Bandar Lampung 35153', 'Alamat toko dan workshop'),
('phone', '087748458080', 'Nomor telepon resmi'),
('whatsapp', '6287748458080', 'Nomor WhatsApp untuk pesanan'),
('instagram', '@beanbagcikoko', 'Akun Instagram resmi'),
('email', 'cikokocollection25@gmail.com', 'Email bisnis resmi'),
('linktree', 'https://linktr.ee/cikokocollection', 'Linktree pemesanan'),
('shopee', 'https://shopee.co.id/cikoko.collection?categoryId=100636&entryPoint=ShopByPDP&itemId=24497983186', 'Toko resmi di Shopee'),
('tokopedia', 'https://tk.tokopedia.com/ZSsCEVYRD/', 'Toko resmi di Tokopedia'),
('tiktok', 'https://www.tiktok.com/@beanbag.cikoko', 'Akun TikTok resmi @beanbag.cikoko'),
('operational_hours', 'Senin - Minggu, 10.00 - 19.00 WIB', 'Jam operasional dan fast response');

-- Table: categories
DROP TABLE IF EXISTS categories;
CREATE TABLE categories (
  id int(11) NOT NULL AUTO_INCREMENT,
  name varchar(100) NOT NULL,
  slug varchar(100) NOT NULL,
  description text DEFAULT NULL,
  icon varchar(50) DEFAULT 'Sofa',
  PRIMARY KEY (id),
  UNIQUE KEY slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO categories (id, name, slug, description, icon) VALUES
(1, 'Semua Produk', 'all', 'Seluruh koleksi produk Cikoko', 'Sparkles'),
(2, 'Bean Bag Triangle', 'bean-bag-triangle', 'Model segitiga ergonomis penopang punggung terbaik', 'Armchair'),
(3, 'Bean Bag Lounger & Round', 'bean-bag-lounger-round', 'Model santai rebahan dan bantal bulat lesehan', 'Smile'),
(4, 'Isian Butiran Styrofoam', 'butiran-styrofoam', 'Isi styrofoam butiran bulat padat grade A', 'Package'),
(5, 'Cover & Aksesoris', 'cover-aksesoris', 'Cover luar waterproof, bantal leher & bantal lantai', 'Layers'),
(6, 'Home Decor', 'home-decor', 'Meja storage minimalis, rumput sintetis & keset kaki', 'Home');

-- Table: products
DROP TABLE IF EXISTS product_variant_images;
DROP TABLE IF EXISTS product_color_variants;
DROP TABLE IF EXISTS products;
CREATE TABLE products (
  id int(11) NOT NULL AUTO_INCREMENT,
  category_id int(11) NOT NULL,
  name varchar(200) NOT NULL,
  slug varchar(200) NOT NULL,
  price decimal(12,2) NOT NULL,
  original_price decimal(12,2) DEFAULT NULL,
  rating decimal(3,1) DEFAULT 5.0,
  sold_count int(11) DEFAULT 0,
  description text NOT NULL,
  dimensions varchar(100) DEFAULT NULL,
  material varchar(100) DEFAULT 'Waterproof Premium',
  features text DEFAULT NULL,
  image varchar(255) NOT NULL,
  stock int(11) DEFAULT 50,
  is_featured tinyint(1) DEFAULT 0,
  is_bestseller tinyint(1) DEFAULT 0,
  variants_managed tinyint(1) NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY slug (slug),
  KEY category_id (category_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO products (id, category_id, name, slug, price, original_price, rating, sold_count, description, dimensions, material, features, image, stock, is_featured, is_bestseller) VALUES
(1, 2, 'CIKOKO Bean Bag Plus Isi Triangle Dewasa Size M (Bahan Abutai)', 'cikoko-bean-bag-triangle-dewasa-size-m-abutai', 248400.00, 275000.00, 4.9, 476, 'Bean bag bentuk segitiga favorit untuk santai membaca, menonton atau bekerja dari rumah. Desain stylish dan nyaman maksimal menopang tulang belakang.', 'P 120 cm x L 90 cm x T 90 cm', 'Kain Abutai Halus & Lembut', 'Sudah termasuk isian butiran styrofoam padat siap pakai, Double zipper safety lock, Jahitan rapi dan kuat benang nilon, Desain ergonomis', '/products/beanbag_triangle_khaki.jpg', 85, 1, 1),
(2, 2, 'Cikoko Bean Bag Plus Isi Ukuran L (Bahan Waterproof Anti-Air)', 'cikoko-bean-bag-plus-isi-ukuran-l-waterproof', 432000.00, 480000.00, 4.9, 62, 'Bean bag ukuran Large premium dengan bahan anti air tahan tumpahan cairan, sangat cocok untuk indoor, cafe, ruang tamu maupun outdoor tepi kolam renang.', 'P 140 cm x L 100 cm x T 100 cm', 'Parasut Polyester Waterproof Tebal', 'Bahan 100% waterproof mudah dibersihkan bila terkena noda kopi/minuman, Dilengkapi cover dalam (inner) & cover luar (outer), Full isian styrofoam butiran padat grade A', '/products/beanbag_triangle_black_hijab.jpg', 60, 1, 1),
(3, 2, 'CIKOKO Bean Bag Motif Plus Isi Size M', 'cikoko-bean-bag-motif-plus-isi-size-m', 360000.00, 395000.00, 5.0, 34, 'Bean bag bermotif geometris modern yang mempercantik estetika interior kamar tidur, ruang keluarga, studio, atau cafe estetik kekinian.', 'P 120 cm x L 90 cm x T 90 cm', 'Katun Canvas Motif Premium', 'Motif geometris eksklusif modern, Tidak mudah luntur dan adem di kulit, Termasuk isian butiran styrofoam empuk', '/products/beanbag_triangle_motif_blue.jpg', 40, 1, 0),
(4, 4, 'CIKOKO Butiran Styrofoam Isi Bean Bag (Kemasan Jumbo)', 'cikoko-butiran-styrofoam-isi-beanbag-jumbo', 105000.00, 120000.00, 4.9, 3200, 'Butiran styrofoam murni berkualitas tinggi, butiran bulat padat tidak mudah kempes. Ideal untuk pengisian baru atau penambahan volume kursi bean bag.', 'Volume kurleb 450 - 500 gram (Sekitar 60L)', 'Expanded Polystyrene (EPS) Butiran 3-5mm', 'Butiran bulat padat putih bersih, Tahan kempis lebih lama dibandingkan butiran daur ulang, Pengiriman aman dipacking rapat', '/products/styrofoam_refill_big.jpg', 500, 1, 1),
(5, 4, 'CIKOKO Butiran Styrofoam Refill Isian Beanbag 1 KG', 'cikoko-butiran-styrofoam-refill-1kg', 195000.00, 220000.00, 5.0, 115, 'Paket hemat refill isian styrofoam 1 Kg murni. Cukup untuk mengisi ulang 1-2 unit bean bag yang mulai berkurang volumenya agar kembali padat dan empuk.', 'Berat netto 1000 gram (1 Kg)', 'EPS Virgin Grade A', 'Kualitas premium super padat, Daya pantul elastis dan empuk, Dijamin bersih bebas bau kimia', '/products/styrofoam_refill_1kg.jpg', 320, 0, 1),
(6, 4, 'CIKOKO Butiran Styrofoam Kemasan 250 Gram', 'cikoko-butiran-styrofoam-kemasan-250-gram', 60000.00, 70000.00, 4.8, 177, 'Kemasan praktis butiran styrofoam untuk menambah sedikit keempukan atau untuk kerajinan tangan / bantal leher / boneka.', 'Berat netto 250 gram', 'EPS Virgin Grade A', 'Ekonomis dan pas untuk top-up berkala, Butiran halus dan padat', '/products/styrofoam_refill_250g.jpg', 250, 0, 0),
(7, 5, 'Cikoko Collection Cover Bean Bag Waterproof (Hanya Sarung)', 'cikoko-cover-bean-bag-waterproof', 172500.00, 190000.00, 5.0, 48, 'Cover luar pengganti bahan anti air dengan resleting berkualitas. Cocok jika Anda sudah memiliki butiran isian atau ingin mengganti variasi warna.', 'Size M Dewasa (P 120 x L 90 cm)', 'Waterproof Fabric Halus & Lembut', 'Tersedia pilihan warna cerah & elegan (Kuning, Merah, Hitam, Abu-abu, Navy), Resleting aman tersembunyi (hidden zipper), Jahitan dobel kuat', '/products/cover_beanbag_red.jpg', 75, 1, 0),
(8, 5, 'CIKOKO Bantal Leher Cikoko Collection', 'cikoko-bantal-leher-cikoko-collection', 42000.00, 50000.00, 5.0, 112, 'Bantal leher bentuk U ergonomis dengan bahan katun halus dan isian butiran micro-beads yang fleksibel mengikuti lekuk leher saat perjalanan atau santai.', 'Diameter 30 cm', 'Katun Halus & Micro-Beads', 'Sangat empuk dan nyaman untuk traveling di mobil, kereta atau pesawat, Dilengkapi kancing klip pengait', '/products/bantal_leher.jpg', 90, 0, 0),
(9, 3, 'Cikoko BANTAL ALAS DUDUK / Bantal Lantai Bulat Lesehan', 'cikoko-bantal-alas-duduk-lantai-bulat', 80000.00, 95000.00, 4.8, 85, 'Bantal duduk lantai bundar empuk untuk lesehan di ruang tamu, meja kopi, cafe lesehan atau meditasi. Memberikan kenyamanan duduk berjam-jam.', 'Diameter 50 cm x Tebal 10 cm', 'Waterproof & Busa / Butiran Padat', 'Mudah dibersihkan, Warna kontras menarik (Kuning cerah, Merah, Navy, Hitam), Nyaman dan anti pegal', '/products/bantal_alas_duduk_round.jpg', 120, 1, 0),
(10, 6, 'CIKOKO TOBY TOPAZ STORAGE TABLE / Meja Sudut Keranjang', 'cikoko-toby-topaz-storage-table-meja', 169000.00, 195000.00, 4.9, 28, 'Meja sudut multifungsi bergaya scandinavian modern dengan keranjang kawat besi kokoh dan tutup kayu estetik. Bisa berfungsi sebagai meja kopi sekaligus tempat penyimpanan selimut/buku.', 'Diameter 40 cm x Tinggi 45 cm', 'Besi Coating Hitam & Kayu MDF Natural', 'Dual fungsi: meja kopi + keranjang penyimpanan serbaguna, Rangka kawat besi anti karat, Pas dipadukan di samping bean bag', '/products/storage_table_toby.jpg', 35, 1, 0),
(11, 6, 'Cikoko Rumput Sintetis Tipe Swiss 30mm (Per Meter)', 'cikoko-rumput-sintetis-tipe-swiss-30mm', 149990.00, 175000.00, 5.0, 64, 'Rumput sintetis kualitas tinggi tebal 30mm sangat lembut dan hijau natural. Sempurna sebagai alas lesehan outdoor bean bag di balkon, taman, atau cafe.', 'Tebal 30mm (Ukuran 1x1 meter / per meter)', 'Polyethylene Sintetis Lembut Tahan UV', 'Dilengkapi lubang drainase anti becek, Tidak mudah rontok, Ramah anak dan hewan peliharaan', '/products/rumput_sintetis.jpg', 150, 0, 0),
(12, 6, 'Cikoko Bantal Sofa Kursi Cantik Premium Murah', 'cikoko-bantal-sofa-kursi-cantik-premium', 24900.00, 35000.00, 4.4, 99, 'Bantal sofa dengan isian dakron silikon full mengembang maksimal. Cocok sebagai bantal pelengkap bean bag maupun sofa ruang tamu.', 'Ukuran 40 cm x 40 cm', 'Cover Halus & Isi Dakron Silikon Full', 'Isi full dakron empuk tidak mudah kempes, Pilihan warna-warni cerah yang mempercantik ruangan', '/products/bantal_sofa_kursi.jpg', 200, 0, 0);

-- Tables: product color variants and photos
CREATE TABLE product_color_variants (
  id int(11) NOT NULL AUTO_INCREMENT,
  product_id int(11) NOT NULL,
  color_name varchar(80) NOT NULL,
  color_hex char(7) NOT NULL,
  stock int(11) NOT NULL DEFAULT 0,
  sort_order int(11) NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY product_color_name (product_id, color_name),
  KEY product_id (product_id),
  CONSTRAINT fk_product_color_variants_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE product_variant_images (
  id int(11) NOT NULL AUTO_INCREMENT,
  variant_id int(11) NOT NULL,
  image_path varchar(500) NOT NULL,
  sort_order int(11) NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY variant_id (variant_id),
  CONSTRAINT fk_product_variant_images_variant FOREIGN KEY (variant_id) REFERENCES product_color_variants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table: services
DROP TABLE IF EXISTS services;
CREATE TABLE services (
  id int(11) NOT NULL AUTO_INCREMENT,
  title varchar(150) NOT NULL,
  slug varchar(150) NOT NULL,
  summary varchar(255) NOT NULL,
  description text NOT NULL,
  target_market varchar(150) DEFAULT NULL,
  benefits text DEFAULT NULL,
  icon varchar(50) DEFAULT 'Layers',
  sort_order int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO services (id, title, slug, summary, description, target_market, benefits, icon) VALUES
(1, 'Penjualan Bean Bag (Retail & Grosir)', 'penjualan-bean-bag', 'Melayani pembelian satuan maupun jumlah partai besar dengan harga pabrik langsung dari tangan pertama.', 'Sebagai produsen tangan pertama di Bandar Lampung, Cikoko Collection menyediakan berbagai model bean bag siap pakai lengkap dengan isian butiran styrofoam padat grade A atau cover saja. Melayani pengiriman ke seluruh kota di Lampung hingga seluruh pelosok Indonesia dengan packing aman dan tarif ongkir terjangkau.', 'Konsumen rumahan, desainer interior, toko mebel & reseller', 'Harga produsen tangan pertama tanpa perantara, Kualitas jahitan nilon double stitch bergaransi, Pilihan bahan waterproof & kanvas beragam, Ready stock ribuan butiran styrofoam', 'ShoppingBag'),
(2, 'Penyewaan Bean Bag Event & Festival', 'penyewaan-bean-bag', 'Layanan rental bean bag fleksibel harian / mingguan untuk event konser, festival musik, gathering perusahaan, dan resepsi.', 'Bikin event outdoor maupun indoor Anda tampil lebih santai, estetik, dan instagrammable dengan bean bag Cikoko. Kami melayani sewa puluhan hingga ratusan bean bag lengkap dengan tim antar-jemput dan penataan di lokasi acara di seluruh wilayah Lampung.', 'Event Organizer, Festival Musik, Kampus, Gathering Kantor, Wedding Outdoor', 'Tersedia puluhan hingga ratusan unit siap sewa, Kondisi bean bag bersih, wangi, dan terawat selalu seperti baru, Layanan antar-jemput tepat waktu ke lokasi venue, Harga sewa negotiable untuk durasi multi-hari', 'CalendarCheck'),
(3, 'Kebutuhan Cafe, Resto & Coworking Space', 'kebutuhan-cafe', 'Solusi furniture santai untuk cafe, coffee shop, beach club, resto dan ruang kreatif yang estetik.', 'Bantu tingkatkan daya tarik cafe Anda dengan suasana nongkrong yang rileks dan betah berlama-lama. Bahan waterproof kami sangat tahan terhadap tumpahan cairan minuman kopi/jus dan mudah dibersihkan hanya dengan lap basah.', 'Owner Cafe, Coffee Shop, Beach Club, Coworking Space di Lampung', 'Bahan anti tumpahan kopi & cairan berminyak, Tahan pemakaian outdoor sinar matahari & gerimis, Pilihan kombinasi warna sesuai branding tema kafe, Diskon khusus paket bundling interior cafe', 'Coffee'),
(4, 'Kebutuhan Rumah & Villa Santai', 'kebutuhan-rumah', 'Ciptakan sudut santai ternyaman di ruang keluarga, balkon, kamar anak, dan villa pribadi.', 'Ubah sudut ruangan kosong menjadi spot relaksasi favorit seluruh anggota keluarga. Bean bag fleksibel mengikuti postur tubuh saat rebahan santai menonton film bioskop rumah, membaca novel, atau bermain video game.', 'Keluarga, pemilik villa & homestay di Lampung, penghuni kos modern', 'Bobot ringan mudah dipindah-pindah ke mana saja, Aman untuk anak-anak tanpa sudut tajam keras, Memberikan relaksasi otot dan penopang punggung ideal, Desain estetik mempercantik interior rumah', 'Home'),
(5, 'Custom Bean Bag (Bordir/Sablon Logo Brand)', 'custom-bean-bag', 'Pemesanan custom ukuran khusus, warna khusus, dan sablon/bordir logo perusahaan atau komunitas.', 'Punya konsep desain sendiri atau butuh bean bag berlogo brand untuk promosi kantor? Cikoko Collection melayani custom bean bag mulai dari pemilihan jenis bahan, kombinasi warna dua sisi, hingga penambahan sablon/bordir nama brand berkualitas tinggi.', 'Perusahaan korporat, brand sponsor, komunitas, instansi pemerintah', 'Bisa request ukuran mini hingga jumbo raksasa (size XL/XXL), Penambahan logo sablon/bordir rapi dan awet, Konsultasi sampel bahan gratis langsung dengan tim produksi, Minimum order ramah untuk kebutuhan custom', 'Wrench');

-- Table: gallery
DROP TABLE IF EXISTS gallery;
CREATE TABLE gallery (
  id int(11) NOT NULL AUTO_INCREMENT,
  title varchar(150) NOT NULL,
  category varchar(50) NOT NULL,
  image_url varchar(255) NOT NULL,
  caption text DEFAULT NULL,
  location varchar(150) DEFAULT 'Bandar Lampung',
  sort_order int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO gallery (id, title, category, image_url, caption, location) VALUES
(1, 'Triangle Bean Bag Khaki Santai', 'Product', '/products/beanbag_triangle_khaki.jpg', 'Koleksi warna best seller bernuansa hangat dan elegan', 'Workshop Cikoko Kemiling'),
(2, 'Bean Bag Waterproof Size L Hitam', 'Product', '/products/beanbag_triangle_black_hijab.jpg', 'Bahan tahan air cocok untuk santai santai di teras & ruang tamu', 'Showroom Cikoko Bandar Lampung'),
(3, 'Event Musik & Festival Lampung', 'Event', 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80', 'Dokumentasi rental bean bag untuk area santai penonton festival', 'Lapangan Korpri Bandar Lampung'),
(4, 'Cafe Outdoor Sunset Vibes', 'Cafe', 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80', 'Pemasangan puluhan bean bag warna cerah di coffee shop view bukit', 'Cafe Bukit Kemiling Lampung'),
(5, 'Home Interior Cosy Living Corner', 'Home', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80', 'Sentuhan nyaman di ruang keluarga dengan kombinasi karpet & bean bag', 'Perumahan Villa Citra Bandar Lampung'),
(6, 'Bean Bag Motif Biru Geometris', 'Product', '/products/beanbag_triangle_motif_blue.jpg', 'Koleksi motif modern yang bikin ruangan makin aesthetic', 'Studio Cikoko'),
(7, 'Meja Toby Topaz & Bantal Duduk', 'Home', '/products/storage_table_toby.jpg', 'Padu padan meja penyimpanan scandinavian dan bean bag', 'Workshop Cikoko Kemiling'),
(8, 'Dokumentasi Beach Club Gathering', 'Event', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', 'Rental bean bag untuk pesta pantai outdoor gathering karyawan', 'Pantai Mutun Pesawaran Lampung'),
(9, 'Bantal Duduk & Lesehan Cafe', 'Cafe', '/products/bantal_alas_duduk_round.jpg', 'Area lesehan santai pengunjung cafe dengan bantal duduk empuk', 'Coffee Space Kemiling');

-- Table: orders
DROP TABLE IF EXISTS orders;
CREATE TABLE orders (
  id int(11) NOT NULL AUTO_INCREMENT,
  order_code varchar(50) NOT NULL,
  customer_name varchar(150) NOT NULL,
  customer_phone varchar(50) NOT NULL,
  customer_address text NOT NULL,
  city varchar(100) DEFAULT 'Bandar Lampung',
  notes text DEFAULT NULL,
  total_amount decimal(12,2) NOT NULL,
  delivery_method varchar(30) DEFAULT 'delivery',
  payment_method varchar(50) DEFAULT 'WhatsApp / Transfer',
  payment_status varchar(30) DEFAULT 'unpaid',
  payment_proof varchar(255) DEFAULT NULL,
  paid_at timestamp NULL DEFAULT NULL,
  status varchar(50) DEFAULT 'pending',
  status_updated_at timestamp NULL DEFAULT NULL,
  stock_deducted tinyint(1) NOT NULL DEFAULT 0,
  items_json text NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY order_code (order_code),
  KEY idx_orders_status_payment (status, payment_status),
  KEY idx_orders_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table: inquiries
DROP TABLE IF EXISTS inquiries;
CREATE TABLE inquiries (
  id int(11) NOT NULL AUTO_INCREMENT,
  name varchar(150) NOT NULL,
  phone varchar(50) NOT NULL,
  email varchar(150) DEFAULT NULL,
  service_interest varchar(100) DEFAULT 'Konsultasi Produk',
  message text NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'unread',
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_inquiries_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table: admin_users
CREATE TABLE IF NOT EXISTS admin_users (
  id int(11) NOT NULL AUTO_INCREMENT,
  username varchar(100) NOT NULL,
  password_hash varchar(255) NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO admin_users (username, password_hash) VALUES
('admin', '$2y$10$5xqgyOe7mjD5jSCips3RWum5WcoRDH9sDX.OvE3vDW/xio36MDvhy');

INSERT IGNORE INTO site_settings (key_name, value_text, description) VALUES
  ('google_maps_url', 'https://maps.app.goo.gl/Ub6kt6VxxuLTdScH7', 'Tautan Google Maps lokasi toko'),
  ('bank_name', 'BCA / Mandiri / BRI (Konfirmasi via WhatsApp)', 'Nama bank rekening pembayaran toko'),
  ('bank_account_number', 'Hubungi Admin WA 087748458080', 'Nomor rekening transfer pembayaran'),
  ('bank_account_holder', 'Cikoko Collection', 'Nama pemilik rekening pembayaran'),
  ('qris_info', 'Scan QRIS resmi Cikoko Collection atau minta QRIS via WhatsApp Admin sebelum transfer.', 'Instruksi pembayaran QRIS / E-Wallet'),
  ('qris_image_url', '', 'URL foto QRIS resmi toko'),
  ('hero_content', '{}', 'Konten Hero dan slide beranda dalam format JSON'),
  ('promo_content', '{}', 'Konten banner promo dalam format JSON'),
  ('gallery_content', '{}', 'Judul dan profil bagian galeri dalam format JSON'),
  ('services_content', '{}', 'Judul dan tombol bagian layanan dalam format JSON'),
  ('store_status', '{"mode":"auto","note":""}', 'Mode status buka/tutup toko dalam format JSON');
