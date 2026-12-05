import React, { useMemo, useState } from 'react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { filterAndSortProducts, getCategoryMeta } from '../utils/catalogUtils';
import CatalogBrowser from './CatalogBrowser';
import ProductCard from './ProductCard';
import ProductModal from './ProductModal';
import TikTokIcon from './TikTokIcon';
import { DEFAULT_PROMO_CONTENT, readWebsiteContent } from '../data/websiteContent';

export default function ProductCatalog({
  products = [],
  categories = [],
  loading = false,
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  wishlistIds = [],
  toggleWishlist,
  showWishlistOnly = false,
  setShowWishlistOnly,
}) {
  const { addToCart, formatRupiah } = useCart();
  const { settings } = useSettings();
  const [sortBy, setSortBy] = useState('popular');
  const [selectedModalState, setSelectedModalState] = useState(null);
  const promoContent = readWebsiteContent(settings, 'promo_content', DEFAULT_PROMO_CONTENT);

  const openProductModal = (product, initialVariant = null) => {
    setSelectedModalState({ product, initialVariant });
  };

  const bestSellers = useMemo(
    () =>
      [...products]
        .sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0))
        .slice(0, 5),
    [products]
  );

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        selectedCategory,
        searchQuery,
        sortBy,
        showWishlistOnly,
        wishlistIds,
      }),
    [products, selectedCategory, searchQuery, sortBy, showWishlistOnly, wishlistIds]
  );

  const activeCategoryMeta = useMemo(
    () => getCategoryMeta(categories, selectedCategory),
    [categories, selectedCategory]
  );

  const handleCategoryPick = (slug) => {
    setSelectedCategory(slug);
    setShowWishlistOnly(false);
    const el = document.getElementById('katalog-semua');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="katalog"
      className="relative py-8 sm:py-12 overflow-x-clip bg-gradient-to-b from-[#fffdf5] via-amber-50/75 to-[#fff9e6] scroll-mt-20"
    >
      {/* Ambient warm backdrop blobs so glassmorphism cards visibly refract light */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-amber-300/35 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-orange-200/35 blur-3xl" />
        <div className="absolute bottom-10 left-1/4 w-96 h-72 rounded-full bg-yellow-300/30 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

        {/* Featured products follow the category shortcuts in the homepage hero. */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <span className="text-[10px] font-extrabold tracking-[0.16em] uppercase text-amber-800">PILIHAN PELANGGAN</span>
              <h2 className="text-lg sm:text-xl font-extrabold text-neutral-950 mt-0.5">Produk terlaris</h2>
            </div>
            <button
              type="button"
              onClick={() => handleCategoryPick('all')}
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 hover:text-amber-950 transition-colors cursor-pointer"
            >
              Lihat semua <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="space-y-3">
                  <div className="aspect-square rounded-xl bg-neutral-100 animate-pulse" />
                  <div className="h-3.5 bg-neutral-100 rounded w-3/4 animate-pulse" />
                  <div className="h-3 bg-neutral-100 rounded w-1/2 animate-pulse" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
              {bestSellers.map((product) => (
                <ProductCard
                  key={`best-${product.id}`}
                  product={product}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={toggleWishlist}
                  onSelect={openProductModal}
                  onAddToCart={addToCart}
                  formatRupiah={formatRupiah}
                />
              ))}
            </div>
          )}
        </div>

        {/* PROMO BANNER */}
        <div
          id="promo"
          className="rounded-2xl bg-amber-100 text-neutral-950 border border-amber-200 overflow-hidden relative px-7 sm:px-12 py-8 sm:py-10 grid grid-cols-1 md:grid-cols-12 items-center gap-6 scroll-mt-24"
        >
          <div className="md:col-span-5 space-y-3 z-10">
            <span className="inline-block text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-amber-800">
              {promoContent.eyebrow}
            </span>
            <h3 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-neutral-950 leading-tight">
              {promoContent.title}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed max-w-sm">
              {promoContent.description}
            </p>
            <div className="pt-2">
              <a
                href={promoContent.button_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-5 py-2.5 rounded-lg text-xs transition-colors"
              >
                <span>{promoContent.button_text}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="md:col-span-4 flex items-center justify-center relative">
            <div className="relative w-56 h-44 sm:w-64 sm:h-48 rounded-xl overflow-hidden">
              <img
                src={promoContent.image_url}
                alt={promoContent.title}
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-amber-100/35 via-transparent to-amber-100/35" />
            </div>
          </div>

          <div className="md:col-span-3 text-left md:text-right z-10">
            <div className="inline-flex md:flex md:flex-col md:items-end items-baseline gap-2 md:gap-0">
              <span className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tighter text-amber-800 leading-none">
                {promoContent.discount}
              </span>
              <span className="text-xl sm:text-2xl font-extrabold tracking-wider text-amber-700 uppercase">
                {promoContent.discount_label}
              </span>
            </div>
          </div>
        </div>

        {/* FULL INTERACTIVE CATALOG */}
        <div id="katalog-semua" className="pt-2 scroll-mt-24 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200/80 pb-4">
            <div>
              <h2 className="text-xs font-extrabold tracking-wider uppercase text-neutral-950">
                {showWishlistOnly
                  ? 'PRODUK FAVORIT SAYA'
                  : selectedCategory === 'all'
                    ? 'SEMUA KOLEKSI PRODUK'
                    : `KATEGORI: ${activeCategoryMeta.name}`}
              </h2>
              <p className="text-xs text-neutral-500 mt-1">
                Menampilkan {filteredProducts.length} produk siap kirim dari Workshop Kemiling, Bandar Lampung.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={settings.shopee}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-neutral-100 hover:bg-[#EE4D2D] hover:text-white text-neutral-800 transition-colors flex items-center gap-1.5"
              >
                <ShoppingBag className="w-3 h-3" />
                <span>Shopee</span>
              </a>
              <a
                href={settings.tokopedia}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-neutral-100 hover:bg-[#03AC0E] hover:text-white text-neutral-800 transition-colors"
              >
                Tokopedia
              </a>
              <a
                href={settings.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 hover:text-amber-900 text-neutral-800 transition-colors flex items-center gap-1"
              >
                <TikTokIcon className="w-3 h-3" />
                <span>TikTok Shop</span>
              </a>
            </div>
          </div>

          <CatalogBrowser
            categories={categories}
            filteredProducts={filteredProducts}
            loading={loading}
            selectedCategory={selectedCategory}
            onCategoryChange={(slug) => {
              setSelectedCategory(slug);
              setShowWishlistOnly(false);
            }}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            showWishlistOnly={showWishlistOnly}
            onResetWishlist={() => setShowWishlistOnly(false)}
            wishlistIds={wishlistIds}
            onToggleWishlist={toggleWishlist}
            onSelectProduct={openProductModal}
            onAddToCart={addToCart}
            formatRupiah={formatRupiah}
          />
        </div>

      </div>

      {selectedModalState && (
        <ProductModal
          key={`${selectedModalState.product.id}-${selectedModalState.initialVariant || 'default'}`}
          product={selectedModalState.product}
          initialVariant={selectedModalState.initialVariant}
          onClose={() => setSelectedModalState(null)}
        />
      )}
    </section>
  );
}
