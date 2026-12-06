import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Database,
  Download,
  ImagePlus,
  Home,
  Inbox,
  Loader2,
  MapPin,
  LogOut,
  Menu,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  Printer,
  Save,
  Search,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { FALLBACK_PRODUCTS } from '../data/fallbackData';
import WebsiteContentManager from './WebsiteContentManager';
import { OrderReceiptModal } from './OrderReceipt';
import {
  fetchOrders,
  fetchInquiries,
  updateInquiryStatus,
  deleteInquiry,
  fetchProducts,
  fetchCategories,
  fetchSettings,
  saveAdminContentSetting,
  uploadSiteMedia,
  createProduct,
  updateProduct,
  deleteProduct,
  saveProductVariant,
  deleteProductVariant,
  updateOrderStatus,
  checkDatabaseStatus,
} from '../services/api';
import { useSettings } from '../context/SettingsContext';
import {
  ORDER_STATUS_OPTIONS,
  getDeliveryMethodMeta,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from '../utils/orderStatus';
import {
  evaluateStoreStatus,
  parseStoreStatusSetting,
} from '../utils/storeStatus';
import { getProductVariants } from '../data/productVariants';

const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const WEEKDAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_FULL = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const DAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const navItems = [
  { id: 'Dashboard', label: 'Dashboard', icon: Home },
  { id: 'Pesanan', label: 'Pesanan', icon: ShoppingCart },
  { id: 'Produk', label: 'Produk', icon: Package },
  { id: 'Konten Website', label: 'Konten Website', icon: ImagePlus },
  { id: 'Kalender', label: 'Kalender', icon: CalendarIcon },
  { id: 'Pelanggan', label: 'Pelanggan', icon: Users },
  { id: 'Analitik', label: 'Analitik', icon: BarChart3 },
  { id: 'Pesan Masuk', label: 'Pesan Masuk', icon: Inbox },
];

const INITIAL_TASKS = [
  {
    id: 'task-1',
    title: 'Konfirmasi pengiriman Bean Bag Triangle',
    category: 'Pengiriman',
    time: 'Hari ini',
    priority: 'Tinggi',
    dotColor: 'bg-rose-500',
    done: false,
  },
  {
    id: 'task-2',
    title: 'Restock butiran styrofoam grade A',
    category: 'Inventaris',
    time: 'Besok',
    priority: 'Sedang',
    dotColor: 'bg-amber-500',
    done: false,
  },
  {
    id: 'task-3',
    title: 'Follow-up pesanan sewa cafe Kemiling',
    category: 'Layanan Sewa',
    time: '2 Des',
    priority: 'Rendah',
    dotColor: 'bg-emerald-500',
    done: false,
  },
  {
    id: 'task-4',
    title: 'Update foto katalog cover waterproof',
    category: 'Katalog',
    time: '4 Des',
    priority: 'Sedang',
    dotColor: 'bg-amber-500',
    done: false,
  },
];

function buildSmoothPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function getOrderProgress(status) {
  return getOrderStatusMeta(status).progress;
}

function getStatusBadge(status) {
  const meta = getOrderStatusMeta(status);
  return { label: meta.label, cls: meta.badgeClass };
}

const EMPTY_PRODUCT_FORM = {
  name: '',
  category_id: '2',
  price: '',
  original_price: '',
  stock: '50',
  material: 'Waterproof Premium',
  dimensions: '',
  image: '/products/beanbag_triangle_khaki.jpg',
  description: '',
  features: '',
  is_featured: false,
  is_bestseller: false,
};

function getProductVariantFormRows(product) {
  const storedVariants = Array.isArray(product.variants) ? product.variants : [];
  if (Number(product.variants_managed) === 1 || storedVariants.length > 0) {
    return storedVariants.map((variant) => ({
      id: variant.id || null,
      label: variant.color_name || variant.label || variant.name || '',
      hex: variant.color_hex || variant.hex || '#D9A441',
      stock: variant.stock !== undefined && variant.stock !== null ? String(variant.stock) : '0',
      images: (variant.images || []).map((image) => ({
        id: typeof image === 'object' ? image.id || null : null,
        url: typeof image === 'string' ? image : image.url || image.image_url || image.image,
      })).filter((image) => image.url),
      files: [],
    }));
  }

  return getProductVariants(product)
    .filter((variant) => variant.hex && variant.label !== 'Standard Ready Stock' && variant.label !== 'Standard Siap Pakai')
    .map((variant) => ({
      id: null,
      label: variant.label,
      hex: variant.hex || '#D9A441',
      stock: variant.stock !== undefined && variant.stock !== null ? String(variant.stock) : '10',
      images: (variant.images || [variant.image]).filter(Boolean).map((url) => ({ id: null, url })),
      files: [],
    }));
}

function getOrderItems(order) {
  if (Array.isArray(order.items)) return order.items;
  if (typeof order.items_json !== 'string') return [];
  try {
    const items = JSON.parse(order.items_json);
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export default function Dashboard({ onBackToStore, adminUsername = 'Admin' }) {
  const { refreshSettings } = useSettings();
  const [orders, setOrders] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [dbStatus, setDbStatus] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [activeSection, setActiveSection] = useState('Dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [chartPeriod, setChartPeriod] = useState('Tahun Ini');
  const [hoveredMonth, setHoveredMonth] = useState(() => new Date().getMonth());
  const [tasks, setTasks] = useState(() => {
    try {
      const saved = localStorage.getItem('cikoko_admin_tasks');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_TASKS;
  });
  const [todayDate] = useState(() => new Date());
  const [storeNow, setStoreNow] = useState(() => new Date());
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => new Date());
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [productVariants, setProductVariants] = useState([]);
  const [productSaving, setProductSaving] = useState(false);
  const [mainImageUploading, setMainImageUploading] = useState(false);
  const [productFeedback, setProductFeedback] = useState(null);
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState(null);
  const [productDeleting, setProductDeleting] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isAdminReceiptOpen, setIsAdminReceiptOpen] = useState(false);
  const [updatingOrderKey, setUpdatingOrderKey] = useState(null);
  const [orderActionFeedback, setOrderActionFeedback] = useState(null);
  const [inquiryActionId, setInquiryActionId] = useState(null);
  const [adminNotifOpen, setAdminNotifOpen] = useState(false);
  const [storeStatusSetting, setStoreStatusSetting] = useState({ mode: 'auto', note: '' });
  const [storeOperationalHours, setStoreOperationalHours] = useState('Senin - Minggu, 10.00 - 19.00 WIB');
  const [storeStatusSaving, setStoreStatusSaving] = useState(false);
  const [storeStatusFeedback, setStoreStatusFeedback] = useState(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const searchInputRef = useRef(null);
  const originalProductVariantIds = useRef([]);

  useEffect(() => {
    try {
      localStorage.setItem('cikoko_admin_tasks', JSON.stringify(tasks));
    } catch {
      // ignore storage errors
    }
  }, [tasks]);

  const handleAuthError = (err) => {
    if (err?.status === 401) {
      setSessionExpired(true);
      return true;
    }
    return false;
  };

  const reloadProducts = async () => {
    const productsData = await fetchProducts();
    if (Array.isArray(productsData)) {
      setProducts(productsData);
    }
  };

  const reloadOrders = async () => {
    try {
      const ordersData = await fetchOrders();
      if (Array.isArray(ordersData)) {
        setOrders(ordersData);
      }
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleInquiryStatusUpdate = async (inquiry, nextStatus) => {
    setInquiryActionId(inquiry.id);
    try {
      const res = await updateInquiryStatus(inquiry.id, nextStatus);
      const updated = res.data || { ...inquiry, status: nextStatus };
      setInquiries((prev) => prev.map((item) => (item.id === inquiry.id ? updated : item)));
    } catch (err) {
      handleAuthError(err);
    } finally {
      setInquiryActionId(null);
    }
  };

  const handleDeleteInquiry = async (inquiry) => {
    setInquiryActionId(inquiry.id);
    try {
      await deleteInquiry(inquiry.id);
      setInquiries((prev) => prev.filter((item) => item.id !== inquiry.id));
    } catch (err) {
      handleAuthError(err);
    } finally {
      setInquiryActionId(null);
    }
  };

  const handleOrderStatusChange = async (order, nextStatus, nextPaymentStatus) => {
    if (!order) return;
    const key = order.id || order.order_code;
    setUpdatingOrderKey(key);
    setOrderActionFeedback(null);
    try {
      const payload = {
        id: order.id,
        order_code: order.order_code,
      };
      if (nextStatus !== undefined) payload.status = nextStatus;
      if (nextPaymentStatus !== undefined) payload.payment_status = nextPaymentStatus;

      const res = await updateOrderStatus(payload);
      const updatedOrder = res.data || {
        ...order,
        ...(nextStatus !== undefined ? { status: nextStatus } : {}),
        ...(nextPaymentStatus !== undefined ? { payment_status: nextPaymentStatus } : {}),
      };

      setOrders((prev) =>
        prev.map((item) =>
          (item.id && updatedOrder.id && Number(item.id) === Number(updatedOrder.id)) ||
          item.order_code === updatedOrder.order_code
            ? updatedOrder
            : item
        )
      );
      setSelectedOrder((prev) =>
        prev &&
        ((prev.id && updatedOrder.id && Number(prev.id) === Number(updatedOrder.id)) ||
          prev.order_code === updatedOrder.order_code)
          ? updatedOrder
          : prev
      );

      const statusLabel = getOrderStatusMeta(updatedOrder.status).label;
      setOrderActionFeedback({
        type: 'success',
        text: `Pesanan ${updatedOrder.order_code} diperbarui (Status: ${statusLabel}).`,
      });
      if (nextStatus === 'cancelled' || nextStatus === 'completed') {
        reloadProducts();
      }
    } catch (error) {
      handleAuthError(error);
      setOrderActionFeedback({
        type: 'error',
        text: error.message || 'Gagal memperbarui status pesanan.',
      });
    } finally {
      setUpdatingOrderKey(null);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetchOrders(),
      fetchInquiries(),
      fetchProducts(),
      fetchCategories(),
      checkDatabaseStatus(),
      fetchSettings(),
    ]).then(([ordersRes, inquiriesRes, productsRes, categoriesRes, statusRes, settingsRes]) => {
      if (!active) return;
      if (ordersRes.status === 'fulfilled') {
        setOrders(Array.isArray(ordersRes.value) ? ordersRes.value : []);
      } else if (ordersRes.reason?.status === 401) {
        setSessionExpired(true);
      }
      if (inquiriesRes.status === 'fulfilled') {
        setInquiries(Array.isArray(inquiriesRes.value) ? inquiriesRes.value : []);
      } else if (inquiriesRes.reason?.status === 401) {
        setSessionExpired(true);
      }
      if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value)) {
        setProducts(productsRes.value);
      } else {
        setProducts(FALLBACK_PRODUCTS);
      }
      if (categoriesRes.status === 'fulfilled' && Array.isArray(categoriesRes.value)) {
        setCategories(categoriesRes.value.filter((cat) => Number(cat.id) !== 1 && cat.slug !== 'all'));
      }
      if (statusRes.status === 'fulfilled') {
        setDbStatus(statusRes.value);
      }
      if (settingsRes.status === 'fulfilled' && settingsRes.value) {
        setStoreStatusSetting(parseStoreStatusSetting(settingsRes.value.store_status));
        if (settingsRes.value.operational_hours) {
          setStoreOperationalHours(settingsRes.value.operational_hours);
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const tickId = window.setInterval(() => setStoreNow(new Date()), 30000);
    return () => window.clearInterval(tickId);
  }, []);

  const evaluatedStoreStatus = useMemo(
    () =>
      evaluateStoreStatus(
        {
          operational_hours: storeOperationalHours,
          store_status: storeStatusSetting,
        },
        storeNow
      ),
    [storeOperationalHours, storeStatusSetting, storeNow]
  );

  const handleSaveStoreStatus = async (nextMode, nextNote = storeStatusSetting.note) => {
    const payload = { mode: nextMode, note: String(nextNote || '').trim() };
    setStoreStatusSaving(true);
    setStoreStatusFeedback(null);
    try {
      await saveAdminContentSetting('store_status', JSON.stringify(payload));
      setStoreStatusSetting(payload);
      refreshSettings();
      setStoreStatusFeedback({
        type: 'success',
        text:
          nextMode === 'open'
            ? 'Status toko diubah ke Buka.'
            : nextMode === 'closed'
              ? 'Status toko diubah ke Tutup (pengunjung diarahkan ke Chat WA Admin).'
              : 'Status toko diatur ke mode Otomatis sesuai jam operasional.',
      });
    } catch (error) {
      handleAuthError(error);
      setStoreStatusFeedback({
        type: 'error',
        text: error.message || 'Gagal menyimpan status toko.',
      });
    } finally {
      setStoreStatusSaving(false);
    }
  };

  useEffect(() => {
    if (sessionExpired) return undefined;
    const intervalId = window.setInterval(() => {
      fetchOrders()
        .then((ordersData) => {
          if (Array.isArray(ordersData)) setOrders(ordersData);
        })
        .catch((err) => {
          if (err?.status === 401) setSessionExpired(true);
        });
    }, 10000);
    return () => window.clearInterval(intervalId);
  }, [sessionExpired]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === 'Escape') {
        setAdminNotifOpen(false);
        setSelectedOrder(null);
        setDeleteConfirmProduct(null);
        setProductModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      [order.order_code, order.customer_name, order.customer_phone, order.status]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [orders, search]);

  const orderLocationAndTimeStats = useMemo(() => {
    const cityCounts = new Map();
    const hourCounts = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
    const dayCounts = Array.from({ length: 7 }, (_, day) => ({ day, name: WEEKDAY_NAMES[day], count: 0 }));
    let includedOrderCount = 0;

    orders.forEach((order) => {
      if (getOrderStatusMeta(order.status).key === 'cancelled') return;
      includedOrderCount += 1;

      const createdAt = order.created_at
        ? new Date(String(order.created_at).replace(' ', 'T'))
        : null;
      if (createdAt && !Number.isNaN(createdAt.getTime())) {
        hourCounts[createdAt.getHours()].count += 1;
        dayCounts[createdAt.getDay()].count += 1;
      }

      if (!getDeliveryMethodMeta(order.delivery_method).isPickup) {
        const city = String(order.city || '').trim() || 'Daerah tidak dicantumkan';
        const cityKey = city.toLocaleLowerCase('id-ID');
        const current = cityCounts.get(cityKey) || { name: city, count: 0 };
        current.count += 1;
        cityCounts.set(cityKey, current);
      }
    });

    return {
      includedOrderCount,
      cities: Array.from(cityCounts.values())
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'id'))
        .slice(0, 5),
      hours: hourCounts
        .filter((entry) => entry.count > 0)
        .sort((a, b) => b.count - a.count || a.hour - b.hour)
        .slice(0, 5),
      days: dayCounts
        .filter((entry) => entry.count > 0)
        .sort((a, b) => b.count - a.count || a.day - b.day),
    };
  }, [orders]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      [product.name, product.category_name, product.category, product.material]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [products, search]);

  const filteredInquiries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return inquiries;
    return inquiries.filter((inq) =>
      [inq.name, inq.phone, inq.email, inq.service_interest, inq.message]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [inquiries, search]);

  const statusFilteredOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return filteredOrders;
    return filteredOrders.filter((order) => {
      const st = String(order.status || 'pending').toLowerCase();
      if (orderStatusFilter === 'pending') return st === 'pending' || st === 'menunggu';
      if (orderStatusFilter === 'processing') return st === 'processing' || st === 'diproses';
      if (orderStatusFilter === 'review') return st === 'review';
      if (orderStatusFilter === 'completed') return st === 'completed' || st === 'selesai';
      if (orderStatusFilter === 'cancelled') return st === 'cancelled' || st === 'batal';
      return true;
    });
  }, [filteredOrders, orderStatusFilter]);

  const selectedDateOrders = useMemo(() => {
    const selectedYear = selectedCalendarDate.getFullYear();
    const selectedMonth = selectedCalendarDate.getMonth();
    const selectedDay = selectedCalendarDate.getDate();

    return orders.filter((order) => {
      if (!order.created_at) return false;
      const createdAt = new Date(String(order.created_at).replace(' ', 'T'));
      return (
        !Number.isNaN(createdAt.getTime()) &&
        createdAt.getFullYear() === selectedYear &&
        createdAt.getMonth() === selectedMonth &&
        createdAt.getDate() === selectedDay
      );
    });
  }, [orders, selectedCalendarDate]);

  const selectedDateStats = useMemo(() => {
    const activeOrdersForDate = selectedDateOrders.filter(
      (order) => getOrderStatusMeta(order.status).key !== 'cancelled'
    );
    const paidAmount = activeOrdersForDate.reduce(
      (sum, order) =>
        getPaymentStatusMeta(order.payment_status).isPaid
          ? sum + Number(order.total_amount || 0)
          : sum,
      0
    );

    return {
      activeCount: activeOrdersForDate.length,
      cancelledCount: selectedDateOrders.length - activeOrdersForDate.length,
      paidAmount,
    };
  }, [selectedDateOrders]);

  const customersList = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => {
      const key = (order.customer_phone || order.customer_name || `order-${order.id}`).toLowerCase();
      const existing = map.get(key) || {
        key,
        name: order.customer_name || 'Pelanggan',
        contact: order.customer_phone || '-',
        ordersCount: 0,
        totalSpent: 0,
        lastStatus: order.status || 'pending',
      };
      existing.ordersCount += 1;
      existing.totalSpent += Number(order.total_amount || 0);
      map.set(key, existing);
    });
    inquiries.forEach((inq) => {
      const key = (inq.phone || inq.email || inq.name || `inq-${inq.id}`).toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: inq.name || 'Calon Pelanggan',
          contact: inq.phone || inq.email || '-',
          ordersCount: 0,
          totalSpent: 0,
          lastStatus: 'inquiry',
        });
      }
    });
    const list = Array.from(map.values());
    const query = search.trim().toLowerCase();
    if (!query) return list;
    return list.filter((c) =>
      [c.name, c.contact].some((v) => String(v).toLowerCase().includes(query))
    );
  }, [orders, inquiries, search]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      const cat = p.category_name || p.category || 'Lainnya';
      const current = map.get(cat) || { name: cat, count: 0, stock: 0 };
      current.count += 1;
      current.stock += Number(p.stock || 0);
      map.set(cat, current);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [products]);

  const handleAddTask = (e) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    setTasks((prev) => [
      {
        id: `task-${Date.now()}`,
        title,
        category: 'Jadwal',
        time: 'Hari ini',
        priority: 'Sedang',
        dotColor: 'bg-amber-500',
        done: false,
      },
      ...prev,
    ]);
    setNewTaskTitle('');
  };

  const openAddProductModal = () => {
    setEditingProduct(null);
    setProductVariants([]);
    originalProductVariantIds.current = [];
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      category_id: categories[0]?.id ? String(categories[0].id) : '2',
    });
    setProductFeedback(null);
    setProductModalOpen(true);
  };

  const openEditProductModal = (item) => {
    setEditingProduct(item);
    const variants = getProductVariantFormRows(item);
    setProductVariants(variants);
    originalProductVariantIds.current = variants.filter((variant) => variant.id).map((variant) => Number(variant.id));
    setProductForm({
      name: item.name || '',
      category_id: item.category_id ? String(item.category_id) : (categories[0]?.id ? String(categories[0].id) : '2'),
      price: item.price !== undefined && item.price !== null ? String(Number(item.price)) : '',
      original_price: item.original_price !== undefined && item.original_price !== null ? String(Number(item.original_price)) : '',
      stock: item.stock !== undefined && item.stock !== null ? String(item.stock) : '50',
      material: item.material || 'Waterproof Premium',
      dimensions: item.dimensions || '',
      image: item.image || '/products/beanbag_triangle_khaki.jpg',
      description: item.description || '',
      features: item.features || '',
      is_featured: Boolean(Number(item.is_featured)),
      is_bestseller: Boolean(Number(item.is_bestseller)),
    });
    setProductFeedback(null);
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();
    if (!productForm.name.trim()) {
      setProductFeedback({ type: 'error', text: 'Nama barang wajib diisi.' });
      return;
    }
    if (productForm.price === '' || Number(productForm.price) < 0) {
      setProductFeedback({ type: 'error', text: 'Harga barang harus berupa angka yang valid.' });
      return;
    }

    const variantsToSave = productVariants.filter((variant) =>
      variant.label.trim() || variant.images.length > 0 || variant.files.length > 0
    );
    const variantNames = new Set();
    for (const variant of variantsToSave) {
      const normalizedName = variant.label.trim().toLocaleLowerCase('id-ID');
      if (!normalizedName) {
        setProductFeedback({ type: 'error', text: 'Nama setiap warna wajib diisi.' });
        return;
      }
      if (!/^#[0-9a-f]{6}$/i.test(variant.hex)) {
        setProductFeedback({ type: 'error', text: `Kode warna untuk "${variant.label}" tidak valid.` });
        return;
      }
      if (variant.images.length + variant.files.length === 0) {
        setProductFeedback({ type: 'error', text: `Tambahkan minimal satu foto untuk warna "${variant.label}".` });
        return;
      }
      if (variant.images.length + variant.files.length > 8) {
        setProductFeedback({ type: 'error', text: `Maksimal 8 foto untuk warna "${variant.label}".` });
        return;
      }
      if (variantNames.has(normalizedName)) {
        setProductFeedback({ type: 'error', text: `Warna "${variant.label}" ditambahkan lebih dari sekali.` });
        return;
      }
      variantNames.add(normalizedName);
    }

    setProductSaving(true);
    setProductFeedback(null);

    const computedVariantStock = variantsToSave.reduce(
      (sum, v) => sum + Math.max(0, parseInt(v.stock, 10) || 0),
      0
    );

    const payload = {
      name: productForm.name.trim(),
      category_id: Number(productForm.category_id) || 2,
      price: Number(productForm.price),
      original_price: productForm.original_price !== '' ? Number(productForm.original_price) : null,
      stock: variantsToSave.length > 0 ? computedVariantStock : (productForm.stock !== '' ? Number(productForm.stock) : 0),
      material: productForm.material.trim() || 'Waterproof Premium',
      dimensions: productForm.dimensions.trim(),
      image: productForm.image.trim() || '/products/beanbag_triangle_khaki.jpg',
      description: productForm.description.trim(),
      features: productForm.features.trim(),
      is_featured: productForm.is_featured ? 1 : 0,
      is_bestseller: productForm.is_bestseller ? 1 : 0,
      variants_managed: variantsToSave.length > 0 ? 1 : 0,
    };

    let productSaved = false;
    try {
      let saveResult;
      if (editingProduct) {
        saveResult = await updateProduct(editingProduct.id, payload);
      } else {
        saveResult = await createProduct(payload);
      }
      productSaved = true;
      const productId = editingProduct?.id || saveResult.id || saveResult.data?.id;
      if (!productId) {
        throw new Error('Produk tersimpan, tetapi ID produk tidak diterima dari server.');
      }
      // Prevent duplicate product creation if a subsequent variant save fails and user retries
      if (!editingProduct) {
        setEditingProduct(saveResult.data || { ...payload, id: productId });
      }

      const retainedVariantIds = new Set(variantsToSave.filter((variant) => variant.id).map((variant) => Number(variant.id)));
      const removedVariantIds = originalProductVariantIds.current.filter((id) => !retainedVariantIds.has(id));
      for (const variantId of removedVariantIds) {
        await deleteProductVariant(variantId);
        originalProductVariantIds.current = originalProductVariantIds.current.filter((id) => id !== variantId);
      }

      for (const [index, variant] of variantsToSave.entries()) {
        const result = await saveProductVariant(productId, variant, index);
        const savedVariant = result.data?.find((item) => item.label === variant.label.trim());
        if (savedVariant) {
          const normalizedImages = (savedVariant.images || []).map((image) => ({
            id: image.id,
            url: image.url || image.image_url,
          }));
          setProductVariants((current) => current.map((item) => item === variant
            ? { ...item, id: savedVariant.id, images: normalizedImages, files: [] }
            : item));
          if (!originalProductVariantIds.current.includes(Number(savedVariant.id))) {
            originalProductVariantIds.current = [...originalProductVariantIds.current, Number(savedVariant.id)];
          }
        }
      }

      setProductFeedback({
        type: 'success',
        text: `Barang "${payload.name}" dan varian warnanya berhasil disimpan.`,
      });
      await reloadProducts();
      setProductModalOpen(false);
      setEditingProduct(null);
    } catch (err) {
      if (productSaved) {
        await reloadProducts();
      }
      setProductFeedback({
        type: 'error',
        text: productSaved
          ? `Data produk sudah tersimpan, tetapi varian belum lengkap: ${err.message || 'gagal disimpan.'}`
          : err.message || 'Gagal menyimpan barang ke database.',
      });
    } finally {
      setProductSaving(false);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!deleteConfirmProduct) return;
    setProductDeleting(true);
    setProductFeedback(null);
    try {
      await deleteProduct(deleteConfirmProduct.id);
      setProductFeedback({
        type: 'success',
        text: `Barang "${deleteConfirmProduct.name}" berhasil dihapus dari database.`,
      });
      setDeleteConfirmProduct(null);
      await reloadProducts();
    } catch (err) {
      setProductFeedback({ type: 'error', text: err.message || 'Gagal menghapus barang dari database.' });
    } finally {
      setProductDeleting(false);
    }
  };

  const activeOrders = orders.filter((order) => String(order.status || '').toLowerCase() !== 'cancelled');
  const paidOrders = activeOrders.filter((order) => String(order.payment_status || '').toLowerCase() === 'paid');
  const totalRevenue = paidOrders.reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
  const potentialRevenue = activeOrders.reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
  const pendingOrders = orders.filter((order) => (order.status || 'pending') === 'pending').length;
  const unreadInquiries = inquiries.filter((inq) => (inq.status || 'unread') === 'unread').length;
  const lowStockProducts = products.filter((p) => Number(p.stock ?? 0) <= 5).length;

  // Dual series data for the main chart (100% real database orders)
  const chartData = useMemo(() => {
    const selectedYear = calendarDate.getFullYear();

    if (chartPeriod === '30 Hari') {
      const nowMs = todayDate.getTime();
      const bucketCount = 6; // 6 buckets × 5 days = 30 days
      const buckets = Array.from({ length: bucketCount }, (_, idx) => {
        const endDaysAgo = (bucketCount - 1 - idx) * 5;
        const labelDate = new Date(nowMs - endDaysAgo * 86400000);
        return {
          month: `${labelDate.getDate()} ${MONTHS_SHORT[labelDate.getMonth()]}`,
          created: 0,
          completed: 0,
        };
      });

      orders.forEach((order) => {
        if (!order.created_at) return;
        const d = new Date(String(order.created_at).replace(' ', 'T'));
        if (Number.isNaN(d.getTime())) return;
        const daysAgo = Math.floor((nowMs - d.getTime()) / 86400000);
        if (daysAgo < 0 || daysAgo >= 30) return;
        const bucketIdx = Math.min(bucketCount - 1, Math.max(0, bucketCount - 1 - Math.floor(daysAgo / 5)));
        if (String(order.status || '').toLowerCase() !== 'cancelled') {
          buckets[bucketIdx].created += 1;
        }
        if (String(order.status || '').toLowerCase() === 'completed') {
          buckets[bucketIdx].completed += 1;
        }
      });
      return buckets;
    }

    const counts = Array(12).fill(0);
    const completedCounts = Array(12).fill(0);
    orders.forEach((order) => {
      if (!order.created_at) return;
      const d = new Date(String(order.created_at).replace(' ', 'T'));
      if (Number.isNaN(d.getTime()) || d.getFullYear() !== selectedYear) return;
      const m = d.getMonth();
      if (String(order.status || '').toLowerCase() !== 'cancelled') {
        counts[m] += 1;
      }
      if (String(order.status || '').toLowerCase() === 'completed') {
        completedCounts[m] += 1;
      }
    });

    return MONTHS_SHORT.map((month, idx) => ({
      month,
      created: counts[idx],
      completed: completedCounts[idx],
    }));
  }, [orders, chartPeriod, calendarDate, todayDate]);

  const chartGeometry = useMemo(() => {
    const leftPad = 42;
    const rightPad = 18;
    const topPad = 24;
    const bottomPad = 28;
    const width = 640;
    const height = 230;
    const plotW = width - leftPad - rightPad;
    const plotH = height - topPad - bottomPad;
    const maxVal = Math.max(...chartData.map((d) => Math.max(d.created, d.completed)), 0);
    const yCeiling = maxVal <= 4 ? 4 : Math.ceil(maxVal / 4) * 4;
    const denom = Math.max(1, chartData.length - 1);

    const createdPoints = chartData.map((item, idx) => ({
      x: leftPad + (idx * plotW) / denom,
      y: topPad + plotH - (item.created / yCeiling) * plotH,
      value: Math.round(item.created),
      month: item.month,
    }));

    const completedPoints = chartData.map((item, idx) => ({
      x: leftPad + (idx * plotW) / denom,
      y: topPad + plotH - (item.completed / yCeiling) * plotH,
      value: Math.round(item.completed),
      month: item.month,
    }));

    return {
      width,
      height,
      topPad,
      bottomY: topPad + plotH,
      yCeiling,
      createdPoints,
      completedPoints,
      createdPath: buildSmoothPath(createdPoints),
      completedPath: buildSmoothPath(completedPoints),
    };
  }, [chartData]);

  const stats = [
    {
      label: 'Total Produk',
      value: String(products.length),
      change: lowStockProducts > 0 ? `${lowStockProducts} stok tipis` : 'Stok aman',
      positive: lowStockProducts === 0,
      icon: Package,
      iconBg: 'bg-amber-100 text-amber-700',
      sparkColor: '#f59e0b',
      sparkPoints: '0,24 12,18 24,21 36,12 48,15 60,5',
    },
    {
      label: 'Pesanan Aktif',
      value: String(activeOrders.length),
      change: `${pendingOrders} menunggu`,
      positive: pendingOrders === 0,
      icon: CheckSquare,
      iconBg: 'bg-orange-100 text-orange-700',
      sparkColor: '#d97706',
      sparkPoints: '0,22 14,19 26,14 38,16 50,9 60,6',
    },
    {
      label: 'Pesan Masuk',
      value: String(inquiries.length),
      change: unreadInquiries > 0 ? `${unreadInquiries} belum dibaca` : 'Semua dibaca',
      positive: unreadInquiries === 0,
      icon: Users,
      iconBg: 'bg-neutral-100 text-neutral-800',
      sparkColor: '#525252',
      sparkPoints: '0,25 12,20 24,22 36,14 48,11 60,7',
    },
    {
      label: 'Pendapatan Lunas',
      value: formatRupiah(totalRevenue),
      change: paidOrders.length > 0 ? `${paidOrders.length} lunas` : `Potensi ${formatRupiah(potentialRevenue)}`,
      positive: totalRevenue > 0,
      icon: ShoppingBag,
      iconBg: 'bg-emerald-100 text-emerald-700',
      sparkColor: '#10b981',
      sparkPoints: '0,24 14,16 26,18 38,10 50,12 60,4',
    },
  ];

  const toggleTask = (id) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const exportOrders = () => {
    const rows = [
      ['Kode Pesanan', 'Nama', 'Telepon', 'Pengambilan', 'Pembayaran', 'Total', 'Status', 'Tanggal'],
      ...filteredOrders.map((order) => [
        order.order_code,
        order.customer_name,
        order.customer_phone,
        getDeliveryMethodMeta(order.delivery_method).label,
        getPaymentStatusMeta(order.payment_status).label,
        order.total_amount,
        order.status,
        order.created_at,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pesanan-cikoko.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  // Calendar grid generation (highlights actual days with orders)
  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const today = todayDate;

    const orderDays = new Set();
    orders.forEach((order) => {
      if (!order.created_at) return;
      const d = new Date(String(order.created_at).replace(' ', 'T'));
      if (!Number.isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month) {
        orderDays.add(d.getDate());
      }
    });

    const cells = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      cells.push({ day: daysInPrevMonth - i, currentMonth: false, isToday: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday =
        d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
      cells.push({ day: d, currentMonth: true, isToday, hasEvent: orderDays.has(d) });
    }
    while (cells.length % 7 !== 0 || cells.length < 35) {
      const nextDay = cells.length - (startOffset + daysInMonth) + 1;
      cells.push({ day: nextDay, currentMonth: false, isToday: false });
    }
    return cells;
  }, [calendarDate, todayDate, orders]);

  const changeMonth = (delta) => {
    setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const selectToday = () => {
    const today = new Date();
    setCalendarDate(today);
    setSelectedCalendarDate(today);
  };

  const isSelectedCalendarDay = (day) =>
    selectedCalendarDate.getFullYear() === calendarDate.getFullYear() &&
    selectedCalendarDate.getMonth() === calendarDate.getMonth() &&
    selectedCalendarDate.getDate() === day;

  const selectedDateLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(selectedCalendarDate);

  const selectedDateSummaryPanel = (
    <article className="rounded-2xl border border-amber-100 bg-white p-4 shadow-[0_8px_30px_rgba(245,158,11,0.06)] sm:p-5">
      <div className="mb-3">
        <h3 className="text-sm font-extrabold text-neutral-900">Ringkasan {selectedDateLabel}</h3>
        <p className="mt-0.5 text-xs text-neutral-500">
          Dari pesanan yang dimuat admin (maksimal 200 terbaru).
        </p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="rounded-xl bg-amber-50 p-3">
          <p className="text-[10px] font-semibold text-neutral-500">Pesanan aktif</p>
          <p className="mt-0.5 text-lg font-extrabold text-neutral-900">{selectedDateStats.activeCount}</p>
        </div>
        <div className="rounded-xl bg-emerald-50 p-3">
          <p className="text-[10px] font-semibold text-neutral-500">Pembayaran lunas</p>
          <p className="mt-0.5 truncate text-sm font-extrabold text-emerald-800">
            {formatRupiah(selectedDateStats.paidAmount)}
          </p>
        </div>
        <div className="rounded-xl bg-rose-50 p-3">
          <p className="text-[10px] font-semibold text-neutral-500">Dibatalkan</p>
          <p className="mt-0.5 text-lg font-extrabold text-rose-700">{selectedDateStats.cancelledCount}</p>
        </div>
      </div>

      {selectedDateOrders.length > 0 ? (
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {selectedDateOrders.map((order) => {
            const status = getStatusBadge(order.status);
            return (
              <button
                key={order.id || order.order_code}
                type="button"
                onClick={() => setSelectedOrder(order)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-100 bg-[#fffdf5] p-3 text-left transition-colors hover:bg-amber-50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-xs font-extrabold text-neutral-900">
                    {order.order_code || 'Pesanan'} · {order.customer_name || 'Pelanggan'}
                  </span>
                  <span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${status.cls}`}>
                    {status.label}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-extrabold text-neutral-800">
                  {formatRupiah(order.total_amount)}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl bg-[#fffdf5] p-4 text-center text-xs text-neutral-500">
          Belum ada pesanan pada tanggal ini.
        </p>
      )}
    </article>
  );

  const safeHoveredIndex = Math.min(hoveredMonth, chartGeometry.createdPoints.length - 1);
  const activePoint = chartGeometry.createdPoints[safeHoveredIndex] || chartGeometry.createdPoints[0];
  const activeCompleted =
    chartGeometry.completedPoints[safeHoveredIndex] || chartGeometry.completedPoints[0];

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <button
        onClick={onBackToStore}
        className="flex items-center gap-3 px-4 pt-5 pb-4 w-full text-left group cursor-pointer"
        aria-label="Kembali ke website"
      >
        <img
          src="/logo.png"
          alt="Cikoko Collection"
          className="w-9 h-9 rounded-xl object-cover ring-2 ring-amber-200"
        />
        <div>
          <p className="font-extrabold text-neutral-950 leading-none tracking-tight">CIKOKO</p>
          <p className="text-[10px] mt-1 font-bold tracking-[0.18em] text-amber-700">COLLECTION</p>
        </div>
      </button>

      <nav className="mt-2 px-3 space-y-1 flex-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-amber-400 to-amber-300 text-neutral-950 shadow-sm border border-amber-400/60'
                  : 'text-neutral-600 hover:bg-amber-50 hover:text-neutral-950'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.4 : 1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-3 pb-3 space-y-3">
        <button
          onClick={() => {
            setActiveSection('Pengaturan');
            setMobileMenuOpen(false);
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeSection === 'Pengaturan'
              ? 'bg-amber-400 text-neutral-950'
              : 'text-neutral-600 hover:bg-amber-50 hover:text-neutral-950'
          }`}
        >
          <Settings className="w-[18px] h-[18px]" />
          <span>Pengaturan</span>
        </button>

        <a
          href="/admin/logout.php"
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-neutral-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
        >
          <LogOut className="w-[18px] h-[18px]" />
          <span>Keluar Admin</span>
        </a>

        {/* Bottom Yellow Accent Card matching reference's Upgrade card */}
        <div className="rounded-2xl bg-gradient-to-br from-amber-400 via-amber-300 to-yellow-200 text-neutral-950 p-4 shadow-sm border border-amber-400/60">
          <div className="flex items-center justify-between mb-2">
            <span className="w-8 h-8 rounded-lg bg-white/80 text-amber-700 flex items-center justify-center shadow-2xs">
              <Database className="w-4 h-4" />
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                dbStatus?.status === 'connected'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-white/80 text-amber-900'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  dbStatus?.status === 'connected' ? 'bg-emerald-500' : 'bg-amber-600'
                }`}
              />
              {dbStatus?.status === 'connected' ? 'MySQL Aktif' : 'Mode Fallback'}
            </span>
          </div>
          <p className="text-sm font-extrabold leading-snug">Etalase Cikoko</p>
          <p className="text-[11px] text-neutral-800 mt-1 leading-relaxed">
            Lihat tampilan katalog & layanan toko secara langsung.
          </p>
          <button
            onClick={onBackToStore}
            className="mt-3 w-full py-2 px-3 rounded-xl bg-white hover:bg-amber-50 text-neutral-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          >
            <span>Buka Toko</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fffdf5] text-neutral-950">
      {/* Desktop Floating/Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden lg:flex w-[248px] flex-col p-3">
        <div className="h-full rounded-2xl bg-white border border-amber-100 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
          {SidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-neutral-950/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu"
          />
          <aside className="absolute inset-y-0 left-0 w-[272px] max-w-[82vw] bg-white shadow-2xl">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 p-2 rounded-lg text-neutral-500 hover:bg-amber-50"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-[248px]">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#fffdf5]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 pt-3 pb-2">
          <div className="max-w-[1500px] mx-auto flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 max-w-md">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2.5 rounded-xl bg-white border border-amber-100 text-neutral-700 shadow-xs"
                aria-label="Buka navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>

              <label className="flex min-w-0 items-center justify-between gap-2 h-11 w-full px-3 sm:px-3.5 rounded-xl bg-white border border-amber-100 shadow-[0_4px_20px_rgba(245,158,11,0.05)] focus-within:border-amber-400 transition-colors">
                <span className="flex items-center gap-2.5 flex-1 min-w-0">
                  <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                  <input
                    ref={searchInputRef}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
                    placeholder="Cari pesanan, produk, pelanggan..."
                  />
                </span>
                <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[11px] font-bold text-neutral-500 bg-[#fffdf5] border border-amber-200/80 rounded-md shrink-0">
                  ⌘ K
                </kbd>
              </label>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="hidden md:flex items-center gap-1.5 h-11 px-3 rounded-xl bg-white border border-amber-100">
                <span
                  className={`w-2 h-2 rounded-full ${
                    evaluatedStoreStatus.isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                <span className="text-[11px] font-bold text-neutral-700">
                  {evaluatedStoreStatus.isOpen ? 'Toko Buka' : 'Toko Tutup'}
                </span>
                <select
                  aria-label="Mode status buka tutup toko"
                  value={storeStatusSetting.mode}
                  disabled={storeStatusSaving}
                  onChange={(e) => handleSaveStoreStatus(e.target.value)}
                  className="ml-1 text-[11px] font-extrabold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 cursor-pointer focus:outline-none"
                >
                  <option value="auto">Otomatis</option>
                  <option value="open">Buka</option>
                  <option value="closed">Tutup</option>
                </select>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAdminNotifOpen((open) => !open)}
                  className="relative w-11 h-11 rounded-xl bg-white border border-amber-100 text-neutral-600 hover:bg-amber-50 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Notifikasi"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {orders.some((o) => String(o.status || 'pending').toLowerCase() === 'pending') && (
                    <span className="absolute right-2.5 top-2.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white" />
                  )}
                </button>
                {adminNotifOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl bg-white border border-amber-100 shadow-xl p-3 z-50 space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <p className="text-xs font-extrabold text-neutral-900">Pesanan Perlu Diproses</p>
                      <button
                        type="button"
                        onClick={() => setAdminNotifOpen(false)}
                        className="text-[11px] font-bold text-neutral-400 hover:text-neutral-700 cursor-pointer"
                      >
                        Tutup
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-1.5">
                      {orders
                        .filter((o) => String(o.status || 'pending').toLowerCase() === 'pending')
                        .slice(0, 6)
                        .map((o) => {
                          const payMeta = getPaymentStatusMeta(o.payment_status);
                          return (
                            <button
                              key={o.id || o.order_code}
                              type="button"
                              onClick={() => {
                                setSelectedOrder(o);
                                setAdminNotifOpen(false);
                              }}
                              className="w-full text-left p-2.5 rounded-xl bg-[#fffdf5] hover:bg-amber-50 border border-amber-100 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-neutral-900">{o.order_code}</span>
                                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${payMeta.badgeClass}`}>
                                  {payMeta.label}
                                </span>
                              </div>
                              <p className="text-[11px] text-neutral-600 mt-0.5">
                                {o.customer_name} • {formatRupiah(o.total_amount)}
                              </p>
                            </button>
                          );
                        })}
                      {orders.filter((o) => String(o.status || 'pending').toLowerCase() === 'pending').length === 0 && (
                        <p className="text-xs text-neutral-500 text-center py-4">
                          Semua pesanan sudah diproses.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 h-11 pl-1.5 pr-3 rounded-xl bg-white border border-amber-100">
                <div className="w-8 h-8 rounded-lg bg-amber-400 text-neutral-950 flex items-center justify-center font-extrabold text-xs">
                  {adminUsername.slice(0, 2).toUpperCase()}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold leading-tight text-neutral-950">{adminUsername}</p>
                  <p className="text-[10px] text-neutral-500">Pemilik Toko</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="px-3 sm:px-6 lg:px-8 pb-8 pt-2 max-w-[1500px] mx-auto space-y-5">
          {sessionExpired && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-rose-800">
              <span>Sesi login admin Anda telah berakhir. Silakan login kembali untuk melanjutkan perubahan data.</span>
              <a
                href="/admin/login.php"
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-extrabold"
              >
                Login Ulang
              </a>
            </div>
          )}
          {activeSection === 'Dashboard' && (
            <>
              {/* Hero Greeting Banner - Yellow/Amber Theme */}
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-200 text-neutral-950 p-6 sm:p-8 border border-amber-400/60 shadow-[0_12px_36px_rgba(245,158,11,0.16)]">
            {/* Decorative soft white & golden light waves */}
            <div className="pointer-events-none absolute -right-12 -top-16 w-72 h-72 rounded-full bg-white/40 blur-3xl" />
            <div className="pointer-events-none absolute right-1/4 -bottom-20 w-64 h-64 rounded-full bg-amber-500/20 blur-2xl" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
              <div className="lg:col-span-6 space-y-2">
                <p className="text-xs sm:text-sm font-bold text-amber-950/80">
                  Selamat datang, Admin 👋
                </p>
                <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-tight text-neutral-950">
                  Kelola Cikoko Collection lebih maksimal.
                </h1>
                <p className="text-xs sm:text-sm text-neutral-800 font-medium max-w-md pt-0.5">
                  Pantau pesanan bean bag, stok butiran styrofoam, dan performa penjualan hari ini.
                </p>
              </div>

              {/* Center-Right Geometric Cube Graphic (Warm Gold & White Glass) */}
              <div className="hidden lg:flex lg:col-span-3 justify-center">
                <svg viewBox="0 0 180 140" className="w-40 h-32 drop-shadow-[0_12px_24px_rgba(180,83,9,0.22)]">
                  <defs>
                    <linearGradient id="cubeTop" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#fef3c7" stopOpacity="0.8" />
                    </linearGradient>
                    <linearGradient id="cubeLeft" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#b45309" stopOpacity="0.55" />
                    </linearGradient>
                    <linearGradient id="cubeRight" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.7" />
                    </linearGradient>
                  </defs>
                  <polygon points="90,14 146,44 90,74 34,44" fill="url(#cubeTop)" stroke="#ffffff" strokeWidth="1.2" />
                  <polygon points="34,44 90,74 90,128 34,98" fill="url(#cubeLeft)" stroke="#fde68a" strokeWidth="1.2" />
                  <polygon points="146,44 90,74 90,128 146,98" fill="url(#cubeRight)" stroke="#ffffff" strokeWidth="1.2" />
                </svg>
              </div>

              <div className="lg:col-span-3 lg:text-right">
                <p className="text-xs sm:text-sm italic font-medium text-neutral-900 leading-relaxed">
                  “Kualitas jahitan terbaik menghadirkan kenyamanan di setiap sudut.”
                </p>
                <div className="mt-2 h-0.5 w-8 bg-neutral-950/60 lg:ml-auto rounded-full" />
              </div>
            </div>
          </section>

          {/* 4 KPI Stat Cards */}
          <section className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <article
                  key={stat.label}
                  className="bg-white border border-amber-100 rounded-2xl p-3 sm:p-5 shadow-[0_8px_30px_rgba(245,158,11,0.06)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(245,158,11,0.12)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 ${stat.iconBg}`}
                      >
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-neutral-500">{stat.label}</p>
                        <p className="mt-0.5 text-lg sm:text-2xl font-extrabold tracking-tight truncate">
                          {stat.value}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-end justify-between">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        stat.positive ? 'text-emerald-600' : 'text-amber-700'
                      }`}
                    >
                      {stat.positive ? (
                        <TrendingUp className="w-3.5 h-3.5" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5" />
                      )}
                      {stat.change}
                    </span>

                    <svg viewBox="0 0 64 28" className="w-16 h-7 overflow-visible" aria-hidden="true">
                      <polyline
                        points={stat.sparkPoints}
                        fill="none"
                        stroke={stat.sparkColor}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </article>
              );
            })}
          </section>

            </>
          )}

          {/* Dedicated Feature Pages */}
          {activeSection === 'Produk' && (
            <section className="bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-lg font-extrabold">Katalog Produk ({filteredProducts.length})</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Tambah, edit, simpan, dan hapus barang langsung ke database cikoko_collection.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={openAddProductModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-neutral-950 text-xs font-extrabold shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Barang
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('Dashboard')}
                    className="text-xs font-bold text-amber-700 hover:text-amber-900 px-2.5 py-2 cursor-pointer"
                  >
                    Kembali ke Ringkasan →
                  </button>
                </div>
              </div>

              {productFeedback && (
                <div
                  className={`mb-4 px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                    productFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  <span>{productFeedback.text}</span>
                  <button
                    type="button"
                    onClick={() => setProductFeedback(null)}
                    className="ml-3 text-current opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProducts.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 p-4 rounded-xl border border-amber-100 bg-[#fffdf5] hover:border-amber-300 transition-colors"
                    >
                      <div className="flex items-start gap-3.5">
                        <img
                          src={item.image || '/products/beanbag_triangle_khaki.jpg'}
                          alt={item.name}
                          className="w-16 h-16 rounded-xl object-cover bg-amber-100 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-neutral-900 line-clamp-2">{item.name}</p>
                          <p className="text-xs text-neutral-500 truncate mt-0.5">
                            {item.category_name || item.category || 'Umum'} • Stok: {item.stock ?? 0}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <p className="text-xs font-extrabold text-amber-700">
                              {formatRupiah(item.price)}
                            </p>
                            {Number(item.original_price || 0) > Number(item.price || 0) ? (
                              <p className="text-[11px] text-neutral-400 line-through">
                                {formatRupiah(item.original_price)}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-amber-100/80">
                        <div className="flex items-center gap-1.5">
                          {Number(item.is_bestseller) === 1 && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Terlaris
                            </span>
                          )}
                          {Number(item.is_featured) === 1 && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                              Unggulan
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 hover:bg-amber-50 text-amber-800 text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmProduct(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-neutral-500">
                  Belum ada produk yang cocok. Klik &ldquo;Tambah Barang&rdquo; untuk menambahkan produk baru.
                </p>
              )}
            </section>
          )}

          {activeSection === 'Konten Website' && (
            <WebsiteContentManager onSettingsUpdated={refreshSettings} />
          )}

          {activeSection === 'Pesanan' && (
            <section className="bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold">Manajemen Pesanan ({statusFilteredOrders.length})</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Pantau pembayaran pelanggan dan ubah status pesanan dari Menunggu ke Diproses atau Selesai.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={reloadOrders}
                    className="h-9 px-3.5 rounded-xl bg-[#fffdf5] border border-amber-200 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-amber-50 cursor-pointer"
                  >
                    Segarkan
                  </button>
                  <button
                    type="button"
                    onClick={exportOrders}
                    className="h-9 px-3.5 rounded-xl bg-[#fffdf5] border border-amber-200 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-amber-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Ekspor CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('Dashboard')}
                    className="text-xs font-bold text-amber-700 hover:text-amber-900 px-2.5 py-2 cursor-pointer"
                  >
                    Kembali ke Ringkasan →
                  </button>
                </div>
              </div>

              {orderActionFeedback && (
                <div
                  className={`rounded-xl border px-4 py-2.5 text-xs font-bold ${
                    orderActionFeedback.type === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  {orderActionFeedback.text}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'pending', label: 'Menunggu' },
                  { id: 'processing', label: 'Diproses' },
                  { id: 'review', label: 'Review' },
                  { id: 'completed', label: 'Selesai' },
                  { id: 'cancelled', label: 'Batal' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOrderStatusFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      orderStatusFilter === tab.id
                        ? 'bg-amber-400 border-amber-400 text-neutral-950'
                        : 'bg-[#fffdf5] border-amber-200 text-neutral-600 hover:bg-amber-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto border border-amber-100 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#fffdf5] border-b border-amber-100 text-[11px] uppercase tracking-wider text-neutral-500">
                      <th className="py-3 px-4 font-bold">Kode Pesanan</th>
                      <th className="py-3 px-4 font-bold">Pelanggan</th>
                      <th className="py-3 px-4 font-bold">Pembayaran</th>
                      <th className="py-3 px-4 font-bold">Total</th>
                      <th className="py-3 px-4 font-bold">Progres</th>
                      <th className="py-3 px-4 font-bold">Ubah Status</th>
                      <th className="py-3 px-4 font-bold text-right">Rincian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-50 text-sm">
                    {statusFilteredOrders.length > 0 ? (
                      statusFilteredOrders.map((order, idx) => {
                        const progress = getOrderProgress(order.status);
                        const statusMeta = getOrderStatusMeta(order.status);
                        const payMeta = getPaymentStatusMeta(order.payment_status);
                        const isUpdating = updatingOrderKey === (order.id || order.order_code);
                        return (
                          <tr key={order.id || idx} className="hover:bg-amber-50/40">
                            <td className="py-3.5 px-4 font-extrabold text-xs text-neutral-900">
                              {order.order_code || `CIK-${idx + 1}`}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="text-xs font-bold text-neutral-900">{order.customer_name || 'Pelanggan'}</p>
                              <p className="text-[11px] text-neutral-500">{order.customer_phone || '-'}</p>
                              <span className={`inline-flex mt-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${getDeliveryMethodMeta(order.delivery_method).badgeClass}`}>
                                {getDeliveryMethodMeta(order.delivery_method).label}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${payMeta.badgeClass}`}>
                                {payMeta.label}
                              </span>
                              <p className="text-[11px] text-neutral-500 mt-1">
                                {order.payment_method || 'WhatsApp / Transfer'}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-xs font-extrabold text-amber-800">
                              {formatRupiah(order.total_amount)}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2">
                                <div className="w-24 h-1.5 rounded-full bg-amber-100 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-amber-500"
                                    style={{ width: `${progress}%` }}
                                  />
                                </div>
                                <span className="text-[11px] font-semibold text-neutral-500">{progress}%</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="inline-flex items-center gap-1.5">
                                <select
                                  aria-label={`Ubah status pesanan ${order.order_code}`}
                                  value={statusMeta.key}
                                  disabled={isUpdating}
                                  onChange={(e) => handleOrderStatusChange(order, e.target.value)}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400 ${statusMeta.badgeClass}`}
                                >
                                  {ORDER_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value} className="bg-white text-neutral-900">
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                                {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(order)}
                                className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-white text-[11px] font-bold text-amber-800 hover:bg-amber-50 cursor-pointer"
                              >
                                Lihat detail
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-sm text-neutral-500">
                          Tidak ada pesanan pada filter ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeSection === 'Kalender' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
              <article className="lg:col-span-5 bg-white border border-amber-100 rounded-2xl p-3 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-extrabold">
                    {MONTHS_FULL[calendarDate.getMonth()]} {calendarDate.getFullYear()}
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={selectToday}
                      className="rounded-lg border border-amber-200 px-2 py-1.5 text-[10px] font-bold text-amber-800 hover:bg-amber-50 cursor-pointer"
                    >
                      Hari ini
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCalendarDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                      }
                      className="p-1.5 rounded-lg border border-amber-200 hover:bg-amber-50 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCalendarDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                      }
                      className="p-1.5 rounded-lg border border-amber-200 hover:bg-amber-50 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center mb-2">
                  {DAYS_SHORT.map((day) => (
                    <span key={day} className="text-[11px] font-bold text-neutral-400 py-1">
                      {day}
                    </span>
                  ))}
                  {calendarDays.map((cell, idx) => (
                    <div key={idx} className="flex flex-col items-center justify-center py-1">
                      <button
                        type="button"
                        disabled={!cell.currentMonth}
                        onClick={() => setSelectedCalendarDate(
                          new Date(calendarDate.getFullYear(), calendarDate.getMonth(), cell.day)
                        )}
                        aria-pressed={cell.currentMonth && isSelectedCalendarDay(cell.day)}
                        aria-label={`${cell.day} ${MONTHS_FULL[calendarDate.getMonth()]} ${calendarDate.getFullYear()}`}
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs font-semibold transition-colors disabled:cursor-default ${
                          cell.currentMonth && isSelectedCalendarDay(cell.day)
                            ? 'bg-neutral-900 text-white font-extrabold ring-2 ring-amber-300'
                            : cell.isToday
                              ? 'bg-amber-400 text-neutral-950 font-extrabold shadow-xs'
                              : cell.currentMonth
                                ? 'text-neutral-800 hover:bg-amber-50 cursor-pointer'
                                : 'text-neutral-300'
                        }`}
                      >
                        {cell.day}
                      </button>
                      {cell.currentMonth && cell.hasEvent && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 -mt-0.5" />
                      )}
                    </div>
                  ))}
                </div>
              </article>

              <article className="lg:col-span-7 bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold">Jadwal &amp; Tugas Operasional</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Catat jadwal pengiriman, produksi, atau restock bahan.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('Dashboard')}
                    className="text-xs font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                  >
                    Kembali ke Ringkasan →
                  </button>
                </div>

                <form onSubmit={handleAddTask} className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Tambah tugas baru (contoh: Kirim bean bag ke Kemiling)..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-neutral-950 text-xs font-extrabold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah
                  </button>
                </form>

                <div className="space-y-2.5">
                  {tasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="w-full text-left flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#fffdf5] border border-amber-100 hover:border-amber-300 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            task.done
                              ? 'bg-amber-400 border-amber-500 text-neutral-950'
                              : 'border-amber-300 bg-white'
                          }`}
                        >
                          {task.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-bold truncate ${
                              task.done ? 'line-through text-neutral-400' : 'text-neutral-900'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            {task.category} • {task.time}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                        {task.priority}
                      </span>
                    </button>
                  ))}
                </div>
              </article>
              <div className="lg:col-span-12">
                {selectedDateSummaryPanel}
              </div>
            </section>
          )}

          {activeSection === 'Pelanggan' && (
            <section className="bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-extrabold">Daftar Pelanggan ({customersList.length})</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Rekap pelanggan dari riwayat pesanan dan pesan masuk.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('Dashboard')}
                  className="text-xs font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                >
                  Kembali ke Ringkasan →
                </button>
              </div>
              {customersList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {customersList.map((cust) => (
                    <div
                      key={cust.key}
                      className="p-4 rounded-xl border border-amber-100 bg-[#fffdf5] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold text-neutral-900 truncate">{cust.name}</p>
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                          {cust.ordersCount} Pesanan
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600">{cust.contact}</p>
                      <p className="text-xs font-bold text-amber-700">
                        Total Belanja: {formatRupiah(cust.totalSpent)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-neutral-500">
                  Belum ada data pelanggan tercatat.
                </p>
              )}
            </section>
          )}

          {activeSection === 'Analitik' && (
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold">Analitik Toko &amp; Inventaris</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Ringkasan performa produk, wilayah pesanan, dan jam ramai.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('Dashboard')}
                  className="text-xs font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                >
                  Kembali ke Ringkasan →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {stats.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <article
                      key={stat.label}
                      className="bg-white border border-amber-100 rounded-2xl p-5 shadow-[0_8px_30px_rgba(245,158,11,0.06)]"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.iconBg}`}>
                          <Icon className="w-5 h-5" />
                        </span>
                        <div>
                          <p className="text-xs text-neutral-500 font-medium">{stat.label}</p>
                          <p className="text-xl font-extrabold">{stat.value}</p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <article className="bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
                  <h3 className="text-base font-extrabold mb-4">Distribusi Kategori Produk</h3>
                  <div className="space-y-3">
                    {categoryBreakdown.map((cat) => {
                      const pct = products.length ? Math.round((cat.count / products.length) * 100) : 0;
                      return (
                        <div key={cat.name} className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span>{cat.name}</span>
                            <span className="text-amber-700">
                              {cat.count} produk ({cat.stock} stok)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-amber-100 overflow-hidden">
                            <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>

                <article className="bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
                  <h3 className="text-base font-extrabold mb-4">Produk Terlaris</h3>
                  <div className="space-y-3">
                    {[...products]
                      .sort((a, b) => Number(b.sold_count || 0) - Number(a.sold_count || 0))
                      .slice(0, 5)
                      .map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#fffdf5] border border-amber-100"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{item.name}</p>
                            <p className="text-[11px] text-neutral-500">
                              Terjual: {item.sold_count ?? 0} • Stok: {item.stock ?? 0}
                            </p>
                          </div>
                          <span className="text-xs font-extrabold text-amber-700 shrink-0">
                            {formatRupiah(item.price)}
                          </span>
                        </div>
                      ))}
                  </div>
                </article>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <article className="bg-white border border-amber-100 rounded-2xl p-5 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-base font-extrabold">Daerah Pesanan Terbanyak</h3>
                      <p className="text-xs text-neutral-500 mt-1">
                        Dari {orderLocationAndTimeStats.includedOrderCount} pesanan non-batal yang dimuat (maks. 200 terbaru); ambil di toko tidak dihitung sebagai daerah.
                      </p>
                    </div>
                    <MapPin className="w-5 h-5 text-amber-700 shrink-0" />
                  </div>

                  {orderLocationAndTimeStats.cities.length > 0 ? (
                    <div className="space-y-3">
                      {orderLocationAndTimeStats.cities.map((city) => {
                        const maxCount = orderLocationAndTimeStats.cities[0].count;
                        return (
                          <div key={city.name}>
                            <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                              <span className="font-semibold text-neutral-800 truncate">{city.name}</span>
                              <span className="font-bold text-neutral-600 shrink-0">
                                {city.count} pesanan
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-amber-50 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-amber-400"
                                style={{ width: `${(city.count / maxCount) * 100}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-xl bg-[#fffdf5] p-4 text-center text-xs text-neutral-500">
                      Belum ada data daerah pesanan.
                    </p>
                  )}
                </article>

                <article className="bg-white border border-amber-100 rounded-2xl p-5 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-base font-extrabold">Jam Pesanan Teramai</h3>
                      <p className="text-xs text-neutral-500 mt-1">
                        Lima jam teramai dari {orderLocationAndTimeStats.includedOrderCount} pesanan non-batal yang dimuat (maks. 200 terbaru), mengikuti waktu lokal admin.
                      </p>
                    </div>
                    <Clock3 className="w-5 h-5 text-amber-700 shrink-0" />
                  </div>

                  {orderLocationAndTimeStats.hours.length > 0 ? (
                    <div className="space-y-3">
                      {orderLocationAndTimeStats.hours.map((entry) => {
                        const maxCount = orderLocationAndTimeStats.hours[0].count;
                        const nextHour = (entry.hour + 1) % 24;
                        return (
                          <div key={entry.hour}>
                            <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                              <span className="font-semibold text-neutral-800">
                                {String(entry.hour).padStart(2, '0')}.00–{String(nextHour).padStart(2, '0')}.00
                              </span>
                              <span className="font-bold text-neutral-600">{entry.count} pesanan</span>
                            </div>
                            <div className="h-2 rounded-full bg-amber-50 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{ width: `${(entry.count / maxCount) * 100}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-xl bg-[#fffdf5] p-4 text-center text-xs text-neutral-500">
                      Belum ada data waktu pesanan.
                    </p>
                  )}
                </article>

                <article className="bg-white border border-amber-100 rounded-2xl p-5 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-base font-extrabold">Hari Pesanan Teramai</h3>
                      <p className="text-xs text-neutral-500 mt-1">
                        Jumlah pesanan non-batal per hari dari maksimal 200 pesanan terbaru, mengikuti tanggal lokal admin.
                      </p>
                    </div>
                    <CalendarIcon className="w-5 h-5 text-amber-700 shrink-0" />
                  </div>

                  {orderLocationAndTimeStats.days.length > 0 ? (
                    <div className="space-y-3">
                      {orderLocationAndTimeStats.days.map((entry) => {
                        const maxCount = orderLocationAndTimeStats.days[0].count;
                        return (
                          <div key={entry.day}>
                            <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                              <span className="font-semibold text-neutral-800">{entry.name}</span>
                              <span className="font-bold text-neutral-600">{entry.count} pesanan</span>
                            </div>
                            <div className="h-2 rounded-full bg-amber-50 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-amber-500"
                                style={{ width: `${(entry.count / maxCount) * 100}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-xl bg-[#fffdf5] p-4 text-center text-xs text-neutral-500">
                      Belum ada data hari pesanan.
                    </p>
                  )}
                </article>
              </div>
            </section>
          )}

          {activeSection === 'Pesan Masuk' && (
            <section className="bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-extrabold">Pesan Masuk ({filteredInquiries.length})</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Pertanyaan dan permintaan custom dari pelanggan ({unreadInquiries} belum dibaca).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('Dashboard')}
                  className="text-xs font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                >
                  Kembali ke Ringkasan →
                </button>
              </div>
              {filteredInquiries.length ? (
                <div className="space-y-3">
                  {filteredInquiries.map((inq, idx) => {
                    const st = String(inq.status || 'unread').toLowerCase();
                    const isBusy = inquiryActionId === inq.id;
                    const waPhone = String(inq.phone || '').replace(/[^\d]/g, '').replace(/^0/, '62');
                    return (
                      <div
                        key={inq.id || idx}
                        className="p-4 rounded-xl border border-amber-100 bg-[#fffdf5] flex flex-col gap-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-neutral-950">{inq.name || 'Pelanggan'}</p>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  st === 'replied'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : st === 'read'
                                      ? 'bg-stone-100 text-stone-600 border-stone-200'
                                      : 'bg-amber-100 text-amber-900 border-amber-300'
                                }`}
                              >
                                {st === 'replied' ? 'Sudah Dibalas' : st === 'read' ? 'Dibaca' : 'Baru'}
                              </span>
                              {inq.service_interest && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-amber-200 text-amber-800">
                                  {inq.service_interest}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-neutral-500 mt-0.5">
                              {inq.phone || '-'}
                              {inq.email ? ` • ${inq.email}` : ''}
                              {inq.created_at ? ` • ${new Date(String(inq.created_at).replace(' ', 'T')).toLocaleString('id-ID')}` : ''}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {waPhone && (
                              <a
                                href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Halo ${inq.name || 'Kak'}, terima kasih telah menghubungi Cikoko Collection terkait "${inq.service_interest || 'produk kami'}".`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  if (inq.id && st !== 'replied') handleInquiryStatusUpdate(inq, 'replied');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                              >
                                Balas WA
                              </a>
                            )}
                            {inq.id && st !== 'replied' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleInquiryStatusUpdate(inq, 'replied')}
                                className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 hover:bg-amber-50 text-neutral-800 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                              >
                                Tandai Dibalas
                              </button>
                            )}
                            {inq.id && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteInquiry(inq)}
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                                title="Hapus pesan"
                                aria-label="Hapus pesan"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-neutral-700 whitespace-pre-wrap leading-relaxed">{inq.message}</p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-neutral-500">
                  Belum ada pesan masuk dari pelanggan saat ini.
                </p>
              )}
            </section>
          )}

          {activeSection === 'Pengaturan' && (
            <section className="bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)] space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold">Pengaturan &amp; Status Sistem</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Informasi koneksi database MySQL dan konfigurasi panel admin Cikoko Collection.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('Dashboard')}
                  className="text-xs font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                >
                  Kembali ke Ringkasan →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-amber-100 bg-[#fffdf5] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-500">Koneksi Database</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        dbStatus?.status === 'connected'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {dbStatus?.status === 'connected' ? 'Terhubung' : 'Offline / Fallback'}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold">
                    Database: {dbStatus?.database || 'cikoko_collection'}
                  </p>
                  <p className="text-xs text-neutral-600">
                    Jumlah Tabel: {dbStatus?.tables_count ?? '-'} • PHP: {dbStatus?.php_version ?? '-'}
                  </p>
                  <p className="text-xs text-neutral-600">
                    Total Produk DB: {dbStatus?.product_count ?? products.length} • Total Pesanan DB:{' '}
                    {dbStatus?.order_count ?? orders.length}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-amber-100 bg-[#fffdf5] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-neutral-500">Status Buka / Tutup Toko</p>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        Jam operasional: {storeOperationalHours}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        evaluatedStoreStatus.isOpen
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {evaluatedStoreStatus.isOpen ? 'Sedang Buka' : 'Sedang Tutup'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'auto', label: 'Otomatis (Jam Operasional)' },
                      { id: 'open', label: 'Paksa Buka' },
                      { id: 'closed', label: 'Paksa Tutup' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={storeStatusSaving}
                        onClick={() => handleSaveStoreStatus(opt.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer disabled:opacity-60 ${
                          storeStatusSetting.mode === opt.id
                            ? 'bg-neutral-950 border-neutral-950 text-amber-300'
                            : 'bg-white border-amber-200 text-neutral-700 hover:bg-amber-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={storeStatusSetting.note}
                      onChange={(e) =>
                        setStoreStatusSetting((prev) => ({ ...prev, note: e.target.value }))
                      }
                      placeholder="Catatan tambahan saat toko tutup (opsional)"
                      className="flex-1 px-3 py-2 rounded-lg border border-amber-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <button
                      type="button"
                      disabled={storeStatusSaving}
                      onClick={() =>
                        handleSaveStoreStatus(storeStatusSetting.mode, storeStatusSetting.note)
                      }
                      className="px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-neutral-950 text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      Simpan
                    </button>
                  </div>

                  {storeStatusFeedback && (
                    <p
                      className={`text-xs font-bold ${
                        storeStatusFeedback.type === 'error' ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {storeStatusFeedback.text}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl border border-amber-100 bg-[#fffdf5] space-y-3">
                  <p className="text-xs font-bold text-neutral-500">Navigasi Cepat</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSection('Produk')}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-neutral-950 text-xs font-extrabold cursor-pointer"
                    >
                      Kelola Produk
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('Pesanan')}
                      className="px-3.5 py-2 rounded-xl bg-white border border-amber-200 hover:bg-amber-50 text-xs font-bold cursor-pointer"
                    >
                      Kelola Pesanan
                    </button>
                    {onBackToStore && (
                      <button
                        type="button"
                        onClick={onBackToStore}
                        className="px-3.5 py-2 rounded-xl bg-white border border-amber-200 hover:bg-amber-50 text-xs font-bold cursor-pointer"
                      >
                        Buka Halaman Toko
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {activeSection === 'Dashboard' && (
            <>
              {/* Middle Row: Activity Chart (Left 8 cols) + Upcoming Tasks (Right 4 cols) */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Project/Store Activity Chart */}
            <article className="xl:col-span-8 bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)] flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold">Aktivitas Penjualan</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Pesanan dibuat vs. selesai sepanjang waktu
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex items-center gap-3 text-xs font-semibold text-neutral-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      Pesanan Masuk
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                      Selesai
                    </span>
                  </div>

                  <button
                    onClick={() =>
                      setChartPeriod((prev) => (prev === 'Tahun Ini' ? '30 Hari' : 'Tahun Ini'))
                    }
                    className="h-8 px-3 rounded-lg bg-[#fffdf5] border border-amber-200 text-xs font-bold text-neutral-700 inline-flex items-center gap-1.5 hover:bg-amber-50 cursor-pointer"
                  >
                    <span>{chartPeriod}</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="relative w-full overflow-hidden">
                <svg
                  viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                  className="w-full h-[235px]"
                  role="img"
                  aria-label="Grafik aktivitas penjualan"
                >
                  <defs>
                    <linearGradient id="amberArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="darkArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#eab308" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#eab308" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal gridlines + Y labels */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                    const y =
                      chartGeometry.bottomY -
                      ratio * (chartGeometry.bottomY - chartGeometry.topPad);
                    const labelVal = Math.round(chartGeometry.yCeiling * ratio);
                    return (
                      <g key={idx}>
                        <line
                          x1="42"
                          y1={y}
                          x2={chartGeometry.width - 18}
                          y2={y}
                          stroke="#fef3c7"
                          strokeWidth="1"
                        />
                        <text
                          x="34"
                          y={y + 4}
                          textAnchor="end"
                          className="fill-neutral-400 text-[10px] font-medium"
                        >
                          {labelVal}
                        </text>
                      </g>
                    );
                  })}

                  {/* Vertical guide line for hovered month */}
                  {activePoint && (
                    <line
                      x1={activePoint.x}
                      y1={chartGeometry.topPad}
                      x2={activePoint.x}
                      y2={chartGeometry.bottomY}
                      stroke="#fbbf24"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* Area fills */}
                  <path
                    d={`${chartGeometry.createdPath} L ${
                      chartGeometry.createdPoints[chartGeometry.createdPoints.length - 1].x
                    } ${chartGeometry.bottomY} L ${chartGeometry.createdPoints[0].x} ${
                      chartGeometry.bottomY
                    } Z`}
                    fill="url(#amberArea)"
                  />
                  <path
                    d={`${chartGeometry.completedPath} L ${
                      chartGeometry.completedPoints[chartGeometry.completedPoints.length - 1].x
                    } ${chartGeometry.bottomY} L ${chartGeometry.completedPoints[0].x} ${
                      chartGeometry.bottomY
                    } Z`}
                    fill="url(#darkArea)"
                  />

                  {/* Smooth lines */}
                  <path
                    d={chartGeometry.completedPath}
                    fill="none"
                    stroke="#eab308"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d={chartGeometry.createdPath}
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  {/* Active dots */}
                  {activePoint && (
                    <circle
                      cx={activePoint.x}
                      cy={activePoint.y}
                      r="5.5"
                      fill="#d97706"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    />
                  )}
                  {activeCompleted && (
                    <circle
                      cx={activeCompleted.x}
                      cy={activeCompleted.y}
                      r="4.5"
                      fill="#eab308"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                  )}

                  {/* X-axis labels & invisible hover columns */}
                  {chartGeometry.createdPoints.map((pt, idx) => (
                    <g key={pt.month}>
                      <text
                        x={pt.x}
                        y={chartGeometry.height - 6}
                        textAnchor="middle"
                        className={`text-[10px] font-semibold ${
                          hoveredMonth === idx ? 'fill-neutral-950' : 'fill-neutral-400'
                        }`}
                      >
                        {pt.month}
                      </text>
                      <rect
                        x={pt.x - 20}
                        y={0}
                        width="40"
                        height={chartGeometry.height}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredMonth(idx)}
                      />
                    </g>
                  ))}
                </svg>

                {/* Floating Tooltip */}
                {activePoint && activeCompleted && (
                  <div
                    className="pointer-events-none absolute top-3 bg-white text-neutral-950 rounded-xl px-3.5 py-2.5 shadow-lg border border-amber-300 text-xs"
                    style={{
                      left: `clamp(12px, ${(activePoint.x / chartGeometry.width) * 100 - 10}%, calc(100% - 155px))`,
                    }}
                  >
                    <p className="font-extrabold text-amber-800 mb-1">
                      {chartPeriod === '30 Hari'
                        ? `Periode ${activePoint.month}`
                        : `${MONTHS_FULL[safeHoveredIndex] || activePoint.month} ${calendarDate.getFullYear()}`}
                    </p>
                    <div className="flex items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-1.5 text-neutral-600">
                        <span className="w-2 h-2 rounded-full bg-amber-600" />
                        Masuk
                      </span>
                      <span className="font-extrabold">{activePoint.value}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 mt-0.5">
                      <span className="inline-flex items-center gap-1.5 text-neutral-600">
                        <span className="w-2 h-2 rounded-full bg-yellow-400" />
                        Selesai
                      </span>
                      <span className="font-extrabold">{activeCompleted.value}</span>
                    </div>
                  </div>
                )}
              </div>
            </article>

            {/* Right: Upcoming Tasks / Tindak Lanjut */}
            <article className="xl:col-span-4 bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base sm:text-lg font-extrabold">Tindak Lanjut</h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('Kalender')}
                  className="text-xs font-bold text-amber-700 hover:text-amber-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  Lihat semua <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3 flex-1">
                {tasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => toggleTask(task.id)}
                    className="w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#fffdf5] border border-transparent hover:border-amber-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          task.done
                            ? 'bg-amber-400 border-amber-400 text-neutral-950'
                            : 'border-neutral-300 bg-white'
                        }`}
                      >
                        {task.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-xs sm:text-sm font-bold truncate ${
                            task.done ? 'line-through text-neutral-400' : 'text-neutral-900'
                          }`}
                        >
                          <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${task.dotColor}`} />
                          {task.title}
                        </p>
                        <p className="text-[11px] text-neutral-500 mt-0.5">
                          {task.category} • {task.time}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-md text-[10px] font-bold ${
                        task.priority === 'Tinggi'
                          ? 'bg-rose-100 text-rose-700'
                          : task.priority === 'Sedang'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {task.priority}
                    </span>
                  </button>
                ))}
              </div>
            </article>
          </section>

          {/* Bottom Row: Recent Orders Table (Left 8 cols) + Calendar Widget (Right 4 cols) */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Recent Orders Table */}
            <article className="xl:col-span-8 bg-white border border-amber-100 rounded-2xl overflow-hidden shadow-[0_8px_30px_rgba(245,158,11,0.06)] flex flex-col">
              <div className="px-5 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base sm:text-lg font-extrabold">Pesanan Terbaru</h2>

                <div className="flex items-center gap-3">
                  <button
                    onClick={exportOrders}
                    className="h-8 px-3 rounded-lg bg-[#fffdf5] border border-amber-200 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-50 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Ekspor
                  </button>
                  <button
                    onClick={() => setActiveSection('Pesanan')}
                    className="text-xs font-bold text-amber-700 hover:text-amber-900 inline-flex items-center gap-1 cursor-pointer"
                  >
                    Lihat semua <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px]">
                  <thead className="bg-[#fffdf5]">
                    <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                      <th className="px-5 py-3">Pesanan</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Progress</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Tanggal</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-50">
                    {filteredOrders.length ? (
                      filteredOrders.slice(0, 5).map((order) => {
                        const statusMeta = getOrderStatusMeta(order.status);
                        const payMeta = getPaymentStatusMeta(order.payment_status);
                        const progress = getOrderProgress(order.status);
                        const isUpdating = updatingOrderKey === (order.id || order.order_code);
                        return (
                          <tr
                            key={order.id || order.order_code}
                            className="text-sm hover:bg-amber-50/40 transition-colors"
                          >
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3">
                                <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-extrabold text-xs shrink-0">
                                  <ShoppingBag className="w-4 h-4" />
                                </span>
                                <div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <p className="font-bold text-neutral-900 leading-tight">
                                      {order.customer_name || 'Pelanggan'}
                                    </p>
                                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${getDeliveryMethodMeta(order.delivery_method).badgeClass}`}>
                                      {getDeliveryMethodMeta(order.delivery_method).label}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${payMeta.badgeClass}`}>
                                      {payMeta.label}
                                    </span>
                                  </div>
                                  <p className="text-xs text-neutral-500 mt-0.5">
                                    {order.order_code} • {order.customer_phone || '-'}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="inline-flex items-center gap-1.5">
                                <select
                                  aria-label={`Status pesanan ${order.order_code}`}
                                  value={statusMeta.key}
                                  disabled={isUpdating}
                                  onChange={(e) => handleOrderStatusChange(order, e.target.value)}
                                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400 ${statusMeta.badgeClass}`}
                                >
                                  {ORDER_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value} className="bg-white text-neutral-900">
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                                {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <span className="text-xs font-bold text-neutral-700 w-8">
                                  {progress}%
                                </span>
                                <div className="w-20 h-1.5 rounded-full bg-amber-100 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-amber-500"
                                    style={{ width: `${progress}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-bold text-neutral-900">
                              {formatRupiah(order.total_amount)}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-neutral-500">
                              {order.created_at
                                ? new Date(order.created_at).toLocaleDateString('id-ID', {
                                    day: '2-digit',
                                    month: 'short',
                                  })
                                : '-'}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(order)}
                                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-amber-50"
                                aria-label="Detail pesanan"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="6" className="px-6 py-10 text-center text-sm text-neutral-500">
                          Belum ada pesanan atau database sedang menggunakan mode fallback.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </article>

            {/* Right: Calendar Widget */}
            <article className="xl:col-span-4 bg-white border border-amber-100 rounded-2xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(245,158,11,0.06)] flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base sm:text-lg font-extrabold">Kalender</h2>
                <button
                  onClick={selectToday}
                  className="text-xs font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
                >
                  Hari ini →
                </button>
              </div>

              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-bold text-neutral-800">
                  {MONTHS_FULL[calendarDate.getMonth()]} {calendarDate.getFullYear()}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => changeMonth(-1)}
                    className="p-1.5 rounded-lg border border-amber-100 text-neutral-600 hover:bg-amber-50 cursor-pointer"
                    aria-label="Bulan sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => changeMonth(1)}
                    className="p-1.5 rounded-lg border border-amber-100 text-neutral-600 hover:bg-amber-50 cursor-pointer"
                    aria-label="Bulan berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-y-1.5 text-center">
                {DAYS_SHORT.map((day) => (
                  <span key={day} className="text-[11px] font-bold text-neutral-400 pb-1">
                    {day}
                  </span>
                ))}

                {calendarDays.map((cell, idx) => (
                  <div key={idx} className="flex flex-col items-center justify-center py-0.5">
                    <button
                      type="button"
                      disabled={!cell.currentMonth}
                      onClick={() => setSelectedCalendarDate(
                        new Date(calendarDate.getFullYear(), calendarDate.getMonth(), cell.day)
                      )}
                      aria-pressed={cell.currentMonth && isSelectedCalendarDay(cell.day)}
                      aria-label={`${cell.day} ${MONTHS_FULL[calendarDate.getMonth()]} ${calendarDate.getFullYear()}`}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors disabled:cursor-default ${
                        cell.currentMonth && isSelectedCalendarDay(cell.day)
                          ? 'bg-neutral-900 text-white font-extrabold ring-2 ring-amber-300'
                          : cell.isToday
                            ? 'bg-amber-400 text-neutral-950 font-extrabold shadow-xs'
                            : cell.currentMonth
                              ? 'text-neutral-800 hover:bg-amber-50 cursor-pointer'
                              : 'text-neutral-300'
                      }`}
                    >
                      {cell.day}
                    </button>
                    {cell.currentMonth && cell.hasEvent && (
                      <span className="w-1 h-1 rounded-full bg-amber-500 -mt-0.5" />
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-4">
                {selectedDateSummaryPanel}
              </div>
            </article>
          </section>
            </>
          )}
        </main>
      </div>

      {/* Modal Tambah / Edit Barang */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-amber-100 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-amber-100">
              <div>
                <h3 className="text-base font-extrabold text-neutral-900">
                  {editingProduct ? 'Edit Barang' : 'Tambah Barang Baru'}
                </h3>
                <p className="text-xs text-neutral-500">
                  Data akan langsung disimpan ke tabel products di database MySQL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                disabled={productSaving}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-amber-50 hover:text-neutral-900 disabled:opacity-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
              {productFeedback && (
                <div className={`px-4 py-2.5 rounded-xl border text-xs font-semibold ${
                  productFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  {productFeedback.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Nama Barang <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Contoh: Bean Bag Triangle Waterproof Size L"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Kategori</label>
                  <select
                    value={productForm.category_id}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, category_id: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    {categories.length > 0 ? (
                      categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="2">Bean Bag Triangle</option>
                        <option value="3">Bean Bag Lounger & Round</option>
                        <option value="4">Isian Butiran Styrofoam</option>
                        <option value="5">Cover & Aksesoris</option>
                        <option value="6">Home Decor</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    {productVariants.length > 0 ? 'Total Stok (Otomatis dari Varian)' : 'Stok'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={productVariants.length > 0}
                    value={
                      productVariants.length > 0
                        ? String(
                            productVariants.reduce(
                              (sum, v) => sum + Math.max(0, parseInt(v.stock, 10) || 0),
                              0
                            )
                          )
                        : productForm.stock
                    }
                    onChange={(e) => setProductForm((prev) => ({ ...prev, stock: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:bg-stone-100 disabled:text-stone-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Harga Jual (Rp) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.price}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, price: e.target.value }))}
                    placeholder="250000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Harga Coret / Asli (Opsional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.original_price}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, original_price: e.target.value }))}
                    placeholder="300000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Bahan / Material</label>
                  <input
                    type="text"
                    value={productForm.material}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, material: e.target.value }))}
                    placeholder="Waterproof Premium"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Dimensi / Ukuran</label>
                  <input
                    type="text"
                    value={productForm.dimensions}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, dimensions: e.target.value }))}
                    placeholder="P 120 cm x L 90 cm x T 90 cm"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label className="block text-xs font-bold text-neutral-700">Foto Utama (Path / URL atau Unggah)</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <img
                      src={productForm.image || '/logo.png'}
                      alt="Pratinjau foto utama"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/logo.png';
                      }}
                      className="w-16 h-16 rounded-xl object-contain border border-amber-200 bg-stone-50 shrink-0"
                    />
                    <div className="flex-1 min-w-[200px] space-y-1.5">
                      <input
                        type="text"
                        value={productForm.image}
                        onChange={(e) => setProductForm((prev) => ({ ...prev, image: e.target.value }))}
                        placeholder="/products/beanbag_triangle_khaki.jpg"
                        className="w-full px-3.5 py-2 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 text-[11px] font-bold text-neutral-700 cursor-pointer">
                        {mainImageUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5 text-amber-700" />}
                        <span>{mainImageUploading ? 'Mengunggah...' : 'Unggah Foto Utama'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={mainImageUploading}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                              setProductFeedback({ type: 'error', text: 'Foto utama harus berformat JPG, PNG, atau WebP.' });
                              return;
                            }
                            if (file.size > 2 * 1024 * 1024) {
                              setProductFeedback({ type: 'error', text: 'Ukuran foto utama maksimal 2 MB.' });
                              return;
                            }
                            setMainImageUploading(true);
                            try {
                              const url = await uploadSiteMedia(file);
                              setProductForm((prev) => ({ ...prev, image: url }));
                            } catch (err) {
                              setProductFeedback({ type: 'error', text: err.message || 'Gagal mengunggah foto utama.' });
                            } finally {
                              setMainImageUploading(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <section className="sm:col-span-2 rounded-2xl border border-amber-200 bg-[#fffdf5] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-neutral-900">Varian Warna, Stok &amp; Foto</h4>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        Atur stok dan foto asli per warna. Total stok produk dihitung otomatis dari jumlah stok semua warna.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProductVariants((current) => [
                        ...current,
                        { id: null, label: '', hex: '#D9A441', stock: '10', images: [], files: [] },
                      ])}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-neutral-950 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Warna
                    </button>
                  </div>

                  {productVariants.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-amber-300 bg-white px-4 py-5 text-center text-xs text-neutral-500">
                      Belum ada varian warna. Produk akan menggunakan foto utama dan stok global.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {productVariants.map((variant, variantIndex) => (
                        <article
                          key={variant.id || `new-variant-${variantIndex}`}
                          className="rounded-xl border border-amber-100 bg-white p-3.5 space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_84px_auto_auto] items-end gap-2.5">
                            <label className="block min-w-0">
                              <span className="block text-[11px] font-bold text-neutral-700 mb-1">Nama warna</span>
                              <input
                                type="text"
                                value={variant.label}
                                maxLength={80}
                                onChange={(event) => setProductVariants((current) => current.map((item, index) =>
                                  index === variantIndex ? { ...item, label: event.target.value } : item
                                ))}
                                placeholder="Contoh: Biru Navy"
                                className="w-full min-w-0 px-3 py-2 rounded-lg border border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                              />
                            </label>
                            <label className="block">
                              <span className="block text-[11px] font-bold text-neutral-700 mb-1">Stok</span>
                              <input
                                type="number"
                                min="0"
                                value={variant.stock ?? '0'}
                                onChange={(event) => setProductVariants((current) => current.map((item, index) =>
                                  index === variantIndex ? { ...item, stock: event.target.value } : item
                                ))}
                                className="w-full px-2.5 py-2 rounded-lg border border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                              />
                            </label>
                            <label className="block">
                              <span className="block text-[11px] font-bold text-neutral-700 mb-1">Swatch</span>
                              <input
                                type="color"
                                value={variant.hex || '#D9A441'}
                                onChange={(event) => setProductVariants((current) => current.map((item, index) =>
                                  index === variantIndex ? { ...item, hex: event.target.value.toUpperCase() } : item
                                ))}
                                aria-label={`Pilih kode warna untuk ${variant.label || 'varian baru'}`}
                                className="h-9 w-12 rounded-lg border border-amber-200 bg-white p-1 cursor-pointer"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => setProductVariants((current) => current.filter((_, index) => index !== variantIndex))}
                              aria-label={`Hapus warna ${variant.label || 'baru'}`}
                              className="h-9 w-9 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {variant.images.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {variant.images.map((image, imageIndex) => (
                                <div
                                  key={image.id || `${image.url}-${imageIndex}`}
                                  className="relative w-16 h-16 rounded-lg overflow-hidden border border-amber-100 bg-stone-50"
                                >
                                  <img
                                    src={image.url}
                                    alt={`Foto ${variant.label} ${imageIndex + 1}`}
                                    className="w-full h-full object-contain"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setProductVariants((current) => current.map((item, index) =>
                                      index === variantIndex
                                        ? { ...item, images: item.images.filter((_, currentImageIndex) => currentImageIndex !== imageIndex) }
                                        : item
                                    ))}
                                    aria-label={`Hapus foto ${imageIndex + 1} warna ${variant.label}`}
                                    className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white/95 text-rose-600 shadow flex items-center justify-center cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          <label className="flex items-center gap-2.5 rounded-lg border border-dashed border-amber-300 px-3 py-2.5 text-xs text-neutral-700 hover:bg-amber-50/60 cursor-pointer">
                            <ImagePlus className="w-4 h-4 text-amber-700 shrink-0" />
                            <span className="min-w-0 flex-1">
                              <span className="block font-bold">Pilih foto JPG, PNG, atau WebP</span>
                              <span className="block text-[10px] text-neutral-500">Beberapa foto sekaligus, maksimal 2 MB per file dan 6 MB per simpan.</span>
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              multiple
                              onChange={(event) => {
                                const files = Array.from(event.target.files || []);
                                const currentVariant = productVariants[variantIndex];
                                const currentFiles = currentVariant?.files || [];
                                const currentImageCount = (currentVariant?.images?.length || 0) + currentFiles.length;
                                const invalidMime = files.find((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type));
                                const totalSize = [...currentFiles, ...files].reduce((sum, file) => sum + file.size, 0);
                                const oversizedFile = files.find((file) => file.size > 2 * 1024 * 1024);
                                if (invalidMime) {
                                  setProductFeedback({
                                    type: 'error',
                                    text: `Format foto harus JPG, PNG, atau WebP: ${invalidMime.name}.`,
                                  });
                                } else if (currentImageCount + files.length > 8) {
                                  setProductFeedback({
                                    type: 'error',
                                    text: 'Maksimal total 8 foto untuk setiap warna.',
                                  });
                                } else if (oversizedFile) {
                                  setProductFeedback({
                                    type: 'error',
                                    text: `Ukuran setiap foto maksimal 2 MB: ${oversizedFile.name}.`,
                                  });
                                } else if (totalSize > 6 * 1024 * 1024) {
                                  setProductFeedback({
                                    type: 'error',
                                    text: 'Total ukuran foto yang baru dipilih untuk satu warna maksimal 6 MB.',
                                  });
                                } else {
                                  setProductFeedback(null);
                                  setProductVariants((current) => current.map((item, index) =>
                                    index === variantIndex ? { ...item, files: [...item.files, ...files] } : item
                                  ));
                                }
                                event.target.value = '';
                              }}
                              className="sr-only"
                            />
                          </label>

                          {variant.files.length > 0 && (
                            <ul className="space-y-1">
                              {variant.files.map((file, fileIndex) => (
                                <li key={`${file.name}-${fileIndex}`} className="flex items-center justify-between gap-2 text-[11px] text-neutral-600">
                                  <span className="truncate">{file.name}</span>
                                  <button
                                    type="button"
                                    onClick={() => setProductVariants((current) => current.map((item, index) =>
                                      index === variantIndex
                                        ? { ...item, files: item.files.filter((_, currentFileIndex) => currentFileIndex !== fileIndex) }
                                        : item
                                    ))}
                                    aria-label={`Hapus file ${file.name}`}
                                    className="shrink-0 text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                                  >
                                    Hapus
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Deskripsi</label>
                  <textarea
                    rows={3}
                    value={productForm.description}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Deskripsi singkat tentang keunggulan dan kenyamanan barang..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Fitur Utama (pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    value={productForm.features}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, features: e.target.value }))}
                    placeholder="Sudah termasuk isian styrofoam, Double zipper safety lock"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-[#fffdf5] text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-neutral-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.is_featured}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, is_featured: e.target.checked }))}
                      className="w-4 h-4 rounded border-amber-300 text-amber-500 focus:ring-amber-400"
                    />
                    Tampilkan sebagai Produk Unggulan
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-neutral-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.is_bestseller}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, is_bestseller: e.target.checked }))}
                      className="w-4 h-4 rounded border-amber-300 text-amber-500 focus:ring-amber-400"
                    />
                    Tandai sebagai Terlaris
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-amber-100">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  disabled={productSaving}
                  className="px-4 py-2.5 rounded-xl border border-amber-200 text-xs font-bold text-neutral-700 hover:bg-amber-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={productSaving}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 disabled:opacity-60 text-neutral-950 text-xs font-extrabold shadow-xs transition-colors cursor-pointer"
                >
                  {productSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {productSaving ? 'Menyimpan...' : 'Simpan Barang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-950/50 backdrop-blur-xs p-3 sm:p-5"
          onClick={() => setSelectedOrder(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-title"
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-amber-100 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="sticky top-0 z-10 flex items-start justify-between gap-3 px-5 py-4 bg-white border-b border-amber-100">
              <div>
                <h3 id="order-detail-title" className="text-base font-extrabold text-neutral-900">Detail Pesanan</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {selectedOrder.order_code || 'Kode pesanan'} · {selectedOrder.customer_name || 'Pelanggan'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdminReceiptOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-extrabold text-neutral-950 hover:bg-amber-500 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Struk</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Tutup detail pesanan"
                  className="p-1.5 rounded-lg text-neutral-500 hover:bg-amber-50 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            <div className="p-5 space-y-5">
              {/* Pembayaran & Kontrol Status Admin */}
              <div className="rounded-xl bg-[#fffdf5] border border-amber-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-neutral-900">Status Pesanan & Pembayaran</p>
                    <p className="text-[11px] text-neutral-500">
                      Metode: {selectedOrder.payment_method || 'WhatsApp / Transfer'}
                      {selectedOrder.paid_at ? ` • Dibayar: ${new Date(selectedOrder.paid_at).toLocaleString('id-ID')}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${getDeliveryMethodMeta(selectedOrder.delivery_method).badgeClass}`}>
                      {getDeliveryMethodMeta(selectedOrder.delivery_method).label}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${getPaymentStatusMeta(selectedOrder.payment_status).badgeClass}`}>
                      {getPaymentStatusMeta(selectedOrder.payment_status).label}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${getStatusBadge(selectedOrder.status).cls}`}>
                      {getStatusBadge(selectedOrder.status).label}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {ORDER_STATUS_OPTIONS.map((opt) => {
                    const currentKey = getOrderStatusMeta(selectedOrder.status).key;
                    const isActive = currentKey === opt.value;
                    const isUpdating = updatingOrderKey === (selectedOrder.id || selectedOrder.order_code);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isUpdating || isActive}
                        onClick={() => handleOrderStatusChange(selectedOrder, opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:cursor-default ${
                          isActive
                            ? 'bg-neutral-950 border-neutral-950 text-amber-300'
                            : 'bg-white border-amber-200 text-neutral-700 hover:bg-amber-100/70 disabled:opacity-60'
                        }`}
                      >
                        {opt.value === 'processing' ? 'Proses Pesanan (Diproses)' : opt.label}
                      </button>
                    );
                  })}

                  <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                    {!getPaymentStatusMeta(selectedOrder.payment_status).isPaid && (
                      <button
                        type="button"
                        disabled={updatingOrderKey === (selectedOrder.id || selectedOrder.order_code)}
                        onClick={() => handleOrderStatusChange(selectedOrder, undefined, 'paid')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer disabled:opacity-50"
                      >
                        Setujui Lunas
                      </button>
                    )}
                    {getPaymentStatusMeta(selectedOrder.payment_status).key !== 'unpaid' && (
                      <button
                        type="button"
                        disabled={updatingOrderKey === (selectedOrder.id || selectedOrder.order_code)}
                        onClick={() => handleOrderStatusChange(selectedOrder, undefined, 'unpaid')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                      >
                        Tandai Belum Bayar
                      </button>
                    )}
                  </div>
                </div>

                {selectedOrder.payment_proof && (
                  <div className="rounded-xl border border-amber-200 bg-white p-3 space-y-2 text-xs">
                    <p className="font-bold text-neutral-800">Bukti Pembayaran Pelanggan:</p>
                    <a
                      href={selectedOrder.payment_proof}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block"
                    >
                      <img
                        src={selectedOrder.payment_proof}
                        alt={`Bukti pembayaran ${selectedOrder.order_code}`}
                        className="max-h-48 rounded-lg border border-amber-100 object-contain bg-stone-50"
                      />
                    </a>
                  </div>
                )}

                {orderActionFeedback && (
                  <p
                    className={`text-xs font-bold ${
                      orderActionFeedback.type === 'error' ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {orderActionFeedback.text}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#fffdf5] border border-amber-100 p-3">
                  <p className="font-bold text-neutral-800">Penerima</p>
                  <p className="text-neutral-700 mt-1">{selectedOrder.customer_name || '-'}</p>
                  <p className="text-neutral-500">{selectedOrder.customer_phone || '-'}</p>
                </div>
                <div className="rounded-xl bg-[#fffdf5] border border-amber-100 p-3">
                  <p className="font-bold text-neutral-800">
                    {getDeliveryMethodMeta(selectedOrder.delivery_method).isPickup ? 'Pengambilan di Toko' : 'Pengiriman'}
                  </p>
                  <p className="text-neutral-700 mt-1">{selectedOrder.city || '-'}</p>
                  <p className="text-neutral-500 whitespace-pre-wrap">{selectedOrder.customer_address || '-'}</p>
                </div>
              </div>

              {selectedOrder.notes && (
                <div className="rounded-xl border border-amber-100 p-3 text-xs">
                  <p className="font-bold text-neutral-800">Catatan</p>
                  <p className="text-neutral-600 mt-1 whitespace-pre-wrap">{selectedOrder.notes}</p>
                </div>
              )}

              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-neutral-700 mb-2">Produk dipesan</h4>
                <div className="space-y-2">
                  {getOrderItems(selectedOrder).length > 0 ? getOrderItems(selectedOrder).map((item, index) => (
                    <div key={`${item.id || item.name}-${index}`} className="flex items-center gap-3 rounded-xl border border-amber-100 p-3">
                      <img
                        src={item.image || '/logo.png'}
                        alt=""
                        className="w-14 h-14 rounded-lg object-contain bg-stone-50 shrink-0"
                        onError={(event) => { event.currentTarget.src = '/logo.png'; }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-neutral-900">{item.name || 'Produk'}</p>
                        <p className="text-[11px] text-amber-800 mt-0.5">
                          Warna: {item.selectedVariant || 'Standard Ready Stock'}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {item.quantity || 1} × {formatRupiah(item.price)}
                        </p>
                      </div>
                      <p className="text-xs font-extrabold text-neutral-900 shrink-0">
                        {formatRupiah(Number(item.price || 0) * Number(item.quantity || 1))}
                      </p>
                    </div>
                  )) : (
                    <p className="rounded-xl bg-stone-50 p-4 text-center text-xs text-neutral-500">
                      Rincian produk tidak tersedia untuk pesanan ini.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-amber-100 pt-4">
                <span className="text-sm font-bold text-neutral-700">Total pesanan</span>
                <span className="text-lg font-black text-amber-800">{formatRupiah(selectedOrder.total_amount)}</span>
              </div>
            </div>
          </section>
        </div>
      )}

      <OrderReceiptModal
        isOpen={isAdminReceiptOpen}
        onClose={() => setIsAdminReceiptOpen(false)}
        order={selectedOrder}
      />

      {/* Modal Konfirmasi Hapus Barang */}
      {deleteConfirmProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-amber-100 p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-neutral-900">Hapus Barang?</h3>
            <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
              Barang <span className="font-bold text-neutral-900">{deleteConfirmProduct.name}</span> akan
              dihapus permanen dari database <span className="font-semibold">cikoko_collection</span>.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setDeleteConfirmProduct(null)}
                disabled={productDeleting}
                className="px-4 py-2 rounded-xl border border-amber-200 text-xs font-bold text-neutral-700 hover:bg-amber-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProduct}
                disabled={productDeleting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
              >
                {productDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {productDeleting ? 'Menghapus...' : 'Hapus Barang'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
