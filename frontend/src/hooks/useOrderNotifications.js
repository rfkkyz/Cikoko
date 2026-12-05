import { useCallback, useEffect, useRef, useState } from 'react';
import {
  confirmOrderPayment,
  fetchOrderByCode,
  fetchTrackedOrders,
} from '../services/api';
import {
  getOrderStatusMeta,
  normalizeOrderStatusKey,
} from '../utils/orderStatus';

const ORDERS_STORAGE_KEY = 'cikoko_tracked_orders';
const NOTIFICATIONS_STORAGE_KEY = 'cikoko_order_notifications';
const MAX_TRACKED_ORDERS = 15;
const MAX_NOTIFICATIONS = 25;
const POLL_INTERVAL_MS = 5000;
const TOAST_AUTO_DISMISS_MS = 8000;

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors.
  }
}

function mergeOrderEntry(existing, incoming) {
  const status = normalizeOrderStatusKey(incoming.status || existing?.status || 'pending');
  const paymentStatus = incoming.payment_status || existing?.payment_status || 'unpaid';
  return {
    ...(existing || {}),
    ...incoming,
    status,
    payment_status: paymentStatus,
    last_notified_status: existing?.last_notified_status ?? status,
    last_notified_payment: existing?.last_notified_payment ?? paymentStatus,
  };
}

export function useOrderNotifications({ enabled = true } = {}) {
  const [trackedOrders, setTrackedOrders] = useState(() =>
    readStorage(ORDERS_STORAGE_KEY, [])
  );
  const [notifications, setNotifications] = useState(() =>
    readStorage(NOTIFICATIONS_STORAGE_KEY, [])
  );
  const [toasts, setToasts] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const trackedOrdersRef = useRef(trackedOrders);
  const isFetchingRef = useRef(false);
  const toastTimersRef = useRef(new Map());

  useEffect(() => {
    trackedOrdersRef.current = trackedOrders;
    writeStorage(ORDERS_STORAGE_KEY, trackedOrders);
  }, [trackedOrders]);

  useEffect(() => {
    writeStorage(NOTIFICATIONS_STORAGE_KEY, notifications);
  }, [notifications]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id) => {
    const existingTimer = toastTimersRef.current.get(id);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushNotification = useCallback(
    (entry) => {
      const id = `${entry.order_code}-${entry.type || entry.status}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextItem = {
        id,
        createdAt: new Date().toISOString(),
        read: false,
        ...entry,
      };
      setNotifications((prev) => [nextItem, ...prev].slice(0, MAX_NOTIFICATIONS));
      setToasts((prev) => [nextItem, ...prev].slice(0, 3));

      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, TOAST_AUTO_DISMISS_MS);
      toastTimersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => (item.read ? item : { ...item, read: true })));
  }, []);

  const registerOrder = useCallback((order) => {
    if (!order?.order_code) return;
    const status = normalizeOrderStatusKey(order.status || 'pending');
    const paymentStatus = order.payment_status || 'unpaid';
    setTrackedOrders((prev) => {
      const existingIndex = prev.findIndex((item) => item.order_code === order.order_code);
      const entry = {
        ...mergeOrderEntry(existingIndex >= 0 ? prev[existingIndex] : null, order),
        last_notified_status: status,
        last_notified_payment: paymentStatus,
      };
      if (existingIndex >= 0) {
        const copy = [...prev];
        copy[existingIndex] = entry;
        return copy;
      }
      return [entry, ...prev].slice(0, MAX_TRACKED_ORDERS);
    });
  }, []);

  const applyServerOrders = useCallback(
    (serverOrders) => {
      if (!Array.isArray(serverOrders) || serverOrders.length === 0) return;

      // Compute transitions synchronously against trackedOrdersRef BEFORE setState
      // (avoids React 19 async batching skipping notifications!)
      const currentList = trackedOrdersRef.current;
      const byCode = new Map(currentList.map((item) => [item.order_code, item]));
      const newlyTriggered = [];

      serverOrders.forEach((serverOrder) => {
        if (!serverOrder?.order_code) return;
        const prevItem = byCode.get(serverOrder.order_code);
        const nextStatus = normalizeOrderStatusKey(serverOrder.status);
        const nextPayment = String(serverOrder.payment_status || 'unpaid').toLowerCase();
        const prevNotifiedStatus = prevItem?.last_notified_status || 'pending';
        const prevNotifiedPayment = String(prevItem?.last_notified_payment || 'unpaid').toLowerCase();

        if (nextStatus !== 'pending' && nextStatus !== prevNotifiedStatus) {
          const meta = getOrderStatusMeta(nextStatus);
          newlyTriggered.push({
            order_code: serverOrder.order_code,
            status: nextStatus,
            type: `status-${nextStatus}`,
            title: meta.notificationTitle,
            message: `${meta.notificationMessage} (${serverOrder.order_code})`,
          });
        } else if (nextPayment === 'paid' && prevNotifiedPayment !== 'paid') {
          newlyTriggered.push({
            order_code: serverOrder.order_code,
            status: nextStatus,
            type: 'payment-confirmed',
            title: 'Pembayaran Diverifikasi Lunas',
            message: `Admin telah memverifikasi pembayaran pesanan ${serverOrder.order_code}.`,
          });
        }

        byCode.set(serverOrder.order_code, {
          ...mergeOrderEntry(prevItem, serverOrder),
          last_notified_status: nextStatus,
          last_notified_payment: nextPayment,
        });
      });

      const nextOrders = Array.from(byCode.values()).slice(0, MAX_TRACKED_ORDERS);
      trackedOrdersRef.current = nextOrders;
      setTrackedOrders(nextOrders);
      newlyTriggered.forEach((notif) => pushNotification(notif));
    },
    [pushNotification]
  );

  const refreshTrackedOrders = useCallback(async () => {
    if (isFetchingRef.current) return [];
    const codes = trackedOrdersRef.current
      .filter((order) => !order.offline && order.order_code)
      .map((order) => order.order_code);

    if (codes.length === 0) return [];
    isFetchingRef.current = true;
    setIsRefreshing(true);
    try {
      const serverOrders = await fetchTrackedOrders(codes);
      applyServerOrders(serverOrders);
      return serverOrders;
    } catch {
      return [];
    } finally {
      isFetchingRef.current = false;
      setIsRefreshing(false);
    }
  }, [applyServerOrders]);

  const confirmPayment = useCallback(
    async (orderCode, paymentMethod = '', proofFile = null) => {
      if (!orderCode) throw new Error('Kode pesanan tidak valid');

      const res = await confirmOrderPayment(orderCode, paymentMethod, proofFile);
      const updatedOrder = res.data || null;

      if (updatedOrder) {
        setTrackedOrders((prev) =>
          prev.map((item) =>
            item.order_code === orderCode
              ? {
                ...mergeOrderEntry(item, updatedOrder),
                last_notified_payment: updatedOrder.payment_status || 'pending_verification',
              }
              : item
          )
        );
      }

      pushNotification({
        order_code: orderCode,
        status: updatedOrder?.status || 'pending',
        type: 'payment-pending',
        title: 'Konfirmasi Pembayaran Terkirim',
        message: `Konfirmasi pembayaran ${orderCode} diterima. Menunggu verifikasi admin.`,
      });

      return updatedOrder;
    },
    [pushNotification]
  );

  const lookupOrderCode = useCallback(
    async (orderCode) => {
      const cleaned = String(orderCode || '').trim().toUpperCase();
      if (!cleaned) throw new Error('Masukkan kode pesanan terlebih dahulu');
      const serverOrder = await fetchOrderByCode(cleaned);
      const existing = trackedOrdersRef.current.find((item) => item.order_code === serverOrder.order_code);
      if (!existing) {
        const status = normalizeOrderStatusKey(serverOrder.status);
        const payment = String(serverOrder.payment_status || 'unpaid').toLowerCase();
        setTrackedOrders((prev) =>
          [
            {
              ...mergeOrderEntry(null, serverOrder),
              last_notified_status: status,
              last_notified_payment: payment,
            },
            ...prev,
          ].slice(0, MAX_TRACKED_ORDERS)
        );

        if (status !== 'pending') {
          const meta = getOrderStatusMeta(status);
          pushNotification({
            order_code: serverOrder.order_code,
            status,
            type: `lookup-${status}`,
            title: meta.notificationTitle,
            message: `${meta.notificationMessage} (${serverOrder.order_code})`,
          });
        }
      } else {
        applyServerOrders([serverOrder]);
      }
      return serverOrder;
    },
    [applyServerOrders, pushNotification]
  );

  const hasOnlineTrackedOrders = trackedOrders.some((order) => !order.offline && order.order_code);

  useEffect(() => {
    if (!enabled || !hasOnlineTrackedOrders) return undefined;

    refreshTrackedOrders();
    const intervalId = window.setInterval(refreshTrackedOrders, POLL_INTERVAL_MS);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshTrackedOrders();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [enabled, hasOnlineTrackedOrders, refreshTrackedOrders]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  return {
    trackedOrders,
    notifications,
    toasts,
    unreadCount,
    isRefreshing,
    registerOrder,
    confirmPayment,
    refreshTrackedOrders,
    lookupOrderCode,
    dismissToast,
    markAllNotificationsRead,
  };
}
