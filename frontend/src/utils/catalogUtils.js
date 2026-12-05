import { FALLBACK_CATEGORIES } from '../data/fallbackData.js';

export const WATERPROOF_CATEGORY = {
  id: 'waterproof',
  name: 'Waterproof',
  slug: 'waterproof',
  description: 'Koleksi bean bag & cover berbahan anti air yang tahan tumpahan cairan dan mudah dibersihkan.',
};

/**
 * Determine whether a product uses waterproof material while excluding "non waterproof" items.
 */
export function isWaterproofProduct(product) {
  const combined = [
    product.name,
    product.description,
    product.material,
    product.features,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/non[-\s]+waterproof/g, '');

  return (
    combined.includes('waterproof') ||
    combined.includes('anti air') ||
    combined.includes('anti-air')
  );
}

/**
 * Build displayable category pills combining backend categories and the Waterproof collection.
 */
export function buildCategoryTabs(categories = []) {
  const base = categories.length > 0 ? categories : FALLBACK_CATEGORIES;
  const hasWaterproof = base.some((c) => c.slug === WATERPROOF_CATEGORY.slug);
  if (hasWaterproof) return base;

  const allTab = base.find((c) => c.slug === 'all');
  const otherTabs = base.filter((c) => c.slug !== 'all');
  return [
    ...(allTab ? [allTab] : []),
    ...otherTabs,
    WATERPROOF_CATEGORY,
  ];
}

/**
 * Resolve metadata for the currently selected category slug.
 */
export function getCategoryMeta(categories = [], slug = 'all') {
  const tabs = buildCategoryTabs(categories);
  return (
    tabs.find((cat) => cat.slug === slug || String(cat.id) === String(slug)) || {
      id: 1,
      name: 'Semua Produk',
      slug: 'all',
      description: 'Seluruh koleksi bean bag, isian styrofoam, cover, dan home decor Cikoko Collection.',
    }
  );
}

/**
 * Filter and sort products uniformly across both Store catalog and Category view.
 */
export function filterAndSortProducts(
  products = [],
  {
    selectedCategory = 'all',
    searchQuery = '',
    sortBy = 'popular',
    showWishlistOnly = false,
    wishlistIds = [],
  } = {}
) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return products
    .filter((product) => {
      const matchesCat =
        selectedCategory === 'all'
          ? true
          : selectedCategory === WATERPROOF_CATEGORY.slug
            ? isWaterproofProduct(product)
            : product.category_slug === selectedCategory ||
              product.category_id === Number(selectedCategory);

      const matchesSearch =
        normalizedQuery === '' ||
        product.name?.toLowerCase().includes(normalizedQuery) ||
        product.description?.toLowerCase().includes(normalizedQuery) ||
        product.material?.toLowerCase().includes(normalizedQuery);

      const matchesWishlist = !showWishlistOnly || wishlistIds.includes(product.id);
      return matchesCat && matchesSearch && matchesWishlist;
    })
    .sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'rating') return (b.rating || 5) - (a.rating || 5);
      return (b.sold_count || 0) - (a.sold_count || 0);
    });
}
