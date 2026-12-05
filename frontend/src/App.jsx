import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import ProductCatalog from './components/ProductCatalog';
import CategoryView from './components/CategoryView';
import ServicesSection from './components/ServicesSection';
import GallerySection from './components/GallerySection';
import AboutSection from './components/AboutSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import CartFlyOverlay from './components/CartFlyOverlay';
import OrderStatusToast from './components/OrderStatusToast';
import OrderTrackerModal from './components/OrderTrackerModal';
import StoreClosedBanner from './components/StoreClosedBanner';
import QRCodeModal from './components/QRCodeModal';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import Dashboard from './components/Dashboard';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { CartProvider, useCart } from './context/CartContext';
import { useCatalogData } from './hooks/useCatalogData';
import { useOrderNotifications } from './hooks/useOrderNotifications';
import { fetchAdminSession } from './services/api';

function getInitialCategoryFromUrl() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('kategori');
}

function isAdminRouteFromUrl() {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('admin') === '1';
}

function AppContent() {
  const initialCategory = getInitialCategoryFromUrl();
  const [activePage, setActivePage] = useState(() =>
    isAdminRouteFromUrl() ? 'admin-checking' : initialCategory ? 'category' : 'store'
  );
  const [adminUsername, setAdminUsername] = useState('Admin');
  const [adminAuthError, setAdminAuthError] = useState('');
  const [isQROpen, setIsQROpen] = useState(false);
  const [isOrderTrackerOpen, setIsOrderTrackerOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);
  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      const saved = localStorage.getItem('cikoko_wishlist');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const { products, categories, loading, reloadCatalog } = useCatalogData();
  const { storeStatus, refreshSettings } = useSettings();
  const { syncWithCatalog } = useCart();

  const isStorefrontActive =
    activePage !== 'admin-checking' &&
    activePage !== 'admin-error' &&
    activePage !== 'dashboard';

  const {
    trackedOrders,
    notifications: orderNotifications,
    toasts: orderToasts,
    unreadCount: orderUnreadCount,
    isRefreshing: isRefreshingOrders,
    registerOrder,
    confirmPayment,
    refreshTrackedOrders,
    lookupOrderCode,
    dismissToast,
    markAllNotificationsRead,
  } = useOrderNotifications({ enabled: isStorefrontActive });

  // Sync cart prices/stock and prune deleted wishlist items once live catalog loads
  useEffect(() => {
    if (loading || products.length === 0) return;
    syncWithCatalog(products);
    const validIds = new Set(products.map((p) => Number(p.id)));
    setWishlistIds((prev) => {
      const pruned = prev.filter((id) => validIds.has(Number(id)));
      return pruned.length === prev.length ? prev : pruned;
    });
  }, [loading, products, syncWithCatalog]);

  const openOrderTracker = () => {
    setIsOrderTrackerOpen(true);
    markAllNotificationsRead();
    refreshTrackedOrders();
  };

  useEffect(() => {
    if (activePage !== 'admin-checking') return undefined;

    let cancelled = false;
    fetchAdminSession()
      .then((auth) => {
        if (cancelled) return;
        if (!auth.success || !auth.authenticated) {
          window.location.replace('/admin/login.php');
          return;
        }
        setAdminUsername(auth.username || 'Admin');
        setActivePage('dashboard');
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('Gagal memeriksa sesi admin:', error);
        setAdminAuthError(error.message);
        setActivePage('admin-error');
      });

    return () => {
      cancelled = true;
    };
  }, [activePage]);

  useEffect(() => {
    try {
      localStorage.setItem('cikoko_wishlist', JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage errors.
    }
  }, [wishlistIds]);

  useEffect(() => {
    const handlePopState = () => {
      if (isAdminRouteFromUrl()) {
        setActivePage('admin-checking');
        return;
      }
      const kat = getInitialCategoryFromUrl();
      if (kat) {
        setSelectedCategory(kat);
        setShowWishlistOnly(false);
        setActivePage('category');
      } else {
        setSelectedCategory('all');
        setShowWishlistOnly(false);
        setActivePage('store');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const toggleWishlist = (productId) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const enterCategoryView = (categorySlug = 'all') => {
    setSelectedCategory(categorySlug);
    setSearchQuery('');
    setShowWishlistOnly(false);
    setActivePage('category');

    const url = `?kategori=${encodeURIComponent(categorySlug)}`;
    if (window.location.search !== url) {
      window.history.pushState({ page: 'category', category: categorySlug }, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryChangeInView = (categorySlug) => {
    setSelectedCategory(categorySlug);
    const url = `?kategori=${encodeURIComponent(categorySlug)}`;
    if (window.location.search !== url) {
      window.history.replaceState({ page: 'category', category: categorySlug }, '', url);
    }
  };

  const goToStoreSection = (sectionId = null, { refreshData = false } = {}) => {
    const wasStore = activePage === 'store';
    const wasCategory = activePage === 'category';
    const wasDashboard = activePage === 'dashboard';
    setActivePage('store');

    if (wasCategory) {
      setSelectedCategory('all');
      setShowWishlistOnly(false);
    }

    if (refreshData || wasDashboard) {
      reloadCatalog({ silent: true });
      refreshSettings();
    }

    if (window.location.search) {
      window.history.pushState({ page: 'store' }, '', window.location.pathname);
    }

    const scrollTarget = () => {
      if (!sectionId || sectionId === 'beranda') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    if (wasStore) {
      scrollTarget();
    } else {
      setTimeout(scrollTarget, 60);
    }
  };

  const scrollToCatalog = () => {
    if (activePage === 'store') {
      const el = document.getElementById('katalog-semua');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      {activePage === 'admin-checking' ? (
        <div className="min-h-screen flex items-center justify-center bg-[#fffdf5] text-neutral-700">
          <p className="text-sm font-semibold">Memverifikasi akses admin...</p>
        </div>
      ) : activePage === 'admin-error' ? (
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#fffdf5] px-4 text-center text-neutral-800">
          <h1 className="text-xl font-extrabold">Dashboard admin tidak dapat dibuka</h1>
          <p className="text-sm text-neutral-600">{adminAuthError}</p>
          <a href="/" className="text-sm font-bold text-amber-800 underline">Kembali ke toko</a>
        </div>
      ) : activePage === 'dashboard' ? (
        <Dashboard
          adminUsername={adminUsername}
          onBackToStore={() => goToStoreSection('beranda', { refreshData: true })}
        />
      ) : (
        <div className="min-h-screen flex flex-col bg-white text-neutral-950 selection:bg-amber-400 selection:text-neutral-950">
          <Navbar
            onOpenQR={() => setIsQROpen(true)}
            onOpenOrderTracker={openOrderTracker}
            orderUnreadCount={orderUnreadCount}
            trackedOrderCount={trackedOrders.length}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSearchSubmit={scrollToCatalog}
            onSelectCategory={enterCategoryView}
            wishlistCount={wishlistIds.length}
            showWishlistOnly={showWishlistOnly}
            onToggleWishlistFilter={() => {
              setShowWishlistOnly((prev) => {
                const next = !prev;
                if (next) {
                  setSelectedCategory('all');
                }
                return next;
              });
              scrollToCatalog();
            }}
            activePage={activePage}
            activeCategory={selectedCategory}
            onPageChange={(page) => {
              if (page === 'store') {
                goToStoreSection('beranda');
              } else {
                setActivePage(page);
              }
            }}
            onNavigateSection={goToStoreSection}
          />
          <StoreClosedBanner storeStatus={storeStatus} />

          <main className="flex-1 flex flex-col">
            {activePage === 'category' ? (
              <CategoryView
                products={products}
                categories={categories}
                loading={loading}
                selectedCategory={selectedCategory}
                setSelectedCategory={handleCategoryChangeInView}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                wishlistIds={wishlistIds}
                toggleWishlist={toggleWishlist}
                showWishlistOnly={showWishlistOnly}
                setShowWishlistOnly={setShowWishlistOnly}
                onBackToStore={() => goToStoreSection('beranda')}
              />
            ) : (
              <>
                <Hero
                  onExploreClick={() => goToStoreSection('katalog')}
                  onSelectCategory={enterCategoryView}
                  onViewAllCategories={() => enterCategoryView('all')}
                />
                <ProductCatalog
                  products={products}
                  categories={categories}
                  loading={loading}
                  selectedCategory={selectedCategory}
                  setSelectedCategory={setSelectedCategory}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  wishlistIds={wishlistIds}
                  toggleWishlist={toggleWishlist}
                  showWishlistOnly={showWishlistOnly}
                  setShowWishlistOnly={setShowWishlistOnly}
                />
                <ServicesSection />
                <GallerySection />
                <AboutSection />
                <ContactSection storeStatus={storeStatus} />
                <Features />
              </>
            )}
          </main>

          <Footer
            onOpenQR={() => setIsQROpen(true)}
            onSelectCategory={enterCategoryView}
            onNavigateSection={goToStoreSection}
          />

          <CartFlyOverlay />
          <CartDrawer
            trackedOrders={trackedOrders}
            onOrderCreated={registerOrder}
            onConfirmPayment={confirmPayment}
            onOpenOrderTracker={openOrderTracker}
            onCatalogRefresh={() => reloadCatalog({ silent: true })}
            storeStatus={storeStatus}
          />
          <OrderStatusToast
            toasts={orderToasts}
            onDismiss={dismissToast}
            onOpenTracker={openOrderTracker}
          />
          <OrderTrackerModal
            isOpen={isOrderTrackerOpen}
            onClose={() => setIsOrderTrackerOpen(false)}
            trackedOrders={trackedOrders}
            notifications={orderNotifications}
            isRefreshing={isRefreshingOrders}
            onRefresh={refreshTrackedOrders}
            onConfirmPayment={confirmPayment}
            onLookupOrderCode={lookupOrderCode}
            storeStatus={storeStatus}
          />
          <QRCodeModal isOpen={isQROpen} onClose={() => setIsQROpen(false)} />
          <FloatingWhatsApp storeStatus={storeStatus} />
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </SettingsProvider>
  );
}
