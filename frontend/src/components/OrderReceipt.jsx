import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Download,
  ExternalLink,
  Maximize2,
  Printer,
  QrCode,
  ReceiptText,
  X,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import {
  downloadReceiptPng,
  formatReceiptDateTime,
  formatRupiahReceipt,
  normalizeReceiptOrder,
} from '../utils/receiptExport';
import {
  buildBarcodeBars,
  getFallbackStoreUrl,
  resolveActiveStoreUrl,
} from '../utils/storeUrl';

function SawtoothEdge({ flip = false }) {
  return (
    <svg
      viewBox="0 0 360 12"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`w-full h-3 block ${flip ? 'rotate-180' : ''}`}
    >
      <path
        d="M0,12 L9,0 L18,12 L27,0 L36,12 L45,0 L54,12 L63,0 L72,12 L81,0 L90,12 L99,0 L108,12 L117,0 L126,12 L135,0 L144,12 L153,0 L162,12 L171,0 L180,12 L189,0 L198,12 L207,0 L216,12 L225,0 L234,12 L243,0 L252,12 L261,0 L270,12 L279,0 L288,12 L297,0 L306,12 L315,0 L324,12 L333,0 L342,12 L351,0 L360,12 Z"
        fill="#fffdf7"
      />
    </svg>
  );
}

const STAMP_STYLE_MAP = {
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  amber: 'bg-amber-100 text-amber-900 border-amber-300',
  sky: 'bg-sky-100 text-sky-800 border-sky-300',
  rose: 'bg-rose-100 text-rose-800 border-rose-300',
  stone: 'bg-stone-100 text-stone-700 border-stone-300',
};

export default function OrderReceipt({
  order,
  compact = false,
  printable = true,
  onOpenFullView,
}) {
  const { settings } = useSettings();
  const normalized = useMemo(() => normalizeReceiptOrder(order, settings), [order, settings]);
  const [storeUrl, setStoreUrl] = useState(() => getFallbackStoreUrl(settings));
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    resolveActiveStoreUrl(settings).then((url) => {
      if (active && url) {
        setStoreUrl(url);
      }
    });
    return () => {
      active = false;
    };
  }, [settings]);

  useEffect(() => {
    if (!storeUrl) return;
    let cancelled = false;
    QRCode.toDataURL(storeUrl, {
      width: 280,
      margin: 2,
      color: { dark: '#1c1917', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [storeUrl]);

  const barcodeBars = useMemo(
    () => buildBarcodeBars(normalized?.code || 'CIKOKO'),
    [normalized?.code]
  );

  const totalBarWidth = useMemo(
    () => barcodeBars.reduce((sum, b) => sum + b.w, 0),
    [barcodeBars]
  );

  if (!normalized) return null;

  const stampClasses = STAMP_STYLE_MAP[normalized.stampTone] || STAMP_STYLE_MAP.stone;
  const cleanStoreUrlDisplay = String(storeUrl || '').replace(/\/+$/, '');

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await downloadReceiptPng(normalized, settings, storeUrl);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className={`space-y-3 ${printable ? 'cikoko-receipt-print-root' : ''}`}>
      {/* Paper Receipt Card */}
      <div className="mx-auto w-full max-w-sm drop-shadow-md print:drop-shadow-none">
        <SawtoothEdge />

        <div className="bg-[#fffdf7] border-x border-amber-200/70 print:border-stone-300 overflow-hidden">
          {/* Cikoko Signature Amber Top Accent */}
          <div className="h-2 bg-gradient-to-r from-amber-400 via-[#ffb900] to-amber-500" />

          <div className={`${compact ? 'px-4 py-4' : 'px-5 py-5'} space-y-3.5 text-stone-900`}>
            {/* Store Header */}
            <div className="text-center space-y-1">
              <div className="inline-flex items-center justify-center gap-2">
                <img
                  src="/logo.png"
                  alt="Logo Cikoko Collection"
                  className="w-8 h-8 rounded-full object-cover border border-amber-400 shadow-xs"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <span className="font-black text-lg tracking-tight text-stone-950">
                  CIKOKO<span className="text-amber-500">X</span>
                </span>
              </div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-amber-800">
                Cikoko Collection • Bean Bag Lampung
              </p>
              <p className="text-[10px] text-stone-500 leading-snug max-w-[260px] mx-auto">
                {settings.address}
              </p>
              <p className="text-[10px] font-mono text-stone-600">
                WA: {settings.phone || '087748458080'} • IG: {settings.instagram || '@beanbagcikoko'}
              </p>
            </div>

            <div className="border-t border-dashed border-stone-300" />

            {/* Receipt Title + Stamp */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ReceiptText className="w-3.5 h-3.5 text-amber-600" />
                <span className="font-mono text-[11px] font-black tracking-wider text-stone-900 uppercase">
                  Struk Belanja
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md border text-[9px] font-black tracking-wider uppercase ${stampClasses}`}
              >
                {normalized.stampText}
              </span>
            </div>

            {/* Metadata Rows */}
            <div className="font-mono text-[10.5px] space-y-1 text-stone-700">
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 shrink-0">No. Order</span>
                <span className="font-bold text-amber-800 text-right break-all">
                  {normalized.code}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 shrink-0">Tanggal</span>
                <span className="font-semibold text-stone-900 text-right">
                  {formatReceiptDateTime(normalized.createdAt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 shrink-0">Pelanggan</span>
                <span className="font-semibold text-stone-900 text-right truncate max-w-[180px]">
                  {normalized.customerName}
                </span>
              </div>
              {normalized.customerPhone && normalized.customerPhone !== '-' && (
                <div className="flex justify-between gap-2">
                  <span className="text-stone-500 shrink-0">WhatsApp</span>
                  <span className="font-semibold text-stone-900 text-right">
                    {normalized.customerPhone}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 shrink-0">Pengambilan</span>
                <span className="font-semibold text-stone-900 text-right">
                  {normalized.deliveryMeta.label}
                </span>
              </div>
              <div className="flex justify-between gap-2 items-start">
                <span className="text-stone-500 shrink-0">Tujuan</span>
                <span className="text-stone-800 text-right leading-snug max-w-[190px]">
                  {normalized.displayAddress}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 shrink-0">Pembayaran</span>
                <span className="font-semibold text-stone-900 text-right">
                  {normalized.paymentMethod}
                </span>
              </div>
              {normalized.notes && (
                <div className="flex justify-between gap-2 items-start">
                  <span className="text-stone-500 shrink-0">Catatan</span>
                  <span className="text-stone-800 italic text-right leading-snug max-w-[190px]">
                    &ldquo;{normalized.notes}&rdquo;
                  </span>
                </div>
              )}
            </div>

            <div className="border-t border-dashed border-stone-300" />

            {/* Itemized Products */}
            <div className="space-y-2">
              <div className="flex justify-between font-mono text-[9.5px] font-bold uppercase tracking-wider text-stone-400">
                <span>Item Pesanan</span>
                <span>Subtotal</span>
              </div>

              <div className="space-y-2">
                {normalized.items.map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="text-[11px] leading-snug">
                    <p className="font-bold text-stone-900">{item.name}</p>
                    <div className="flex items-baseline justify-between gap-2 font-mono text-[10px] text-stone-600 mt-0.5">
                      <span className="truncate">
                        {item.variant} • {item.quantity} × {formatRupiahReceipt(item.price)}
                      </span>
                      <span className="font-bold text-stone-900 shrink-0">
                        {formatRupiahReceipt(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-dashed border-stone-300" />

            {/* Totals Summary */}
            <div className="space-y-1.5 font-mono text-[10.5px]">
              <div className="flex justify-between text-stone-600">
                <span>Total Barang</span>
                <span className="font-semibold text-stone-900">{normalized.totalUnits} unit</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Ongkos Kirim</span>
                <span className="font-semibold text-stone-900">
                  {normalized.deliveryMeta.isPickup ? 'Rp0 (Ambil di Toko)' : 'Sesuai Wilayah'}
                </span>
              </div>

              <div className="mt-2 rounded-xl bg-amber-100/90 border border-amber-300 px-3 py-2 flex items-center justify-between gap-2">
                <span className="font-sans text-[11px] font-black uppercase tracking-wider text-stone-900">
                  Total Bayar
                </span>
                <span className="font-mono text-sm font-black text-amber-900">
                  {formatRupiahReceipt(normalized.totalAmount)}
                </span>
              </div>
            </div>

            <div className="border-t border-dashed border-stone-300" />

            {/* 1D Order Barcode + Store QR Barcode at the Bottom */}
            <div className="pt-1 space-y-3 text-center">
              {/* 1D Receipt Barcode */}
              <div className="space-y-1">
                <svg
                  viewBox={`0 0 ${totalBarWidth} 30`}
                  preserveAspectRatio="none"
                  className="w-52 h-9 mx-auto block"
                  role="img"
                  aria-label={`Barcode pesanan ${normalized.code}`}
                >
                  {barcodeBars.reduce(
                    (acc, bar, index) => {
                      const x = acc.x;
                      if (bar.dark) {
                        acc.nodes.push(
                          <rect
                            key={`${index}-${x}`}
                            x={x}
                            y={0}
                            width={bar.w}
                            height={30}
                            fill="#1c1917"
                          />
                        );
                      }
                      acc.x += bar.w;
                      return acc;
                    },
                    { x: 0, nodes: [] }
                  ).nodes}
                </svg>
                <p className="font-mono text-[9.5px] font-bold tracking-[0.2em] text-stone-600">
                  *{normalized.code}*
                </p>
              </div>

              {/* Store QR Code ("Barkot Toko") */}
              <div className="rounded-2xl bg-white border-2 border-amber-400 p-3 inline-flex flex-col items-center gap-1.5 shadow-xs">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR Code Toko Cikoko Collection"
                    className="w-28 h-28 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                ) : (
                  <div className="w-28 h-28 rounded-xl bg-stone-100 flex items-center justify-center text-stone-400">
                    <QrCode className="w-8 h-8" />
                  </div>
                )}
                <div className="space-y-0.5">
                  <p className="text-[10px] font-black uppercase tracking-wider text-stone-900">
                    Barkot Toko Cikoko
                  </p>
                  <p className="font-mono text-[9px] text-stone-500 max-w-[200px] truncate">
                    {cleanStoreUrlDisplay}
                  </p>
                </div>
              </div>

              <div className="space-y-0.5 pb-1">
                <p className="text-[10.5px] font-bold text-stone-800">
                  Scan barkot di atas untuk kunjungi toko &amp; order lagi
                </p>
                <p className="text-[10px] text-stone-500">
                  Terima kasih telah berbelanja di {settings.site_name || 'Cikoko Collection'}!
                </p>
              </div>
            </div>
          </div>
        </div>

        <SawtoothEdge flip />
      </div>

      {/* Receipt Actions (hidden when printing) */}
      <div className="flex flex-wrap items-center justify-center gap-2 print:hidden">
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5 text-amber-400" />
          <span>Cetak Struk</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={isDownloading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 text-[11px] font-extrabold transition-colors cursor-pointer disabled:opacity-60"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isDownloading ? 'Menyimpan...' : 'Simpan Struk PNG'}</span>
        </button>

        {onOpenFullView && (
          <button
            type="button"
            onClick={onOpenFullView}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-stone-100 border border-stone-300 text-stone-800 text-[11px] font-bold transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Perbesar</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function OrderReceiptModal({ isOpen, onClose, order }) {
  const { settings } = useSettings();
  const [storeUrl, setStoreUrl] = useState(() => getFallbackStoreUrl(settings));

  useEffect(() => {
    if (!isOpen) return;
    resolveActiveStoreUrl(settings).then((url) => {
      if (url) setStoreUrl(url);
    });
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !order) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-amber-950/45 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto cikoko-receipt-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Struk Belanja Cikoko Collection"
        className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-amber-50/95 border border-amber-200 p-4 sm:p-6 shadow-2xl my-auto cikoko-receipt-modal-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-3 print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center">
              <ReceiptText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-stone-900">Struk Belanja Resmi</h3>
              <p className="text-[11px] text-stone-500">Simpan atau cetak bukti pesanan Anda</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <a
              href={storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-8 h-8 rounded-full bg-white hover:bg-amber-100 border border-amber-200 text-stone-700 flex items-center justify-center transition-colors"
              title="Buka halaman toko"
              aria-label="Buka halaman toko"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup struk belanja"
              className="w-8 h-8 rounded-full bg-white hover:bg-stone-200 border border-stone-200 text-stone-600 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <OrderReceipt order={order} printable />
      </div>
    </div>
  );
}
