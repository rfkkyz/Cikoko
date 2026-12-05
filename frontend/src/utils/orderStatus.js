export const ORDER_STATUS_OPTIONS = [
  { value: 'pending', label: 'Menunggu' },
  { value: 'processing', label: 'Diproses' },
  { value: 'review', label: 'Review' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Batal' },
];

export const DELIVERY_METHODS = [
  {
    value: 'delivery',
    label: 'Kirim ke Alamat',
    description: 'Diantar kurir / ekspedisi ke alamat tujuan Anda',
  },
  {
    value: 'pickup',
    label: 'Ambil di Toko',
    description: 'Ambil langsung di Workshop Cikoko Kemiling (tanpa ongkir)',
  },
];

export const PAYMENT_METHODS = [
  {
    value: 'Transfer Bank',
    label: 'Transfer Bank (BCA / BRI / Mandiri)',
    requiresPrepayment: true,
    hint: 'Transfer ke rekening resmi Cikoko Collection lalu unggah bukti & konfirmasi pembayaran.',
  },
  {
    value: 'QRIS / E-Wallet',
    label: 'QRIS / E-Wallet (DANA / OVO / GoPay)',
    requiresPrepayment: true,
    hint: 'Scan QRIS atau kirim via e-wallet, lalu unggah bukti & konfirmasi pembayaran Anda.',
  },
  {
    value: 'COD / Bayar di Tempat',
    pickupValue: 'Bayar di Toko',
    label: 'COD / Bayar di Tempat (Area Bandar Lampung)',
    pickupLabel: 'Bayar di Toko (Saat Pengambilan)',
    requiresPrepayment: false,
    hint: 'Pembayaran dilakukan saat kurir tiba (tidak perlu transfer di awal).',
    pickupHint: 'Pembayaran dilakukan langsung di kasir workshop Cikoko saat mengambil pesanan.',
  },
];

export function isCashPaymentMethod(paymentMethod) {
  const lower = String(paymentMethod || '').toLowerCase();
  return lower.includes('cod') || lower.includes('bayar di tempat') || lower.includes('bayar di toko');
}

export function getDeliveryMethodMeta(deliveryMethod) {
  const normalized = String(deliveryMethod || 'delivery').toLowerCase().trim();
  const isPickup = ['pickup', 'ambil_di_toko', 'ambil di toko', 'self-pickup'].includes(normalized);
  return isPickup
    ? {
        isPickup: true,
        value: 'pickup',
        label: 'Ambil di Toko',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      }
    : {
        isPickup: false,
        value: 'delivery',
        label: 'Kirim ke Alamat',
        badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
      };
}

export function normalizeOrderStatusKey(status) {
  const normalized = String(status || 'pending').toLowerCase().trim();
  if (normalized === 'completed' || normalized === 'selesai') return 'completed';
  if (normalized === 'processing' || normalized === 'diproses') return 'processing';
  if (normalized === 'review') return 'review';
  if (normalized === 'cancelled' || normalized === 'batal') return 'cancelled';
  return 'pending';
}

export function getOrderStatusMeta(status) {
  const key = normalizeOrderStatusKey(status);

  if (key === 'completed') {
    return {
      key,
      label: 'Selesai',
      progress: 100,
      badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      notificationTitle: 'Pesanan Selesai',
      notificationMessage: 'Pesanan Anda telah selesai diproses oleh admin.',
    };
  }

  if (key === 'processing') {
    return {
      key,
      label: 'Diproses',
      progress: 70,
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
      notificationTitle: 'Pesanan Sedang Diproses!',
      notificationMessage: 'Admin sedang menyiapkan pesanan Anda.',
    };
  }

  if (key === 'review') {
    return {
      key,
      label: 'Review',
      progress: 85,
      badgeClass: 'bg-orange-100 text-orange-700 border-orange-200',
      notificationTitle: 'Pesanan Sedang Ditinjau',
      notificationMessage: 'Pesanan Anda sedang ditinjau oleh admin.',
    };
  }

  if (key === 'cancelled') {
    return {
      key,
      label: 'Batal',
      progress: 0,
      badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
      notificationTitle: 'Pesanan Dibatalkan',
      notificationMessage: 'Pesanan ini dibatalkan. Silakan hubungi WhatsApp admin untuk info lanjut.',
    };
  }

  return {
    key: 'pending',
    label: 'Menunggu',
    progress: 45,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    notificationTitle: 'Menunggu Konfirmasi Admin',
    notificationMessage: 'Pesanan tersimpan dan menunggu konfirmasi dari admin.',
  };
}

export function getPaymentStatusMeta(paymentStatus) {
  const normalized = String(paymentStatus || 'unpaid').toLowerCase().trim();
  if (normalized === 'paid' || normalized === 'sudah_bayar') {
    return {
      key: 'paid',
      isPaid: true,
      isPendingVerification: false,
      label: 'Sudah Bayar (Lunas)',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (normalized === 'pending_verification' || normalized === 'menunggu_verifikasi') {
    return {
      key: 'pending_verification',
      isPaid: false,
      isPendingVerification: true,
      label: 'Menunggu Verifikasi',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  return {
    key: 'unpaid',
    isPaid: false,
    isPendingVerification: false,
    label: 'Belum Bayar',
    badgeClass: 'bg-stone-100 text-stone-600 border-stone-200',
  };
}

export function parseOrderItems(order) {
  if (!order) return [];
  if (Array.isArray(order.items)) return order.items;
  if (typeof order.items_json !== 'string') return [];
  try {
    const parsed = JSON.parse(order.items_json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
