/**
 * Per-product color/motif variants mapped to clean product photos.
 * Matching uses product.id first, then slug/name fallback so custom/edited products still get clean variants.
 */
const PRODUCT_VARIANTS_BY_ID = {
  1: [
    { label: 'Mocca / Khaki', hex: '#a89f8e', image: '/products/beanbag_triangle_khaki.jpg' },
    { label: 'Kuning', hex: '#eab308', image: '/products/triangle_color_kuning.jpg' },
    { label: 'Hitam', hex: '#171717', image: '/products/triangle_color_hitam.jpg' },
    { label: 'Biru', hex: '#2563eb', image: '/products/triangle_color_biru.jpg' },
    { label: 'Merah', hex: '#dc2626', image: '/products/triangle_color_merah.jpg' },
    { label: 'Ungu', hex: '#9333ea', image: '/products/triangle_color_ungu.jpg' },
    { label: 'Oranye', hex: '#f97316', image: '/products/triangle_color_orange.jpg' },
    { label: 'Hijau', hex: '#22c55e', image: '/products/triangle_color_hijau.jpg' },
    { label: 'Abu-Abu', hex: '#9ca3af', image: '/products/triangle_color_abu.jpg' },
  ],
  2: [
    { label: 'Garis Hitam', hex: '#171717', image: '/products/beanbag_triangle_black_hijab.jpg' },
    { label: 'Hitam Polos', hex: '#111827', image: '/products/triangle_color_hitam.jpg' },
    { label: 'Biru', hex: '#2563eb', image: '/products/triangle_color_biru.jpg' },
    { label: 'Kuning', hex: '#eab308', image: '/products/beanbag_triangle_taslan_kuning.jpg' },
    { label: 'Oranye', hex: '#f97316', image: '/products/beanbag_triangle_taslan_orange.jpg' },
    { label: 'Ungu', hex: '#7e22ce', image: '/products/beanbag_triangle_taslan_ungu.jpg' },
    { label: 'Pink', hex: '#ec4899', image: '/products/beanbag_triangle_taslan_pink.jpg' },
    { label: 'Mocca / Khaki', hex: '#c4a99b', image: '/products/beanbag_triangle_size_m_waterproof.jpg' },
  ],
  3: [
    { label: 'Monstera Hijau', hex: '#22c55e', image: '/products/beanbag_triangle_motif_blue.jpg' },
    { label: 'Biru Garis', hex: '#1d4ed8', image: '/products/motif_biru_garis.jpg' },
    { label: 'Palm Hitam', hex: '#171717', image: '/products/motif_palm_hitam.jpg' },
    { label: 'Garis Hitam', hex: '#374151', image: '/products/motif_garis_hitam.jpg' },
    { label: 'Marbels Hitam', hex: '#e5e7eb', image: '/products/motif_marbels_hitam.jpg' },
    { label: 'Marbels Pink', hex: '#f9a8d4', image: '/products/motif_marbels_pink.jpg' },
    { label: 'Marbels Hijau', hex: '#a7f3d0', image: '/products/motif_marbels_hijau.jpg' },
    { label: 'Rose Pink', hex: '#ec4899', image: '/products/motif_rose_pink.jpg' },
    { label: 'Rose Ungu', hex: '#9333ea', image: '/products/motif_rose_ungu.jpg' },
  ],
  4: [
    { label: 'Kemasan Jumbo (~500g / 60L)', hex: '#f5f5f4', image: '/products/styrofoam_refill_big.jpg' },
    { label: 'Detail Ukuran (1-3 Kg)', hex: '#e7e5e4', image: '/products/butiran_styrofoam_kemasan.jpg' },
  ],
  5: [
    { label: 'Kemasan 1 Kg (Putih Padat)', hex: '#f5f5f4', image: '/products/styrofoam_refill_1kg.jpg' },
    { label: 'Detail Ukuran (1-3 Kg)', hex: '#e7e5e4', image: '/products/butiran_styrofoam_kemasan.jpg' },
  ],
  6: [
    { label: 'Kemasan 250 Gram', hex: '#f5f5f4', image: '/products/styrofoam_refill_250g.jpg' },
    { label: 'Close-Up Butiran 3-5mm', hex: '#e7e5e4', image: '/products/butiran_styrofoam_1kg.jpg' },
  ],
  7: [
    { label: 'Merah & Biru (Cover)', hex: '#dc2626', image: '/products/cover_beanbag_red.jpg' },
    { label: 'Merah', hex: '#ef4444', image: '/products/triangle_color_merah.jpg' },
    { label: 'Kuning', hex: '#eab308', image: '/products/triangle_color_kuning.jpg' },
    { label: 'Hitam', hex: '#171717', image: '/products/triangle_color_hitam.jpg' },
    { label: 'Abu-Abu', hex: '#9ca3af', image: '/products/triangle_color_abu.jpg' },
    { label: 'Biru / Navy', hex: '#1d4ed8', image: '/products/triangle_color_biru.jpg' },
  ],
  8: [
    { label: 'Putih Motif Dino Biru', hex: '#e5e7eb', image: '/products/bantal_leher.jpg' },
  ],
  9: [
    { label: 'Pink & Merah', hex: '#ec4899', image: '/products/bantal_alas_duduk_round.jpg' },
    { label: 'Biru, Kuning & Merah', hex: '#0284c7', image: '/products/bantal_duduk_lesehan_warna.jpg' },
  ],
  10: [
    { label: 'Hitam & Kayu Natural', hex: '#171717', image: '/products/storage_table_toby.jpg' },
  ],
  11: [
    { label: 'Tipe Swiss 30mm (Hijau Natural)', hex: '#16a34a', image: '/products/rumput_sintetis.jpg' },
    { label: 'Tipe Swiss 20mm', hex: '#22c55e', image: '/products/rumput_sintetis_swiss.jpg' },
  ],
  12: [
    { label: 'Warna Polos & Mix', hex: '#3b82f6', image: '/products/bantal_sofa_kursi.jpg' },
    { label: 'Motif Hitam Putih', hex: '#171717', image: '/products/bantal_sofa_motif.jpg' },
  ],
  14: [
    { label: 'Marbels Cream (Model)', hex: '#d6c7b2', image: '/products/beanbag_triangle_motif_m.jpg' },
    { label: 'Marbels Hitam', hex: '#171717', image: '/products/motif_marbels_hitam.jpg' },
    { label: 'Marbels Pink', hex: '#f9a8d4', image: '/products/motif_marbels_pink.jpg' },
    { label: 'Biru Garis', hex: '#1d4ed8', image: '/products/motif_biru_garis.jpg' },
    { label: 'Marbels Hijau', hex: '#6ee7b7', image: '/products/motif_marbels_hijau.jpg' },
    { label: 'Palm Hitam', hex: '#262626', image: '/products/motif_palm_hitam.jpg' },
    { label: 'Garis Hitam', hex: '#404040', image: '/products/motif_garis_hitam.jpg' },
    { label: 'Monstera', hex: '#22c55e', image: '/products/motif_monstera.jpg' },
    { label: 'Rose Pink', hex: '#ec4899', image: '/products/motif_rose_pink.jpg' },
    { label: 'Rose Ungu', hex: '#9333ea', image: '/products/motif_rose_ungu.jpg' },
  ],
  15: [
    { label: 'Koleksi Warna Satin', hex: '#eab308', image: '/products/beanbag_m_non_waterproof.jpg' },
    { label: 'Kuning', hex: '#eab308', image: '/products/triangle_color_kuning.jpg' },
    { label: 'Pink', hex: '#ec4899', image: '/products/beanbag_triangle_taslan_pink.jpg' },
    { label: 'Hijau', hex: '#22c55e', image: '/products/triangle_color_hijau.jpg' },
    { label: 'Mocca / Khaki', hex: '#a89f8e', image: '/products/beanbag_triangle_khaki.jpg' },
    { label: 'Hitam', hex: '#171717', image: '/products/triangle_color_hitam.jpg' },
  ],
  16: [
    { label: 'Motif Hitam Putih', hex: '#171717', image: '/products/bantal_sofa_motif.jpg' },
    { label: 'Warna Polos & Mix', hex: '#3b82f6', image: '/products/bantal_sofa_polos.jpg' },
  ],
  17: [
    { label: 'Biru (Teras)', hex: '#1d4ed8', image: '/products/beanbag_chair_waterproof_blue.jpg' },
    { label: 'Biru (Outdoor Taman)', hex: '#2563eb', image: '/products/beanbag_chair_waterproof_taman.jpg' },
  ],
  18: [
    { label: 'Mix (Pink, Ungu, Biru, Cream)', hex: '#ec4899', image: '/products/bantal_daun_premium.jpg' },
    { label: 'Pink', hex: '#ec4899', image: '/products/bantal_daun_pink.jpg' },
    { label: 'Merah', hex: '#dc2626', image: '/products/bantal_daun_merah.jpg' },
    { label: 'Orange', hex: '#f97316', image: '/products/bantal_daun_orange.jpg' },
    { label: 'Biru Tua', hex: '#1d4ed8', image: '/products/bantal_daun_biru_tua.jpg' },
    { label: 'Biru Muda', hex: '#3b82f6', image: '/products/bantal_daun_biru_muda.jpg' },
    { label: 'Ungu', hex: '#9333ea', image: '/products/bantal_daun_ungu.jpg' },
    { label: 'Hijau', hex: '#16a34a', image: '/products/bantal_daun_hijau.jpg' },
    { label: 'Kuning', hex: '#eab308', image: '/products/bantal_daun_kuning.jpg' },
    { label: 'Cream', hex: '#d6c7b2', image: '/products/bantal_daun_cream.jpg' },
    { label: 'Abu-Abu', hex: '#9ca3af', image: '/products/bantal_daun_abu.jpg' },
    { label: 'Hitam', hex: '#171717', image: '/products/bantal_daun_hitam.jpg' },
  ],
  19: [
    { label: 'Daun Hitam (Di Meja)', hex: '#171717', image: '/products/table_runner_motif.jpg' },
    { label: 'Monstera', hex: '#22c55e', image: '/products/table_runner_monstera.jpg' },
    { label: 'Marble Tosca', hex: '#38bdf8', image: '/products/table_runner_marble_tosca.jpg' },
    { label: 'Canberra Hitam', hex: '#262626', image: '/products/table_runner_canberra_hitam.jpg' },
    { label: 'Palm Hitam', hex: '#404040', image: '/products/table_runner_palm_hitam.jpg' },
    { label: 'Jojo Blue', hex: '#1e3a8a', image: '/products/table_runner_jeju_blue.jpg' },
  ],
  20: [
    { label: 'Close-Up Butiran 1 Kg', hex: '#f5f5f4', image: '/products/butiran_styrofoam_1kg.jpg' },
    { label: 'Kemasan 1 Kg / 2 Kg / 3 Kg', hex: '#e7e5e4', image: '/products/butiran_styrofoam_kemasan.jpg' },
  ],
  21: [
    { label: 'Biru', hex: '#2563eb', image: '/products/beanbag_pumpkin_bulat_m.jpg' },
    { label: 'Pink / Coral', hex: '#f43f5e', image: '/products/beanbag_pumpkin_orange.jpg' },
    { label: 'Hitam', hex: '#1f2937', image: '/products/beanbag_pumpkin_hitam.jpg' },
  ],
  22: [
    { label: 'Mocca / Khaki', hex: '#c4a99b', image: '/products/beanbag_triangle_size_m_waterproof.jpg' },
    { label: 'Kuning', hex: '#eab308', image: '/products/beanbag_triangle_taslan_kuning.jpg' },
    { label: 'Ungu', hex: '#7e22ce', image: '/products/beanbag_triangle_taslan_ungu.jpg' },
    { label: 'Pink', hex: '#ec4899', image: '/products/beanbag_triangle_taslan_pink.jpg' },
    { label: 'Oranye', hex: '#f97316', image: '/products/beanbag_triangle_taslan_orange.jpg' },
    { label: 'Biru', hex: '#2563eb', image: '/products/taslan_biru.jpg' },
    { label: 'Hitam', hex: '#171717', image: '/products/taslan_hitam.jpg' },
    { label: 'Abu-Abu', hex: '#9ca3af', image: '/products/taslan_abu.jpg' },
    { label: 'Hijau', hex: '#84cc16', image: '/products/taslan_hijau.jpg' },
  ],
  23: [
    { label: 'Maroon (Custom Logo)', hex: '#7f1d1d', image: '/products/beanbag_custom_sablon.jpg' },
    { label: 'Maroon (Contoh Sablon 2)', hex: '#991b1b', image: '/products/beanbag_custom_sablon_2.jpg' },
  ],
  24: [
    { label: 'Navy & Ungu Polkadot', hex: '#312e81', image: '/products/bantal_duduk_lesehan.jpg' },
    { label: 'Ungu Polkadot', hex: '#7e22ce', image: '/products/bantal_duduk_lesehan_ungu.jpg' },
    { label: 'Biru, Kuning & Merah', hex: '#0284c7', image: '/products/bantal_duduk_lesehan_warna.jpg' },
  ],
  25: [
    { label: 'Mocca / Cream', hex: '#c2a894', image: '/products/beanbag_bulat_suide.jpg' },
  ],
};

/**
 * Return normalized variant options [{ label, hex, image }] for any product.
 */
export function getProductVariants(product) {
  if (!product) return [];

  if (Array.isArray(product.variants) && product.variants.length > 0) {
    return product.variants.map((variant) => {
      const images = Array.isArray(variant.images)
        ? variant.images
            .map((image) => (typeof image === 'string' ? image : image.url || image.image_url || image.image))
            .filter(Boolean)
        : [];
      const image = variant.image || images[0] || product.image;
      const parsedStock =
        variant.stock !== undefined && variant.stock !== null && variant.stock !== ''
          ? Math.max(0, Number(variant.stock))
          : null;
      return {
        id: variant.id || null,
        label: variant.color_name || variant.label || variant.colorName || 'Standard Ready Stock',
        hex: variant.color_hex || variant.hex || null,
        stock: parsedStock,
        image,
        images: images.length ? images : [image],
      };
    });
  }

  if (Number(product.variants_managed) === 1 || product.variants_managed === true) {
    return [
      {
        id: null,
        label: 'Standard Ready Stock',
        hex: null,
        stock: product.stock != null ? Math.max(0, Number(product.stock)) : null,
        image: product.image,
        images: [product.image],
      },
    ];
  }

  const mapped = PRODUCT_VARIANTS_BY_ID[Number(product.id)];
  if (mapped && mapped.length > 0) {
    return mapped.map((v) => ({
      ...v,
      id: v.id || null,
      stock: product.stock != null ? Math.max(0, Number(product.stock)) : null,
    }));
  }

  return [
    {
      id: null,
      label: 'Standard Ready Stock',
      hex: null,
      stock: product.stock != null ? Math.max(0, Number(product.stock)) : null,
      image: product.image,
      images: [product.image],
    },
  ];
}
