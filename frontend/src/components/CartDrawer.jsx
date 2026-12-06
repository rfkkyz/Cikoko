import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCircle,
  Clock,
  CreditCard,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import OrderReceipt, { OrderReceiptModal } from './OrderReceipt';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { submitOrder } from '../services/api';
import {
  DELIVERY_METHODS,
  getDeliveryMethodMeta,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  isCashPaymentMethod,
  PAYMENT_METHODS,
} from '../utils/orderStatus';

export default function CartDrawer({
  trackedOrders = [],
  onOrderCreated,
  onConfirmPayment,
  onOpenOrderTracker,
  onCatalogRefresh,
  storeStatus,
}) {
  const { settings } = useSettings();
  const {
    items,
    selectedItems,
    selectedCount,
    selectedAmount,
    allSelected,
    totalCount,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateQuantity,
    toggleItemSelected,
    toggleSelectAll,
    removeSelectedItems,
    formatRupiah,
    generateWhatsAppCheckout,
  } = useCart();

  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    address: '',
    city: 'Bandar Lampung (Kemiling / Kota)',
    notes: '',
    delivery_method: 'delivery',
    payment_method: PAYMENT_METHODS[0].value,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [proofFile, setProofFile] = useState(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  const handleCloseDrawer = () => {
    setIsCartOpen(false);
    setOrderSuccess(null);
    setProofFile(null);
    setPaymentError('');
    setIsReceiptModalOpen(false);
  };

  useEffect(() => {
    if (!isCartOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isReceiptModalOpen) {
        setIsCartOpen(false);
        setOrderSuccess(null);
        setProofFile(null);
        setPaymentError('');
        setIsReceiptModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen, isReceiptModalOpen, setIsCartOpen]);

  const showingOrderSuccess = Boolean(orderSuccess);

  if (!isCartOpen) return null;

  const isPickupSelected = customer.delivery_method === 'pickup';
  const selectedPaymentOption =
    PAYMENT_METHODS.find(
      (method) =>
        method.value === customer.payment_method || method.pickupValue === customer.payment_method
    ) || PAYMENT_METHODS[0];

  const liveTrackedOrder = showingOrderSuccess
    ? trackedOrders.find((order) => order.order_code === orderSuccess.code)
    : null;

  const activeOrderStatus = liveTrackedOrder?.status || orderSuccess?.status || 'pending';
  const activePaymentStatus =
    liveTrackedOrder?.payment_status || orderSuccess?.payment_status || 'unpaid';
  const activeDeliveryMethod =
    liveTrackedOrder?.delivery_method || orderSuccess?.delivery_method || 'delivery';
  const statusMeta = getOrderStatusMeta(activeOrderStatus);
  const paymentMeta = getPaymentStatusMeta(activePaymentStatus);
  const deliveryMeta = getDeliveryMethodMeta(activeDeliveryMethod);
  const isCashOrder = isCashPaymentMethod(orderSuccess?.payment_method);

  const receiptOrderData = showingOrderSuccess
    ? {
        order_code: orderSuccess.code,
        offline: orderSuccess.offline,
        created_at: liveTrackedOrder?.created_at || orderSuccess.created_at,
        customer_name: orderSuccess.customer?.name,
        customer_phone: orderSuccess.customer?.phone,
        customer_address: orderSuccess.customer?.address,
        city: orderSuccess.customer?.city,
        notes: orderSuccess.notes || orderSuccess.customer?.notes || '',
        delivery_method: activeDeliveryMethod,
        payment_method: orderSuccess.payment_method,
        payment_status: activePaymentStatus,
        status: activeOrderStatus,
        total_amount: orderSuccess.totalAmount,
        items: orderSuccess.items,
      }
    : null;

  const handleDeliveryChange = (nextDelivery) => {
    setCustomer((prev) => {
      let nextPayment = prev.payment_method;
      if (nextDelivery === 'pickup' && prev.payment_method === 'COD / Bayar di Tempat') {
        nextPayment = 'Bayar di Toko';
      } else if (nextDelivery === 'delivery' && prev.payment_method === 'Bayar di Toko') {
        nextPayment = 'COD / Bayar di Tempat';
      }
      return { ...prev, delivery_method: nextDelivery, payment_method: nextPayment };
    });
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      setPaymentError('Pilih minimal 1 produk di keranjang untuk melanjutkan checkout.');
      return;
    }

    const cleanName = customer.name.trim();
    const cleanPhone = customer.phone.trim();
    const cleanAddress = customer.address.trim();

    if (!cleanName || !cleanPhone) {
      setPaymentError('Mohon lengkapi nama penerima dan nomor WhatsApp aktif.');
      return;
    }
    if (!isPickupSelected && !cleanAddress) {
      setPaymentError('Mohon isi alamat lengkap pengiriman untuk pesanan yang dikirim.');
      return;
    }

    setIsSubmitting(true);
    setPaymentError('');
    try {
      const snapshotItems = selectedItems.map((item) => ({ ...item }));
      const snapshotTotal = selectedAmount;
      const resolvedPaymentMethod =
        isPickupSelected && customer.payment_method === 'COD / Bayar di Tempat'
          ? 'Bayar di Toko'
          : customer.payment_method;

      const orderData = {
        customer_name: cleanName,
        customer_phone: cleanPhone,
        customer_address: isPickupSelected
          ? `Ambil di Toko (${settings.address})`
          : cleanAddress,
        city: isPickupSelected ? 'Ambil di Toko' : customer.city,
        notes: customer.notes.trim(),
        total_amount: snapshotTotal,
        delivery_method: customer.delivery_method,
        payment_method: resolvedPaymentMethod,
        items: snapshotItems,
      };

      const result = await submitOrder(orderData);
      const code = result.order_code || `CIK-${Date.now()}`;
      const serverTotal = result.total_amount !== undefined ? Number(result.total_amount) : snapshotTotal;
      const isOffline = Boolean(result.offline);

      const createdRecord = result.data || {
        order_code: code,
        customer_name: cleanName,
        customer_phone: cleanPhone,
        customer_address: orderData.customer_address,
        city: orderData.city,
        notes: orderData.notes,
        total_amount: serverTotal,
        delivery_method: customer.delivery_method,
        payment_method: resolvedPaymentMethod,
        payment_status: result.payment_status || 'unpaid',
        status: result.status || 'pending',
        items: snapshotItems,
        offline: isOffline,
        created_at: new Date().toISOString(),
      };

      onOrderCreated?.(createdRecord);
      if (!isOffline) {
        onCatalogRefresh?.();
      }

      setOrderSuccess({
        code,
        offline: isOffline,
        created_at: createdRecord.created_at || new Date().toISOString(),
        notes: orderData.notes,
        customer: {
          ...customer,
          name: cleanName,
          phone: cleanPhone,
          address: cleanAddress,
          payment_method: resolvedPaymentMethod,
        },
        items: snapshotItems,
        totalAmount: serverTotal,
        delivery_method: customer.delivery_method,
        payment_method: resolvedPaymentMethod,
        payment_status: createdRecord.payment_status || 'unpaid',
        status: createdRecord.status || 'pending',
      });
      setProofFile(null);
      removeSelectedItems();
    } catch (err) {
      console.error('Checkout error:', err);
      setPaymentError(err.message || 'Terjadi kendala saat menyimpan pesanan. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!orderSuccess?.code || orderSuccess.offline) return;
    setIsConfirmingPayment(true);
    setPaymentError('');
    try {
      const updated = await onConfirmPayment?.(
        orderSuccess.code,
        orderSuccess.payment_method,
        proofFile
      );
      setOrderSuccess((prev) =>
        prev
          ? {
              ...prev,
              payment_status: updated?.payment_status || 'pending_verification',
              payment_proof: updated?.payment_proof || prev.payment_proof,
              status: updated?.status || prev.status,
            }
          : prev
      );
      setProofFile(null);
    } catch (err) {
      setPaymentError(err.message || 'Gagal mengonfirmasi pembayaran.');
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  const handleOpenWhatsApp = () => {
    if (!orderSuccess) return;
    const waUrl = generateWhatsAppCheckout(
      orderSuccess.customer,
      orderSuccess.code,
      orderSuccess.items,
      orderSuccess.totalAmount,
      activePaymentStatus
    );
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={handleCloseDrawer}
        className="absolute inset-0 bg-amber-950/35 backdrop-blur-xs transition-opacity animate-fadeIn"
      ></div>

      <div className="fixed inset-y-0 right-0 w-full max-w-md flex cikoko-cart-drawer-shell">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang Belanja"
          className="w-full max-w-md bg-white shadow-2xl flex flex-col justify-between cikoko-cart-drawer-shell"
        >
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50 print:hidden">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-500" />
              <h3 className="font-black text-stone-900 text-base">
                {showingOrderSuccess ? 'Struk & Status Pesanan' : `Keranjang Belanja (${totalCount})`}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCloseDrawer}
              aria-label="Tutup keranjang belanja"
              className="w-8 h-8 rounded-full hover:bg-stone-200 text-stone-500 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 cikoko-cart-drawer-body">
            {storeStatus && !storeStatus.isOpen && (
              <div className="rounded-2xl bg-stone-900 text-white p-3.5 space-y-2 border border-amber-400/40">
                <div className="flex items-center gap-2 text-amber-300">
                  <Clock className="w-4 h-4 shrink-0" />
                  <p className="text-xs font-black">Toko Sedang Tutup</p>
                </div>
                <p className="text-[11px] text-stone-200 leading-relaxed">
                  Jam operasional: {storeStatus.operationalHours}. Pesanan tetap bisa dibuat sekarang dan diproses saat toko buka, atau langsung chat admin via WhatsApp.
                </p>
                <a
                  href={storeStatus.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Hubungi Admin / Chat WA</span>
                </a>
              </div>
            )}

            {showingOrderSuccess ? (
              <div className="space-y-4 animate-fadeIn">
                <div className="text-center space-y-2 pt-2">
                  <div
                    className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto ${
                      orderSuccess.offline
                        ? 'bg-amber-100 text-amber-700'
                        : statusMeta.key === 'cancelled'
                          ? 'bg-rose-100 text-rose-600'
                          : statusMeta.key === 'processing'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-600'
                    }`}
                  >
                    {orderSuccess.offline ? (
                      <AlertTriangle className="w-8 h-8" />
                    ) : statusMeta.key === 'cancelled' ? (
                      <XCircle className="w-8 h-8" />
                    ) : statusMeta.key === 'processing' ? (
                      <PackageCheck className="w-8 h-8" />
                    ) : (
                      <CheckCircle className="w-8 h-8" />
                    )}
                  </div>
                  <h4 className="text-lg font-black text-stone-900">
                    {orderSuccess.offline
                      ? 'Server Offline — Lanjutkan via WhatsApp'
                      : statusMeta.key === 'cancelled'
                        ? 'Pesanan Dibatalkan'
                        : statusMeta.key === 'completed'
                          ? 'Pesanan Selesai!'
                          : statusMeta.key === 'processing'
                            ? 'Pesanan Sedang Diproses!'
                            : 'Pesanan Berhasil Dibuat!'}
                  </h4>
                </div>

                {orderSuccess.offline && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 text-left space-y-1">
                    <p className="text-xs font-black text-amber-950">Pesanan belum tercatat di database</p>
                    <p className="text-[11px] text-amber-900 leading-relaxed">
                      Koneksi ke server sedang terputus. Klik tombol <strong>Kirim Konfirmasi ke WhatsApp Admin</strong> di bawah agar pesanan Anda tetap diproses.
                    </p>
                  </div>
                )}

                {statusMeta.key === 'processing' && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 text-left space-y-1">
                    <div className="flex items-center gap-2 text-amber-900">
                      <Bell className="w-4 h-4 shrink-0" />
                      <p className="text-xs font-black">Notifikasi: Pesanan Sedang Diproses</p>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Admin telah mengubah status pesanan Anda menjadi <strong>Diproses</strong>.{' '}
                      {deliveryMeta.isPickup
                        ? 'Pesanan Anda sedang disiapkan untuk diambil di toko.'
                        : 'Pesanan Anda sedang disiapkan.'}
                    </p>
                  </div>
                )}

                {statusMeta.key === 'pending' && paymentMeta.isPendingVerification && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-left space-y-1">
                    <div className="flex items-center gap-2 text-amber-900">
                      <Clock className="w-4 h-4 shrink-0" />
                      <p className="text-xs font-black">Menunggu Verifikasi Pembayaran Admin</p>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Konfirmasi pembayaran Anda sudah kami terima. Admin akan mengecek mutasi/bukti transfer lalu mengubah status ke <strong>Lunas & Diproses</strong>.
                    </p>
                  </div>
                )}

                {statusMeta.key === 'pending' && paymentMeta.isPaid && (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-left space-y-1">
                    <div className="flex items-center gap-2 text-emerald-900">
                      <CheckCircle className="w-4 h-4 shrink-0" />
                      <p className="text-xs font-black">Pembayaran Diverifikasi Lunas</p>
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      Pembayaran Anda telah diverifikasi oleh admin dan pesanan segera diproses.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${deliveryMeta.badgeClass}`}>
                    {deliveryMeta.label}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${paymentMeta.badgeClass}`}>
                    {paymentMeta.label}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${statusMeta.badgeClass}`}>
                    {statusMeta.label}
                  </span>
                </div>

                {deliveryMeta.isPickup && (
                  <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3 text-left text-[11px] text-sky-900 space-y-1">
                    <p className="font-bold">Lokasi Ambil Pesanan:</p>
                    <p>{settings.address}</p>
                    <a
                      href={settings.google_maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
                    >
                      <span>Buka Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {/* Struk Belanja + Barkot Toko */}
                {receiptOrderData && (
                  <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-3 sm:p-4">
                    <OrderReceipt
                      order={receiptOrderData}
                      compact
                      printable={!isReceiptModalOpen}
                      onOpenFullView={() => setIsReceiptModalOpen(true)}
                    />
                  </div>
                )}

                {/* Payment Step: only for online non-cash orders not yet paid or awaiting verification */}
                {!orderSuccess.offline && !isCashOrder && !paymentMeta.isPaid && !paymentMeta.isPendingVerification && statusMeta.key !== 'cancelled' && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3 text-left">
                    <p className="text-xs font-extrabold text-stone-900">
                      Langkah Pembayaran ({orderSuccess.payment_method})
                    </p>

                    {String(orderSuccess.payment_method).toLowerCase().includes('qris') ? (
                      <div className="rounded-xl bg-white border border-amber-200 p-3 space-y-2 text-[11px] text-stone-700">
                        <p className="font-bold text-stone-900">Pembayaran QRIS / E-Wallet:</p>
                        <p>{settings.qris_info}</p>
                        {settings.qris_image_url && (
                          <img
                            src={settings.qris_image_url}
                            alt="QRIS Cikoko Collection"
                            className="w-44 h-44 object-contain mx-auto rounded-lg border border-stone-200 bg-white p-1"
                          />
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl bg-white border border-amber-200 p-3 space-y-1 text-[11px] text-stone-700">
                        <p className="font-bold text-stone-900">Tujuan Transfer Bank:</p>
                        <p><strong>Bank:</strong> {settings.bank_name}</p>
                        <p><strong>No. Rekening:</strong> <span className="font-mono font-bold text-stone-950">{settings.bank_account_number}</span></p>
                        <p><strong>Atas Nama:</strong> {settings.bank_account_holder}</p>
                      </div>
                    )}

                    <p className="text-[11px] text-stone-600 leading-relaxed">
                      Nominal transfer: <strong>{formatRupiah(orderSuccess.totalAmount)}</strong>. Unggah bukti pembayaran (opsional, JPG/PNG/WebP maks. 3 MB) lalu klik konfirmasi.
                    </p>

                    <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-amber-400 bg-white text-[11px] font-semibold text-stone-700 cursor-pointer hover:bg-amber-50 transition-colors">
                      <Upload className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="truncate">
                        {proofFile ? `Bukti terpilih: ${proofFile.name}` : 'Unggah Foto Bukti Transfer (Opsional)'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          if (file && file.size > 3 * 1024 * 1024) {
                            setPaymentError('Ukuran foto bukti transfer maksimal 3 MB.');
                            return;
                          }
                          setPaymentError('');
                          setProofFile(file);
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleConfirmPayment}
                      disabled={isConfirmingPayment}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black py-3 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      {isConfirmingPayment ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CreditCard className="w-4 h-4" />
                      )}
                      <span>
                        {isConfirmingPayment
                          ? 'Mengirim Konfirmasi...'
                          : 'Kirim Konfirmasi Pembayaran'}
                      </span>
                    </button>
                  </div>
                )}

                {!orderSuccess.offline && isCashOrder && statusMeta.key !== 'cancelled' && (
                  <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3.5 text-left text-[11px] text-sky-900 leading-relaxed">
                    <strong>{orderSuccess.payment_method}:</strong> Tidak perlu transfer di awal. Pembayaran sebesar{' '}
                    <strong>{formatRupiah(orderSuccess.totalAmount)}</strong> dilakukan langsung saat{' '}
                    {deliveryMeta.isPickup ? 'mengambil barang di toko' : 'kurir mengantar pesanan'}.
                  </div>
                )}

                {paymentError && (
                  <p className="text-xs font-semibold text-rose-600 text-center">{paymentError}</p>
                )}

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={handleOpenWhatsApp}
                    className="w-full flex items-center justify-center gap-2 bg-white hover:bg-stone-50 border border-stone-300 text-stone-900 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    <span>Kirim Konfirmasi ke WhatsApp Admin</span>
                  </button>

                  {onOpenOrderTracker && !orderSuccess.offline && (
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseDrawer();
                        onOpenOrderTracker();
                      }}
                      className="w-full flex items-center justify-center gap-2 bg-stone-900 hover:bg-stone-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      <Bell className="w-4 h-4 text-amber-400" />
                      <span>Pantau Status & Notifikasi Pesanan</span>
                    </button>
                  )}

                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setOrderSuccess(null)}
                      className="w-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      Lihat Sisa Produk di Keranjang ({items.length})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCloseDrawer}
                    className="w-full bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold py-3 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Selesai & Lanjut Belanja
                  </button>
                </div>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto border border-amber-100">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-stone-800 text-base">Keranjang Anda Masih Kosong</h4>
                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                  Silakan pilih bean bag favorit atau isian butiran styrofoam di katalog produk kami.
                </p>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-stone-900 bg-amber-400 hover:bg-amber-500 px-4 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  <span>Mulai Belanja</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Shopee-style Select All Header */}
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-amber-50/80 border border-amber-200/80">
                  <button
                    type="button"
                    onClick={() => toggleSelectAll(!allSelected)}
                    className="inline-flex items-center gap-2.5 text-xs font-bold text-stone-900 cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                        allSelected
                          ? 'bg-amber-400 border-amber-500 text-stone-950'
                          : 'bg-white border-stone-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span>Pilih Semua ({items.length})</span>
                  </button>
                  <span className="text-[11px] font-bold text-amber-800">
                    {selectedItems.length} dipilih
                  </span>
                </div>

                {/* Items List */}
                <div className="space-y-3">
                  {items.map((item, idx) => {
                    const isChecked = item.selected !== false;
                    const atStockLimit =
                      item.maxStock !== null && item.maxStock !== undefined && item.quantity >= item.maxStock;
                    return (
                      <div
                        key={`${item.id}-${item.selectedVariant}-${idx}`}
                        className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-all ${
                          isChecked
                            ? 'border-amber-300/90 bg-white shadow-xs'
                            : 'border-stone-200/70 bg-stone-50/70 opacity-75'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleItemSelected(idx)}
                          aria-label={`Pilih ${item.name}`}
                          aria-pressed={isChecked}
                          className={`w-5 h-5 rounded-md border shrink-0 flex items-center justify-center transition-colors cursor-pointer ${
                            isChecked
                              ? 'bg-amber-400 border-amber-500 text-stone-950'
                              : 'bg-white border-stone-300 text-transparent hover:border-amber-400'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </button>

                        <img
                          src={item.image}
                          alt={item.name}
                          onClick={() => toggleItemSelected(idx)}
                          className="w-16 h-16 rounded-xl object-cover bg-stone-100 shrink-0 cursor-pointer"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/logo.png';
                          }}
                        />
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <h4 className="font-bold text-xs text-stone-900 truncate">
                              {item.name}
                            </h4>
                            <span className="text-[10px] text-stone-500 block">
                              {item.selectedVariant}
                              {item.maxStock !== null && item.maxStock !== undefined
                                ? ` • Stok: ${item.maxStock}`
                                : ''}
                            </span>
                            <span className="font-extrabold text-xs text-amber-700">
                              {formatRupiah(item.price)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <div className="inline-flex items-center border border-stone-200 rounded-lg overflow-hidden bg-stone-50">
                              <button
                                type="button"
                                onClick={() => updateQuantity(idx, -1)}
                                aria-label="Kurangi jumlah"
                                className="px-2 py-0.5 text-stone-600 hover:bg-stone-200 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2 text-xs font-bold text-stone-800 min-w-5 text-center">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={atStockLimit}
                                onClick={() => updateQuantity(idx, 1)}
                                aria-label="Tambah jumlah"
                                title={atStockLimit ? 'Mencapai batas stok tersedia' : 'Tambah jumlah'}
                                className="px-2 py-0.5 text-stone-600 hover:bg-stone-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeFromCart(idx)}
                              className="text-stone-400 hover:text-red-500 p-1 transition-colors cursor-pointer"
                              title="Hapus produk"
                              aria-label="Hapus produk"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Subtotal Banner */}
                <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-stone-600 block">
                      Total Dipilih ({selectedItems.length} produk)
                    </span>
                    <span className="text-lg font-black text-stone-950">
                      {formatRupiah(selectedAmount)}
                    </span>
                  </div>
                  <span className="text-[11px] text-amber-800 bg-amber-200/70 px-2 py-0.5 rounded font-bold">
                    {selectedCount} unit
                  </span>
                </div>

                {/* Checkout Information Form */}
                <form onSubmit={handleCheckout} id="cart-checkout-form" className="space-y-3 pt-2 border-t border-stone-100">
                  <h4 className="text-xs font-black uppercase tracking-wider text-stone-800">
                    Data Pengiriman & Pembayaran
                  </h4>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1.5">
                      Pilih Cara Pengambilan Pesanan
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {DELIVERY_METHODS.map((option) => {
                        const active = customer.delivery_method === option.value;
                        const Icon = option.value === 'pickup' ? Store : Truck;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handleDeliveryChange(option.value)}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-400 text-stone-950'
                                : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-xs font-extrabold">
                              <Icon className={`w-3.5 h-3.5 ${active ? 'text-amber-600' : 'text-stone-400'}`} />
                              <span>{option.label}</span>
                            </div>
                            <p className="text-[10px] text-stone-500 mt-0.5 leading-snug">
                              {option.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      Nama Penerima <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Nama Anda"
                      value={customer.name}
                      onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      No. WhatsApp Aktif <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="08xxxxxxxxxx"
                      value={customer.phone}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>

                  {isPickupSelected ? (
                    <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 space-y-1.5 text-xs">
                      <div className="flex items-center gap-1.5 font-extrabold text-sky-900">
                        <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>Lokasi Pengambilan di Toko (Tanpa Ongkir)</span>
                      </div>
                      <p className="text-[11px] text-sky-800 leading-relaxed">
                        {settings.address}
                      </p>
                      <p className="text-[11px] text-sky-700">
                        Jam operasional: {storeStatus?.operationalHours || settings.operational_hours}
                      </p>
                      <a
                        href={settings.google_maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:underline"
                      >
                        <span>Lihat Lokasi di Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          Kota / Wilayah Pengiriman
                        </label>
                        <select
                          value={customer.city}
                          onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
                        >
                          <option value="Bandar Lampung (Kemiling / Kota)">Bandar Lampung (Kemiling & Sekitarnya)</option>
                          <option value="Lampung Selatan / Natar">Lampung Selatan / Natar</option>
                          <option value="Metro / Pringsewu">Metro / Pringsewu</option>
                          <option value="Luar Kota / Luar Lampung">Wilayah Lain / Luar Lampung (Ekspedisi)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          Alamat Lengkap Pengiriman <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          rows="2"
                          required
                          placeholder="Jalan, No. Rumah, RT/RW, Kelurahan/Kecamatan..."
                          value={customer.address}
                          onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
                        ></textarea>
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      Metode Pembayaran
                    </label>
                    <select
                      value={customer.payment_method}
                      onChange={(e) => setCustomer({ ...customer, payment_method: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
                    >
                      {PAYMENT_METHODS.map((method) => {
                        const val = isPickupSelected && method.pickupValue ? method.pickupValue : method.value;
                        return (
                          <option key={method.value} value={val}>
                            {isPickupSelected && method.pickupLabel ? method.pickupLabel : method.label}
                          </option>
                        );
                      })}
                    </select>
                    <p className="text-[11px] text-stone-500 mt-1">
                      {isPickupSelected && selectedPaymentOption.pickupHint
                        ? selectedPaymentOption.pickupHint
                        : selectedPaymentOption.hint}
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      Catatan Tambahan (Warna / Ukuran / Request)
                    </label>
                    <input
                      type="text"
                      placeholder="Misal: Warna kuning kombinasi hitam"
                      value={customer.notes}
                      onChange={(e) => setCustomer({ ...customer, notes: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                </form>

                {paymentError && (
                  <p className="text-xs font-semibold text-rose-600">{paymentError}</p>
                )}
              </div>
            )}
          </div>

          {/* Footer Checkout Button */}
          {items.length > 0 && !showingOrderSuccess && (
            <div className="p-4 sm:p-5 border-t border-stone-200 bg-stone-50 space-y-2">
              <button
                type="submit"
                form="cart-checkout-form"
                disabled={isSubmitting || selectedItems.length === 0}
                className="w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-stone-950 font-black py-3.5 px-4 rounded-xl text-xs sm:text-sm transition-all shadow-md active:scale-98 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'Menyimpan Pesanan...'
                    : selectedItems.length === 0
                      ? 'Pilih Produk untuk Checkout'
                      : `Buat Pesanan (${selectedCount} unit)`}
                </span>
              </button>
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Stok dicek & total dihitung otomatis di server</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <OrderReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        order={receiptOrderData}
      />
    </div>
  );
}
