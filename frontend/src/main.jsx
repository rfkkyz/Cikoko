import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('App render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#fffdf5] p-6 text-center">
          <div className="max-w-sm w-full rounded-2xl bg-white border border-amber-200 p-6 shadow-md space-y-3">
            <h2 className="text-base font-extrabold text-neutral-950">
              Tampilan perlu dimuat ulang
            </h2>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Terjadi pembaruan modul pada halaman. Klik tombol di bawah untuk memuat ulang secara bersih.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold text-xs cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
