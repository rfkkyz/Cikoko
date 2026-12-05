import React, { useState } from 'react';
import { MapPin, Clock, Send, MessageCircle, CheckCircle, ExternalLink, ShoppingBag, Store } from 'lucide-react';
import InstagramIcon from './InstagramIcon';
import TikTokIcon from './TikTokIcon';
import { useSettings } from '../context/SettingsContext';
import { submitInquiry } from '../services/api';

export default function ContactSection({ storeStatus }) {
  const { settings } = useSettings();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    service_interest: 'Penjualan Bean Bag',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim() || !formData.message.trim()) {
      setSubmitError('Nama, nomor WhatsApp, dan pesan wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      const res = await submitInquiry({
        ...formData,
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        message: formData.message.trim(),
      });
      setWasOffline(Boolean(res?.offline));
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message || 'Gagal mengirim pesan. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenWAWithInquiry = () => {
    const waNumber = String(settings.whatsapp || '6287748458080').replace(/[^\d]/g, '');
    const text = `*KONSULTASI / PESAN VIA WEBSITE*\n\n• Nama: ${formData.name}\n• No. WhatsApp: ${formData.phone}\n• Email: ${formData.email || '-'}\n• Keperluan: ${formData.service_interest}\n• Pesan:\n${formData.message}\n\nHalo Admin Cikoko Collection, mohon informasinya. Terima kasih!`;
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section id="kontak" className="py-12 sm:py-16 bg-white border-t border-neutral-100 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-amber-600">
              HUBUNGI KAMI
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight mt-1">
              Konsultasi & Kunjungi Workshop
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-neutral-500 max-w-md">
            Datang langsung ke workshop Kemiling atau kirim pesan untuk konsultasi pembelian, sewa event, dan custom logo.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Left Column: Direct Info */}
          <div className="lg:col-span-5 bg-neutral-50 rounded-2xl p-6 border border-neutral-200/80 space-y-5">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-white border border-neutral-200 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-neutral-900" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-neutral-950">Alamat Workshop</h4>
                  <p className="text-xs text-neutral-600 mt-0.5">{settings.address}</p>
                  <a
                    href={settings.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-950 hover:text-amber-600 mt-1"
                  >
                    <span>Buka Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#E8F7ED] border border-[#D1F4DF] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-neutral-950">WhatsApp Resmi</h4>
                  <p className="text-xs text-neutral-600 mt-0.5 font-mono">{settings.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-white border border-neutral-200 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 text-neutral-900" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold text-xs text-neutral-950">Jam Operasional</h4>
                    {storeStatus && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          storeStatus.isOpen
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {storeStatus.isOpen ? 'Toko Buka' : 'Toko Tutup'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-600">
                    {storeStatus?.operationalHours || settings.operational_hours}
                  </p>
                  {storeStatus && !storeStatus.isOpen && (
                    <a
                      href={storeStatus.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Toko Tutup • Hubungi Admin / Chat WA</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-950 transition-colors"
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  <span>Instagram</span>
                </a>
                <a
                  href={settings.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-950 transition-colors"
                >
                  <TikTokIcon className="w-3.5 h-3.5" />
                  <span>TikTok</span>
                </a>
              </div>
            </div>

            <div className="flex gap-2">
              <a
                href={settings.shopee}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Buka toko Cikoko Collection di Shopee"
                className="flex-1 flex items-center justify-center gap-2 bg-[#EE4D2D] hover:bg-[#D94427] text-white font-bold py-3 px-3 rounded-xl text-xs transition-colors"
              >
                <span className="w-6 h-6 rounded-md bg-white flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4 text-[#EE4D2D]" />
                </span>
                <span>Shopee</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={settings.tokopedia}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Buka toko Cikoko Collection di Tokopedia"
                className="flex-1 flex items-center justify-center gap-2 bg-[#03AC0E] hover:bg-[#02940C] text-white font-bold py-3 px-3 rounded-xl text-xs transition-colors"
              >
                <span className="w-6 h-6 rounded-md bg-white flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4 text-[#03AC0E]" />
                </span>
                <span>Tokopedia</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-7 border border-neutral-200/80">
            <h3 className="font-bold text-base text-neutral-950 mb-1">
              Formulir Konsultasi & Pemesanan
            </h3>
            <p className="text-xs text-neutral-500 mb-5">
              Pesan tersimpan otomatis ke database dan siap dilanjutkan ke WhatsApp admin.
            </p>

            {submitted ? (
              <div className="p-6 bg-neutral-50 rounded-xl border border-neutral-200 text-center space-y-3 animate-fadeIn">
                <CheckCircle className="w-9 h-9 text-emerald-600 mx-auto" />
                <h4 className="text-base font-bold text-neutral-950">
                  {wasOffline ? 'Server Offline — Lanjutkan via WhatsApp' : 'Pesan Berhasil Diterima!'}
                </h4>
                <p className="text-xs text-neutral-600 max-w-md mx-auto">
                  {wasOffline
                    ? 'Pesan belum tersimpan ke database karena koneksi terputus. Klik tombol di bawah untuk langsung menghubungi admin via WhatsApp.'
                    : 'Data konsultasi Anda sudah tercatat. Klik tombol di bawah untuk langsung chat admin via WhatsApp.'}
                </p>
                <div className="flex flex-wrap gap-2 justify-center pt-1">
                  <button
                    type="button"
                    onClick={handleOpenWAWithInquiry}
                    className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-5 py-2.5 rounded-lg text-xs cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-neutral-950" />
                    <span>Lanjutkan ke WhatsApp</span>
                  </button>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({ name: '', phone: '', email: '', service_interest: 'Penjualan Bean Bag', message: '' });
                    }}
                    className="px-4 py-2.5 rounded-lg border border-neutral-300 text-xs font-semibold text-neutral-700 hover:bg-white cursor-pointer"
                  >
                    Kirim Pesan Lain
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Nama Lengkap <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Nama Anda"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Nomor WhatsApp <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="08xxxxxxxxxx"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-950"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Email (Opsional)
                    </label>
                    <input
                      type="email"
                      placeholder="email@anda.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Keperluan
                    </label>
                    <select
                      value={formData.service_interest}
                      onChange={(e) => setFormData({ ...formData, service_interest: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-neutral-950"
                    >
                      <option value="Penjualan Bean Bag">Beli Bean Bag Satuan</option>
                      <option value="Pembelian Grosir / Reseller">Pembelian Grosir / Partai Besar</option>
                      <option value="Penyewaan Bean Bag Event">Sewa Event / Festival</option>
                      <option value="Kebutuhan Cafe & Resto">Kebutuhan Cafe & Villa</option>
                      <option value="Custom Bean Bag">Custom Sablon / Bordir Logo</option>
                      <option value="Isian Styrofoam">Refill Butiran Styrofoam</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                    Pesan / Detail Kebutuhan <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    rows="3"
                    placeholder="Tuliskan model bean bag, jumlah, atau tanggal event..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-950"
                  />
                </div>

                {submitError && (
                  <p className="text-xs font-semibold text-rose-600">{submitError}</p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold py-3 px-5 rounded-lg text-xs transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-neutral-950" />
                  <span>{isSubmitting ? 'Mengirim...' : 'Kirim Pesan Konsultasi'}</span>
                </button>
              </form>
            )}
          </div>

        </div>
      </div>
    </section>
  );
}
