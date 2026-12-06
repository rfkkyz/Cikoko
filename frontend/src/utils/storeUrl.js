export function isLocalHostname(hostname) {
  if (!hostname) return true;
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.startsWith('192.168.') ||
    hostname.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
  );
}

export function normalizeBaseUrl(url) {
  if (!url) return '';
  return String(url).trim().replace(/\/+$/, '') + '/';
}

export function getDeployedPublicOrigin() {
  if (typeof window === 'undefined' || !window.location) return '';
  if (!isLocalHostname(window.location.hostname)) {
    return normalizeBaseUrl(window.location.origin);
  }
  return '';
}

export function getFallbackStoreUrl(settings = {}) {
  const deployed = getDeployedPublicOrigin();
  if (deployed) return deployed;

  if (typeof window !== 'undefined' && window.location?.origin) {
    return normalizeBaseUrl(window.location.origin);
  }

  if (settings?.linktree) {
    return String(settings.linktree).trim();
  }

  return 'https://linktr.ee/cikokocollection';
}

export async function resolveActiveStoreUrl(settings = {}) {
  const deployed = getDeployedPublicOrigin();
  if (deployed) return deployed;

  try {
    const res = await fetch('/__network_info', {
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const info = await res.json();
      if (info?.tunnelUrl && info.tunnelStatus === 'connected') {
        return normalizeBaseUrl(info.tunnelUrl);
      }
      if (info?.lanUrl && !info.lanUrl.includes('localhost')) {
        return normalizeBaseUrl(info.lanUrl);
      }
      if (info?.lanIp && info.lanIp !== 'localhost') {
        return `http://${info.lanIp}:5173/`;
      }
      if (info?.localUrl) {
        return normalizeBaseUrl(info.localUrl);
      }
    }
  } catch {
    // Dev endpoint not active (e.g. Apache/production); fall back gracefully.
  }

  return getFallbackStoreUrl(settings);
}

/**
 * Generates deterministic 1D barcode module bars (start guard, encoded char widths, end guard)
 * for visual receipt styling alongside the scannable store QR code.
 */
export function buildBarcodeBars(text) {
  const clean = String(text || 'CIKOKO').toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'CIKOKO';
  const bars = [
    { w: 2, dark: true },
    { w: 1, dark: false },
    { w: 2, dark: true },
    { w: 2, dark: false },
  ];

  for (let i = 0; i < clean.length; i += 1) {
    const code = clean.charCodeAt(i);
    for (let bit = 0; bit < 4; bit += 1) {
      const val = ((code >> (bit * 2)) ^ (i + bit)) & 0x03;
      bars.push({ w: (val % 2) + 1, dark: true });
      bars.push({ w: ((val >> 1) % 2) + 1, dark: false });
    }
  }

  bars.push(
    { w: 2, dark: true },
    { w: 1, dark: false },
    { w: 2, dark: true },
  );

  return bars;
}
