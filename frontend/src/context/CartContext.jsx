import React, { useCallback, useContext, useState, useEffect } from 'react';
import { useSettings } from './SettingsContext';
import { getProductVariants } from '../data/productVariants';
import { CartContext } from './cartContextState';

function resolveAvailableStock(product, options) {
  if (options.stock !== undefined && options.stock !== null) {
    return Math.max(0, Number(options.stock));
  }
  if (product.stock !== undefined && product.stock !== null) {
    return Math.max(0, Number(product.stock));
  }
  return null;
}

function upsertCartItem(
  prev,
  product,
  qtyToAdd,
  options,
  availableStock,
  { exclusiveSelect = false, replaceQuantity = false } = {}
) {
  const selectedVariant = options.variant || 'Standard Ready Stock';
  const selectedVariantId = options.variantId || null;
  const existingIndex = prev.findIndex(
    (item) =>
      item.id === product.id &&
      item.selectedVariant === selectedVariant &&
      (item.selectedVariantId || null) === selectedVariantId
  );

  const base = exclusiveSelect ? prev.map((item) => ({ ...item, selected: false })) : prev;

  if (existingIndex > -1) {
    return base.map((item, idx) => {
      if (idx !== existingIndex) return item;
      const cap = availableStock ?? item.maxStock ?? null;
      const targetQty = replaceQuantity ? qtyToAdd : item.quantity + qtyToAdd;
      return {
        ...item,
        price: Number(product.price),
        maxStock: cap,
        quantity: cap !== null ? Math.min(cap, targetQty) : targetQty,
        selected: true,
      };
    });
  }

  const initialQty = availableStock !== null ? Math.min(availableStock, qtyToAdd) : qtyToAdd;
  return [
    ...base,
    {
      id: product.id,
      name: product.name,
      price: Number(product.price),
      image: options.image || product.image,
      quantity: initialQty,
      maxStock: availableStock,
      selectedVariant,
      selectedVariantId,
      dimensions: product.dimensions || '',
      material: product.material || '',
      selected: true,
    },
  ];
}

export function CartProvider({ children }) {
  const { settings } = useSettings();
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('cikoko_cart');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed)
        ? parsed.map((item) => ({ ...item, selected: item.selected !== false }))
        : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('cikoko_cart', JSON.stringify(items));
    } catch (err) {
      console.error(err);
    }
  }, [items]);

  const addToCart = useCallback((product, quantity = 1, options = {}) => {
    const qtyToAdd = Math.max(1, Number(quantity) || 1);
    const availableStock = resolveAvailableStock(product, options);

    if (availableStock !== null && availableStock <= 0) {
      return false;
    }

    setItems((prev) =>
      upsertCartItem(prev, product, qtyToAdd, options, availableStock, {
        exclusiveSelect: false,
        replaceQuantity: false,
      })
    );

    setLastAdded({
      id: product.id,
      name: product.name,
      image: options.image || product.image,
      quantity: qtyToAdd,
      sourceRect: options.sourceRect || null,
      ts: Date.now(),
    });
    return true;
  }, []);

  const buyNow = useCallback((product, quantity = 1, options = {}) => {
    const qtyToAdd = Math.max(1, Number(quantity) || 1);
    const availableStock = resolveAvailableStock(product, options);

    if (availableStock !== null && availableStock <= 0) {
      return false;
    }

    setItems((prev) =>
      upsertCartItem(prev, product, qtyToAdd, options, availableStock, {
        exclusiveSelect: true,
        replaceQuantity: true,
      })
    );
    setIsCartOpen(true);
    return true;
  }, []);

  const removeFromCart = useCallback((index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateQuantity = useCallback((index, delta) => {
    setItems((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const nextQty = target.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      const cappedQty =
        target.maxStock !== null && target.maxStock !== undefined
          ? Math.min(target.maxStock, nextQty)
          : nextQty;
      return prev.map((item, i) => (i === index ? { ...item, quantity: cappedQty } : item));
    });
  }, []);

  const toggleItemSelected = useCallback((index) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, selected: item.selected === false } : item))
    );
  }, []);

  const toggleSelectAll = useCallback((checked) => {
    setItems((prev) => prev.map((item) => ({ ...item, selected: Boolean(checked) })));
  }, []);

  const removeSelectedItems = useCallback(() => {
    setItems((prev) => prev.filter((item) => item.selected === false));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncWithCatalog = useCallback((catalogProducts) => {
    if (!Array.isArray(catalogProducts) || catalogProducts.length === 0) return;
    const byId = new Map(catalogProducts.map((p) => [Number(p.id), p]));
    setItems((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        const live = byId.get(Number(item.id));
        if (!live) return item;
        const variants = getProductVariants(live);
        const matchedVar = variants.find(
          (v) =>
            (item.selectedVariantId && Number(v.id) === Number(item.selectedVariantId)) ||
            (v.label && item.selectedVariant && v.label.toLowerCase() === item.selectedVariant.toLowerCase())
        );
        const livePrice = Number(live.price);
        const liveStock =
          matchedVar && matchedVar.stock !== null && matchedVar.stock !== undefined
            ? matchedVar.stock
            : live.stock !== undefined && live.stock !== null
              ? Math.max(0, Number(live.stock))
              : item.maxStock ?? null;
        const clampedQty =
          liveStock !== null && liveStock > 0
            ? Math.min(item.quantity, liveStock)
            : item.quantity;

        if (
          item.price !== livePrice ||
          item.maxStock !== liveStock ||
          item.quantity !== clampedQty ||
          item.name !== live.name
        ) {
          changed = true;
          return {
            ...item,
            name: live.name,
            price: livePrice,
            maxStock: liveStock,
            quantity: clampedQty,
          };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, []);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const selectedItems = items.filter((item) => item.selected !== false);
  const selectedCount = selectedItems.reduce((sum, item) => sum + item.quantity, 0);
  const selectedAmount = selectedItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );
  const allSelected = items.length > 0 && selectedItems.length === items.length;

  const formatRupiah = useCallback((number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Number(number || 0));
  }, []);

  const generateWhatsAppCheckout = useCallback(
    (customerInfo, orderCode, overrideItems = null, overrideTotal = null, paymentStatus = 'unpaid') => {
      const waNumber = String(settings.whatsapp || '6287748458080').replace(/[^\d]/g, '');
      const orderItems = Array.isArray(overrideItems) ? overrideItems : items;
      const orderTotal = overrideTotal !== null ? Number(overrideTotal) : totalAmount;
      const isPickup = customerInfo.delivery_method === 'pickup';

      let text = `*PESANAN BARU - CIKOKO COLLECTION*\n`;
      if (orderCode) text += `*Kode Order:* ${orderCode}\n`;
      text += `*Tanggal:* ${new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}\n\n`;

      text += `*Data Pemesan:*\n`;
      text += `• Nama: ${customerInfo.name}\n`;
      text += `• WhatsApp: ${customerInfo.phone}\n`;
      text += `• Pengambilan: ${isPickup ? 'Ambil di Toko (Self-Pickup)' : 'Kirim ke Alamat'}\n`;
      if (isPickup) {
        text += `• Lokasi Toko: ${settings.address}\n`;
      } else {
        text += `• Alamat Lengkap: ${customerInfo.address}\n`;
        text += `• Kota / Kecamatan: ${customerInfo.city || 'Bandar Lampung'}\n`;
      }
      if (customerInfo.payment_method) {
        text += `• Metode Pembayaran: ${customerInfo.payment_method}\n`;
      }
      if (paymentStatus === 'pending_verification') {
        text += `• Status Bayar: Sudah transfer (menunggu verifikasi admin)\n`;
      } else if (paymentStatus === 'paid') {
        text += `• Status Bayar: Lunas\n`;
      }
      if (customerInfo.notes) {
        text += `• Catatan Khusus: ${customerInfo.notes}\n`;
      }
      text += `\n*Rincian Produk:*\n`;

      orderItems.forEach((item, idx) => {
        text += `${idx + 1}. *${item.name}*\n`;
        text += `   - Varian warna: ${item.selectedVariant || 'Standard Ready Stock'}\n`;
        text += `   - Jumlah: ${item.quantity} unit\n`;
        text += `   - Subtotal: ${formatRupiah(Number(item.price) * item.quantity)}\n`;
      });

      text += `\n*TOTAL BELANJA: ${formatRupiah(orderTotal)}*\n\n`;
      if (paymentStatus === 'pending_verification') {
        text += `Halo Admin Cikoko Collection, saya sudah melakukan pembayaran untuk pesanan di atas. Mohon dicek dan diproses ya. Terima kasih!`;
      } else if (isPickup) {
        text += `Halo Admin Cikoko Collection, saya ingin konfirmasi pemesanan ambil di toko melalui website resmi. Mohon info kapan pesanan siap diambil. Terima kasih!`;
      } else {
        text += `Halo Admin Cikoko Collection, saya ingin konfirmasi pemesanan di atas melalui website resmi. Mohon informasi ongkir dan kelanjutannya. Terima kasih!`;
      }

      return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
    },
    [items, totalAmount, settings.whatsapp, settings.address, formatRupiah]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        selectedItems,
        selectedCount,
        selectedAmount,
        allSelected,
        isCartOpen,
        setIsCartOpen,
        lastAdded,
        addToCart,
        buyNow,
        removeFromCart,
        updateQuantity,
        toggleItemSelected,
        toggleSelectAll,
        removeSelectedItems,
        clearCart,
        syncWithCatalog,
        totalCount,
        totalAmount,
        formatRupiah,
        generateWhatsAppCheckout,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

const FALLBACK_CART = {
  items: [],
  selectedItems: [],
  selectedCount: 0,
  selectedAmount: 0,
  allSelected: false,
  isCartOpen: false,
  setIsCartOpen: () => {},
  lastAdded: null,
  addToCart: () => false,
  buyNow: () => false,
  removeFromCart: () => {},
  updateQuantity: () => {},
  toggleItemSelected: () => {},
  toggleSelectAll: () => {},
  removeSelectedItems: () => {},
  clearCart: () => {},
  syncWithCatalog: () => {},
  totalCount: 0,
  totalAmount: 0,
  formatRupiah: (n) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`,
  generateWhatsAppCheckout: () => '#',
};

export function useCart() {
  const context = useContext(CartContext);
  if (!context) return FALLBACK_CART;
  return context;
}
