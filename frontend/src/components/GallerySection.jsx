import React, { useState, useEffect } from 'react';
import { MapPin, X, ArrowUpRight, ShoppingBag, Store } from 'lucide-react';
import InstagramIcon from './InstagramIcon';
import TikTokIcon from './TikTokIcon';
import { fetchGallery } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { DEFAULT_GALLERY_CONTENT, readWebsiteContent } from '../data/websiteContent';

export default function GallerySection() {
  const { settings } = useSettings();
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState('all');
  const [activeImage, setActiveImage] = useState(null);
  const sectionContent = readWebsiteContent(settings, 'gallery_content', DEFAULT_GALLERY_CONTENT);

  useEffect(() => {
    let cancelled = false;
    fetchGallery(category).then((data) => {
      if (!cancelled) setItems(data);
    });
    return () => {
      cancelled = true;
    };
  }, [category]);

  useEffect(() => {
    if (!activeImage) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setActiveImage(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeImage]);

  const categories = [
    { label: 'Semua', value: 'all' },
    { label: 'Event', value: 'Event' },
    { label: 'Cafe', value: 'Cafe' },
    { label: 'Home', value: 'Home' },
    { label: 'Produk', value: 'Product' },
  ];

  const platformLinks = [
    {
      label: 'Instagram',
      buttonLabel: sectionContent.instagram_button,
      href: sectionContent.instagram_url || settings.instagram_url,
      icon: <InstagramIcon className="w-4 h-4" />,
    },
    {
      label: 'Shopee',
      buttonLabel: 'Shopee',
      href: settings.shopee,
      icon: <ShoppingBag className="w-4 h-4" />,
    },
    {
      label: 'TikTok Shop',
      buttonLabel: 'TikTok Shop',
      href: settings.tiktok,
      icon: <TikTokIcon className="w-4 h-4" />,
    },
    {
      label: 'Tokopedia',
      buttonLabel: 'Tokopedia',
      href: settings.tokopedia,
      icon: <Store className="w-4 h-4" />,
    },
  ];

  return (
    <section id="galeri" className="py-12 sm:py-16 bg-white border-t border-neutral-100 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        {/* Official social and marketplace links */}
        <div className="bg-amber-100 text-neutral-950 border border-amber-200 rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-white p-0.5 ring-2 ring-amber-400/60 shrink-0">
              <img
                src="/logo.png"
                alt="Cikoko Collection"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg text-neutral-950">{sectionContent.instagram_handle}</h3>
                <span className="bg-amber-400 text-neutral-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded">
                  Official
                </span>
              </div>
              <p className="text-neutral-600 text-xs mt-0.5">
                {sectionContent.instagram_stats}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap justify-center gap-2 w-full md:w-auto">
            {platformLinks.map((platform) => (
              <a
                key={platform.label}
                href={platform.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Buka ${platform.label} Cikoko Collection`}
                className="inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-3 sm:px-4 py-2.5 rounded-lg text-xs transition-colors whitespace-nowrap"
              >
                {platform.icon}
                <span>{platform.buttonLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        </div>

        {/* Heading & Filter */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-amber-600">
              {sectionContent.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight mt-1">
              {sectionContent.title}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((c) => (
              <button
                key={c.value}
                onClick={() => setCategory(c.value)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  category === c.value
                    ? 'bg-amber-400 text-neutral-950'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Gallery Grid */}
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 p-10 text-center text-xs text-neutral-500">
            Belum ada foto pada kategori galeri ini.
          </div>
        ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => setActiveImage(item)}
              className="relative aspect-square rounded-xl overflow-hidden bg-neutral-100 cursor-pointer group"
            >
              <img
                src={item.image_url}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/logo.png';
                }}
              />
              <div className="absolute inset-0 bg-amber-950/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-4 text-white">
                <span className="self-end bg-white/90 text-neutral-950 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                  {item.category}
                </span>
                <div>
                  <h4 className="font-bold text-sm leading-snug">{item.title}</h4>
                  {item.location && (
                    <div className="flex items-center gap-1 text-[11px] text-amber-300 mt-1">
                      <MapPin className="w-3 h-3" />
                      <span>{item.location}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        )}

      </div>

      {/* Lightbox Modal */}
      {activeImage && (
        <div
          onClick={() => setActiveImage(null)}
          className="fixed inset-0 z-50 bg-amber-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeImage.title}
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl animate-fadeIn"
          >
            <button
              type="button"
              onClick={() => setActiveImage(null)}
              aria-label="Tutup tampilan foto"
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-amber-500 hover:bg-amber-600 text-neutral-950 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="aspect-4/3 bg-neutral-900">
              <img
                src={activeImage.image_url}
                alt={activeImage.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/logo.png';
                }}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase text-amber-600">{activeImage.category}</span>
                {activeImage.location && (
                  <span className="text-neutral-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {activeImage.location}
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-neutral-950">{activeImage.title}</h3>
              {activeImage.caption && <p className="text-xs text-neutral-600">{activeImage.caption}</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
