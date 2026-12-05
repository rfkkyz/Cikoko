import { FALLBACK_SETTINGS } from '../data/fallbackData.js';

export const DEFAULT_STORE_STATUS_SETTING = {
  mode: 'auto', // 'auto' | 'open' | 'closed'
  note: '',
};

const DAY_INDEX = {
  minggu: 0,
  ahad: 0,
  senin: 1,
  selasa: 2,
  rabu: 3,
  kamis: 4,
  jumat: 5,
  "jum'at": 5,
  sabtu: 6,
};

export function parseStoreStatusSetting(raw) {
  if (!raw) return { ...DEFAULT_STORE_STATUS_SETTING };
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ...DEFAULT_STORE_STATUS_SETTING };
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ...DEFAULT_STORE_STATUS_SETTING };
  }
  const mode = ['auto', 'open', 'closed'].includes(parsed.mode) ? parsed.mode : 'auto';
  const note = typeof parsed.note === 'string' ? parsed.note.trim() : '';
  return { mode, note };
}

function getWibTimeParts(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    const weekdayStr = (parts.find((p) => p.type === 'weekday')?.value || '').toLowerCase();
    const weekdayMap = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
    const dayOfWeek = weekdayMap[weekdayStr.slice(0, 3)] ?? date.getDay();
    return {
      minutes: (hour % 24) * 60 + minute,
      dayOfWeek,
    };
  } catch {
    const utcMs = date.getTime() + 7 * 60 * 60 * 1000;
    const wib = new Date(utcMs);
    return {
      minutes: wib.getUTCHours() * 60 + wib.getUTCMinutes(),
      dayOfWeek: wib.getUTCDay(),
    };
  }
}

function isWithinOperationalDay(operationalHoursText, currentDay) {
  const lower = String(operationalHoursText || '').toLowerCase();
  const match = lower.match(/(minggu|ahad|senin|selasa|rabu|kamis|jum'?at|sabtu)\s*[-–]\s*(minggu|ahad|senin|selasa|rabu|kamis|jum'?at|sabtu)/);
  if (!match) return true;
  const start = DAY_INDEX[match[1]];
  const end = DAY_INDEX[match[2]];
  if (start === undefined || end === undefined) return true;
  if (start === 1 && end === 0) return true; // Senin - Minggu
  if (start <= end) {
    return currentDay >= start && currentDay <= end;
  }
  return currentDay >= start || currentDay <= end;
}

export function parseOperationalRangeMinutes(operationalHoursText) {
  const match = String(operationalHoursText || '').match(
    /(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})/
  );
  if (!match) {
    return { openMinutes: 10 * 60, closeMinutes: 19 * 60 };
  }
  const openH = Math.min(23, Math.max(0, Number(match[1])));
  const openM = Math.min(59, Math.max(0, Number(match[2])));
  const closeH = Math.min(23, Math.max(0, Number(match[3])));
  const closeM = Math.min(59, Math.max(0, Number(match[4])));
  return {
    openMinutes: openH * 60 + openM,
    closeMinutes: closeH * 60 + closeM,
  };
}

export function buildAdminWhatsAppUrl(whatsappNumber, customMessage) {
  const phone = String(whatsappNumber || FALLBACK_SETTINGS.whatsapp || '6287748458080').replace(
    /[^\d]/g,
    ''
  );
  const defaultMsg =
    'Halo Admin Cikoko Collection, saya lihat toko sedang tutup (di luar jam operasional). Saya ingin bertanya / memesan produk. Terima kasih!';
  return `https://wa.me/${phone}?text=${encodeURIComponent(customMessage || defaultMsg)}`;
}

export function evaluateStoreStatus(settings = FALLBACK_SETTINGS, now = new Date()) {
  const operationalHours =
    settings?.operational_hours || FALLBACK_SETTINGS.operational_hours;
  const whatsappNumber = settings?.whatsapp || FALLBACK_SETTINGS.whatsapp;
  const { mode, note } = parseStoreStatusSetting(settings?.store_status);
  const { openMinutes, closeMinutes } = parseOperationalRangeMinutes(operationalHours);
  const { minutes: nowMinutes, dayOfWeek } = getWibTimeParts(now);

  const isDayOpen = isWithinOperationalDay(operationalHours, dayOfWeek);
  const isWithinHours =
    isDayOpen &&
    (closeMinutes >= openMinutes
      ? nowMinutes >= openMinutes && nowMinutes < closeMinutes
      : nowMinutes >= openMinutes || nowMinutes < closeMinutes);

  const isOpen =
    mode === 'open' ? true : mode === 'closed' ? false : isWithinHours;

  return {
    isOpen,
    mode,
    note,
    operationalHours,
    whatsappNumber,
    whatsappUrl: buildAdminWhatsAppUrl(whatsappNumber),
    buildWhatsAppUrl: (message) => buildAdminWhatsAppUrl(whatsappNumber, message),
  };
}
