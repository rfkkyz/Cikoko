import React from 'react';
import { Truck, RotateCcw, BadgeCheck, ShieldCheck } from 'lucide-react';

export default function Features() {
  const trustItems = [
    {
      icon: <Truck className="w-5 h-5 text-neutral-900" strokeWidth={1.7} />,
      title: 'Gratis Ongkir Lampung',
      desc: 'Area Kemiling & Bandar Lampung*',
    },
    {
      icon: <RotateCcw className="w-5 h-5 text-neutral-900" strokeWidth={1.7} />,
      title: 'Garansi Jahitan Kuat',
      desc: 'Double stitch & double zipper aman',
    },
    {
      icon: <BadgeCheck className="w-5 h-5 text-neutral-900" strokeWidth={1.7} />,
      title: '100% Tangan Pertama',
      desc: 'Produksi langsung workshop Kemiling',
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-neutral-900" strokeWidth={1.7} />,
      title: 'Pembayaran Aman',
      desc: 'Transfer, COD & konfirmasi WhatsApp',
    },
  ];

  return (
    <section className="py-10 sm:py-12 bg-white border-t border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {trustItems.map((item) => (
            <div
              key={item.title}
              className="bg-white border border-neutral-200/80 rounded-xl p-4 sm:p-5 flex items-center gap-3.5 hover:border-neutral-300 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <div>
                <h3 className="text-xs sm:text-[13px] font-bold text-neutral-950">
                  {item.title}
                </h3>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
