import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Star, ShoppingBag, MessageCircle, ShieldCheck, Truck, RefreshCw, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { getProductVariants } from '../data/productVariants';

export default function ProductModal({ product, initialVariant = null, onClose }) {
  const { addToCart, formatRupiah } = useCart();
  const { settings } = useSettings();
  const variants = useMemo(() => getProductVariants(product), [product]);

  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(
    () => initialVariant || variants[0]?.label || 'Standard Ready Stock'
  );
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [showNotification, setShowNotification] = useState(false);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, [onClose]);

  if (!product) return null;

  const activeVariantObj =
    variants.find((v) => v.label === selectedVariant) || variants[0];
  const activeImages = activeVariantObj?.images?.length
    ? activeVariantObj.images
    : [activeVariantObj?.image || product.image];
  const photoIndex = Math.min(selectedPhotoIndex, activeImages.length - 1);
  const displayedImage = activeImages[photoIndex] || product.image;

  const priceNum = Number(product.price ?? 0);
  const originalPriceNum = Number(product.original_price ?? 0);
  const hasDiscount = originalPriceNum > 0 && originalPriceNum > priceNum;
  const availableStock =
    activeVariantObj?.stock !== null && activeVariantObj?.stock !== undefined
      ? activeVariantObj.stock
      : Math.max(0, Number(product.stock ?? 0));
  const isOutOfStock = availableStock <= 0;
  const safeQuantity = isOutOfStock ? 1 : Math.min(quantity, availableStock);
  const soldCount = Math.max(0, Number(product.sold_count ?? 0));

  const handleAddToCart = (event) => {
    if (isOutOfStock) return;
    const added = addToCart(product, safeQuantity, {
      variant: selectedVariant,
      variantId: activeVariantObj?.id,
      stock: availableStock,
      image: displayedImage,
      sourceRect: event?.currentTarget?.getBoundingClientRect?.() || null,
    });
    if (!added) return;
    setShowNotification(true);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setShowNotification(false);
      onClose();
    }, 900);
  };

  const handleDirectWhatsApp = () => {
    const waNumber = String(settings.whatsapp || '6287748458080').replace(/[^\d]/g, '');
    const message = `Halo Admin Cikoko Collection, saya mau order:\n\n*${product.name}*\n• Jumlah: ${safeQuantity} unit\n• Pilihan: ${selectedVariant}\n• Harga Satuan: ${formatRupiah(priceNum)}\n• Total: ${formatRupiah(priceNum * safeQuantity)}\n\nMohon info ketersediaan stok & ongkir ke alamat saya. Terima kasih!`;
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const featuresList = typeof product.features === 'string'
    ? product.features.split(',').map((f) => f.trim()).filter(Boolean)
    : (Array.isArray(product.features) ? product.features : []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-amber-950/35 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="relative bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full max-h-[94vh] overflow-y-auto shadow-2xl border border-amber-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Tutup Detail"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 sm:p-8">
          {/* Image & Thumbnails */}
          <div className="space-y-4">
            <div className="relative aspect-[4/3] md:aspect-square rounded-2xl overflow-hidden bg-stone-50 border border-stone-200/80">
              <img
                key={displayedImage}
                src={displayedImage}
                alt={`${product.name} - ${selectedVariant}`}
                className="w-full h-full object-contain p-2 animate-fadeIn"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/logo.png';
                }}
              />
              {product.is_bestseller ? (
                <span className="absolute top-3 left-3 bg-amber-400 text-stone-950 text-xs font-black px-2.5 py-1 rounded-md shadow-sm">
                  ★ Terlaris
                </span>
              ) : null}
              {activeImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedPhotoIndex((photoIndex - 1 + activeImages.length) % activeImages.length)}
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow-md flex items-center justify-center text-stone-800 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPhotoIndex((photoIndex + 1) % activeImages.length)}
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow-md flex items-center justify-center text-stone-800 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white/85 px-2 py-1">
                    {activeImages.map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        onClick={() => setSelectedPhotoIndex(index)}
                        aria-label={`Tampilkan foto ${index + 1}`}
                        aria-current={photoIndex === index ? 'true' : undefined}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          photoIndex === index ? 'w-5 bg-amber-500' : 'w-2 bg-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
              {variants.length > 1 && (
                <span className="absolute bottom-3 left-3 bg-white/92 backdrop-blur-sm text-stone-900 text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-xs border border-stone-200/80 flex items-center gap-1.5">
                  {activeVariantObj?.hex && (
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: activeVariantObj.hex }}
                    />
                  )}
                  <span>{selectedVariant}</span>
                </span>
              )}
            </div>

            {activeImages.length > 1 && (
              <p className="text-center text-[11px] font-semibold text-stone-500">
                Foto {photoIndex + 1} dari {activeImages.length}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/60">
                <ShieldCheck className="w-4 h-4 text-amber-500 mx-auto mb-1" />
                <span className="font-bold text-stone-900 block text-[11px]">Garansi</span>
                <span className="text-[10px] text-stone-500">Jahitan Kuat</span>
              </div>
              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/60">
                <Truck className="w-4 h-4 text-amber-500 mx-auto mb-1" />
                <span className="font-bold text-stone-900 block text-[11px]">Kirim Cepat</span>
                <span className="text-[10px] text-stone-500">Ready Stock</span>
              </div>
              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/60">
                <RefreshCw className="w-4 h-4 text-amber-500 mx-auto mb-1" />
                <span className="font-bold text-stone-900 block text-[11px]">Double Zipper</span>
                <span className="text-[10px] text-stone-500">Aman & Rapi</span>
              </div>
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 inline-block">
                {product.category_name || 'Katalog Cikoko'}
              </span>

              <h2 className="text-xl sm:text-2xl font-black text-stone-900 leading-tight">
                {product.name}
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="flex items-center gap-1 text-amber-500">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-stone-900">{product.rating ?? '5.0'}</span>
                </div>
                <span className="text-stone-300">|</span>
                <span className="text-stone-500 font-medium">{soldCount} terjual</span>
                <span className="text-stone-300">|</span>
                <span
                  className={`font-semibold px-2 py-0.5 rounded-md text-[11px] ${
                    isOutOfStock
                      ? 'text-rose-700 bg-rose-50'
                      : 'text-emerald-700 bg-emerald-50'
                  }`}
                >
                  {isOutOfStock ? 'Stok Habis' : `Stok: ${availableStock} unit`}
                </span>
              </div>

              <div className="flex items-baseline gap-3 pt-1">
                <span className="text-2xl sm:text-3xl font-black text-stone-950">
                  {formatRupiah(priceNum)}
                </span>
                {hasDiscount && (
                  <span className="text-sm text-stone-400 line-through">
                    {formatRupiah(originalPriceNum)}
                  </span>
                )}
              </div>

              {variants.length > 1 && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-bold text-stone-800">
                    Warna: <span className="text-amber-800">{activeVariantObj?.label}</span>
                    {activeVariantObj?.stock !== null && activeVariantObj?.stock !== undefined && (
                      <span className="ml-2 text-[11px] font-semibold text-stone-500">
                        ({activeVariantObj.stock > 0 ? `${activeVariantObj.stock} tersedia` : 'Habis'})
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {variants.map((variant) => {
                      const isActive = selectedVariant === variant.label;
                      const variantEmpty = variant.stock !== null && variant.stock !== undefined && variant.stock <= 0;
                      return (
                        <button
                          key={variant.id || variant.label}
                          type="button"
                          onClick={() => {
                            setSelectedVariant(variant.label);
                            setSelectedPhotoIndex(0);
                            setQuantity(1);
                          }}
                          title={variantEmpty ? `${variant.label} (Habis)` : variant.label}
                          aria-label={`Pilih warna ${variant.label}`}
                          aria-pressed={isActive}
                          className={`w-8 h-8 rounded-full border border-stone-300 transition-all cursor-pointer ${
                            isActive ? 'ring-2 ring-amber-500 ring-offset-2 scale-105' : 'hover:scale-105'
                          } ${variantEmpty ? 'opacity-40' : ''}`}
                          style={{ backgroundColor: variant.hex || '#e7e5e4' }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-3">
                {product.description}
              </p>

              <div className="space-y-1.5 text-xs text-stone-700 bg-stone-50 p-3 rounded-xl border border-stone-200/80">
                {product.dimensions && (
                  <div className="flex justify-between">
                    <span className="text-stone-500">Dimensi:</span>
                    <span className="font-semibold text-stone-900">{product.dimensions}</span>
                  </div>
                )}
                {product.material && (
                  <div className="flex justify-between">
                    <span className="text-stone-500">Bahan:</span>
                    <span className="font-semibold text-stone-900">{product.material}</span>
                  </div>
                )}
              </div>

              {featuresList.length > 0 && (
                <div className="space-y-1 pt-1">
                  <span className="text-[11px] font-bold text-stone-800 uppercase tracking-wider block">
                    Keunggulan Produk:
                  </span>
                  <ul className="space-y-1 text-xs text-stone-600">
                    {featuresList.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center gap-4 pt-2">
                <span className="text-xs font-bold text-stone-800">Jumlah:</span>
                <div className="inline-flex items-center border border-stone-300 rounded-xl overflow-hidden bg-white shadow-xs">
                  <button
                    type="button"
                    disabled={isOutOfStock || safeQuantity <= 1}
                    onClick={() => setQuantity(Math.max(1, safeQuantity - 1))}
                    className="px-3 py-1 text-stone-600 hover:bg-stone-100 font-bold cursor-pointer disabled:opacity-40"
                  >
                    -
                  </button>
                  <span className="px-3 py-1 text-xs font-bold text-stone-900 min-w-8 text-center">
                    {safeQuantity}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || safeQuantity >= availableStock}
                    onClick={() => setQuantity(Math.min(availableStock, safeQuantity + 1))}
                    className="px-3 py-1 text-stone-600 hover:bg-stone-100 font-bold cursor-pointer disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
                <span className="text-xs text-stone-500">
                  Subtotal: <strong className="text-stone-900">{formatRupiah(priceNum * safeQuantity)}</strong>
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-stone-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                  className={`w-full flex items-center justify-center gap-2 font-bold py-3 px-4 rounded-xl text-xs sm:text-sm transition-all shadow-sm ${
                    isOutOfStock
                      ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                      : 'bg-amber-400 hover:bg-amber-500 text-stone-950 active:scale-98 cursor-pointer'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{isOutOfStock ? 'Stok Habis' : 'Tambah Keranjang'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDirectWhatsApp}
                  className="w-full flex items-center justify-center gap-2 bg-stone-900 hover:bg-stone-800 text-white font-bold py-3 px-4 rounded-xl text-xs sm:text-sm transition-all shadow-sm active:scale-98 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>Pesan via WhatsApp</span>
                </button>
              </div>

              {showNotification && (
                <div className="p-2 bg-emerald-50 text-emerald-800 text-xs rounded-lg text-center font-semibold border border-emerald-200 animate-fadeIn">
                  ✓ Berhasil ditambahkan ke keranjang belanja!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
