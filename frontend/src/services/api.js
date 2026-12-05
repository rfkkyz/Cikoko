import {
  FALLBACK_SETTINGS,
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  FALLBACK_SERVICES,
  FALLBACK_GALLERY,
} from '../data/fallbackData';

// API base URL - works both with Vite dev proxy (/api) and direct Apache URL
const API_BASE = '/api';

let cachedCsrfToken = null;

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {
      success: false,
      message: `Respons server tidak valid (HTTP ${res.status}).`,
    };
  }
}

export function clearCachedCsrfToken() {
  cachedCsrfToken = null;
}

export async function fetchAdminSession() {
  const res = await fetch(`${API_BASE}/admin_auth.php`, {
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const json = await parseJsonSafe(res);
  if (json.authenticated && json.csrf_token) {
    cachedCsrfToken = json.csrf_token;
  } else {
    cachedCsrfToken = null;
  }
  return json;
}

async function getCsrfToken(forceRefresh = false) {
  if (cachedCsrfToken && !forceRefresh) return cachedCsrfToken;
  const session = await fetchAdminSession();
  if (!session.authenticated || !session.csrf_token) {
    const err = new Error('Sesi admin berakhir. Silakan login kembali.');
    err.status = 401;
    throw err;
  }
  return session.csrf_token;
}

async function adminFetch(path, options = {}, errorMessage = 'Permintaan admin gagal.') {
  const method = String(options.method || 'GET').toUpperCase();
  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

  const runOnce = async (forceCsrfRefresh = false) => {
    const headers = new Headers(options.headers || {});
    if (isMutating) {
      const token = await getCsrfToken(forceCsrfRefresh);
      headers.set('X-CSRF-Token', token);
    }
    const res = await fetch(`${API_BASE}/${path}`, {
      credentials: 'same-origin',
      signal: AbortSignal.timeout(15000),
      ...options,
      headers,
    });
    const json = await parseJsonSafe(res);
    return { res, json };
  };

  let { res, json } = await runOnce(false);
  // Retry once automatically if CSRF token rotated after session refresh
  if (isMutating && res.status === 403 && String(json.message || '').includes('CSRF')) {
    cachedCsrfToken = null;
    ({ res, json } = await runOnce(true));
  }

  if (res.status === 401) {
    cachedCsrfToken = null;
    const err = new Error(json.message || 'Sesi admin berakhir. Silakan login kembali.');
    err.status = 401;
    throw err;
  }
  if (!res.ok || json.success === false) {
    const err = new Error(json.message || errorMessage);
    err.status = res.status;
    throw err;
  }
  return json;
}

export function parseBenefitsField(raw) {
  if (Array.isArray(raw)) {
    return raw.map((b) => String(b || '').trim()).filter(Boolean);
  }
  if (typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((b) => String(b || '').trim()).filter(Boolean);
      }
    } catch {
      // fall back to legacy delimiter parsing
    }
  }
  if (trimmed.includes('\n')) {
    return trimmed.split('\n').map((b) => b.trim()).filter(Boolean);
  }
  return trimmed.split(',').map((b) => b.trim()).filter(Boolean);
}

export async function fetchProducts(params = {}) {
  try {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'all') query.append('category', params.category);
    if (params.featured) query.append('featured', '1');
    if (params.bestseller) query.append('bestseller', '1');
    if (params.search) query.append('search', params.search);

    const qs = query.toString();
    const res = await fetch(`${API_BASE}/products.php${qs ? `?${qs}` : ''}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error('API error');
    const json = await parseJsonSafe(res);
    if (json.success && Array.isArray(json.data)) {
      return json.data;
    }
  } catch {
    // fallback only on network/server failure
  }

  let items = [...FALLBACK_PRODUCTS];
  if (params.category && params.category !== 'all') {
    items = items.filter((p) => p.category_slug === params.category || p.category_id === Number(params.category));
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    items = items.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }
  if (params.featured) items = items.filter((p) => p.is_featured);
  if (params.bestseller) items = items.filter((p) => p.is_bestseller);
  return items;
}

export async function fetchCategories() {
  try {
    const res = await fetch(`${API_BASE}/categories.php`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error('API error');
    const json = await parseJsonSafe(res);
    if (json.success && Array.isArray(json.data)) {
      return json.data;
    }
  } catch {
    // fallback only on network/server failure
  }
  return FALLBACK_CATEGORIES;
}

export async function fetchServices() {
  try {
    const res = await fetch(`${API_BASE}/services.php`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error('API error');
    const json = await parseJsonSafe(res);
    if (json.success && Array.isArray(json.data)) {
      return json.data.map((s) => ({
        ...s,
        benefits: parseBenefitsField(s.benefits),
      }));
    }
  } catch {
    // fallback only on network/server failure
  }
  return FALLBACK_SERVICES;
}

export async function fetchGallery(category = 'all') {
  try {
    const q = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
    const res = await fetch(`${API_BASE}/gallery.php${q}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error('API error');
    const json = await parseJsonSafe(res);
    if (json.success && Array.isArray(json.data)) {
      return json.data;
    }
  } catch {
    // fallback only on network/server failure
  }
  if (category && category !== 'all') {
    return FALLBACK_GALLERY.filter((g) => g.category.toLowerCase() === category.toLowerCase());
  }
  return FALLBACK_GALLERY;
}

export async function fetchSettings() {
  try {
    const res = await fetch(`${API_BASE}/settings.php`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error('API error');
    const json = await parseJsonSafe(res);
    if (json.success && json.data) {
      return { ...FALLBACK_SETTINGS, ...json.data };
    }
  } catch {
    // fallback
  }
  return FALLBACK_SETTINGS;
}

export async function submitOrder(orderData) {
  let res;
  try {
    res = await fetch(`${API_BASE}/orders.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    // Genuine network/offline failure — inform caller explicitly via offline: true
    const code = 'CIK-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);
    return {
      success: true,
      order_code: code,
      status: 'pending',
      payment_status: 'unpaid',
      offline: true,
      message: 'Koneksi server sedang offline. Lanjutkan konfirmasi pesanan lewat WhatsApp Admin.',
    };
  }

  const json = await parseJsonSafe(res);
  if (!res.ok || !json.success) {
    // Surface real validation / stock errors to the user instead of faking success!
    throw new Error(json.message || 'Gagal menyimpan pesanan. Periksa stok dan data Anda.');
  }
  return json;
}

export async function confirmOrderPayment(orderCode, paymentMethod = '', proofFile = null) {
  let fetchOptions;
  if (proofFile instanceof File) {
    const formData = new FormData();
    formData.append('action', 'confirm_payment');
    formData.append('order_code', orderCode);
    if (paymentMethod) formData.append('payment_method', paymentMethod);
    formData.append('proof', proofFile);
    fetchOptions = {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(20000),
    };
  } else {
    fetchOptions = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'confirm_payment',
        order_code: orderCode,
        payment_method: paymentMethod || '',
      }),
      signal: AbortSignal.timeout(8000),
    };
  }

  const res = await fetch(`${API_BASE}/orders.php`, fetchOptions);
  const json = await parseJsonSafe(res);
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Gagal mengonfirmasi pembayaran');
  }
  return json;
}

export async function fetchOrderByCode(orderCode) {
  const res = await fetch(
    `${API_BASE}/orders.php?order_code=${encodeURIComponent(orderCode)}`,
    { signal: AbortSignal.timeout(5000) }
  );
  const json = await parseJsonSafe(res);
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Pesanan tidak ditemukan');
  }
  return json.data;
}

export async function fetchTrackedOrders(orderCodes = []) {
  const cleaned = orderCodes.map((c) => String(c || '').trim()).filter(Boolean);
  if (cleaned.length === 0) return [];
  const res = await fetch(
    `${API_BASE}/orders.php?codes=${encodeURIComponent(cleaned.join(','))}`,
    { signal: AbortSignal.timeout(5000) }
  );
  const json = await parseJsonSafe(res);
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Gagal memuat status pesanan');
  }
  return Array.isArray(json.data) ? json.data : [];
}

export async function updateOrderStatus(payload) {
  return adminFetch(
    'orders.php',
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Gagal memperbarui status pesanan'
  );
}

export async function submitInquiry(inquiryData) {
  let res;
  try {
    res = await fetch(`${API_BASE}/inquiries.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inquiryData),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return {
      success: true,
      offline: true,
      message: 'Server sedang offline. Silakan kirim pesan Anda langsung via WhatsApp Admin.',
    };
  }

  const json = await parseJsonSafe(res);
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Gagal mengirim pesan. Periksa data formulir Anda.');
  }
  return json;
}

export async function checkDatabaseStatus() {
  try {
    const res = await fetch(`${API_BASE}/status.php`, {
      credentials: 'same-origin',
      signal: AbortSignal.timeout(4000),
    });
    const json = await parseJsonSafe(res);
    if (res.status === 401) {
      return {
        success: false,
        database: 'cikoko_collection',
        status: 'unauthorized',
        message: 'Login admin diperlukan untuk mengecek status database.',
      };
    }
    if (!res.ok) throw new Error(json.message || 'Server error');
    return json;
  } catch {
    return {
      success: false,
      database: 'cikoko_collection',
      status: 'offline/fallback',
      message: 'Database tidak dapat dihubungi',
    };
  }
}

export async function fetchOrders() {
  const json = await adminFetch('orders.php', { method: 'GET' }, 'Gagal memuat daftar pesanan.');
  return Array.isArray(json.data) ? json.data : [];
}

export async function fetchInquiries() {
  const json = await adminFetch('inquiries.php', { method: 'GET' }, 'Gagal memuat pesan masuk.');
  return Array.isArray(json.data) ? json.data : [];
}

export async function updateInquiryStatus(id, status) {
  return adminFetch(
    'inquiries.php',
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    },
    'Gagal memperbarui status pesan.'
  );
}

export async function deleteInquiry(id) {
  return adminFetch(
    `inquiries.php?id=${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Gagal menghapus pesan.'
  );
}

export async function createProduct(productData) {
  return adminFetch(
    'products.php',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData),
    },
    'Gagal menambahkan produk'
  );
}

export async function updateProduct(id, productData) {
  return adminFetch(
    `products.php?id=${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData),
    },
    'Gagal memperbarui produk'
  );
}

export async function deleteProduct(id) {
  return adminFetch(
    `products.php?id=${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Gagal menghapus produk'
  );
}

export async function saveProductVariant(productId, variant, sortOrder) {
  const formData = new FormData();
  formData.append('product_id', String(productId));
  formData.append('color_name', variant.label.trim());
  formData.append('color_hex', variant.hex);
  formData.append('sort_order', String(sortOrder));
  if (variant.stock !== undefined && variant.stock !== null && variant.stock !== '') {
    formData.append('stock', String(Math.max(0, parseInt(variant.stock, 10) || 0)));
  }
  if (variant.id) formData.append('id', String(variant.id));

  (variant.images || []).forEach((image) => {
    if (image.id) {
      formData.append('existing_image_ids[]', String(image.id));
    } else if (image.url) {
      formData.append('image_urls[]', image.url);
    }
  });
  (variant.files || []).forEach((file) => formData.append('images[]', file));

  return adminFetch(
    'product_variants.php',
    {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(30000),
    },
    'Gagal menyimpan varian warna'
  );
}

export async function updateVariantStock(payload) {
  return adminFetch(
    'product_variants.php',
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Gagal memperbarui stok varian'
  );
}

export async function deleteProductVariant(id) {
  return adminFetch(
    `product_variants.php?id=${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Gagal menghapus varian warna'
  );
}

export async function fetchAdminContentSettings() {
  const json = await adminFetch('site_settings.php', { method: 'GET' }, 'Gagal memuat konten website.');
  return json.data;
}

export async function saveAdminContentSetting(key, value) {
  return adminFetch(
    'site_settings.php',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value }),
    },
    'Gagal menyimpan konten website.'
  );
}

export async function saveAdminProfileSettings(settingsMap) {
  return adminFetch(
    'site_settings.php',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: settingsMap }),
    },
    'Gagal menyimpan profil toko.'
  );
}

export async function uploadSiteMedia(file) {
  const formData = new FormData();
  formData.append('image', file);
  const json = await adminFetch(
    'site_media.php',
    {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(20000),
    },
    'Gagal mengunggah foto website.'
  );
  return json.image_url;
}

export async function fetchGalleryForAdmin() {
  const json = await adminFetch('gallery.php', { method: 'GET' }, 'Gagal memuat galeri.');
  return json.data;
}

export async function saveGalleryItem(item) {
  const json = await adminFetch(
    'gallery.php',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    },
    'Gagal menyimpan foto galeri.'
  );
  return json.data;
}

export async function reorderGalleryItems(ids) {
  return adminFetch(
    'gallery.php',
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: ids }),
    },
    'Gagal menyimpan urutan galeri.'
  );
}

export async function deleteGalleryItem(id) {
  return adminFetch(
    `gallery.php?id=${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Gagal menghapus foto galeri.'
  );
}

export async function fetchServicesForAdmin() {
  const json = await adminFetch('services.php', { method: 'GET' }, 'Gagal memuat layanan.');
  return json.data.map((service) => ({
    ...service,
    benefits: parseBenefitsField(service.benefits),
  }));
}

export async function saveServiceItem(item) {
  const json = await adminFetch(
    'services.php',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    },
    'Gagal menyimpan layanan.'
  );
  return {
    ...json.data,
    benefits: parseBenefitsField(json.data.benefits),
  };
}

export async function reorderServiceItems(ids) {
  return adminFetch(
    'services.php',
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: ids }),
    },
    'Gagal menyimpan urutan layanan.'
  );
}

export async function deleteServiceItem(id) {
  return adminFetch(
    `services.php?id=${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Gagal menghapus layanan.'
  );
}

export async function saveCategoryItem(item) {
  return adminFetch(
    'categories.php',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    },
    'Gagal menyimpan kategori.'
  );
}

export async function deleteCategoryItem(id) {
  return adminFetch(
    `categories.php?id=${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Gagal menghapus kategori.'
  );
}
