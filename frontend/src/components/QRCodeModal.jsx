import React, { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  X, Download, Copy, Check, ExternalLink, Smartphone,
  RefreshCw, Globe, Wifi, Laptop, AlertTriangle,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

function isLocalHostname(hostname) {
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

function getDeployedPublicOrigin() {
  if (typeof window === 'undefined' || !window.location) return '';
  if (!isLocalHostname(window.location.hostname)) {
    return window.location.origin.replace(/\/+$/, '') + '/';
  }
  return '';
}

function normalizeUrl(url) {
  if (!url) return '';
  return url.replace(/\/+$/, '') + '/';
}

function getPublicUrlFromInfo(info) {
  if (info?.tunnelUrl && info.tunnelStatus === 'connected') {
    return normalizeUrl(info.tunnelUrl);
  }
  const deployedOrigin = getDeployedPublicOrigin();
  if (deployedOrigin) return deployedOrigin;
  return '';
}

function getLanUrlFromInfo(info) {
  if (info?.lanUrl && !info.lanUrl.includes('localhost')) {
    return normalizeUrl(info.lanUrl);
  }
  if (info?.lanIp && info.lanIp !== 'localhost') {
    return `http://${info.lanIp}:5173/`;
  }
  return '';
}

export default function QRCodeModal({ isOpen, onClose }) {
  const { settings } = useSettings();
  const [networkInfo, setNetworkInfo] = useState({
    lanIp: '',
    lanUrl: '',
    tunnelUrl: null,
    tunnelProvider: 'lhr',
    tunnelStatus: 'connecting',
    tunnelRunning: false,
    localUrl: 'http://localhost:5173',
  });

  const [activeMode, setActiveMode] = useState('public'); // 'public' | 'lan' | 'local'
  const [customUrl, setCustomUrl] = useState(null); // null = follow active mode automatically
  const [qrState, setQrState] = useState({ url: '', dataUrl: '' });
  const [copied, setCopied] = useState(false);
  const [isSwitchingTunnel, setIsSwitchingTunnel] = useState(false);
  const [hasDevEndpoint, setHasDevEndpoint] = useState(true);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const fetchNetworkInfo = useCallback(async ({ restart = false, provider = '' } = {}) => {
    const params = new URLSearchParams();
    if (restart) params.set('restart', '1');
    if (provider) params.set('provider', provider);
    const query = params.toString();
    const endpoint = query ? `/__network_info?${query}` : '/__network_info';

    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (!res.ok) throw new Error('Network info unavailable');
      const data = await res.json();
      setHasDevEndpoint(true);
      setNetworkInfo(data);
      if (data.tunnelStatus === 'connected') {
        setIsSwitchingTunnel(false);
      }
      return data;
    } catch {
      setHasDevEndpoint(false);
      setIsSwitchingTunnel(false);
      const deployedOrigin = getDeployedPublicOrigin();
      const fallback = typeof window !== 'undefined' ? normalizeUrl(window.location.origin) : 'http://localhost:5173/';
      setNetworkInfo((prev) => ({
        ...prev,
        tunnelUrl: deployedOrigin || null,
        tunnelStatus: deployedOrigin ? 'connected' : 'stopped',
        localUrl: fallback,
      }));
      return null;
    }
  }, []);

  // Fetch network info whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    fetchNetworkInfo().then((data) => {
      if (!active) return;
      if (data) {
        setActiveMode('public');
        setCustomUrl(null);
      } else if (getDeployedPublicOrigin()) {
        setActiveMode('public');
        setCustomUrl(null);
      } else {
        setActiveMode('local');
        setCustomUrl(null);
      }
    });

    return () => {
      active = false;
    };
  }, [isOpen, fetchNetworkInfo]);

  // Auto-poll /__network_info while modal is open and tunnel is connecting/reconnecting
  useEffect(() => {
    if (!isOpen || !hasDevEndpoint) return;
    if (getDeployedPublicOrigin()) return;
    if (networkInfo.tunnelStatus === 'connected' && networkInfo.tunnelUrl && !isSwitchingTunnel) {
      return;
    }

    const timer = setInterval(() => {
      fetchNetworkInfo();
    }, 2000);

    return () => clearInterval(timer);
  }, [isOpen, hasDevEndpoint, networkInfo.tunnelStatus, networkInfo.tunnelUrl, isSwitchingTunnel, fetchNetworkInfo]);

  const getActiveBaseUrl = () => {
    if (activeMode === 'public') return getPublicUrlFromInfo(networkInfo);
    if (activeMode === 'lan') return getLanUrlFromInfo(networkInfo) || normalizeUrl(networkInfo.localUrl || 'http://localhost:5173');
    return normalizeUrl(networkInfo.localUrl || 'http://localhost:5173');
  };

  const qrUrl = customUrl !== null ? customUrl : getActiveBaseUrl();
  const cleanQrUrl = (qrUrl || '').trim();
  const dataUrl = cleanQrUrl && qrState.url === cleanQrUrl ? qrState.dataUrl : '';

  // Generate high-contrast, unobstructed QR code whenever cleanQrUrl changes
  useEffect(() => {
    if (!isOpen || !cleanQrUrl) return;

    let cancelled = false;
    QRCode.toDataURL(cleanQrUrl, {
      width: 512,
      margin: 4,
      color: { dark: '#000000', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((generated) => {
        if (!cancelled) {
          setQrState({ url: cleanQrUrl, dataUrl: generated });
        }
      })
      .catch((err) => {
        console.error('Error generating QR:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, cleanQrUrl]);

  const handleModeChange = (mode) => {
    setActiveMode(mode);
    setCustomUrl(null);
  };

  const handleRestartTunnel = async () => {
    setIsSwitchingTunnel(true);
    setActiveMode('public');
    setCustomUrl(null);
    await fetchNetworkInfo({ restart: true });
  };

  const handleSwitchProvider = async (provider) => {
    if (networkInfo.tunnelProvider === provider && networkInfo.tunnelStatus === 'connected') return;
    setIsSwitchingTunnel(true);
    setActiveMode('public');
    setCustomUrl(null);
    await fetchNetworkInfo({ provider });
  };

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = 'cikoko-collection-qrcode.png';
    link.href = dataUrl;
    link.click();
  };

  const handleCopy = async () => {
    if (!qrUrl) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(qrUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = qrUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Gagal menyalin tautan:', err);
    }
  };

  if (!isOpen) return null;

  const deployedPublicOrigin = getDeployedPublicOrigin();
  const activeProvider = networkInfo.tunnelProvider || 'lhr';
  const isPublicConnected = Boolean(getPublicUrlFromInfo(networkInfo));
  const isTunnelConnecting =
    activeMode === 'public' &&
    customUrl === null &&
    !isPublicConnected &&
    (isSwitchingTunnel || networkInfo.tunnelStatus === 'connecting');
  const isTunnelError =
    activeMode === 'public' &&
    customUrl === null &&
    !isPublicConnected &&
    !isTunnelConnecting;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-amber-950/35 backdrop-blur-md animate-fadeIn overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scan QR Code Website"
        className="relative bg-white rounded-3xl max-w-lg w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-stone-200 text-center space-y-4 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-amber-400 hover:bg-amber-500 text-stone-950 flex items-center justify-center transition-colors shadow-md cursor-pointer"
          type="button"
          aria-label="Tutup QR Code"
          title="Tutup QR Code"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="space-y-1.5 text-center pr-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full border border-amber-200 shadow-xs">
            <Smartphone className="w-3.5 h-3.5 text-amber-600" />
            <span>Akses HP &amp; Siapa Saja Aktif</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
            Scan QR Code Website
          </h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Scan langsung dengan kamera HP (iPhone / Android) tanpa perlu mengetik alamat URL.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-stone-100 p-1.5 rounded-2xl border border-stone-200/80 text-left">
          {/* Public */}
          <button
            type="button"
            onClick={() => handleModeChange('public')}
            className={`flex flex-col p-2.5 rounded-xl transition-all cursor-pointer ${activeMode === 'public'
              ? 'bg-amber-400 text-stone-950 font-bold shadow-md shadow-amber-400/20 ring-1 ring-amber-500'
              : 'bg-white hover:bg-stone-50 text-stone-700 font-medium'}`}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <Globe className="w-4 h-4 text-emerald-700" />
              <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${isPublicConnected
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-900'}`}>
                {isPublicConnected ? 'Online' : 'Sync'}
              </span>
            </div>
            <span className="text-xs font-bold">Publik / Siapa Saja</span>
            <span className="text-[10px] opacity-75 truncate">
              {deployedPublicOrigin ? 'Domain Publik' : activeProvider === 'cloudflare' ? 'Server Cloudflare' : 'Server lhr.life'}
            </span>
          </button>

          {/* LAN */}
          <button
            type="button"
            onClick={() => handleModeChange('lan')}
            className={`flex flex-col p-2.5 rounded-xl transition-all cursor-pointer ${activeMode === 'lan'
              ? 'bg-amber-400 text-stone-950 font-bold shadow-md shadow-amber-400/20 ring-1 ring-amber-500'
              : 'bg-white hover:bg-stone-50 text-stone-700 font-medium'}`}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <Wifi className="w-4 h-4 text-blue-700" />
              <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">Wi‑Fi</span>
            </div>
            <span className="text-xs font-bold">Wi‑Fi Lokal</span>
            <span className="text-[10px] opacity-75 truncate">{networkInfo.lanIp || 'Mendeteksi...'}</span>
          </button>

          {/* Localhost */}
          <button
            type="button"
            onClick={() => handleModeChange('local')}
            className={`col-span-2 sm:col-span-1 flex flex-col p-2.5 rounded-xl transition-all cursor-pointer ${activeMode === 'local'
              ? 'bg-amber-400 text-stone-950 font-bold shadow-md shadow-amber-400/20 ring-1 ring-amber-500'
              : 'bg-white hover:bg-stone-50 text-stone-700 font-medium'}`}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <Laptop className="w-4 h-4 text-stone-600" />
              <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-stone-200 text-stone-700">PC</span>
            </div>
            <span className="text-xs font-bold">Laptop Ini</span>
            <span className="text-[10px] opacity-75 truncate">localhost:5173</span>
          </button>
        </div>

        {/* Mode Info + Public Tunnel Provider Switcher */}
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl px-3.5 py-2.5 text-left text-xs text-amber-950 space-y-2">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <div
                className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${activeMode === 'public'
                  ? isPublicConnected
                    ? 'bg-emerald-500 animate-pulse'
                    : isTunnelConnecting
                      ? 'bg-amber-500 animate-pulse'
                      : 'bg-red-500'
                  : 'bg-emerald-500 animate-pulse'
                }`}
              />
              <p className="text-[11px] leading-relaxed">
                {activeMode === 'public' && isPublicConnected && (
                  <>
                    <strong className="text-stone-900">Mode Publik Aktif:</strong> Siapa pun dapat scan QR ini dari HP mana saja lewat paket data/Wi‑Fi.
                  </>
                )}
                {activeMode === 'public' && isTunnelConnecting && (
                  <>
                    <strong className="text-stone-900">Menghubungkan Tunnel Publik:</strong> Sedang menyiapkan tautan online ({activeProvider === 'cloudflare' ? 'Cloudflare' : 'lhr.life'}). Tunggu beberapa detik...
                  </>
                )}
                {activeMode === 'public' && isTunnelError && (
                  <>
                    <strong className="text-red-700">Tunnel Publik Terputus:</strong> Klik <strong>Muat Ulang</strong>, ganti server tunnel di bawah, atau pakai <strong>Wi‑Fi Lokal</strong>.
                  </>
                )}
                {activeMode === 'lan' && (
                  <>
                    <strong className="text-stone-900">Mode Wi‑Fi Lokal:</strong> HP harus terhubung ke jaringan Wi‑Fi atau hotspot yang sama dengan laptop ({networkInfo.lanIp || 'IP lokal tidak terdeteksi'}).
                  </>
                )}
                {activeMode === 'local' && (
                  <>
                    <strong className="text-stone-900">Mode Localhost:</strong> Hanya dapat dibuka langsung di browser laptop ini.
                  </>
                )}
              </p>
            </div>
            {activeMode === 'public' && hasDevEndpoint && !deployedPublicOrigin && (
              <button
                type="button"
                onClick={handleRestartTunnel}
                disabled={isSwitchingTunnel}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-[10px] font-bold text-stone-800 transition-colors cursor-pointer disabled:opacity-50"
                title="Buat ulang koneksi tunnel publik"
              >
                <RefreshCw className={`w-3 h-3 ${isSwitchingTunnel ? 'animate-spin' : ''}`} />
                <span>Muat Ulang</span>
              </button>
            )}
          </div>

          {activeMode === 'public' && hasDevEndpoint && !deployedPublicOrigin && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-amber-200/70">
              <span className="text-[10px] font-semibold text-stone-600">Server Publik:</span>
              <button
                type="button"
                onClick={() => handleSwitchProvider('lhr')}
                disabled={isSwitchingTunnel}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${activeProvider === 'lhr'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'}`}
              >
                Server 1 (lhr.life • Telkomsel/ISP)
              </button>
              <button
                type="button"
                onClick={() => handleSwitchProvider('cloudflare')}
                disabled={isSwitchingTunnel}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${activeProvider === 'cloudflare'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'}`}
              >
                Server 2 (Cloudflare)
              </button>
            </div>
          )}
        </div>

        {/* QR Display */}
        <div className="inline-flex flex-col items-center bg-white p-4 sm:p-5 rounded-3xl border-2 border-amber-400 shadow-md">
          {dataUrl ? (
            <div className="bg-white p-1.5 rounded-xl border border-stone-100">
              <img
                src={dataUrl}
                alt="QR Code Cikoko Collection"
                className="w-56 h-56 sm:w-64 sm:h-64 block mx-auto"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          ) : isTunnelError ? (
            <div className="w-56 h-56 sm:w-64 sm:h-64 flex flex-col items-center justify-center gap-3 bg-stone-50 rounded-2xl p-4 text-center border border-stone-200">
              <AlertTriangle className="w-8 h-8 text-amber-500" />
              <p className="text-xs font-semibold text-stone-700">
                Tunnel publik sedang terputus
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRestartTunnel}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Hubungkan Ulang</span>
                </button>
                {networkInfo.lanIp && networkInfo.lanIp !== 'localhost' && (
                  <button
                    type="button"
                    onClick={() => handleModeChange('lan')}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 text-xs font-bold border border-stone-300 cursor-pointer"
                  >
                    Pakai Wi‑Fi Lokal
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="w-56 h-56 sm:w-64 sm:h-64 flex flex-col items-center justify-center gap-2.5 bg-stone-50 rounded-2xl p-4">
              <RefreshCw className="w-7 h-7 animate-spin text-amber-500" />
              <span className="text-xs font-semibold text-stone-600">
                {activeMode === 'public' ? 'Menyiapkan tautan publik...' : 'Membuat QR Code...'}
              </span>
            </div>
          )}

          <div className="flex items-center justify-center gap-2 mt-3">
            <img
              src="/logo.png"
              alt="Logo Cikoko"
              className="w-5 h-5 rounded-full object-cover border border-amber-300"
            />
            <span className="text-[11px] font-bold text-stone-800 tracking-wide">
              CIKOKO COLLECTION – Bean Bag Lampung
            </span>
          </div>
        </div>

        {/* URL Input & Actions */}
        <div className="space-y-2 text-left">
          <label className="block text-[11px] font-bold text-stone-700">Tautan Aktif QR Code:</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={qrUrl}
              placeholder={isTunnelConnecting ? 'Menunggu URL tunnel publik...' : 'Masukkan URL...'}
              onChange={(e) => setCustomUrl(e.target.value)}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-stone-300 font-mono text-stone-800 bg-stone-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 transition-all"
            />
            <button
              type="button"
              onClick={handleCopy}
              disabled={!qrUrl}
              className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer disabled:opacity-50"
              title="Salin Tautan"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Tersalin' : 'Salin'}</span>
            </button>
          </div>

          {/* Preset Buttons */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setCustomUrl(null)}
              className="text-[10px] bg-stone-100 hover:bg-amber-100 px-2.5 py-1 rounded-lg text-stone-700 font-semibold border border-stone-200 transition-colors cursor-pointer"
            >
              🏠 Beranda
            </button>
            <button
              type="button"
              onClick={() => {
                const base = getActiveBaseUrl();
                if (!base) return;
                setCustomUrl(`${base.replace(/\/+$/, '')}/#katalog`);
              }}
              className="text-[10px] bg-stone-100 hover:bg-amber-100 px-2.5 py-1 rounded-lg text-stone-700 font-semibold border border-stone-200 transition-colors cursor-pointer"
            >
              🛋️ Katalog Produk
            </button>
            <button
              type="button"
              onClick={() => setCustomUrl(`https://wa.me/${String(settings.whatsapp || '6287748458080').replace(/[^\d]/g, '')}`)}
              className="text-[10px] bg-stone-100 hover:bg-emerald-100 px-2.5 py-1 rounded-lg text-emerald-800 font-semibold border border-stone-200 transition-colors cursor-pointer"
            >
              💬 WhatsApp Admin
            </button>
            <button
              type="button"
              onClick={() => setCustomUrl(settings.instagram_url)}
              className="text-[10px] bg-stone-100 hover:bg-pink-100 px-2.5 py-1 rounded-lg text-pink-800 font-semibold border border-stone-200 transition-colors cursor-pointer"
            >
              📸 Instagram
            </button>
            <button
              type="button"
              onClick={() => setCustomUrl(settings.shopee)}
              className="text-[10px] bg-stone-100 hover:bg-orange-100 px-2.5 py-1 rounded-lg text-orange-800 font-semibold border border-stone-200 transition-colors cursor-pointer"
            >
              🟠 Shopee
            </button>
            <button
              type="button"
              onClick={() => setCustomUrl(settings.tiktok)}
              className="text-[10px] bg-stone-100 hover:bg-stone-200 px-2.5 py-1 rounded-lg text-stone-900 font-semibold border border-stone-200 transition-colors cursor-pointer"
            >
              🎵 TikTok
            </button>
          </div>
        </div>

        {/* Primary Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!dataUrl}
            className="flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold py-2.5 px-4 rounded-xl text-xs transition-all border border-stone-200 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-stone-600" />
            <span>Download PNG</span>
          </button>
          <a
            href={qrUrl || '#'}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (!qrUrl) e.preventDefault();
            }}
            className={`flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold py-2.5 px-4 rounded-xl text-xs transition-all shadow-sm ${!qrUrl ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <ExternalLink className="w-4 h-4" />
            <span>Buka Tautan</span>
          </a>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-stone-500 pt-1 border-t border-stone-100">
          <Smartphone className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>Buka kamera smartphone &amp; arahkan ke QR untuk membuka website</span>
        </div>
      </div>
    </div>
  );
}
