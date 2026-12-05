import React from 'react';
import { AlertCircle, SlidersHorizontal } from 'lucide-react';
import ProductCard from './ProductCard';
import { buildCategoryTabs } from '../utils/catalogUtils';
import { LiquidGlassButton } from './ui/apple-tahoe-liquid-glass-button';

/**
 * Shared filterable & sortable product browser used by both ProductCatalog and CategoryView.
 */
export default function CatalogBrowser({
  categories = [],
  filteredProducts = [],
  loading = false,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  showWishlistOnly = false,
  onResetWishlist,
  wishlistIds = [],
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  formatRupiah,
  gridClassName = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5',
}) {
  const categoryTabs = buildCategoryTabs(categories);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categoryTabs.map((cat) => {
            const isActive = selectedCategory === cat.slug && !showWishlistOnly;
            return (
              <LiquidGlassButton
                key={`tab-${cat.id}`}
                type="button"
                interactive
                material={isActive ? 'regular' : 'clear'}
                tint={isActive ? '#fbbf24' : undefined}
                refraction={10}
                bezel={16}
                size="sm"
                onClick={() => {
                  onCategoryChange?.(cat.slug);
                }}
                className={`!px-3.5 !py-1.5 rounded-full text-xs whitespace-nowrap ${
                  isActive ? 'font-extrabold text-neutral-950' : 'font-semibold text-neutral-800'
                }`}
              >
                {cat.name}
              </LiquidGlassButton>
            );
          })}

          {showWishlistOnly && (
            <button
              type="button"
              onClick={onResetWishlist}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap bg-red-50 text-red-600 border border-red-200 cursor-pointer"
            >
              Reset Favorit ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500" />
          <select
            value={sortBy}
            onChange={(e) => onSortChange?.(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-white/85 bg-white/70 backdrop-blur-md text-xs font-medium text-neutral-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            <option value="popular">Terlaris</option>
            <option value="rating">Rating Tertinggi</option>
            <option value="price-low">Harga Terendah</option>
            <option value="price-high">Harga Tertinggi</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 py-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="space-y-3">
              <div className="aspect-square rounded-xl bg-neutral-100 animate-pulse" />
              <div className="h-3.5 bg-neutral-100 rounded w-3/4 animate-pulse" />
              <div className="h-3 bg-neutral-100 rounded w-1/2 animate-pulse" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="text-center py-14 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200 space-y-2.5">
          <AlertCircle className="w-8 h-8 text-neutral-400 mx-auto" />
          <h3 className="text-sm font-bold text-neutral-900">Produk Tidak Ditemukan</h3>
          <p className="text-xs text-neutral-500">
            {showWishlistOnly
              ? 'Anda belum menandai produk favorit dengan ikon hati.'
              : searchQuery
                ? `Tidak ada produk yang cocok dengan pencarian "${searchQuery}".`
                : 'Belum ada produk di kategori ini.'}
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange?.('all');
              onSearchChange?.('');
              onResetWishlist?.();
            }}
            className="text-xs font-semibold text-neutral-950 underline cursor-pointer"
          >
            Tampilkan Semua Produk
          </button>
        </div>
      ) : (
        <div className={gridClassName}>
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onSelect={onSelectProduct}
              onAddToCart={onAddToCart}
              formatRupiah={formatRupiah}
            />
          ))}
        </div>
      )}
    </div>
  );
}
