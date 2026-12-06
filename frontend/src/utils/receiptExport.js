import QRCode from 'qrcode';
import {
  getDeliveryMethodMeta,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  isCashPaymentMethod,
  parseOrderItems,
} from './orderStatus';
import { buildBarcodeBars } from './storeUrl';

export function formatRupiahReceipt(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export function formatReceiptDateTime(isoOrDate) {
  const date = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Normalizes order data coming from either CartDrawer's `orderSuccess`
 * or `OrderTrackerModal` / backend `orders.php` rows.
 */
export function normalizeReceiptOrder(order, settings = {}) {
  if (!order) return null;
  const code = order.order_code || order.code || `CIK-${Date.now()}`;
  const items = parseOrderItems(order);
  const totalAmount = Number(
    order.total_amount !== undefined ? order.total_amount : order.totalAmount || 0
  );
  const deliveryMethod = order.delivery_method || 'delivery';
  const deliveryMeta = getDeliveryMethodMeta(deliveryMethod);
  const paymentMethod = order.payment_method || 'Transfer Bank';
  const paymentStatus = order.payment_status || 'unpaid';
  const status = order.status || 'pending';
  const customerName = order.customer_name || order.customer?.name || 'Pelanggan Cikoko';
  const customerPhone = order.customer_phone || order.customer?.phone || '-';
  const rawAddress = order.customer_address || order.customer?.address || '';
  const city = order.city || order.customer?.city || '';
  const notes = order.notes || order.customer?.notes || '';

  const displayAddress = deliveryMeta.isPickup
    ? `Ambil di Toko (${settings.address || 'Workshop Cikoko Kemiling'})`
    : [rawAddress, city].filter(Boolean).join(', ') || '-';

  const totalUnits = items.reduce((sum, item) => sum + Math.max(1, Number(item.quantity || 1)), 0);

  const statusMeta = getOrderStatusMeta(status);
  const paymentMeta = getPaymentStatusMeta(paymentStatus);
  const isCash = isCashPaymentMethod(paymentMethod);

  let stampText = 'PESANAN DITERIMA';
  let stampTone = 'amber';
  if (statusMeta.key === 'cancelled') {
    stampText = 'DIBATALKAN';
    stampTone = 'rose';
  } else if (paymentMeta.isPaid) {
    stampText = 'LUNAS';
    stampTone = 'emerald';
  } else if (paymentMeta.isPendingVerification) {
    stampText = 'CEK VERIFIKASI';
    stampTone = 'amber';
  } else if (isCash) {
    stampText = deliveryMeta.isPickup ? 'BAYAR DI TOKO' : 'BAYAR COD';
    stampTone = 'sky';
  } else {
    stampText = 'MENUNGGU BAYAR';
    stampTone = 'stone';
  }

  return {
    code,
    offline: Boolean(order.offline),
    createdAt: order.created_at || new Date().toISOString(),
    customerName,
    customerPhone,
    displayAddress,
    notes,
    deliveryMeta,
    paymentMethod,
    paymentMeta,
    statusMeta,
    isCash,
    items: items.map((item) => {
      const qty = Math.max(1, Number(item.quantity || 1));
      const price = Number(item.price || 0);
      return {
        name: item.name || 'Produk Cikoko',
        variant: item.selectedVariant || 'Standard Ready Stock',
        quantity: qty,
        price,
        lineTotal: price * qty,
      };
    }),
    totalUnits,
    totalAmount,
    stampText,
    stampTone,
  };
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function drawSawtoothEdge(ctx, x, y, width, toothWidth, toothHeight, flipDown) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  const count = Math.floor(width / toothWidth);
  const step = width / count;
  for (let i = 0; i < count; i += 1) {
    const midX = x + i * step + step / 2;
    const endX = x + (i + 1) * step;
    const tipY = flipDown ? y + toothHeight : y - toothHeight;
    ctx.lineTo(midX, tipY);
    ctx.lineTo(endX, y);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Generates and downloads a crisp thermal-style PNG receipt image
 * matching the Cikoko Collection aesthetic and Store QR Code at the bottom.
 */
export async function downloadReceiptPng(normalizedOrder, settings = {}, storeUrl = '') {
  if (!normalizedOrder) return;

  const width = 720;
  const paddingX = 52;
  const contentWidth = width - paddingX * 2;
  const scale = 1;

  // Measure dynamic height first using a scratch canvas
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';

  const addressLines = wrapCanvasText(mctx, settings.address || '', contentWidth - 40);
  const deliveryAddrLines = wrapCanvasText(mctx, normalizedOrder.displayAddress, contentWidth - 190);
  const noteLines = normalizedOrder.notes
    ? wrapCanvasText(mctx, normalizedOrder.notes, contentWidth - 190)
    : [];

  let itemsHeight = 0;
  normalizedOrder.items.forEach((item) => {
    mctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    const nameLines = wrapCanvasText(mctx, item.name, contentWidth - 20);
    itemsHeight += nameLines.length * 28 + 38 + 16;
  });

  const baseHeight =
    260 + // top margin + logo + brand header
    addressLines.length * 24 +
    280 + // meta section
    deliveryAddrLines.length * 26 +
    (noteLines.length > 0 ? noteLines.length * 26 + 14 : 0) +
    itemsHeight +
    190 + // totals + stamp
    420; // 1D barcode + Store QR Code + footer

  const height = Math.max(1060, baseHeight);
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');

  // Warm cream background around receipt
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, width, height);

  const cardX = 28;
  const cardY = 34;
  const cardW = width - cardX * 2;
  const cardH = height - 68;

  // Paper body + top/bottom serrated edge
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  drawSawtoothEdge(ctx, cardX, cardY, cardW, 20, 10, false);
  drawSawtoothEdge(ctx, cardX, cardY + cardH, cardW, 20, 10, true);

  // Amber top ribbon
  ctx.fillStyle = '#ffb900';
  ctx.fillRect(cardX, cardY, cardW, 14);

  const [logoImg, qrDataUrl] = await Promise.all([
    loadImage('/logo.png'),
    QRCode.toDataURL(storeUrl || 'https://linktr.ee/cikokocollection', {
      width: 280,
      margin: 2,
      color: { dark: '#1c1917', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    }).catch(() => ''),
  ]);
  const qrImg = await loadImage(qrDataUrl);

  let y = cardY + 46;

  // Store Logo
  if (logoImg) {
    const logoSize = 68;
    ctx.save();
    ctx.beginPath();
    ctx.arc(width / 2, y + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(logoImg, width / 2 - logoSize / 2, y, logoSize, logoSize);
    ctx.restore();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(width / 2, y + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.stroke();
    y += logoSize + 24;
  }

  // Brand Wordmark
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1c1917';
  ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CIKOKOX', width / 2, y);
  y += 28;

  ctx.fillStyle = '#b45309';
  ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CIKOKO COLLECTION • BEAN BAG LAMPUNG', width / 2, y);
  y += 26;

  ctx.fillStyle = '#57534e';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  addressLines.forEach((line) => {
    ctx.fillText(line, width / 2, y);
    y += 24;
  });
  ctx.fillText(
    `WA: ${settings.phone || '087748458080'} • IG: ${settings.instagram || '@beanbagcikoko'}`,
    width / 2,
    y
  );
  y += 26;

  const drawDashedLine = (lineY) => {
    ctx.save();
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(paddingX, lineY);
    ctx.lineTo(width - paddingX, lineY);
    ctx.stroke();
    ctx.restore();
  };

  drawDashedLine(y);
  y += 32;

  // Receipt Title + Stamp
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1c1917';
  ctx.font = '800 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('STRUK PEMBELIAN', paddingX, y);

  ctx.textAlign = 'right';
  const stampColors = {
    emerald: { bg: '#d1fae5', text: '#065f46' },
    amber: { bg: '#fef3c7', text: '#92400e' },
    sky: { bg: '#e0f2fe', text: '#075985' },
    rose: { bg: '#ffe4e6', text: '#9f1239' },
    stone: { bg: '#f5f5f4', text: '#44403c' },
  };
  const sc = stampColors[normalizedOrder.stampTone] || stampColors.stone;
  ctx.font = '800 16px "Plus Jakarta Sans", system-ui, sans-serif';
  const badgeW = ctx.measureText(normalizedOrder.stampText).width + 26;
  ctx.fillStyle = sc.bg;
  ctx.beginPath();
  ctx.roundRect(width - paddingX - badgeW, y - 22, badgeW, 30, 8);
  ctx.fill();
  ctx.fillStyle = sc.text;
  ctx.fillText(normalizedOrder.stampText, width - paddingX - 13, y - 1);
  y += 34;

  // Metadata rows
  const drawMetaRow = (label, valueLines) => {
    const lines = Array.isArray(valueLines) ? valueLines : [String(valueLines || '-')];
    ctx.textAlign = 'left';
    ctx.fillStyle = '#78716c';
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(label, paddingX, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1c1917';
    ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    lines.forEach((line, idx) => {
      ctx.fillText(line, width - paddingX, y + idx * 24);
    });
    y += Math.max(1, lines.length) * 26;
  };

  drawMetaRow('No. Order', normalizedOrder.code);
  drawMetaRow('Tanggal', formatReceiptDateTime(normalizedOrder.createdAt));
  drawMetaRow('Pelanggan', normalizedOrder.customerName);
  drawMetaRow('No. WA', normalizedOrder.customerPhone);
  drawMetaRow('Pengambilan', normalizedOrder.deliveryMeta.label);
  drawMetaRow('Tujuan', deliveryAddrLines);
  drawMetaRow('Pembayaran', normalizedOrder.paymentMethod);
  if (noteLines.length > 0) {
    drawMetaRow('Catatan', noteLines);
  }

  y += 8;
  drawDashedLine(y);
  y += 28;

  // Items header
  ctx.textAlign = 'left';
  ctx.fillStyle = '#78716c';
  ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('RINCIAN ITEM', paddingX, y);
  ctx.textAlign = 'right';
  ctx.fillText('SUBTOTAL', width - paddingX, y);
  y += 26;

  normalizedOrder.items.forEach((item) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1c1917';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    const nameLines = wrapCanvasText(ctx, item.name, contentWidth - 20);
    nameLines.forEach((line) => {
      ctx.fillText(line, paddingX, y);
      y += 26;
    });

    ctx.fillStyle = '#57534e';
    ctx.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `${item.variant} • ${item.quantity} x ${formatRupiahReceipt(item.price)}`,
      paddingX,
      y
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1c1917';
    ctx.font = '700 19px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(formatRupiahReceipt(item.lineTotal), width - paddingX, y);
    y += 32;
  });

  drawDashedLine(y);
  y += 30;

  // Totals
  drawMetaRow('Total Produk', `${normalizedOrder.totalUnits} unit`);
  drawMetaRow(
    'Pengiriman',
    normalizedOrder.deliveryMeta.isPickup ? 'Gratis (Ambil di Toko)' : 'Sesuai Kesepakatan'
  );
  y += 6;

  // Highlighted Total Box
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.roundRect(paddingX - 10, y - 8, contentWidth + 20, 56, 12);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1c1917';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('TOTAL BAYAR', paddingX + 6, y + 27);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#b45309';
  ctx.font = '800 26px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(formatRupiahReceipt(normalizedOrder.totalAmount), width - paddingX - 6, y + 28);
  y += 74;

  drawDashedLine(y);
  y += 28;

  // 1D Barcode Strip for Order Code
  const bars = buildBarcodeBars(normalizedOrder.code);
  const barScale = 3.2;
  const totalBarWidth = bars.reduce((acc, b) => acc + b.w * barScale, 0);
  let bx = (width - totalBarWidth) / 2;
  ctx.fillStyle = '#1c1917';
  bars.forEach((b) => {
    const bw = b.w * barScale;
    if (b.dark) {
      ctx.fillRect(bx, y, bw, 46);
    }
    bx += bw;
  });
  y += 68;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#44403c';
  ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(normalizedOrder.code, width / 2, y);
  y += 30;

  const qrBoxSize = 216;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(width / 2 - qrBoxSize / 2, y, qrBoxSize, qrBoxSize, 16);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (qrImg) {
    ctx.drawImage(qrImg, width / 2 - (qrBoxSize - 24) / 2, y + 12, qrBoxSize - 24, qrBoxSize - 24);
  }
  y += qrBoxSize + 28;

  ctx.fillStyle = '#1c1917';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SCAN QR CODE TOKO CIKOKO COLLECTION', width / 2, y);
  y += 24;

  ctx.fillStyle = '#57534e';
  ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  const shortUrl = String(storeUrl || settings.linktree || 'cikoko-collection').replace(/\/+$/, '');
  ctx.fillText(shortUrl.slice(0, 48), width / 2, y);
  y += 30;

  ctx.fillStyle = '#78716c';
  ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Terima kasih telah berbelanja di Cikoko Collection!', width / 2, y);

  const link = document.createElement('a');
  link.download = `struk-${normalizedOrder.code}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
