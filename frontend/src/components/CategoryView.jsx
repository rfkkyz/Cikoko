import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Layers, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { filterAndSortProducts, getCategoryMeta } from '../utils/catalogUtils';
import CatalogBrowser from './CatalogBrowser';
import ProductModal from './ProductModal';
import TikTokIcon from './TikTokIcon';

/**
 * Dedicated category view entered when clicking a category tile in the homepage hero or navigation.
 */
export default function CategoryView({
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
  onBackToStore,
}) {
  const { addToCart, formatRupiah } = useCart();
  const { settings } = useSettings();
  const [sortBy, setSortBy] = useState('popular');
  const [selectedModalState, setSelectedModalState] = useState(null);

  const openProductModal = (product, initialVariant = null) => {
    setSelectedModalState({ product, initialVariant });
  };

  const categoryMeta = useMemo(
    () => getCategoryMeta(categories, selectedCategory),
    [categories, selectedCategory]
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

  return (
    <section className="relative py-6 sm:py-10 overflow-x-clip bg-gradient-to-b from-[#fffdf5] via-amber-50/75 to-[#fff9e6] flex-1">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-amber-300/35 blur-3xl" />
        <div className="absolute bottom-12 -left-20 w-96 h-80 rounded-full bg-orange-200/30 blur-3xl" />
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Back button & Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-amber-100 text-neutral-900 font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Beranda</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="font-medium text-neutral-600">Kategori</span>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="font-bold text-neutral-950">
              {showWishlistOnly ? 'Produk Favorit' : categoryMeta.name}
            </span>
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

        {/* Category Header Banner */}
        <div className="rounded-2xl border border-amber-200/80 bg-[#fffdf5] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold tracking-[0.16em] uppercase text-amber-800">
              <Layers className="w-3.5 h-3.5" />
              {showWishlistOnly ? 'KOLEKSI FAVORIT' : 'KATEGORI PRODUK'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950">
              {showWishlistOnly ? 'Produk Favorit Saya' : categoryMeta.name}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 max-w-2xl">
              {showWishlistOnly
                ? 'Daftar produk pilihan yang sudah Anda simpan ke favorit.'
                : categoryMeta.description}
            </p>
          </div>

          <div className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400/25 border border-amber-300/70 text-xs font-bold text-amber-950 self-start sm:self-center">
            <span>{filteredProducts.length} Produk Tersedia</span>
          </div>
        </div>

        {/* Filterable Product Grid */}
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
