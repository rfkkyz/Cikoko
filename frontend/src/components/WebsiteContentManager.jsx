import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { FALLBACK_SETTINGS } from '../data/fallbackData';
import {
  DEFAULT_GALLERY_CONTENT,
  DEFAULT_HERO_CONTENT,
  DEFAULT_PROMO_CONTENT,
  DEFAULT_SERVICES_CONTENT,
  readWebsiteContent,
} from '../data/websiteContent';
import {
  deleteGalleryItem,
  deleteServiceItem,
  fetchAdminContentSettings,
  fetchGalleryForAdmin,
  fetchServicesForAdmin,
  reorderGalleryItems,
  reorderServiceItems,
  saveAdminContentSetting,
  saveAdminProfileSettings,
  saveGalleryItem,
  saveServiceItem,
  uploadSiteMedia,
} from '../services/api';

const TABS = [
  { id: 'profile', label: 'Profil & Pembayaran' },
  { id: 'hero', label: 'Hero & Slide' },
  { id: 'promo', label: 'Promo' },
  { id: 'gallery', label: 'Galeri' },
  { id: 'services', label: 'Layanan' },
];

const ICON_OPTIONS = ['ShoppingBag', 'CalendarCheck', 'Coffee', 'Home', 'Wrench', 'Sparkles'];
const GALLERY_CATEGORIES = ['Product', 'Event', 'Cafe', 'Home'];
const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const PROFILE_KEYS = [
  'site_name',
  'tagline',
  'address',
  'phone',
  'whatsapp',
  'instagram',
  'email',
  'operational_hours',
  'google_maps_url',
  'shopee',
  'tokopedia',
  'tiktok',
  'bank_name',
  'bank_account_number',
  'bank_account_holder',
  'qris_info',
  'qris_image_url',
];

function extractProfileSettings(raw) {
  const result = {};
  PROFILE_KEYS.forEach((key) => {
    result[key] = raw?.[key] ?? FALLBACK_SETTINGS[key] ?? '';
  });
  return result;
}

function moveItem(items, index, offset) {
  const destination = index + offset;
  if (destination < 0 || destination >= items.length) return items;
  const reordered = [...items];
  [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
  return reordered;
}

function toSlug(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizeSlugTyping(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
}

function TextField({ label, value, onChange, onBlur, required = false, type = 'text', placeholder = '' }) {
  return (
    <label className="block min-w-0">
      <span className="block text-xs font-bold text-neutral-700 mb-1">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      <input
        type={type}
        value={value ?? ''}
        required={required}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className="w-full min-w-0 px-3 py-2.5 rounded-xl border border-amber-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
      />
    </label>
  );
}

function TextAreaField({ label, value, onChange, rows = 3, required = false, placeholder = '' }) {
  return (
    <label className="block min-w-0">
      <span className="block text-xs font-bold text-neutral-700 mb-1">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      <textarea
        value={value ?? ''}
        required={required}
        rows={rows}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0 px-3 py-2.5 rounded-xl border border-amber-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-y"
      />
    </label>
  );
}

function ImageField({ value, onChange, onUpload, uploading, label = 'Foto' }) {
  return (
    <div className="space-y-2">
      <TextField label={`${label} — URL/path`} value={value} onChange={onChange} placeholder="/products/foto.jpg" />
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <img
            src={value}
            alt={`Pratinjau ${label.toLowerCase()}`}
            className="w-24 h-20 rounded-lg border border-amber-100 bg-stone-50 object-contain"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = '/logo.png';
            }}
          />
        ) : (
          <div className="w-24 h-20 rounded-lg border border-dashed border-amber-200 bg-white flex items-center justify-center text-[10px] text-neutral-400">
            Belum ada foto
          </div>
        )}
        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 text-xs font-bold text-neutral-700 cursor-pointer">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4 text-amber-700" />}
          {uploading ? 'Mengunggah...' : 'Unggah foto'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onUpload(file);
              event.target.value = '';
            }}
          />
        </label>
        <span className="text-[11px] text-neutral-500">JPG, PNG, WebP · maksimal 2 MB</span>
      </div>
    </div>
  );
}

function ReorderButtons({ onMoveUp, onMoveDown, canMoveUp, canMoveDown }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Pindah ke atas"
        disabled={!canMoveUp}
        onClick={onMoveUp}
        className="p-2 rounded-lg border border-amber-200 text-amber-800 hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <ArrowUp className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Pindah ke bawah"
        disabled={!canMoveDown}
        onClick={onMoveDown}
        className="p-2 rounded-lg border border-amber-200 text-amber-800 hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <ArrowDown className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function WebsiteContentManager({ onSettingsUpdated }) {
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [uploadingKey, setUploadingKey] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [profileSettings, setProfileSettings] = useState(() => extractProfileSettings(FALLBACK_SETTINGS));
  const [heroContent, setHeroContent] = useState(DEFAULT_HERO_CONTENT);
  const [promoContent, setPromoContent] = useState(DEFAULT_PROMO_CONTENT);
  const [galleryContent, setGalleryContent] = useState(DEFAULT_GALLERY_CONTENT);
  const [servicesContent, setServicesContent] = useState(DEFAULT_SERVICES_CONTENT);
  const [galleryItems, setGalleryItems] = useState([]);
  const [serviceItems, setServiceItems] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAdminContentSettings(),
      fetchGalleryForAdmin(),
      fetchServicesForAdmin(),
    ])
      .then(([settings, gallery, services]) => {
        if (!active) return;
        setProfileSettings(extractProfileSettings(settings));
        setHeroContent(readWebsiteContent(settings, 'hero_content', DEFAULT_HERO_CONTENT));
        setPromoContent(readWebsiteContent(settings, 'promo_content', DEFAULT_PROMO_CONTENT));
        setGalleryContent(readWebsiteContent(settings, 'gallery_content', DEFAULT_GALLERY_CONTENT));
        setServicesContent(readWebsiteContent(settings, 'services_content', DEFAULT_SERVICES_CONTENT));
        setGalleryItems(
          gallery.map((item) => ({
            ...item,
            id: Number(item.id),
            _localKey: `gal-${item.id}`,
            sort_order: Number(item.sort_order || 0),
          }))
        );
        setServiceItems(
          services.map((item) => ({
            ...item,
            id: Number(item.id),
            _localKey: `srv-${item.id}`,
            benefitsText: Array.isArray(item.benefits) ? item.benefits.join('\n') : String(item.benefits || ''),
            sort_order: Number(item.sort_order || 0),
          }))
        );
      })
      .catch((error) => {
        if (active) setFeedback({ type: 'error', text: error.message || 'Konten website gagal dimuat.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const saveProfile = async () => {
    if (!profileSettings.site_name.trim() || !profileSettings.whatsapp.trim() || !profileSettings.address.trim()) {
      setFeedback({ type: 'error', text: 'Nama toko, nomor WhatsApp, dan alamat wajib diisi.' });
      return;
    }
    setSaving('profile');
    setFeedback(null);
    try {
      await saveAdminProfileSettings(profileSettings);
      onSettingsUpdated?.();
      setFeedback({ type: 'success', text: 'Profil toko & info pembayaran berhasil disimpan.' });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Profil toko gagal disimpan.' });
    } finally {
      setSaving('');
    }
  };

  const saveSetting = async (key, value, label) => {
    if (key === 'hero_content') {
      if (!String(value.title || '').trim() || !String(value.description || '').trim()) {
        setFeedback({ type: 'error', text: 'Judul utama dan deskripsi Hero wajib diisi.' });
        return;
      }
      const invalidSlide = (value.slides || []).find(
        (s) => !String(s.title || '').trim() || !String(s.image || '').trim()
      );
      if (invalidSlide) {
        setFeedback({ type: 'error', text: 'Setiap slide Hero wajib memiliki judul dan foto.' });
        return;
      }
    }
    if (key === 'promo_content') {
      if (!String(value.title || '').trim() || !String(value.description || '').trim() || !String(value.button_url || '').trim()) {
        setFeedback({ type: 'error', text: 'Judul promo, keterangan, dan tautan tombol wajib diisi.' });
        return;
      }
    }

    setSaving(key);
    setFeedback(null);
    try {
      await saveAdminContentSetting(key, JSON.stringify(value));
      onSettingsUpdated?.();
      setFeedback({ type: 'success', text: `Konten ${label} berhasil disimpan.` });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || `Konten ${label} gagal disimpan.` });
    } finally {
      setSaving('');
    }
  };

  const uploadImage = async (key, file, onUploaded) => {
    if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
      setFeedback({ type: 'error', text: `Format foto harus JPG, PNG, atau WebP: ${file.name}.` });
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setFeedback({ type: 'error', text: `Ukuran foto maksimal 2 MB: ${file.name}.` });
      return;
    }

    setUploadingKey(key);
    setFeedback(null);
    try {
      const imageUrl = await uploadSiteMedia(file);
      onUploaded(imageUrl);
      setFeedback({ type: 'success', text: `Foto ${file.name} berhasil diunggah.` });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || `Foto ${file.name} gagal diunggah.` });
    } finally {
      setUploadingKey('');
    }
  };

  const persistGalleryOrder = async (items, { silentMessage = false } = {}) => {
    setGalleryItems(items.map((item, idx) => ({ ...item, sort_order: idx })));
    const savedIds = items.filter((item) => item.id).map((item) => item.id);
    if (savedIds.length === 0) return;

    setSaving('gallery-order');
    if (!silentMessage) setFeedback(null);
    try {
      await reorderGalleryItems(savedIds);
      if (!silentMessage) {
        setFeedback({ type: 'success', text: 'Urutan galeri berhasil disimpan.' });
      }
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Urutan galeri gagal disimpan.' });
    } finally {
      setSaving('');
    }
  };

  const persistServiceOrder = async (items, { silentMessage = false } = {}) => {
    setServiceItems(items.map((item, idx) => ({ ...item, sort_order: idx })));
    const savedIds = items.filter((item) => item.id).map((item) => item.id);
    if (savedIds.length === 0) return;

    setSaving('services-order');
    if (!silentMessage) setFeedback(null);
    try {
      await reorderServiceItems(savedIds);
      if (!silentMessage) {
        setFeedback({ type: 'success', text: 'Urutan layanan berhasil disimpan.' });
      }
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Urutan layanan gagal disimpan.' });
    } finally {
      setSaving('');
    }
  };

  const saveGallery = async (item, index) => {
    if (!String(item.title || '').trim() || !String(item.image_url || '').trim()) {
      setFeedback({ type: 'error', text: 'Judul dan foto galeri wajib diisi sebelum disimpan.' });
      return;
    }

    const key = `gallery-${item._localKey}`;
    setSaving(key);
    setFeedback(null);
    try {
      const saved = await saveGalleryItem({ ...item, sort_order: index });
      setGalleryItems((current) =>
        current.map((entry, entryIndex) =>
          entryIndex === index
            ? { ...saved, id: Number(saved.id), _localKey: `gal-${saved.id}`, sort_order: Number(saved.sort_order ?? index) }
            : entry
        )
      );
      setFeedback({ type: 'success', text: 'Foto galeri berhasil disimpan.' });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Foto galeri gagal disimpan.' });
    } finally {
      setSaving('');
    }
  };

  const removeGallery = async (item, index) => {
    const key = `gallery-${item._localKey}`;
    if (item.id) {
      setSaving(key);
      setFeedback(null);
      try {
        await deleteGalleryItem(item.id);
      } catch (error) {
        setFeedback({ type: 'error', text: error.message || 'Foto galeri gagal dihapus.' });
        setSaving('');
        return;
      }
    }
    const remaining = galleryItems.filter((_, itemIndex) => itemIndex !== index);
    if (item.id) {
      await persistGalleryOrder(remaining, { silentMessage: true });
    } else {
      setGalleryItems(remaining);
    }
    setFeedback({ type: 'success', text: 'Foto galeri berhasil dihapus.' });
    setSaving('');
  };

  const saveService = async (item, index) => {
    const normalizedSlug = toSlug(item.slug || item.title);
    if (!String(item.title || '').trim() || !normalizedSlug || !String(item.summary || '').trim() || !String(item.description || '').trim()) {
      setFeedback({ type: 'error', text: 'Nama layanan, slug, ringkasan, dan deskripsi wajib diisi.' });
      return;
    }

    const benefitsArray = String(item.benefitsText || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const key = `service-${item._localKey}`;
    setSaving(key);
    setFeedback(null);
    try {
      const saved = await saveServiceItem({
        ...item,
        slug: normalizedSlug,
        benefits: benefitsArray,
        sort_order: index,
      });
      setServiceItems((current) =>
        current.map((entry, entryIndex) =>
          entryIndex === index
            ? {
                ...saved,
                id: Number(saved.id),
                _localKey: `srv-${saved.id}`,
                benefitsText: Array.isArray(saved.benefits) ? saved.benefits.join('\n') : '',
              }
            : entry
        )
      );
      setFeedback({ type: 'success', text: 'Layanan berhasil disimpan.' });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Layanan gagal disimpan.' });
    } finally {
      setSaving('');
    }
  };

  const removeService = async (item, index) => {
    const key = `service-${item._localKey}`;
    if (item.id) {
      setSaving(key);
      setFeedback(null);
      try {
        await deleteServiceItem(item.id);
      } catch (error) {
        setFeedback({ type: 'error', text: error.message || 'Layanan gagal dihapus.' });
        setSaving('');
        return;
      }
    }
    const remaining = serviceItems.filter((_, itemIndex) => itemIndex !== index);
    if (item.id) {
      await persistServiceOrder(remaining, { silentMessage: true });
    } else {
      setServiceItems(remaining);
    }
    setFeedback({ type: 'success', text: 'Layanan berhasil dihapus.' });
    setSaving('');
  };

  const updateGalleryItem = (index, key, value) => {
    setGalleryItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item))
    );
  };

  const updateServiceItem = (index, key, value) => {
    setServiceItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item))
    );
  };

  const renderProfileEditor = () => (
    <div className="space-y-5">
      <article className="rounded-2xl border border-amber-100 bg-[#fffdf5] p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Profil Toko & Kontak Resmi</h3>
          <p className="text-xs text-neutral-500 mt-1">
            Perubahan di sini langsung tampil di Navbar, Footer, Kontak, Keranjang, dan pesan WhatsApp.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label="Nama Toko / Brand"
            value={profileSettings.site_name}
            onChange={(value) => setProfileSettings((c) => ({ ...c, site_name: value }))}
            required
          />
          <TextField
            label="Tagline"
            value={profileSettings.tagline}
            onChange={(value) => setProfileSettings((c) => ({ ...c, tagline: value }))}
          />
          <TextField
            label="No. Telepon Tampilan"
            value={profileSettings.phone}
            onChange={(value) => setProfileSettings((c) => ({ ...c, phone: value }))}
            placeholder="087748458080"
          />
          <TextField
            label="No. WhatsApp (Format 628...)"
            value={profileSettings.whatsapp}
            onChange={(value) => setProfileSettings((c) => ({ ...c, whatsapp: value }))}
            placeholder="6287748458080"
            required
          />
          <TextField
            label="Jam Operasional"
            value={profileSettings.operational_hours}
            onChange={(value) => setProfileSettings((c) => ({ ...c, operational_hours: value }))}
            placeholder="Senin - Minggu, 10.00 - 19.00 WIB"
          />
          <TextField
            label="Email Bisnis"
            type="email"
            value={profileSettings.email}
            onChange={(value) => setProfileSettings((c) => ({ ...c, email: value }))}
          />
        </div>
        <TextAreaField
          label="Alamat Workshop / Toko"
          value={profileSettings.address}
          onChange={(value) => setProfileSettings((c) => ({ ...c, address: value }))}
          rows={2}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label="Tautan Google Maps"
            value={profileSettings.google_maps_url}
            onChange={(value) => setProfileSettings((c) => ({ ...c, google_maps_url: value }))}
          />
          <TextField
            label="Username Instagram"
            value={profileSettings.instagram}
            onChange={(value) => setProfileSettings((c) => ({ ...c, instagram: value }))}
            placeholder="@beanbagcikoko"
          />
          <TextField
            label="Tautan Shopee"
            value={profileSettings.shopee}
            onChange={(value) => setProfileSettings((c) => ({ ...c, shopee: value }))}
          />
          <TextField
            label="Tautan Tokopedia"
            value={profileSettings.tokopedia}
            onChange={(value) => setProfileSettings((c) => ({ ...c, tokopedia: value }))}
          />
          <TextField
            label="Tautan TikTok"
            value={profileSettings.tiktok}
            onChange={(value) => setProfileSettings((c) => ({ ...c, tiktok: value }))}
          />
        </div>
      </article>

      <article className="rounded-2xl border border-amber-100 bg-white p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Informasi Pembayaran (Transfer Bank & QRIS)</h3>
          <p className="text-xs text-neutral-500 mt-1">
            Ditampilkan ke pelanggan pada langkah pembayaran di keranjang setelah checkout.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <TextField
            label="Nama Bank"
            value={profileSettings.bank_name}
            onChange={(value) => setProfileSettings((c) => ({ ...c, bank_name: value }))}
            placeholder="BCA / Mandiri / BRI"
          />
          <TextField
            label="Nomor Rekening"
            value={profileSettings.bank_account_number}
            onChange={(value) => setProfileSettings((c) => ({ ...c, bank_account_number: value }))}
            placeholder="1234567890"
          />
          <TextField
            label="Atas Nama Rekening"
            value={profileSettings.bank_account_holder}
            onChange={(value) => setProfileSettings((c) => ({ ...c, bank_account_holder: value }))}
            placeholder="Cikoko Collection"
          />
        </div>
        <TextAreaField
          label="Instruksi Pembayaran QRIS / E-Wallet"
          value={profileSettings.qris_info}
          onChange={(value) => setProfileSettings((c) => ({ ...c, qris_info: value }))}
          rows={2}
        />
        <ImageField
          label="Foto QRIS Resmi (Opsional)"
          value={profileSettings.qris_image_url}
          uploading={uploadingKey === 'profile-qris'}
          onChange={(value) => setProfileSettings((c) => ({ ...c, qris_image_url: value }))}
          onUpload={(file) =>
            uploadImage('profile-qris', file, (qris_image_url) =>
              setProfileSettings((c) => ({ ...c, qris_image_url }))
            )
          }
        />
        <SaveButton
          label="Simpan Profil & Info Pembayaran"
          busy={saving === 'profile'}
          onClick={saveProfile}
        />
      </article>
    </div>
  );

  const renderHeroEditor = () => (
    <div className="space-y-5">
      <article className="rounded-2xl border border-amber-100 bg-[#fffdf5] p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Teks utama Hero</h3>
          <p className="text-xs text-neutral-500 mt-1">Atur headline, keterangan, serta tombol pada bagian paling atas beranda.</p>
        </div>
        <TextField
          label="Badge"
          value={heroContent.badge}
          onChange={(value) => setHeroContent((current) => ({ ...current, badge: value }))}
        />
        <TextAreaField
          label="Judul utama (gunakan baris baru untuk pindah baris)"
          value={heroContent.title}
          onChange={(value) => setHeroContent((current) => ({ ...current, title: value }))}
          rows={2}
          required
        />
        <TextAreaField
          label="Deskripsi"
          value={heroContent.description}
          onChange={(value) => setHeroContent((current) => ({ ...current, description: value }))}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label="Teks tombol utama"
            value={heroContent.primary_button}
            onChange={(value) => setHeroContent((current) => ({ ...current, primary_button: value }))}
          />
          <TextField
            label="Teks tombol layanan"
            value={heroContent.secondary_button}
            onChange={(value) => setHeroContent((current) => ({ ...current, secondary_button: value }))}
          />
        </div>
        <SaveButton
          label="Simpan teks Hero"
          busy={saving === 'hero_content'}
          onClick={() => saveSetting('hero_content', heroContent, 'Hero')}
        />
      </article>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Foto dan urutan slide</h3>
          <p className="text-xs text-neutral-500 mt-1">Foto akan ditampilkan utuh, tanpa dipotong.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setHeroContent((current) => ({
              ...current,
              slides: [
                ...current.slides,
                {
                  id: `hero-${Date.now()}`,
                  tag: 'Koleksi Cikoko',
                  title: 'Judul slide baru',
                  image: '',
                  fallback: '/logo.png',
                },
              ],
            }))
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-neutral-950 text-xs font-extrabold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Slide
        </button>
      </div>

      {heroContent.slides.map((slide, index) => (
        <article key={slide.id || index} className="rounded-2xl border border-amber-100 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold">Slide {index + 1}</h4>
            <div className="flex items-center gap-2">
              <ReorderButtons
                canMoveUp={index > 0}
                canMoveDown={index < heroContent.slides.length - 1}
                onMoveUp={() => setHeroContent((current) => ({ ...current, slides: moveItem(current.slides, index, -1) }))}
                onMoveDown={() => setHeroContent((current) => ({ ...current, slides: moveItem(current.slides, index, 1) }))}
              />
              <button
                type="button"
                aria-label={`Hapus slide ${index + 1}`}
                disabled={heroContent.slides.length <= 1}
                onClick={() =>
                  setHeroContent((current) => ({
                    ...current,
                    slides: current.slides.filter((_, slideIndex) => slideIndex !== index),
                  }))
                }
                className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField
              label="Label kecil"
              value={slide.tag}
              onChange={(value) =>
                setHeroContent((current) => ({
                  ...current,
                  slides: current.slides.map((item, itemIndex) => (itemIndex === index ? { ...item, tag: value } : item)),
                }))
              }
              required
            />
            <TextField
              label="Judul pada kartu slide"
              value={slide.title}
              onChange={(value) =>
                setHeroContent((current) => ({
                  ...current,
                  slides: current.slides.map((item, itemIndex) => (itemIndex === index ? { ...item, title: value } : item)),
                }))
              }
              required
            />
          </div>
          <ImageField
            label="Foto Hero"
            value={slide.image}
            uploading={uploadingKey === `hero-slide-${slide.id || index}`}
            onChange={(value) =>
              setHeroContent((current) => ({
                ...current,
                slides: current.slides.map((item, itemIndex) => (itemIndex === index ? { ...item, image: value } : item)),
              }))
            }
            onUpload={(file) =>
              uploadImage(`hero-slide-${slide.id || index}`, file, (image) =>
                setHeroContent((current) => ({
                  ...current,
                  slides: current.slides.map((item, itemIndex) => (itemIndex === index ? { ...item, image } : item)),
                }))
              )
            }
          />
        </article>
      ))}

      <SaveButton
        label="Simpan foto & urutan slide"
        busy={saving === 'hero_content'}
        onClick={() => saveSetting('hero_content', heroContent, 'foto dan slide Hero')}
      />
    </div>
  );

  const renderPromoEditor = () => (
    <article className="rounded-2xl border border-amber-100 bg-[#fffdf5] p-4 sm:p-5 space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-neutral-900">Banner Promo</h3>
        <p className="text-xs text-neutral-500 mt-1">Edit judul, keterangan, tautan tombol, foto, dan tulisan diskon.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextField label="Label kecil" value={promoContent.eyebrow} onChange={(value) => setPromoContent((current) => ({ ...current, eyebrow: value }))} />
        <TextField label="Judul promo" value={promoContent.title} onChange={(value) => setPromoContent((current) => ({ ...current, title: value }))} required />
      </div>
      <TextAreaField label="Keterangan promo" value={promoContent.description} onChange={(value) => setPromoContent((current) => ({ ...current, description: value }))} required />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextField label="Teks tombol" value={promoContent.button_text} onChange={(value) => setPromoContent((current) => ({ ...current, button_text: value }))} />
        <TextField label="Tautan tombol" value={promoContent.button_url} onChange={(value) => setPromoContent((current) => ({ ...current, button_url: value }))} required />
        <TextField label="Tulisan diskon" value={promoContent.discount} onChange={(value) => setPromoContent((current) => ({ ...current, discount: value }))} />
        <TextField label="Label diskon" value={promoContent.discount_label} onChange={(value) => setPromoContent((current) => ({ ...current, discount_label: value }))} />
      </div>
      <ImageField
        label="Foto Promo"
        value={promoContent.image_url}
        uploading={uploadingKey === 'promo'}
        onChange={(value) => setPromoContent((current) => ({ ...current, image_url: value }))}
        onUpload={(file) => uploadImage('promo', file, (image_url) => setPromoContent((current) => ({ ...current, image_url })))}
      />
      <SaveButton
        label="Simpan Banner Promo"
        busy={saving === 'promo_content'}
        onClick={() => saveSetting('promo_content', promoContent, 'banner promo')}
      />
    </article>
  );

  const renderGalleryEditor = () => (
    <div className="space-y-5">
      <article className="rounded-2xl border border-amber-100 bg-[#fffdf5] p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Judul dan profil Galeri</h3>
          <p className="text-xs text-neutral-500 mt-1">Atur bagian Instagram dan judul galeri inspirasi.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField label="Label bagian" value={galleryContent.eyebrow} onChange={(value) => setGalleryContent((current) => ({ ...current, eyebrow: value }))} />
          <TextField label="Judul galeri" value={galleryContent.title} onChange={(value) => setGalleryContent((current) => ({ ...current, title: value }))} />
          <TextField label="Nama Instagram" value={galleryContent.instagram_handle} onChange={(value) => setGalleryContent((current) => ({ ...current, instagram_handle: value }))} />
          <TextField label="Tautan Instagram" value={galleryContent.instagram_url} onChange={(value) => setGalleryContent((current) => ({ ...current, instagram_url: value }))} />
          <TextField label="Teks statistik Instagram" value={galleryContent.instagram_stats} onChange={(value) => setGalleryContent((current) => ({ ...current, instagram_stats: value }))} />
          <TextField label="Teks tombol Instagram" value={galleryContent.instagram_button} onChange={(value) => setGalleryContent((current) => ({ ...current, instagram_button: value }))} />
        </div>
        <SaveButton
          label="Simpan judul Galeri"
          busy={saving === 'gallery_content'}
          onClick={() => saveSetting('gallery_content', galleryContent, 'judul galeri')}
        />
      </article>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Foto Galeri ({galleryItems.length})</h3>
          <p className="text-xs text-neutral-500 mt-1">Tambah foto asli, edit keterangan, atur kategori, dan ubah urutan tampil.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setGalleryItems((current) => [
              ...current,
              {
                id: null,
                _localKey: `new-gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                title: '',
                category: 'Product',
                image_url: '',
                caption: '',
                location: '',
                sort_order: current.length,
              },
            ])
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-neutral-950 text-xs font-extrabold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Foto
        </button>
      </div>

      {galleryItems.map((item, index) => (
        <article key={item._localKey} className="rounded-2xl border border-amber-100 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold">Foto {index + 1}</h4>
            <div className="flex items-center gap-2">
              <ReorderButtons
                canMoveUp={index > 0}
                canMoveDown={index < galleryItems.length - 1}
                onMoveUp={() => persistGalleryOrder(moveItem(galleryItems, index, -1))}
                onMoveDown={() => persistGalleryOrder(moveItem(galleryItems, index, 1))}
              />
              <button
                type="button"
                aria-label={`Hapus foto galeri ${index + 1}`}
                onClick={() => removeGallery(item, index)}
                disabled={saving === `gallery-${item._localKey}`}
                className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField label="Judul foto" value={item.title} onChange={(value) => updateGalleryItem(index, 'title', value)} required />
            <label className="block">
              <span className="block text-xs font-bold text-neutral-700 mb-1">Kategori</span>
              <select
                value={item.category}
                onChange={(event) => updateGalleryItem(index, 'category', event.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-amber-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                {GALLERY_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <TextField label="Lokasi" value={item.location} onChange={(value) => updateGalleryItem(index, 'location', value)} />
            <TextAreaField label="Keterangan foto" value={item.caption} onChange={(value) => updateGalleryItem(index, 'caption', value)} rows={2} />
          </div>
          <ImageField
            label="Foto Galeri"
            value={item.image_url}
            uploading={uploadingKey === `gallery-${item._localKey}`}
            onChange={(value) => updateGalleryItem(index, 'image_url', value)}
            onUpload={(file) =>
              uploadImage(`gallery-${item._localKey}`, file, (image_url) =>
                updateGalleryItem(index, 'image_url', image_url)
              )
            }
          />
          <SaveButton
            label={item.id ? 'Simpan Perubahan Foto' : 'Simpan Foto Baru'}
            busy={saving === `gallery-${item._localKey}`}
            onClick={() => saveGallery(item, index)}
          />
        </article>
      ))}
    </div>
  );

  const renderServicesEditor = () => (
    <div className="space-y-5">
      <article className="rounded-2xl border border-amber-100 bg-[#fffdf5] p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Judul dan tombol Layanan</h3>
          <p className="text-xs text-neutral-500 mt-1">Atur pengantar layanan dan tombol konsultasi WhatsApp.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField label="Label bagian" value={servicesContent.eyebrow} onChange={(value) => setServicesContent((current) => ({ ...current, eyebrow: value }))} />
          <TextField label="Judul layanan" value={servicesContent.title} onChange={(value) => setServicesContent((current) => ({ ...current, title: value }))} />
          <TextField label="Teks tombol" value={servicesContent.button_text} onChange={(value) => setServicesContent((current) => ({ ...current, button_text: value }))} />
          <TextField label="Nomor WhatsApp (format internasional)" value={servicesContent.whatsapp_number} onChange={(value) => setServicesContent((current) => ({ ...current, whatsapp_number: value }))} />
          <TextField label="Pertanyaan sebelum tombol" value={servicesContent.contact_prompt} onChange={(value) => setServicesContent((current) => ({ ...current, contact_prompt: value }))} />
        </div>
        <TextAreaField label="Pengantar layanan" value={servicesContent.description} onChange={(value) => setServicesContent((current) => ({ ...current, description: value }))} />
        <SaveButton
          label="Simpan judul Layanan"
          busy={saving === 'services_content'}
          onClick={() => saveSetting('services_content', servicesContent, 'judul layanan')}
        />
      </article>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Daftar Layanan ({serviceItems.length})</h3>
          <p className="text-xs text-neutral-500 mt-1">Edit teks, keunggulan, ikon, dan urutan kartu layanan.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setServiceItems((current) => [
              ...current,
              {
                id: null,
                _localKey: `new-srv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                title: '',
                slug: '',
                summary: '',
                description: '',
                target_market: '',
                benefits: [],
                benefitsText: '',
                icon: 'Sparkles',
                sort_order: current.length,
              },
            ])
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-neutral-950 text-xs font-extrabold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Layanan
        </button>
      </div>

      {serviceItems.map((item, index) => (
        <article key={item._localKey} className="rounded-2xl border border-amber-100 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold">Layanan {index + 1}</h4>
            <div className="flex items-center gap-2">
              <ReorderButtons
                canMoveUp={index > 0}
                canMoveDown={index < serviceItems.length - 1}
                onMoveUp={() => persistServiceOrder(moveItem(serviceItems, index, -1))}
                onMoveDown={() => persistServiceOrder(moveItem(serviceItems, index, 1))}
              />
              <button
                type="button"
                aria-label={`Hapus layanan ${index + 1}`}
                onClick={() => removeService(item, index)}
                disabled={saving === `service-${item._localKey}`}
                className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField
              label="Nama layanan"
              value={item.title}
              onChange={(value) => {
                setServiceItems((current) =>
                  current.map((service, serviceIndex) =>
                    serviceIndex === index
                      ? { ...service, title: value, ...(!service.id ? { slug: toSlug(value) } : {}) }
                      : service
                  )
                );
              }}
              required
            />
            <TextField
              label="Slug"
              value={item.slug}
              onChange={(value) => updateServiceItem(index, 'slug', sanitizeSlugTyping(value))}
              onBlur={() => updateServiceItem(index, 'slug', toSlug(item.slug))}
              required
              placeholder="contoh-layanan"
            />
            <TextField label="Ringkasan" value={item.summary} onChange={(value) => updateServiceItem(index, 'summary', value)} required />
            <TextField label="Cocok untuk" value={item.target_market} onChange={(value) => updateServiceItem(index, 'target_market', value)} />
            <label className="block">
              <span className="block text-xs font-bold text-neutral-700 mb-1">Ikon</span>
              <select
                value={item.icon || 'Sparkles'}
                onChange={(event) => updateServiceItem(index, 'icon', event.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-amber-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                {ICON_OPTIONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <TextAreaField label="Deskripsi lengkap" value={item.description} onChange={(value) => updateServiceItem(index, 'description', value)} required />
          <TextAreaField
            label="Keunggulan (satu poin per baris, aman memakai spasi, koma, & Enter)"
            value={item.benefitsText ?? (Array.isArray(item.benefits) ? item.benefits.join('\n') : '')}
            onChange={(value) => updateServiceItem(index, 'benefitsText', value)}
            rows={4}
            placeholder={"Harga produsen tangan pertama\nJahitan nilon double stitch\nPilihan warna lengkap"}
          />
          <SaveButton
            label={item.id ? 'Simpan Perubahan Layanan' : 'Simpan Layanan Baru'}
            busy={saving === `service-${item._localKey}`}
            onClick={() => saveService(item, index)}
          />
        </article>
      ))}
    </div>
  );

  return (
    <section className="bg-white border border-amber-100 rounded-2xl p-4 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-neutral-950">Konten & Profil Website</h2>
          <p className="text-xs text-neutral-500 mt-0.5">Ubah profil toko, rekening/QRIS, foto, teks, tombol, dan urutan konten halaman toko.</p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl border text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-amber-400 text-neutral-950'
                : 'bg-neutral-100 text-neutral-600 hover:bg-amber-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm font-semibold text-neutral-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Memuat konten website...
        </div>
      ) : (
        <>
          {activeTab === 'profile' && renderProfileEditor()}
          {activeTab === 'hero' && renderHeroEditor()}
          {activeTab === 'promo' && renderPromoEditor()}
          {activeTab === 'gallery' && renderGalleryEditor()}
          {activeTab === 'services' && renderServicesEditor()}
        </>
      )}
    </section>
  );
}

function SaveButton({ label, busy, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
    >
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
      {busy ? 'Menyimpan...' : label}
    </button>
  );
}
