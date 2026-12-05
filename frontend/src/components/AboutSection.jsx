import React from 'react';
import { ShieldCheck, Factory, Star, MapPin, CheckCircle2 } from 'lucide-react';
import { TESTIMONIALS } from '../data/fallbackData';
import { useSettings } from '../context/SettingsContext';

export default function AboutSection() {
  const { settings } = useSettings();
  return (
    <section id="tentang" className="py-12 sm:py-16 bg-neutral-50/70 border-t border-neutral-100 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Text */}
          <div className="lg:col-span-7 space-y-5">
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-amber-600">
              TENTANG CIKOKO COLLECTION
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight leading-snug">
              Produsen Bean Bag Tangan Pertama di Bandar Lampung
            </h2>
            <p className="text-neutral-600 text-xs sm:text-sm leading-relaxed">
              <strong className="text-neutral-950">CIKOKO COLLECTION</strong> memproduksi langsung bean bag berkualitas di Kemiling, Bandar Lampung. Mulai dari pemilihan bahan parasut polyester waterproof anti bocor, jahitan nilon double-stitch, safety double-zipper, hingga pengisian butiran styrofoam EPS Virgin murni.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white p-4 rounded-xl border border-neutral-200/80 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-900 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-neutral-950">Garansi Jahitan</h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">Jaminan reparasi untuk pemakaian wajar.</p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-neutral-200/80 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-900 shrink-0">
                  <Factory className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-neutral-950">Kapasitas Partai Besar</h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">Siap suplai puluhan hingga ratusan unit.</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-neutral-600 bg-white p-3.5 rounded-xl border border-neutral-200/80">
              <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                <strong className="text-neutral-950">Workshop:</strong> {settings.address}
              </span>
            </div>
          </div>

          {/* Right Dark Stats Card */}
          <div className="lg:col-span-5">
            <div className="bg-amber-100 text-neutral-950 rounded-2xl p-7 space-y-6 border border-amber-200">
              <div>
                <h3 className="text-lg font-extrabold text-neutral-950">CIKOKO COLLECTION</h3>
                <p className="text-xs text-neutral-600 mt-0.5">Produsen Bean Bag No.1 di Lampung</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-y border-amber-300 py-5">
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-amber-800">8.000+</span>
                  <p className="text-[11px] text-neutral-700 mt-1">Pengikut Instagram</p>
                </div>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-amber-800">3.000+</span>
                  <p className="text-[11px] text-neutral-700 mt-1">Produk Terjual</p>
                </div>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-amber-800">4.9 ★</span>
                  <p className="text-[11px] text-neutral-700 mt-1">Rating Kepuasan</p>
                </div>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-amber-800">100%</span>
                  <p className="text-[11px] text-neutral-700 mt-1">Garansi Mutu</p>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-neutral-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Pengiriman seluruh wilayah Lampung & Indonesia</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Order sebelum pukul 14.00 dikirim hari yang sama</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Testimonials */}
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold tracking-wider uppercase text-neutral-950">
              ULASAN PELANGGAN
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {TESTIMONIALS.map((t, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl p-5 border border-neutral-200/80 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-0.5">
                    {[...Array(t.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    "{t.comment}"
                  </p>
                </div>

                <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                  <div>
                    <h5 className="font-bold text-xs text-neutral-950">{t.name}</h5>
                    <p className="text-[11px] text-neutral-500">{t.role}</p>
                  </div>
                  <span className="text-[10px] bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded font-medium shrink-0">
                    {t.product}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
