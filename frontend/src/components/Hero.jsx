import React, { useState, useEffect } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { DEFAULT_HERO_CONTENT, readWebsiteContent } from '../data/websiteContent';
import { LiquidGlass, LiquidGlassButton } from './ui/apple-tahoe-liquid-glass-button';

const COLLECTION_HIGHLIGHTS = [
  { label: 'Triangle', category: 'bean-bag-triangle', image: '/products/beanbag_triangle_khaki.jpg' },
  { label: 'Lounger', category: 'bean-bag-lounger-round', image: '/products/bantal_alas_duduk_round.jpg' },
  { label: 'Waterproof', category: 'waterproof', image: '/products/beanbag_triangle_black_hijab.jpg' },
  { label: 'EPS Grade A', category: 'butiran-styrofoam', image: '/products/styrofoam_refill_1kg.jpg' },
  { label: 'Cover', category: 'cover-aksesoris', image: '/products/cover_beanbag_red.jpg' },
  { label: 'Home Decor', category: 'home-decor', image: '/products/storage_table_toby.jpg' },
];

export default function Hero({ onExploreClick, onSelectCategory, onViewAllCategories }) {
  const { settings } = useSettings();
  const [activeSlide, setActiveSlide] = useState(0);
  const heroContent = readWebsiteContent(settings, 'hero_content', DEFAULT_HERO_CONTENT);
  const slides = heroContent.slides?.length ? heroContent.slides : DEFAULT_HERO_CONTENT.slides;

  useEffect(() => {
    const slideCount = slides.length;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slideCount);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[activeSlide] || slides[0];

  return (
    <section id="beranda" className="bg-white pt-4 pb-8 sm:pt-6 sm:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">

        {/* Main Full-Bleed Editorial Hero Banner */}
        <div className="relative rounded-2xl overflow-hidden bg-[#fffdf5] border border-amber-200/70 shadow-[0_14px_40px_rgba(245,158,11,0.08)] sm:min-h-[460px] lg:min-h-[510px] flex flex-col sm:flex-row sm:items-center">

          {/* Hero Visual: clean top showcase on mobile, full-bleed background on sm+ */}
          <div className="relative h-56 w-full shrink-0 sm:h-auto sm:absolute sm:inset-0 bg-neutral-100 overflow-hidden">
            <img
              src={currentSlide.image}
              alt=""
              aria-hidden="true"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/logo.png';
              }}
              className="hidden sm:block absolute inset-0 w-full h-full object-cover blur-xl scale-105 opacity-30"
            />
            <img
              key={currentSlide.id || currentSlide.image}
              src={currentSlide.image}
              alt={currentSlide.title}
              className="w-full h-full object-cover object-center sm:absolute sm:inset-0 sm:object-contain sm:object-center transition-all duration-700 animate-fadeIn"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = currentSlide.fallback || '/logo.png';
              }}
            />

            {/* Soft bottom fade on mobile image */}
            <div className="sm:hidden absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-neutral-950/45 via-neutral-950/15 to-transparent pointer-events-none" />

            {/* Mobile-only compact slide bar inside image */}
            <div className="sm:hidden absolute inset-x-3 bottom-3 z-20 flex items-end justify-between gap-2">
              <div className="min-w-0 bg-white/88 backdrop-blur-md border border-white/80 rounded-xl px-3 py-1.5 shadow-md">
                <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-amber-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  {currentSlide.tag}
                </span>
                <span className="block text-[11px] font-extrabold text-neutral-950 truncate max-w-[175px]">
                  {currentSlide.title}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
                  }
                  aria-label="Slide sebelumnya"
                  className="w-7 h-7 rounded-full bg-white/85 backdrop-blur-md text-neutral-800 flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                  aria-label="Slide berikutnya"
                  className="w-7 h-7 rounded-full bg-white/85 backdrop-blur-md text-neutral-800 flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Subtle Left Readability Gradient + Soft Bottom Vignette (desktop/tablet) */}
          <div className="hidden sm:block absolute inset-0 bg-gradient-to-r from-[#fffdf5]/92 via-[#fffdf5]/45 to-transparent pointer-events-none" />
          <div className="hidden sm:block absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-neutral-950/25 via-neutral-950/5 to-transparent pointer-events-none" />

          {/* Left Content */}
          <div className="relative z-10 w-full sm:max-w-xl p-5 sm:p-12 lg:p-14 space-y-3.5 sm:space-y-5">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 backdrop-blur-sm text-[10.5px] sm:text-[11px] font-bold text-amber-950">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-600 shrink-0" />
              <span>{heroContent.badge}</span>
            </div>

            <h1 className="whitespace-pre-line text-[28px] leading-[1.12] sm:text-5xl lg:text-[56px] sm:leading-[1.05] font-extrabold tracking-tight text-neutral-950">
              {heroContent.title}
            </h1>

            <p className="text-[13px] sm:text-[15px] text-neutral-700 font-medium leading-relaxed max-w-sm">
              {heroContent.description}
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <LiquidGlassButton
                type="button"
                interactive
                material="regular"
                tint="#fbbf24"
                refraction={16}
                bezel={20}
                size="sm"
                onClick={onExploreClick}
                className="!px-4 sm:!px-6 !py-2.5 sm:!py-3 rounded-full text-xs sm:text-sm font-extrabold text-neutral-950"
              >
                <span>{heroContent.primary_button}</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              </LiquidGlassButton>

              <LiquidGlassButton
                asChild
                interactive
                material="clear"
                refraction={16}
                bezel={20}
                size="sm"
                className="!px-4 sm:!px-6 !py-2.5 sm:!py-3 rounded-full text-xs sm:text-sm font-bold text-neutral-950"
              >
                <a href="#layanan">{heroContent.secondary_button}</a>
              </LiquidGlassButton>
            </div>
          </div>

          {/* Floating Bottom-Right Glass Card + Controls (desktop/tablet) */}
          <div className="hidden sm:flex relative z-20 sm:absolute sm:bottom-6 sm:right-6 flex-col items-end gap-2.5">
            <div className="w-[250px] max-w-[calc(100vw-4rem)] sm:w-auto sm:max-w-none bg-white/88 backdrop-blur-xl border border-white/70 rounded-2xl px-3 py-2 sm:px-4 sm:py-3 text-neutral-950 sm:min-w-[215px] shadow-[0_12px_32px_rgba(0,0,0,0.12)]">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  {currentSlide.tag}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
                    }
                    aria-label="Slide sebelumnya"
                    className="w-6 h-6 rounded-full bg-amber-50 hover:bg-amber-100 text-neutral-700 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                    aria-label="Slide berikutnya"
                    className="w-6 h-6 rounded-full bg-amber-50 hover:bg-amber-100 text-neutral-700 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <span className="block text-[11px] sm:text-sm font-extrabold text-neutral-950 mt-1 truncate max-w-[190px] sm:max-w-[235px]">
                {currentSlide.title}
              </span>
            </div>

            {/* Slide Dots */}
            <div className="flex items-center gap-1.5 pr-1">
              {slides.map((s, idx) => (
                <button
                  key={s.id || s.title}
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${activeSlide === idx ? 'w-6 bg-amber-400 shadow-xs' : 'w-1.5 bg-white/75 hover:bg-amber-300'
                    }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Browseable category tiles */}
        <div className="relative overflow-hidden rounded-2xl border border-amber-200/75 bg-gradient-to-br from-[#fffdf5] via-amber-50/75 to-[#fff9e6] p-4 sm:p-6 shadow-[0_10px_30px_-14px_rgba(180,83,9,0.16)]">
          {/* Subtle ambient glow behind glass tiles */}
          <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full bg-amber-300/25 blur-2xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-10 w-48 h-48 rounded-full bg-orange-200/25 blur-2xl" />

          <div className="relative z-10 flex items-center justify-between gap-3 mb-4 sm:mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold tracking-[0.16em] uppercase text-amber-800">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                KOLEKSI CIKOKO
              </span>
              <h2 className="text-[15px] sm:text-lg font-extrabold text-neutral-950 mt-0.5 leading-snug">
                Belanja berdasarkan kategori
              </h2>
            </div>
            <button
              type="button"
              onClick={() => (onViewAllCategories ? onViewAllCategories() : onSelectCategory?.('all'))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/85 hover:bg-white border border-amber-200/80 shadow-xs text-[11px] sm:text-xs font-bold text-amber-900 hover:text-amber-950 shrink-0 transition-all cursor-pointer"
            >
              <span>Lihat semua</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative z-10 grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
            {COLLECTION_HIGHLIGHTS.map((item) => (
              <LiquidGlass
                key={item.label}
                asChild
                interactive
                material="regular"
                appearance="light"
                refraction={12}
                bezel={18}
                blur={1.5}
                tint="#fffdf5"
                className="group flex flex-col items-center gap-2 rounded-2xl p-2.5 sm:p-3.5 text-center cursor-pointer"
              >
                <button
                  type="button"
                  onClick={() => onSelectCategory?.(item.category)}
                >
                  <span className="w-14 h-14 sm:w-[68px] sm:h-[68px] p-1 rounded-full bg-gradient-to-br from-amber-100 via-white to-amber-50 border border-amber-200/80 shadow-inner group-hover:border-amber-400 transition-colors overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.label}
                      className="w-full h-full rounded-full object-cover group-hover:scale-108 transition-transform duration-300"
                      loading="lazy"
                    />
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold text-neutral-800 group-hover:text-amber-900 leading-tight transition-colors">
                    {item.label}
                  </span>
                </button>
              </LiquidGlass>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
