<?php

function ensureProductVariantStockColumn(PDO $pdo) {
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    $columns = $pdo->query("SHOW COLUMNS FROM product_color_variants")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('stock', $columns, true)) {
        $pdo->exec("ALTER TABLE product_color_variants ADD COLUMN stock INT NOT NULL DEFAULT 0 AFTER color_hex");
    }
}

function syncProductTotalStockFromVariants(PDO $pdo, $productId) {
    $countStmt = $pdo->prepare('SELECT COUNT(*), COALESCE(SUM(stock), 0) FROM product_color_variants WHERE product_id = ?');
    $countStmt->execute([(int) $productId]);
    [$variantCount, $totalStock] = $countStmt->fetch(PDO::FETCH_NUM);
    if ((int) $variantCount > 0) {
        $updateStmt = $pdo->prepare('UPDATE products SET stock = ?, variants_managed = 1 WHERE id = ?');
        $updateStmt->execute([(int) $totalStock, (int) $productId]);
    } else {
        $updateStmt = $pdo->prepare('UPDATE products SET variants_managed = 0 WHERE id = ?');
        $updateStmt->execute([(int) $productId]);
    }
}

function getProductVariantsByProductIds(PDO $pdo, array $productIds) {
    ensureProductVariantStockColumn($pdo);

    $productIds = array_values(array_unique(array_filter(array_map('intval', $productIds))));
    if (!$productIds) {
        return [];
    }

    $placeholders = implode(',', array_fill(0, count($productIds), '?'));
    $stmt = $pdo->prepare(
        "SELECT v.id AS variant_id, v.product_id, v.color_name, v.color_hex, v.stock, v.sort_order AS variant_sort_order,
                i.id AS image_id, i.image_path, i.sort_order AS image_sort_order
         FROM product_color_variants v
         LEFT JOIN product_variant_images i ON i.variant_id = v.id
         WHERE v.product_id IN ($placeholders)
         ORDER BY v.product_id, v.sort_order, v.id, i.sort_order, i.id"
    );
    $stmt->execute($productIds);

    $variantsByProduct = [];
    $indexes = [];

    foreach ($stmt->fetchAll() as $row) {
        $productId = (int) $row['product_id'];
        $variantId = (int) $row['variant_id'];
        $key = $productId . ':' . $variantId;

        if (!isset($indexes[$key])) {
            $indexes[$key] = count($variantsByProduct[$productId] ?? []);
            $variantsByProduct[$productId][] = [
                'id' => $variantId,
                'label' => $row['color_name'],
                'color_name' => $row['color_name'],
                'hex' => $row['color_hex'],
                'stock' => (int) ($row['stock'] ?? 0),
                'sort_order' => (int) $row['variant_sort_order'],
                'image' => null,
                'images' => [],
            ];
        }

        if ($row['image_id'] === null) {
            continue;
        }

        $imageId = (int) $row['image_id'];
        $imageUrl = strpos($row['image_path'], '/products/') === 0
            ? $row['image_path']
            : '/api/product_variants.php?image_id=' . $imageId;
        $variantIndex = $indexes[$key];
        $image = [
            'id' => $imageId,
            'url' => $imageUrl,
            'image_url' => $imageUrl,
        ];

        $variantsByProduct[$productId][$variantIndex]['images'][] = $image;
        if ($variantsByProduct[$productId][$variantIndex]['image'] === null) {
            $variantsByProduct[$productId][$variantIndex]['image'] = $imageUrl;
        }
    }

    return $variantsByProduct;
}

function attachProductVariants(PDO $pdo, array $products) {
    $productIds = array_column($products, 'id');
    $variantsByProduct = getProductVariantsByProductIds($pdo, $productIds);

    foreach ($products as &$product) {
        $product['variants'] = $variantsByProduct[(int) $product['id']] ?? [];
    }
    unset($product);

    return $products;
}

function getProductVariantUploadDirectory() {
    return __DIR__ . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'product-variants';
}

function getProductVariantStoredFilePath($relativePath) {
    if (!is_string($relativePath)
        || !preg_match('#^uploads/product-variants/[a-f0-9]{32}\.(jpg|png|webp)$#i', $relativePath)
    ) {
        return null;
    }

    return __DIR__ . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativePath);
}

function deleteProductVariantStoredFile($relativePath) {
    $path = getProductVariantStoredFilePath($relativePath);
    if ($path !== null && is_file($path)) {
        if (!@unlink($path)) {
            error_log('Gagal menghapus file foto varian: ' . $path);
            return false;
        }
    }
    return true;
}

function getProductVariantImagePathsForProduct(PDO $pdo, $productId) {
    $stmt = $pdo->prepare(
        'SELECT i.image_path
         FROM product_variant_images i
         INNER JOIN product_color_variants v ON v.id = i.variant_id
         WHERE v.product_id = ?'
    );
    $stmt->execute([(int) $productId]);
    return $stmt->fetchAll(PDO::FETCH_COLUMN);
}
