import React, { useState } from 'react';
import { ArrowRight, QrCode } from 'lucide-react';
import InstagramIcon from './InstagramIcon';
import TikTokIcon from './TikTokIcon';
import { useSettings } from '../context/SettingsContext';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer({ onOpenQR, onSelectCategory, onNavigateSection }) {
  const { settings } = useSettings();
  const [quickMsg, setQuickMsg] = useState('');

  const handleQuickConsult = (e) => {
    e.preventDefault();
    const waNumber = String(settings.whatsapp || '6287748458080').replace(/[^\d]/g, '');
    const text = quickMsg.trim()
      ? `Halo Admin Cikoko Collection, saya ingin info promo & stok: ${quickMsg}`
      : 'Halo Admin Cikoko Collection, saya ingin mendapatkan info produk baru & promo terbaru.';
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    setQuickMsg('');
  };

  return (
    <footer className="bg-amber-50 text-neutral-700 pt-14 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-12 border-b border-amber-200/80">

          {/* Col 1: Brand + Social Icons (SOLEX style) */}
          <div className="lg:col-span-3 space-y-4">
            <a
              href="#beranda"
              onClick={(e) => {
                if (onNavigateSection) {
                  e.preventDefault();
                  onNavigateSection('beranda');
                }
              }}
              className="inline-block font-extrabold text-xl tracking-tight text-neutral-950"
            >
              CIKOKO<span className="text-amber-400">X</span>
            </a>

            <p className="text-xs text-neutral-600 leading-relaxed max-w-xs">
              Destinasi bean bag asli produsen tangan pertama di Bandar Lampung. Nyaman, tahan lama, dan estetik untuk rumah, cafe, & event.
            </p>

            <div className="flex items-center gap-2 pt-1">
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                title="Instagram"
                className="w-9 h-9 rounded-lg bg-white hover:bg-amber-100 border border-amber-200 flex items-center justify-center text-neutral-700 transition-colors"
              >
                <InstagramIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href={settings.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                title="TikTok"
                className="w-9 h-9 rounded-lg bg-white hover:bg-amber-100 border border-amber-200 flex items-center justify-center text-neutral-700 transition-colors"
              >
                <TikTokIcon className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={onOpenQR}
                title="QR Code Website"
                className="w-9 h-9 rounded-lg bg-white hover:bg-amber-100 border border-amber-200 flex items-center justify-center text-neutral-700 transition-colors cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Col 2: BELANJA */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-bold text-[11px] text-neutral-950 uppercase tracking-wider">
              BELANJA
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="#katalog"
                  onClick={(e) => { e.preventDefault(); onSelectCategory?.('all'); }}
                  className="hover:text-amber-700 transition-colors"
                >
                  Semua Produk
                </a>
              </li>
              <li>
                <a
                  href="#katalog"
                  onClick={(e) => { e.preventDefault(); onSelectCategory?.('bean-bag-triangle'); }}
                  className="hover:text-amber-700 transition-colors"
                >
                  Bean Bag Triangle
                </a>
              </li>
              <li>
                <a
                  href="#katalog"
                  onClick={(e) => { e.preventDefault(); onSelectCategory?.('bean-bag-lounger-round'); }}
                  className="hover:text-amber-700 transition-colors"
                >
                  Lounger & Round
                </a>
              </li>
              <li>
                <a
                  href="#katalog"
                  onClick={(e) => { e.preventDefault(); onSelectCategory?.('butiran-styrofoam'); }}
                  className="hover:text-amber-700 transition-colors"
                >
                  Butiran Styrofoam
                </a>
              </li>
              <li>
                <a
                  href="#promo"
                  onClick={(e) => {
                    if (onNavigateSection) {
                      e.preventDefault();
                      onNavigateSection('promo');
                    }
                  }}
                  className="text-amber-800 hover:text-amber-600 transition-colors"
                >
                  Promo Grosir
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: LAYANAN */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-bold text-[11px] text-neutral-950 uppercase tracking-wider">
              LAYANAN
            </h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#layanan" onClick={(e) => { if (onNavigateSection) { e.preventDefault(); onNavigateSection('layanan'); } }} className="hover:text-amber-700 transition-colors">Penjualan Retail & Grosir</a></li>
              <li><a href="#layanan" onClick={(e) => { if (onNavigateSection) { e.preventDefault(); onNavigateSection('layanan'); } }} className="hover:text-amber-700 transition-colors">Sewa Event & Festival</a></li>
              <li><a href="#layanan" onClick={(e) => { if (onNavigateSection) { e.preventDefault(); onNavigateSection('layanan'); } }} className="hover:text-amber-700 transition-colors">Interior Cafe & Villa</a></li>
              <li><a href="#layanan" onClick={(e) => { if (onNavigateSection) { e.preventDefault(); onNavigateSection('layanan'); } }} className="hover:text-amber-700 transition-colors">Custom Sablon Logo</a></li>
              <li>
                <button onClick={onOpenQR} className="hover:text-amber-700 transition-colors cursor-pointer">
                  QR Code Akses HP
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: TENTANG */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-bold text-[11px] text-neutral-950 uppercase tracking-wider">
              PERUSAHAAN
            </h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#tentang" onClick={(e) => { if (onNavigateSection) { e.preventDefault(); onNavigateSection('tentang'); } }} className="hover:text-amber-700 transition-colors">Tentang Kami</a></li>
              <li><a href="#galeri" onClick={(e) => { if (onNavigateSection) { e.preventDefault(); onNavigateSection('galeri'); } }} className="hover:text-amber-700 transition-colors">Galeri Proyek</a></li>
              <li><a href="#kontak" onClick={(e) => { if (onNavigateSection) { e.preventDefault(); onNavigateSection('kontak'); } }} className="hover:text-amber-700 transition-colors">Hubungi Kami</a></li>
              <li>
                <a href={settings.shopee} target="_blank" rel="noopener noreferrer" className="hover:text-amber-700 transition-colors">
                  Shopee Resmi
                </a>
              </li>
              <li>
                <a href={settings.tokopedia} target="_blank" rel="noopener noreferrer" className="hover:text-amber-700 transition-colors">
                  Tokopedia Resmi
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: NEWSLETTER / QUICK WHATSAPP (SOLEX style) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-bold text-[11px] text-neutral-950 uppercase tracking-wider">
              INFO STOK & PROMO
            </h4>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Dapatkan info stok ready, katalog warna terbaru, dan penawaran grosir langsung ke WhatsApp.
            </p>
            <form onSubmit={handleQuickConsult} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={quickMsg}
                onChange={(e) => setQuickMsg(e.target.value)}
                placeholder="Tulis pesan / model bean bag..."
                className="flex-1 min-w-0 px-3 py-2.5 rounded-lg bg-white border border-amber-200 text-xs text-neutral-950 placeholder:text-neutral-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                aria-label="Kirim ke WhatsApp"
                className="w-10 h-10 rounded-lg bg-amber-400 hover:bg-amber-500 text-neutral-950 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

        </div>

        {/* Bottom Copyright Row */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-neutral-500">
          <p>
            © {CURRENT_YEAR} CIKOKO COLLECTION. All Rights Reserved.
          </p>
          <div className="flex items-center gap-4">
            <span>{settings.address}</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
