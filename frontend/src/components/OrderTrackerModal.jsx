import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  PackageCheck,
  ReceiptText,
  RefreshCw,
  Search,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { OrderReceiptModal } from './OrderReceipt';
import { useSettings } from '../context/SettingsContext';
import {
  getDeliveryMethodMeta,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  isCashPaymentMethod,
  parseOrderItems,
} from '../utils/orderStatus';

const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export default function OrderTrackerModal({
  isOpen,
  onClose,
  trackedOrders = [],
  notifications = [],
  isRefreshing = false,
  onRefresh,
  onConfirmPayment,
  onLookupOrderCode,
  storeStatus,
}) {
  const { settings } = useSettings();
  const [searchCode, setSearchCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [payingOrderCode, setPayingOrderCode] = useState('');
  const [proofFilesByOrder, setProofFilesByOrder] = useState({});
  const [actionMessage, setActionMessage] = useState('');
  const [receiptOrder, setReceiptOrder] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !receiptOrder) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, receiptOrder, onClose]);

  if (!isOpen) return null;

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError('');
    setActionMessage('');
    if (!searchCode.trim()) return;
    setLookupLoading(true);
    try {
      const order = await onLookupOrderCode?.(searchCode.trim());
      setSearchCode('');
      if (order?.order_code) {
        setActionMessage(`Pesanan ${order.order_code} berhasil ditemukan dan ditambahkan ke daftar pantau.`);
      }
    } catch (error) {
      setLookupError(error.message || 'Kode pesanan tidak ditemukan.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleConfirmPay = async (order) => {
    setActionMessage('');
    setLookupError('');
    setPayingOrderCode(order.order_code);
    try {
      const proofFile = proofFilesByOrder[order.order_code] || null;
      await onConfirmPayment?.(order.order_code, order.payment_method, proofFile);
      setProofFilesByOrder((prev) => {
        const next = { ...prev };
        delete next[order.order_code];
        return next;
      });
      setActionMessage(`Konfirmasi pembayaran untuk ${order.order_code} terkirim. Menunggu verifikasi admin.`);
    } catch (error) {
      setLookupError(error.message || 'Gagal mengonfirmasi pembayaran.');
    } finally {
      setPayingOrderCode('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-amber-950/40 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-tracker-title"
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-white border border-amber-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-5 py-4 border-b border-stone-100 bg-stone-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 id="order-tracker-title" className="text-base font-black text-stone-900">
                Notifikasi & Status Pesanan
              </h3>
              <p className="text-[11px] text-stone-500">
                Pantau pembayaran dan pembaruan status pesanan dari admin secara langsung.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRefresh?.()}
              disabled={isRefreshing}
              className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-[11px] font-bold text-stone-700 hover:bg-stone-100 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Segarkan
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-stone-200 text-stone-500 flex items-center justify-center cursor-pointer"
              aria-label="Tutup modal pesanan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {storeStatus && !storeStatus.isOpen && (
            <div className="rounded-2xl bg-stone-900 text-white p-3.5 flex flex-wrap items-center justify-between gap-3 border border-amber-400/40">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <Clock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-black text-amber-300">Toko Sedang Tutup ({storeStatus.operationalHours})</p>
                  <p className="text-[11px] text-stone-200 mt-0.5">
                    Butuh bantuan soal pesanan di luar jam operasional? Hubungi admin via WhatsApp.
                  </p>
                </div>
              </div>
              <a
                href={storeStatus.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold shrink-0 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Chat WA Admin</span>
              </a>
            </div>
          )}

          {/* Cek Kode Pesanan */}
          <form onSubmit={handleLookup} className="space-y-2">
            <label className="block text-xs font-bold text-stone-800">
              Lacak Pesanan dengan Kode Order
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  placeholder="Contoh: CIK-20261205-A1B2C3D4"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-xs cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                {lookupLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Cek Status
              </button>
            </div>
            {lookupError && (
              <p className="text-xs font-semibold text-rose-600">{lookupError}</p>
            )}
            {actionMessage && (
              <p className="text-xs font-semibold text-emerald-700">{actionMessage}</p>
            )}
          </form>

          {/* Riwayat Notifikasi */}
          {notifications.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-stone-700">
                Notifikasi Terbaru
              </h4>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {notifications.slice(0, 6).map((notif) => (
                  <div
                    key={notif.id}
                    className={`rounded-xl border p-3 text-xs ${notif.status === 'processing'
                        ? 'bg-amber-50 border-amber-200'
                        : notif.status === 'cancelled'
                          ? 'bg-rose-50 border-rose-200'
                          : 'bg-stone-50 border-stone-200'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-stone-900">{notif.title}</span>
                      <span className="text-[10px] text-stone-500">
                        {notif.createdAt
                          ? new Date(notif.createdAt).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                          : ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 mt-0.5">{notif.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Daftar Pesanan Terpantau */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-stone-700">
              Pesanan Anda ({trackedOrders.length})
            </h4>

            {trackedOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-200 p-8 text-center space-y-2">
                <PackageCheck className="w-8 h-8 text-stone-300 mx-auto" />
                <p className="text-xs font-bold text-stone-700">Belum ada pesanan yang dipantau</p>
                <p className="text-[11px] text-stone-500">
                  Pesanan yang Anda buat melalui keranjang akan muncul otomatis di sini.
                </p>
              </div>
            ) : (
              trackedOrders.map((order) => {
                const statusMeta = getOrderStatusMeta(order.status);
                const paymentMeta = getPaymentStatusMeta(order.payment_status);
                const deliveryMeta = getDeliveryMethodMeta(order.delivery_method);
                const items = parseOrderItems(order);
                const isPaying = payingOrderCode === order.order_code;
                const isCash = isCashPaymentMethod(order.payment_method);
                const selectedProof = proofFilesByOrder[order.order_code] || null;

                return (
                  <article
                    key={order.order_code}
                    className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-black text-amber-700">
                          {order.order_code}
                        </p>
                        <p className="text-xs font-bold text-stone-900 mt-0.5">
                          {order.customer_name || 'Pelanggan'} • {formatRupiah(order.total_amount)}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {deliveryMeta.label} • {order.payment_method || 'Transfer Bank'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-bold ${deliveryMeta.badgeClass}`}>
                          {deliveryMeta.label}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-bold ${paymentMeta.badgeClass}`}>
                          {paymentMeta.label}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-bold ${statusMeta.badgeClass}`}>
                          Status: {statusMeta.label}
                        </span>
                      </div>
                    </div>

                    {order.offline && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900">
                        Pesanan ini dibuat saat server offline. Hubungi admin via WhatsApp untuk memprosesnya.
                      </div>
                    )}

                    {deliveryMeta.isPickup && (
                      <div className="rounded-xl bg-sky-50 border border-sky-200 p-2.5 flex items-start justify-between gap-2 text-[11px] text-sky-900">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                          <span>Ambil di Toko: {settings.address}</span>
                        </div>
                        <a
                          href={settings.google_maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline shrink-0"
                        >
                          <span>Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}

                    {statusMeta.key === 'completed' && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-extrabold text-emerald-950">Pesanan selesai</p>
                          <p className="text-[11px] text-emerald-800 mt-0.5">
                            Terima kasih telah berbelanja di Cikoko Collection!
                          </p>
                        </div>
                      </div>
                    )}

                    {statusMeta.key === 'cancelled' && (
                      <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2.5">
                        <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-extrabold text-rose-950">Pesanan dibatalkan</p>
                          <p className="text-[11px] text-rose-800 mt-0.5">
                            Stok produk telah dikembalikan otomatis. Hubungi admin via WhatsApp jika butuh bantuan.
                          </p>
                        </div>
                      </div>
                    )}

                    {statusMeta.key === 'processing' && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5">
                        <PackageCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-extrabold text-amber-950">Pesanan sedang diproses</p>
                          <p className="text-[11px] text-amber-800 mt-0.5">
                            {deliveryMeta.isPickup
                              ? 'Admin telah memproses pesanan Anda dan sedang menyiapkan barang untuk diambil di toko.'
                              : 'Admin telah memperbarui status pesanan Anda menjadi Diproses.'}
                          </p>
                        </div>
                      </div>
                    )}

                    {statusMeta.key === 'pending' && paymentMeta.isPendingVerification && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-extrabold text-amber-900">Menunggu verifikasi pembayaran admin</p>
                          <p className="text-[11px] text-amber-800 mt-0.5">
                            Konfirmasi transfer Anda sudah tercatat. Admin akan memverifikasi lalu memproses pesanan.
                          </p>
                        </div>
                      </div>
                    )}

                    {statusMeta.key === 'pending' && paymentMeta.isPaid && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-extrabold text-emerald-900">Pembayaran sudah diverifikasi lunas</p>
                          <p className="text-[11px] text-emerald-700 mt-0.5">
                            Pesanan Anda segera diproses oleh admin.
                          </p>
                        </div>
                      </div>
                    )}

                    {items.length > 0 && (
                      <div className="border-t border-stone-100 pt-2.5 space-y-1">
                        {items.map((item, idx) => (
                          <p key={`${order.order_code}-item-${idx}`} className="text-[11px] text-stone-600">
                            {item.name} ({item.selectedVariant || 'Standard Ready Stock'}) × {item.quantity || 1}
                          </p>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-[11px] font-extrabold transition-colors cursor-pointer"
                      >
                        <ReceiptText className="w-3.5 h-3.5 text-amber-700" />
                        <span>Lihat Struk &amp; Barkot</span>
                      </button>
                    </div>

                    {!order.offline && !isCash && !paymentMeta.isPaid && !paymentMeta.isPendingVerification && statusMeta.key !== 'cancelled' && (
                      <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-stone-300 bg-stone-50 hover:bg-amber-50 text-[11px] font-semibold text-stone-700 cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-amber-600" />
                          <span className="max-w-[180px] truncate">
                            {selectedProof ? selectedProof.name : 'Bukti Transfer (Opsional)'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0] || null;
                              if (file && file.size > 3 * 1024 * 1024) {
                                setLookupError('Ukuran foto bukti transfer maksimal 3 MB.');
                                return;
                              }
                              setLookupError('');
                              setProofFilesByOrder((prev) => ({ ...prev, [order.order_code]: file }));
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => handleConfirmPay(order)}
                          disabled={isPaying}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          {isPaying ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CreditCard className="w-3.5 h-3.5" />
                          )}
                          {isPaying ? 'Mengirim...' : 'Konfirmasi Pembayaran'}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>

      <OrderReceiptModal
        isOpen={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        order={receiptOrder}
      />
    </div>
  );
}
