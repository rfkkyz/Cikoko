import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Plus, Star } from 'lucide-react';
import { getProductVariants } from '../data/productVariants';

const MAX_TILT_DEG = 14;
const MAX_ROLL_DEG = 2;

/**
 * Reusable 3D interactive tilt + glassmorphism shop product card.
 */
export default function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onSelect,
  onAddToCart,
  formatRupiah,
}) {
  const variants = useMemo(() => getProductVariants(product), [product]);
  const [activeIndex, setActiveIndex] = useState(0);
  const cardRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const safeIndex = activeIndex < variants.length ? activeIndex : 0;
  const activeVariant = variants[safeIndex];
  const displayImage = activeVariant?.image || product.image;
  const swatchVariants = variants.filter((v) => v.hex && v.image);

  const priceNum = Number(product.price ?? 0);
  const originalPriceNum = Number(product.original_price ?? 0);
  const hasDiscount = originalPriceNum > 0 && originalPriceNum > priceNum;
  const discountPercent = hasDiscount
    ? Math.round(((originalPriceNum - priceNum) / originalPriceNum) * 100)
    : 0;

  const activeStock =
    activeVariant?.stock !== null && activeVariant?.stock !== undefined
      ? activeVariant.stock
      : Math.max(0, Number(product.stock ?? 0));
  const isOutOfStock = activeStock <= 0;
  const soldCount = Math.max(0, Number(product.sold_count ?? 0));

  const applyTilt = (clientX, clientY) => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    const dx = px - 0.5;
    const dy = py - 0.5;

    const rotateX = (-dy * 2 * MAX_TILT_DEG).toFixed(2);
    const rotateY = (dx * 2 * MAX_TILT_DEG).toFixed(2);
    const rotateZ = (-dx * 2 * MAX_ROLL_DEG).toFixed(2);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      cardRef.current.style.transition = 'transform 90ms ease-out, box-shadow 220ms ease';
      cardRef.current.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale3d(1.03, 1.03, 1.03)`;
      cardRef.current.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      cardRef.current.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
      cardRef.current.style.setProperty('--glare-opacity', '1');
    });
  };

  const resetTilt = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const el = cardRef.current;
    if (!el) return;
    el.style.transition = 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 320ms ease';
    el.style.transform = 'rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale3d(1, 1, 1)';
    el.style.setProperty('--glare-opacity', '0');
  };

  const handleOpen = () => {
    onSelect(product, activeVariant?.label);
  };

  return (
    <div className="shop-card-perspective min-w-0 hover:z-20">
      <article
        ref={cardRef}
        onMouseMove={(e) => applyTilt(e.clientX, e.clientY)}
        onMouseLeave={resetTilt}
        onTouchStart={(e) => {
          const touch = e.touches?.[0];
          if (touch) applyTilt(touch.clientX, touch.clientY);
        }}
        onTouchMove={(e) => {
          const touch = e.touches?.[0];
          if (touch) applyTilt(touch.clientX, touch.clientY);
        }}
        onTouchEnd={resetTilt}
        onTouchCancel={resetTilt}
        className="shop-card-tilt group relative flex flex-col h-full min-w-0 rounded-2xl bg-white border border-amber-200/80 shadow-[0_10px_28px_-12px_rgba(180,83,9,0.16)] hover:shadow-[0_22px_44px_-14px_rgba(180,83,9,0.26)] p-2.5 sm:p-3 transition-shadow"
      >
        <div
          onClick={handleOpen}
          className="shop-card-3d-group relative z-20 aspect-square cursor-pointer"
        >
          <div className="shop-card-float-sm w-full h-full rounded-xl bg-stone-50 border border-stone-100 overflow-hidden">
            <img
              src={displayImage}
              alt={product.name}
              className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${isOutOfStock ? 'opacity-65 grayscale-[30%]' : ''}`}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/logo.png';
              }}
            />
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            aria-label="Simpan ke Favorit"
            className="shop-card-float-md absolute top-2.5 right-2.5 z-30 w-9 h-9 rounded-full bg-white hover:bg-amber-50 border border-stone-200/80 shadow-sm flex items-center justify-center transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 transition-colors ${
                isWishlisted ? 'fill-red-500 text-red-500' : 'text-neutral-700'
              }`}
              strokeWidth={1.8}
            />
          </button>

          {isOutOfStock ? (
            <span className="shop-card-float-md absolute top-2.5 left-2.5 z-30 bg-stone-900/80 backdrop-blur-md border border-white/30 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
              Stok Habis
            </span>
          ) : hasDiscount && discountPercent > 0 ? (
            <span className="shop-card-float-md absolute top-2.5 left-2.5 z-30 bg-amber-400/90 backdrop-blur-md border border-white/75 text-neutral-950 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-sm">
              -{discountPercent}%
            </span>
          ) : null}

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => {
              e.stopPropagation();
              if (isOutOfStock) return;
              onAddToCart(product, 1, {
                variant: activeVariant?.label,
                variantId: activeVariant?.id,
                stock: activeStock,
                image: displayImage,
                sourceRect: e.currentTarget.getBoundingClientRect(),
              });
            }}
            className={`shop-card-float-md absolute bottom-2.5 right-2.5 z-30 min-h-9 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 translate-y-0 sm:translate-y-1 sm:group-hover:translate-y-0 transition-all text-[11px] font-bold px-3 py-1.5 rounded-xl border shadow-md flex items-center gap-1 ${
              isOutOfStock
                ? 'bg-stone-200 border-stone-300 text-stone-500 cursor-not-allowed'
                : 'bg-amber-400 hover:bg-amber-500 border-amber-300 text-neutral-950 cursor-pointer'
            }`}
            title={isOutOfStock ? 'Stok habis' : 'Tambah ke Keranjang'}
          >
            {!isOutOfStock && <Plus className="w-3.5 h-3.5" />}
            <span>{isOutOfStock ? 'Habis' : 'Keranjang'}</span>
          </button>
        </div>

        <div className="shop-card-float-sm relative z-20 pt-3 px-1 pb-1 space-y-1.5 flex-1 flex flex-col justify-between">
          <div>
            <h3
              onClick={handleOpen}
              className="text-xs sm:text-[13px] font-bold text-neutral-950 line-clamp-2 min-h-8 hover:text-amber-800 transition-colors cursor-pointer"
              title={product.name}
            >
              {product.name}
            </h3>
            <p className="text-[11px] text-neutral-600/90 line-clamp-1 mt-0.5">
              {product.category_name || 'Cikoko Collection'}
            </p>

            {swatchVariants.length > 1 && (
              <div className="flex items-center gap-1.5 pt-1.5" onClick={(e) => e.stopPropagation()}>
                {swatchVariants.slice(0, 6).map((v) => {
                  const idx = variants.findIndex((item) => item.label === v.label);
                  const isSelected = idx === safeIndex;
                  return (
                    <button
                      key={v.id || v.label}
                      type="button"
                      title={v.stock !== null && v.stock !== undefined ? `${v.label} (Stok: ${v.stock})` : v.label}
                      aria-label={`Pilih warna ${v.label}`}
                      onClick={() => setActiveIndex(idx)}
                      className={`w-3.5 h-3.5 rounded-full border transition-transform cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-amber-500 ring-offset-1 scale-110 border-white shadow-xs'
                          : 'border-white/80 shadow-xs hover:scale-110'
                      }`}
                      style={{ backgroundColor: v.hex }}
                    />
                  );
                })}
                {swatchVariants.length > 6 && (
                  <button
                    type="button"
                    onClick={handleOpen}
                    className="text-[10px] font-semibold text-neutral-600 hover:text-amber-800 cursor-pointer"
                  >
                    +{swatchVariants.length - 6}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 mt-1 border-t border-stone-100">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="font-extrabold text-xs sm:text-[13px] text-amber-900">
                {formatRupiah(priceNum)}
              </span>
              {hasDiscount && (
                <span className="text-[10px] text-neutral-500 line-through">
                  {formatRupiah(originalPriceNum)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 text-[11px] shrink-0 px-1.5 py-0.5 rounded-full bg-amber-50 border border-amber-100">
              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
              <span className="font-semibold text-neutral-800">{product.rating ?? '5.0'}</span>
              <span className="text-neutral-500">({soldCount})</span>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
