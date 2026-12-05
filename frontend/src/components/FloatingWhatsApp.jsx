import React, { useState } from 'react';
import { MessageCircle, X, Send, CheckCheck, Clock } from 'lucide-react';
import { FALLBACK_SETTINGS } from '../data/fallbackData';
import { evaluateStoreStatus } from '../utils/storeStatus';

export default function FloatingWhatsApp({ storeStatus }) {
  const [isOpen, setIsOpen] = useState(false);
  const [customMessage, setCustomMessage] = useState('');

  const resolvedStatus = storeStatus || evaluateStoreStatus(FALLBACK_SETTINGS);
  const isStoreOpen = resolvedStatus.isOpen;

  const quickOptions = [
    ...(!isStoreOpen
      ? [
          {
            label: '🌙 Hubungi Admin Saat Toko Tutup',
            text: `Halo Admin Cikoko Collection, saya lihat toko sedang tutup (${resolvedStatus.operationalHours}). Saya ingin konsultasi / memesan produk, mohon dibalas saat admin aktif ya.`,
          },
        ]
      : []),
    {
      label: '🛋 Tanya Ready Stock Bean Bag',
      text: 'Halo Admin Cikoko, saya ingin tanya ketersediaan stok bean bag triangle ready stock hari ini.',
    },
    {
      label: '🎪 Sewa Bean Bag untuk Event',
      text: 'Halo Admin Cikoko, saya mau konsultasi penyewaan bean bag untuk kebutuhan event di Lampung.',
    },
    {
      label: '☕ Kebutuhan Cafe / Custom Logo',
      text: 'Halo Admin Cikoko, saya mau tanya paket bean bag custom logo untuk interior cafe/resto.',
    },
    {
      label: '📦 Refill Butiran Styrofoam',
      text: 'Halo Admin Cikoko, butiran styrofoam kemasan 1 kg apakah ready kirim hari ini?',
    },
  ];

  const handleSend = (textToSend) => {
    const msg = textToSend || customMessage;
    if (!msg.trim()) return;
    const url = resolvedStatus.buildWhatsAppUrl(msg);
    window.open(url, '_blank');
    setCustomMessage('');
    setIsOpen(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {/* Pop-up Chat Card */}
      {isOpen && (
        <div className="mb-3 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden animate-fadeIn">
          {/* Header */}
          <div className="bg-amber-400 text-stone-950 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-amber-400 p-0.5 shadow-sm">
                  <img src="/logo.png" alt="Cikoko Logo" className="w-full h-full object-cover rounded-full" />
                </div>
                <span
                  className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-stone-900 ${
                    isStoreOpen ? 'bg-emerald-400' : 'bg-rose-500'
                  }`}
                ></span>
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-stone-950">Cikoko Collection</h4>
                <p className="text-[11px] font-bold text-stone-900/80 flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isStoreOpen ? 'bg-emerald-600 animate-ping' : 'bg-rose-600'
                    }`}
                  ></span>
                  {isStoreOpen
                    ? `Toko Buka (${resolvedStatus.operationalHours})`
                    : 'Toko Sedang Tutup • Tetap Bisa Chat WA'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="text-stone-700 hover:text-stone-950 p-1 cursor-pointer"
              aria-label="Tutup chat WhatsApp"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat Body */}
          <div className="p-4 bg-stone-50/70 space-y-3 max-h-72 overflow-y-auto">
            {!isStoreOpen && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 flex items-start gap-2 text-[11px] text-amber-950">
                <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Toko sedang tutup (buka <strong>{resolvedStatus.operationalHours}</strong>). Kirim pesan WhatsApp ke admin sekarang dan akan dibalas secepatnya.
                </p>
              </div>
            )}

            {/* Admin Message Bubble */}
            <div className="bg-white p-3 rounded-2xl rounded-tl-none shadow-xs border border-stone-200/80 text-xs text-stone-800 space-y-1.5 max-w-[88%]">
              <p className="font-semibold text-stone-900">
                Halo Kak! Selamat datang di Cikoko Collection – Bean Bag Lampung 👋
              </p>
              <p className="text-stone-600">
                {isStoreOpen
                  ? 'Ada yang bisa kami bantu? Silakan pilih topik di bawah atau ketik pesan langsung ya:'
                  : 'Walau toko sedang tutup, Kakak tetap bisa menghubungi admin melalui WhatsApp dengan memilih topik di bawah atau mengetik pesan langsung:'}
              </p>
              <span className="text-[10px] text-stone-400 flex items-center justify-end gap-1 pt-0.5">
                Baru saja <CheckCheck className="w-3 h-3 text-emerald-500" />
              </span>
            </div>

            {/* Quick Option Pills */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                Pilih Cepat:
              </span>
              {quickOptions.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(opt.text)}
                  className="w-full text-left text-xs bg-white hover:bg-amber-50 hover:text-stone-950 p-2.5 rounded-xl border border-stone-200 hover:border-amber-400 font-medium text-stone-700 transition-all flex items-center justify-between group shadow-2xs cursor-pointer"
                >
                  <span>{opt.label}</span>
                  <span className="text-stone-300 group-hover:text-amber-500 font-bold text-xs">→</span>
                </button>
              ))}
            </div>
          </div>

          {/* Chat Input Footer */}
          <div className="p-3 bg-white border-t border-stone-100 flex items-center gap-2">
            <input
              type="text"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
              placeholder={isStoreOpen ? 'Ketik pertanyaan Anda...' : 'Kirim pesan ke Admin WA...'}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              onClick={() => handleSend()}
              className="p-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 transition-colors shadow-xs cursor-pointer"
              title="Kirim ke WhatsApp"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group relative flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold p-3.5 sm:px-4 sm:py-3.5 rounded-full shadow-2xl transition-all hover:scale-105 active:scale-95 cursor-pointer"
        aria-label="Chat WhatsApp Cikoko"
      >
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-stone-950 text-[10px] font-black flex items-center justify-center animate-ping"></span>
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-stone-950 text-[10px] font-black flex items-center justify-center">1</span>

        <MessageCircle className="w-6 h-6 fill-white text-emerald-500" />
        <span className="hidden sm:inline text-xs font-bold tracking-wide">
          {isStoreOpen ? 'Chat WhatsApp' : 'Toko Tutup • Chat WA'}
        </span>
      </button>
    </div>
  );
}
