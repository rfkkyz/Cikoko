import React, { useEffect, useState } from 'react';
import { Clock, MessageCircle, X } from 'lucide-react';

export default function StoreClosedBanner({ storeStatus }) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (storeStatus?.isOpen) {
      setDismissed(false);
    }
  }, [storeStatus?.isOpen]);

  if (!storeStatus || storeStatus.isOpen || dismissed) return null;

  return (
    <div className="bg-stone-950 text-white border-b border-amber-500/30">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 md:py-2.5 flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-2.5 min-w-0 flex-1">
          <span className="inline-flex self-start md:self-auto items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black shrink-0">
            <Clock className="w-3 h-3" />
            Toko Tutup
          </span>
          <p className="text-[11px] sm:text-xs text-stone-200 leading-relaxed md:leading-snug break-words">
            <span className="font-semibold text-white">
              Saat ini di luar jam operasional ({storeStatus.operationalHours}).
            </span>{' '}
            {storeStatus.note ? `${storeStatus.note} ` : ''}
            Anda tetap bisa berbelanja atau langsung hubungi admin via WhatsApp.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto md:shrink-0">
          <a
            href={storeStatus.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 md:flex-none items-center justify-center gap-1.5 px-3 py-2 md:py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Hubungi Admin / Chat WA</span>
          </a>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Tutup informasi jam operasional"
            className="shrink-0 p-2.5 md:p-1 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
