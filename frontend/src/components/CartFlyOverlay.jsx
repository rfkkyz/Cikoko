import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';

/**
 * Flying product thumbnail animation + non-blocking mini toast when items are added to cart.
 */
export default function CartFlyOverlay() {
  const { lastAdded, setIsCartOpen } = useCart();
  const [flyParticle, setFlyParticle] = useState(null);
  const [toastItem, setToastItem] = useState(null);
  const flyTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!lastAdded?.ts) return;

    if (flyTimerRef.current) window.clearTimeout(flyTimerRef.current);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);

    const targetEl = document.getElementById('navbar-cart-button');
    const targetRect = targetEl?.getBoundingClientRect();
    const src = lastAdded.sourceRect;

    rafRef.current = window.requestAnimationFrame(() => {
      setToastItem(lastAdded);

      if (src && targetRect) {
        const startX = src.left + src.width / 2 - 22;
        const startY = src.top + src.height / 2 - 22;
        const endX = targetRect.left + targetRect.width / 2 - 22;
        const endY = targetRect.top + targetRect.height / 2 - 22;

        setFlyParticle({
          key: lastAdded.ts,
          image: lastAdded.image,
          startX,
          startY,
          dx: endX - startX,
          dy: endY - startY,
          flying: false,
        });

        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            setFlyParticle((prev) => (prev ? { ...prev, flying: true } : null));
          });
        });

        flyTimerRef.current = window.setTimeout(() => {
          setFlyParticle(null);
        }, 620);
      }
    });

    toastTimerRef.current = window.setTimeout(() => {
      setToastItem(null);
    }, 2800);

    return () => {
      if (flyTimerRef.current) window.clearTimeout(flyTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [lastAdded]);

  return (
    <>
      {flyParticle && (
        <div
          key={flyParticle.key}
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: `${flyParticle.startX}px`,
            top: `${flyParticle.startY}px`,
            width: '44px',
            height: '44px',
            zIndex: 90,
            pointerEvents: 'none',
            transform: flyParticle.flying
              ? `translate3d(${flyParticle.dx}px, ${flyParticle.dy}px, 0) scale(0.28)`
              : 'translate3d(0px, 0px, 0) scale(1)',
            opacity: flyParticle.flying ? 0.25 : 1,
            transition:
              'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 560ms ease-out',
          }}
          className="rounded-full overflow-hidden border-2 border-amber-400 bg-white shadow-xl"
        >
          <img
            src={flyParticle.image || '/logo.png'}
            alt=""
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/logo.png';
            }}
          />
        </div>
      )}

      {toastItem && (
        <div className="fixed top-20 right-4 z-50 max-w-xs w-[calc(100vw-2rem)] sm:w-auto bg-white/92 backdrop-blur-xl border border-amber-200 rounded-2xl shadow-[0_14px_34px_rgba(180,83,9,0.18)] p-2.5 pr-3 flex items-center gap-2.5 animate-fadeIn">
          <img
            src={toastItem.image || '/logo.png'}
            alt={toastItem.name}
            className="w-10 h-10 rounded-xl object-cover bg-stone-100 shrink-0 border border-amber-100"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/logo.png';
            }}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[10.5px] font-bold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>+{toastItem.quantity} masuk keranjang</span>
            </div>
            <p className="text-xs font-extrabold text-neutral-950 truncate">
              {toastItem.name}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setToastItem(null);
              setIsCartOpen(true);
            }}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-neutral-950 text-[11px] font-extrabold transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3 h-3" />
            <span>Lihat</span>
          </button>
        </div>
      )}
    </>
  );
}
