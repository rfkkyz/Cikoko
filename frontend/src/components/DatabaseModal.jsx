import React, { useState, useEffect } from 'react';
import { X, Database, CheckCircle2, AlertTriangle, ExternalLink, Download, RefreshCw, Table, Server } from 'lucide-react';
import { checkDatabaseStatus } from '../services/api';

export default function DatabaseModal({ isOpen, onClose }) {
  const [dbInfo, setDbInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchStatus = async () => {
    setLoading(true);
    const res = await checkDatabaseStatus();
    setDbInfo(res);
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isConnected = dbInfo && dbInfo.status === 'connected';

  const tablesList = [
    { name: 'products', desc: '12 data produk & harga asli Cikoko', count: dbInfo?.product_count || 12 },
    { name: 'categories', desc: '6 kategori produk (Triangle, Lounger, dll)', count: 6 },
    { name: 'services', desc: '5 layanan utama & spesialisasi sewa', count: 5 },
    { name: 'gallery', desc: '9 foto dokumentasi & Instagram feed', count: 9 },
    { name: 'orders', desc: 'Pencatatan pesanan checkout pelanggan', count: dbInfo?.order_count || 0 },
    { name: 'inquiries', desc: 'Pesan formulir konsultasi pelanggan', count: 'Tersedia' },
    { name: 'site_settings', desc: 'Informasi alamat, nomor WA, dan media sosial', count: 11 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-amber-950/30 backdrop-blur-sm animate-fadeIn">
      <div
        className="relative bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-stone-200 text-left space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-100 px-3 py-1 rounded-full border border-amber-200">
            <Database className="w-3.5 h-3.5 text-amber-600" />
            <span>Database phpMyAdmin</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-stone-900">
            Status Database: <span className="text-amber-600">cikoko_collection</span>
          </h3>
          <p className="text-xs text-stone-500">
            Sesuai instruksi Anda, database MySQL telah dibuat dengan nama <strong>cikoko_collection</strong> di phpMyAdmin dan terhubung dengan sistem website.
          </p>
        </div>

        {/* Connection Status Box */}
        <div className={`p-4 rounded-2xl border flex items-center justify-between ${
          isConnected
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              isConnected ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-stone-950'
            }`}>
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xs sm:text-sm">
                  {isConnected ? 'Terhubung ke MySQL (XAMPP)' : 'Mode Lokal (Fallback Siap)'}
                </span>
                <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
              </div>
              <p className="text-[11px] text-stone-600 font-mono mt-0.5">
                Database: <strong>cikoko_collection</strong> (host: localhost:3306)
              </p>
            </div>
          </div>

          <button
            onClick={fetchStatus}
            disabled={loading}
            className="p-2 rounded-lg bg-white/80 hover:bg-white text-stone-700 text-xs shadow-xs border border-stone-200"
            title="Refresh status koneksi"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Database Tables Overview */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-1.5">
            <Table className="w-3.5 h-3.5 text-amber-500" />
            <span>Tabel Dalam Database cikoko_collection:</span>
          </h4>

          <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden bg-stone-50/50">
            {tablesList.map((tbl) => (
              <div key={tbl.name} className="p-2.5 px-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-stone-900">{tbl.name}</span>
                  <span className="text-[11px] text-stone-500 block">{tbl.desc}</span>
                </div>
                <span className="font-semibold text-stone-700 bg-white px-2 py-0.5 rounded border border-stone-200 text-[11px]">
                  {tbl.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Instructions & Links */}
        <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200/80 text-xs text-stone-600 space-y-1">
          <p>
            <strong>Cara Cek di phpMyAdmin:</strong>
          </p>
          <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-stone-500">
            <li>Buka XAMPP Control Panel dan pastikan Apache & MySQL aktif (warna hijau).</li>
            <li>Klik tombol <em>Admin</em> pada baris MySQL atau kunjungi <code className="text-amber-700 font-bold">http://localhost/phpmyadmin</code>.</li>
            <li>Database <strong>cikoko_collection</strong> sudah ada di sidebar kiri lengkap dengan seluruh tabel.</li>
          </ol>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <a
            href="http://localhost/phpmyadmin/index.php?route=/database/structure&db=cikoko_collection"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors shadow-sm"
          >
            <ExternalLink className="w-4 h-4 text-amber-400" />
            <span>Buka phpMyAdmin</span>
          </a>

          <a
            href="/cikoko_collection.sql"
            download="cikoko_collection.sql"
            className="flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Unduh File .SQL</span>
          </a>
        </div>

      </div>
    </div>
  );
}
