export const DEFAULT_HERO_CONTENT = {
  badge: 'Produsen Tangan Pertama • Garansi Jahitan',
  title: 'Santai Lebih\nMaksimal.',
  description: 'Temukan bean bag asli produsen tangan pertama untuk setiap sudut rumah, cafe, dan event Anda.',
  primary_button: 'Belanja Sekarang',
  secondary_button: 'Sewa & Custom',
  slides: [
    {
      id: 'hero-1',
      tag: 'Produk Terlaris',
      title: 'Bean Bag Triangle Waterproof',
      image: '/hero/slide_1.jpg',
      fallback: '/products/beanbag_triangle_black_hijab.jpg',
    },
    {
      id: 'hero-2',
      tag: 'Ready Stock',
      title: 'Triangle Size M Bahan Abutai',
      image: '/hero/slide_2.jpg',
      fallback: '/products/beanbag_triangle_khaki.jpg',
    },
    {
      id: 'hero-3',
      tag: 'Desain Modern',
      title: 'Bean Bag Motif Geometris',
      image: '/hero/slide_3.jpg',
      fallback: '/products/beanbag_triangle_motif_blue.jpg',
    },
    {
      id: 'hero-4',
      tag: 'Isian Grade A',
      title: 'Butiran Styrofoam Padat',
      image: '/hero/slide_4.jpg',
      fallback: '/products/styrofoam_refill_1kg.jpg',
    },
  ],
};

export const DEFAULT_PROMO_CONTENT = {
  eyebrow: 'PENAWARAN TERBATAS',
  title: 'Promo Grosir & Cafe',
  description: 'Hemat hingga 25% untuk pembelian paket minimal 5 unit atau kebutuhan interior cafe & event di Lampung.',
  button_text: 'Klaim Promo',
  button_url: 'https://wa.me/6287748458080?text=Halo%20Admin%20Cikoko%20Collection,%20saya%20ingin%20klaim%20promo%20diskon%20grosir%2025%25',
  image_url: '/products/beanbag_triangle_black_hijab.jpg',
  discount: '25%',
  discount_label: 'OFF',
};

export const DEFAULT_GALLERY_CONTENT = {
  eyebrow: 'DOKUMENTASI & PORTOFOLIO',
  title: 'Galeri Inspirasi Bean Bag',
  instagram_handle: '@beanbagcikoko',
  instagram_stats: 'Bean Bag Lampung • 1.484 posts • 8.082 followers',
  instagram_url: 'https://instagram.com/beanbagcikoko',
  instagram_button: 'Follow Instagram',
};

export const DEFAULT_SERVICES_CONTENT = {
  eyebrow: 'LAYANAN & SPESIALISASI',
  title: 'Jual, Sewa Event & Custom Bean Bag',
  description: 'Solusi lengkap mulai dari kenyamanan rumah pribadi, interior cafe estetik, hingga penyewaan event di Lampung.',
  contact_prompt: 'Butuh estimasi biaya atau jadwal sewa?',
  button_text: 'Konsultasi via WhatsApp',
  whatsapp_number: '6287748458080',
};

export function readWebsiteContent(settings, key, fallback) {
  let value = settings?.[key];
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return fallback;
  }

  const content = { ...fallback, ...value };
  if (Array.isArray(fallback.slides)) {
    content.slides = Array.isArray(value.slides) && value.slides.length
      ? value.slides
      : fallback.slides;
  }
  return content;
}
