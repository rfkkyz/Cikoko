import React from 'react';
import { BellRing, CheckCircle2, Clock, PackageCheck, X, XCircle } from 'lucide-react';

function ToastIcon({ status, type }) {
  if (type === 'payment-confirmed' || status === 'completed') {
    return <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />;
  }
  if (status === 'processing') {
    return <PackageCheck className="w-5 h-5 text-amber-600 shrink-0" />;
  }
  if (status === 'cancelled') {
    return <XCircle className="w-5 h-5 text-rose-600 shrink-0" />;
  }
  if (status === 'review') {
    return <Clock className="w-5 h-5 text-orange-600 shrink-0" />;
  }
  return <BellRing className="w-5 h-5 text-amber-600 shrink-0" />;
}

export default function OrderStatusToast({ toasts, onDismiss, onOpenTracker }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="fixed top-20 right-4 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isProcessing = toast.status === 'processing';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-2xl border p-4 shadow-xl backdrop-blur-md transition-all animate-fadeIn ${
              isProcessing
                ? 'bg-amber-50/95 border-amber-300 text-stone-900'
                : 'bg-white/95 border-stone-200 text-stone-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  toast.type === 'payment-confirmed' || toast.status === 'completed'
                    ? 'bg-emerald-100'
                    : toast.status === 'cancelled'
                      ? 'bg-rose-100'
                      : 'bg-amber-100'
                }`}
              >
                <ToastIcon status={toast.status} type={toast.type} />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-stone-950">{toast.title}</p>
                <p className="text-[11px] text-stone-600 mt-0.5 leading-relaxed">
                  {toast.message}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenTracker?.();
                      onDismiss?.(toast.id);
                    }}
                    className="text-[11px] font-bold text-amber-700 hover:text-amber-900 underline cursor-pointer"
                  >
                    Lihat Status Pesanan
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDismiss?.(toast.id)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
