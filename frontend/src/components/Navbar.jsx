import React, { useState, useEffect, useRef } from 'react';
import {
  ShoppingCart,
  ShoppingBag,
  Store,
  Search,
  Heart,
  QrCode,
  Bell,
  Menu,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import TikTokIcon from './TikTokIcon';
import InstagramIcon from './InstagramIcon';

export default function Navbar({
  onOpenQR,
  onOpenOrderTracker,
  orderUnreadCount = 0,
  trackedOrderCount = 0,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onSelectCategory,
  wishlistCount = 0,
  showWishlistOnly = false,
  onToggleWishlistFilter,
  onPageChange, // new prop for page navigation
  onNavigateSection,
  activePage = 'store',
  activeCategory = 'all',
}) {
  const { totalCount, setIsCartOpen, lastAdded } = useCart();
  const { settings } = useSettings();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [marketplaceMenuOpen, setMarketplaceMenuOpen] = useState(false);
  const marketplaceRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!marketplaceMenuOpen) return;
    const handleClickOutside = (event) => {
      if (marketplaceRef.current && !marketplaceRef.current.contains(event.target)) {
        setMarketplaceMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMarketplaceMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [marketplaceMenuOpen]);

  const navItems = [
    { label: 'Login Admin', href: '/admin/login.php' },
    { label: 'Home', href: '#beranda' },
    { label: 'Katalog', href: '#katalog' },
    { label: 'Triangle', href: '#katalog', category: 'bean-bag-triangle' },
    { label: 'Styrofoam', href: '#katalog', category: 'butiran-styrofoam' },
    { label: 'Layanan', href: '#layanan' },
    { label: 'Galeri', href: '#galeri' },
    { label: 'Promo', href: '#promo', isSale: true },
  ];

  const goHome = () => {
    if (onNavigateSection) {
      onNavigateSection('beranda');
    } else {
      onPageChange?.('store');
    }
  };

  const handleNavClick = (e, item) => {
    if (item.label === 'Home') {
      e.preventDefault();
      goHome();
      setMobileMenuOpen(false);
      return;
    }
    if (item.category) {
      e.preventDefault();
      onSelectCategory?.(item.category);
      setMobileMenuOpen(false);
      return;
    }
    if (item.href?.startsWith('#') && activePage !== 'store') {
      e.preventDefault();
      onNavigateSection?.(item.href.slice(1));
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#ffb900]">
      {/* Main Navigation */}
      <nav
        className={`bg-[#ffb900]/95 backdrop-blur-md transition-all duration-200 border-b ${
          isScrolled ? 'border-amber-500 shadow-xs' : 'border-amber-300/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Wordmark (SOLEX-inspired clean minimalist) */}
          <a
            href="#beranda"
            onClick={(e) => {
              e.preventDefault();
              goHome();
            }}
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <img
              src="/logo.png"
              alt="Cikoko Collection"
              className="w-8 h-8 rounded-full object-cover ring-1 ring-amber-600/30"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <span className="font-extrabold text-xl tracking-tight text-neutral-950">
              CIKOKO<span className="text-white">X</span>
            </span>
          </a>

          {/* Center Nav Links */}
          <div className="hidden lg:flex items-center gap-7">
            {navItems.map((item) => {
              const isActive =
                (item.label === 'Home' && activePage === 'store') ||
                (item.category && activePage === 'category' && activeCategory === item.category);
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item)}
                  className={`text-[13px] font-medium transition-colors py-1 relative ${
                    item.isSale
                      ? 'text-red-700 hover:text-red-900 font-bold'
                      : isActive
                        ? 'text-neutral-950 font-bold after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-neutral-950'
                        : 'text-neutral-800 hover:text-neutral-950'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          {/* Right Icon Actions (Search, Wishlist, Cart, QR/Account) */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Search Toggle */}
            <button
              onClick={() => setSearchOpen((prev) => !prev)}
              className={`p-2 rounded-full transition-colors ${
                searchOpen ? 'bg-amber-500/60 text-neutral-950' : 'text-neutral-900 hover:bg-amber-500/50 hover:text-neutral-950'
              }`}
              aria-label="Cari Produk"
              title="Cari Produk"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.8} />
            </button>

            {/* Wishlist Toggle */}
            <button
              onClick={onToggleWishlistFilter}
              className={`relative p-2 rounded-full transition-colors ${
                showWishlistOnly ? 'bg-red-50 text-red-600' : 'text-neutral-900 hover:bg-amber-500/50 hover:text-neutral-950'
              }`}
              aria-label="Produk Favorit"
              title="Produk Favorit"
            >
              <Heart
                className={`w-[18px] h-[18px] ${showWishlistOnly ? 'fill-red-500 text-red-500' : ''}`}
                strokeWidth={1.8}
              />
              {wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-neutral-950 text-amber-400 text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Shopping Cart */}
            <button
              id="navbar-cart-button"
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-full text-neutral-950 hover:bg-amber-500/50 transition-colors cursor-pointer"
              aria-label="Keranjang Belanja"
              title="Keranjang Belanja"
            >
              <span
                key={lastAdded?.ts ? `icon-${lastAdded.ts}` : 'icon-idle'}
                className={`inline-flex items-center justify-center ${lastAdded?.ts ? 'animate-cart-bounce' : ''}`}
              >
                <ShoppingCart className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </span>
              {totalCount > 0 && (
                <span
                  key={lastAdded?.ts ? `badge-${lastAdded.ts}` : 'badge-idle'}
                  className={`absolute top-0.5 right-0.5 bg-neutral-950 text-amber-300 text-[9px] font-extrabold min-w-4 h-4 px-1 rounded-full flex items-center justify-center ${
                    lastAdded?.ts ? 'animate-cart-bounce' : ''
                  }`}
                >
                  {totalCount}
                </span>
              )}
              {lastAdded?.ts && (
                <span
                  key={`plus-${lastAdded.ts}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 -top-1 bg-emerald-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-md animate-cart-plus whitespace-nowrap"
                >
                  +{lastAdded.quantity}
                </span>
              )}
            </button>

            {/* Order Status & Notifications */}
            <button
              type="button"
              onClick={onOpenOrderTracker}
              className="relative p-2 rounded-full text-neutral-950 hover:bg-amber-500/50 transition-colors cursor-pointer"
              aria-label="Notifikasi dan Status Pesanan"
              title="Notifikasi & Status Pesanan"
            >
              <Bell className="w-[18px] h-[18px]" strokeWidth={1.8} />
              {(orderUnreadCount > 0 || trackedOrderCount > 0) && (
                <span
                  className={`absolute top-0.5 right-0.5 text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center ${
                    orderUnreadCount > 0
                      ? 'bg-emerald-600 text-white animate-pulse'
                      : 'bg-neutral-950 text-amber-300'
                  }`}
                >
                  {orderUnreadCount > 0 ? orderUnreadCount : trackedOrderCount}
                </span>
              )}
            </button>

            {/* Online store links */}
            <div className="relative" ref={marketplaceRef}>
              <button
                type="button"
                onClick={() => setMarketplaceMenuOpen((open) => !open)}
                className="p-2 rounded-full text-neutral-950 hover:bg-amber-500/50 transition-colors cursor-pointer"
                aria-label="Buka toko online Cikoko"
                aria-expanded={marketplaceMenuOpen}
                title="Toko Online Cikoko"
              >
                <Store className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>
              {marketplaceMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-amber-200 bg-white p-1.5 shadow-lg">
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMarketplaceMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-800 hover:bg-amber-50"
                  >
                    <InstagramIcon className="w-4 h-4 text-neutral-950" />
                    Instagram
                  </a>
                  <a
                    href={settings.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMarketplaceMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-800 hover:bg-amber-50"
                  >
                    <TikTokIcon className="w-4 h-4 text-neutral-950" />
                    TikTok Shop
                  </a>
                  <a
                    href={settings.shopee}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMarketplaceMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-800 hover:bg-amber-50"
                  >
                    <ShoppingBag className="w-4 h-4 text-neutral-950" />
                    Shopee
                  </a>
                  <a
                    href={settings.tokopedia}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMarketplaceMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-800 hover:bg-amber-50"
                  >
                    <Store className="w-4 h-4 text-neutral-950" />
                    Tokopedia
                  </a>
                </div>
              )}
            </div>

            {/* QR Code Website */}
            <button
              onClick={onOpenQR}
              className="p-2 rounded-full text-neutral-900 hover:bg-amber-500/50 hover:text-neutral-950 transition-colors"
              aria-label="QR Code Website"
              title="Buka QR Code Website"
            >
              <QrCode className="w-[18px] h-[18px]" strokeWidth={1.8} />
            </button>

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-full text-neutral-900 hover:bg-amber-500/50 transition-colors"
              aria-label="Buka Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-neutral-100 bg-neutral-50/80 px-4 py-3 animate-fadeIn">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit?.();
              }}
              className="max-w-3xl mx-auto relative"
            >
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Cari bean bag triangle, butiran styrofoam, bantal, cover... (tekan Enter)"
                className="w-full pl-10 pr-20 py-2.5 rounded-xl border border-neutral-200 bg-white text-xs sm:text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-950"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange?.('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-500 hover:text-neutral-950 cursor-pointer"
                >
                  Hapus
                </button>
              )}
            </form>
          </div>
        )}

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden px-4 pt-2 pb-5 bg-white border-t border-neutral-100 shadow-lg space-y-1 animate-fadeIn">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  item.isSale
                    ? 'text-red-600 font-semibold hover:bg-red-50'
                    : 'text-neutral-800 hover:bg-neutral-100'
                }`}
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 mt-2 border-t border-neutral-100 flex gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenQR();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-neutral-200 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
              >
                <QrCode className="w-4 h-4" />
                <span>QR Code</span>
              </button>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
