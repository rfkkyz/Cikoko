<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/product_variants_lib.php';

function generateSlug($text) {
    $slug = strtolower(trim((string) $text));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
    $slug = trim($slug, '-');
    if (strlen($slug) > 180) {
        $slug = rtrim(substr($slug, 0, 180), '-');
    }
    return $slug !== '' ? $slug : 'produk-' . time();
}

function ensureUniqueSlug(PDO $pdo, $baseSlug, $excludeId = null) {
    $slug = $baseSlug;
    $counter = 1;
    while (true) {
        if ($excludeId !== null) {
            $stmt = $pdo->prepare('SELECT id FROM products WHERE slug = ? AND id != ? LIMIT 1');
            $stmt->execute([$slug, $excludeId]);
        } else {
            $stmt = $pdo->prepare('SELECT id FROM products WHERE slug = ? LIMIT 1');
            $stmt->execute([$slug]);
        }
        if (!$stmt->fetch()) {
            return $slug;
        }
        $slug = $baseSlug . '-' . $counter;
        $counter++;
    }
}

function categoryExists(PDO $pdo, $categoryId) {
    $stmt = $pdo->prepare('SELECT id FROM categories WHERE id = ? LIMIT 1');
    $stmt->execute([(int) $categoryId]);
    return (bool) $stmt->fetchColumn();
}

function fetchProductById(PDO $pdo, $id) {
    $stmt = $pdo->prepare(
        'SELECT p.*, c.name as category_name, c.slug as category_slug
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE p.id = ?'
    );
    $stmt->execute([(int) $id]);
    $product = $stmt->fetch();
    if (!$product) {
        return null;
    }

    return attachProductVariants($pdo, [$product])[0];
}

function parseBoolQueryParam($value) {
    if ($value === null || $value === '') {
        return false;
    }
    $parsed = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    return $parsed === true;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method !== 'GET') {
    require_once __DIR__ . '/admin_auth.php';
    requireAdmin($pdo);
}

try {
    if ($method === 'GET') {
        $category = $_GET['category'] ?? null;
        $featured = $_GET['featured'] ?? null;
        $bestseller = $_GET['bestseller'] ?? null;
        $search = $_GET['search'] ?? null;
        $id = $_GET['id'] ?? null;
        $slug = $_GET['slug'] ?? null;

        if ($id !== null && $id !== '') {
            $product = fetchProductById($pdo, (int) $id);
            if (!$product) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Produk tidak ditemukan']);
                exit;
            }
            echo json_encode(['success' => true, 'data' => $product]);
            exit;
        }

        if ($slug !== null && $slug !== '') {
            $stmt = $pdo->prepare(
                'SELECT p.*, c.name as category_name, c.slug as category_slug
                 FROM products p
                 LEFT JOIN categories c ON p.category_id = c.id
                 WHERE p.slug = ?'
            );
            $stmt->execute([$slug]);
            $product = $stmt->fetch();
            if (!$product) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Produk tidak ditemukan']);
                exit;
            }
            $product = attachProductVariants($pdo, [$product])[0];
            echo json_encode(['success' => true, 'data' => $product]);
            exit;
        }

        $sql = 'SELECT p.*, c.name as category_name, c.slug as category_slug
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE 1=1';
        $params = [];

        if ($category && $category !== 'all') {
            if ($category === 'waterproof') {
                $sql .= ' AND (LOWER(p.name) LIKE ? OR LOWER(p.material) LIKE ? OR LOWER(p.description) LIKE ?)';
                $params[] = '%waterproof%';
                $params[] = '%waterproof%';
                $params[] = '%waterproof%';
            } elseif (ctype_digit((string) $category)) {
                $sql .= ' AND c.id = ?';
                $params[] = (int) $category;
            } else {
                $sql .= ' AND c.slug = ?';
                $params[] = $category;
            }
        }

        if (parseBoolQueryParam($featured)) {
            $sql .= ' AND p.is_featured = 1';
        }

        if (parseBoolQueryParam($bestseller)) {
            $sql .= ' AND p.is_bestseller = 1';
        }

        if ($search !== null && trim((string) $search) !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], trim((string) $search));
            $sql .= ' AND (p.name LIKE ? OR p.description LIKE ?)';
            $params[] = "%{$escaped}%";
            $params[] = "%{$escaped}%";
        }

        $sql .= ' ORDER BY p.is_bestseller DESC, p.id ASC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $products = attachProductVariants($pdo, $stmt->fetchAll());

        echo json_encode([
            'success' => true,
            'count' => count($products),
            'data' => $products,
        ]);
        exit;
    }

    if ($method === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);
        if (!is_array($data)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Payload JSON tidak valid']);
            exit;
        }

        $name = trim((string) ($data['name'] ?? ''));
        if ($name === '' || mb_strlen($name) > 200) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Nama produk wajib diisi (maksimal 200 karakter).']);
            exit;
        }

        $categoryId = isset($data['category_id']) && $data['category_id'] !== '' ? (int) $data['category_id'] : 2;
        if (!categoryExists($pdo, $categoryId)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Kategori produk tidak ditemukan.']);
            exit;
        }

        $price = isset($data['price']) && $data['price'] !== '' ? (float) $data['price'] : 0;
        if ($price < 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Harga produk tidak boleh negatif.']);
            exit;
        }

        $originalPrice = isset($data['original_price']) && $data['original_price'] !== '' && $data['original_price'] !== null
            ? (float) $data['original_price']
            : null;
        if ($originalPrice !== null && $originalPrice < 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Harga normal tidak boleh negatif.']);
            exit;
        }

        $rating = isset($data['rating']) && $data['rating'] !== '' ? (float) $data['rating'] : 5.0;
        $rating = max(0.0, min(5.0, $rating));
        $soldCount = isset($data['sold_count']) && $data['sold_count'] !== '' ? max(0, (int) $data['sold_count']) : 0;
        $description = trim((string) ($data['description'] ?? ''));
        $dimensions = isset($data['dimensions']) && trim((string) $data['dimensions']) !== '' ? trim((string) $data['dimensions']) : null;
        $material = isset($data['material']) && trim((string) $data['material']) !== '' ? trim((string) $data['material']) : 'Waterproof Premium';
        $features = isset($data['features']) && trim((string) $data['features']) !== '' ? trim((string) $data['features']) : null;
        $image = isset($data['image']) && trim((string) $data['image']) !== '' ? trim((string) $data['image']) : '/products/beanbag_triangle_khaki.jpg';
        if (!isSafeAssetUrl($image, true)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'URL foto utama produk tidak valid.']);
            exit;
        }
        $stock = isset($data['stock']) && $data['stock'] !== '' ? max(0, (int) $data['stock']) : 0;
        $isFeatured = !empty($data['is_featured']) ? 1 : 0;
        $isBestseller = !empty($data['is_bestseller']) ? 1 : 0;
        $variantsManaged = !empty($data['variants_managed']) ? 1 : 0;

        $baseSlug = generateSlug(!empty($data['slug']) ? $data['slug'] : $name);
        $slug = ensureUniqueSlug($pdo, $baseSlug);

        $stmt = $pdo->prepare(
            'INSERT INTO products (category_id, name, slug, price, original_price, rating, sold_count, description, dimensions, material, features, image, stock, is_featured, is_bestseller, variants_managed)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $categoryId,
            $name,
            $slug,
            $price,
            $originalPrice,
            $rating,
            $soldCount,
            $description,
            $dimensions,
            $material,
            $features,
            $image,
            $stock,
            $isFeatured,
            $isBestseller,
            $variantsManaged,
        ]);

        $newId = (int) $pdo->lastInsertId();
        $createdProduct = fetchProductById($pdo, $newId);

        http_response_code(201);
        echo json_encode([
            'success' => true,
            'message' => 'Produk berhasil ditambahkan',
            'id' => $newId,
            'data' => $createdProduct,
        ]);
        exit;
    }

    if ($method === 'PUT') {
        $data = json_decode(file_get_contents('php://input'), true);
        if (!is_array($data)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Payload JSON tidak valid']);
            exit;
        }

        $id = $_GET['id'] ?? ($data['id'] ?? null);
        if (!$id || !ctype_digit((string) $id)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'ID produk wajib disertakan']);
            exit;
        }
        $productId = (int) $id;

        $existing = fetchProductById($pdo, $productId);
        if (!$existing) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Produk tidak ditemukan']);
            exit;
        }

        $hasDbVariants = !empty($existing['variants']) && count($existing['variants']) > 0;
        $fields = [];
        $params = [];

        if (array_key_exists('name', $data)) {
            $name = trim((string) $data['name']);
            if ($name === '' || mb_strlen($name) > 200) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Nama produk tidak boleh kosong (maksimal 200 karakter).']);
                exit;
            }
            $fields[] = 'name = ?';
            $params[] = $name;
        }

        if (array_key_exists('slug', $data) && trim((string) $data['slug']) !== '') {
            $baseSlug = generateSlug($data['slug']);
            $fields[] = 'slug = ?';
            $params[] = ensureUniqueSlug($pdo, $baseSlug, $productId);
        }

        if (array_key_exists('category_id', $data) && $data['category_id'] !== '') {
            $catId = (int) $data['category_id'];
            if (!categoryExists($pdo, $catId)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Kategori produk tidak ditemukan.']);
                exit;
            }
            $fields[] = 'category_id = ?';
            $params[] = $catId;
        }

        if (array_key_exists('sold_count', $data) && $data['sold_count'] !== '') {
            $fields[] = 'sold_count = ?';
            $params[] = max(0, (int) $data['sold_count']);
        }

        if (array_key_exists('stock', $data) && $data['stock'] !== '' && !$hasDbVariants) {
            $fields[] = 'stock = ?';
            $params[] = max(0, (int) $data['stock']);
        }

        if (array_key_exists('price', $data) && $data['price'] !== '') {
            $price = (float) $data['price'];
            if ($price < 0) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Harga produk tidak boleh negatif.']);
                exit;
            }
            $fields[] = 'price = ?';
            $params[] = $price;
        }

        if (array_key_exists('original_price', $data)) {
            if ($data['original_price'] === '' || $data['original_price'] === null) {
                $fields[] = 'original_price = ?';
                $params[] = null;
            } else {
                $orig = (float) $data['original_price'];
                if ($orig < 0) {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => 'Harga normal tidak boleh negatif.']);
                    exit;
                }
                $fields[] = 'original_price = ?';
                $params[] = $orig;
            }
        }

        if (array_key_exists('rating', $data) && $data['rating'] !== '') {
            $fields[] = 'rating = ?';
            $params[] = max(0.0, min(5.0, (float) $data['rating']));
        }

        $textCols = ['description', 'dimensions', 'material', 'features', 'image'];
        foreach ($textCols as $col) {
            if (array_key_exists($col, $data)) {
                $val = $data[$col] === null ? null : trim((string) $data[$col]);
                if (($col === 'dimensions' || $col === 'features') && $val === '') {
                    $val = null;
                }
                if ($col === 'image') {
                    if ($val === '' || $val === null) {
                        $val = '/products/beanbag_triangle_khaki.jpg';
                    } elseif (!isSafeAssetUrl($val, true)) {
                        http_response_code(400);
                        echo json_encode(['success' => false, 'message' => 'URL foto utama produk tidak valid.']);
                        exit;
                    }
                }
                $fields[] = "$col = ?";
                $params[] = $val;
            }
        }

        foreach (['is_featured', 'is_bestseller'] as $boolCol) {
            if (array_key_exists($boolCol, $data)) {
                $fields[] = "$boolCol = ?";
                $params[] = !empty($data[$boolCol]) ? 1 : 0;
            }
        }
        if (array_key_exists('variants_managed', $data) && !$hasDbVariants) {
            $fields[] = 'variants_managed = ?';
            $params[] = !empty($data['variants_managed']) ? 1 : 0;
        }

        if (empty($fields)) {
            $updatedProduct = fetchProductById($pdo, $productId);
            echo json_encode([
                'success' => true,
                'message' => 'Tidak ada perubahan data',
                'data' => $updatedProduct,
            ]);
            exit;
        }

        $params[] = $productId;
        $stmt = $pdo->prepare('UPDATE products SET ' . implode(', ', $fields) . ' WHERE id = ?');
        $stmt->execute($params);

        $updatedProduct = fetchProductById($pdo, $productId);
        echo json_encode([
            'success' => true,
            'message' => 'Produk berhasil diperbarui',
            'data' => $updatedProduct,
        ]);
        exit;
    }

    if ($method === 'DELETE') {
        $data = json_decode(file_get_contents('php://input'), true);
        $id = $_GET['id'] ?? (is_array($data) ? ($data['id'] ?? null) : null);

        if (!$id || !ctype_digit((string) $id)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'ID produk wajib disertakan']);
            exit;
        }
        $productId = (int) $id;

        $imagePaths = getProductVariantImagePathsForProduct($pdo, $productId);
        $stmt = $pdo->prepare('DELETE FROM products WHERE id = ?');
        $stmt->execute([$productId]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Produk tidak ditemukan']);
            exit;
        }

        foreach ($imagePaths as $imagePath) {
            deleteProductVariantStoredFile($imagePath);
        }

        echo json_encode([
            'success' => true,
            'message' => 'Produk berhasil dihapus',
            'id' => $productId,
        ]);
        exit;
    }

    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
} catch (Exception $e) {
    error_log('products.php error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Terjadi kesalahan saat memproses data produk.']);
}
