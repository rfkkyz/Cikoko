<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/product_variants_lib.php';

function respondProductVariantError($status, $message) {
    http_response_code($status);
    echo json_encode(['success' => false, 'message' => $message]);
    exit;
}

function getUploadedVariantImages() {
    if (!isset($_FILES['images'])) {
        return [];
    }

    $files = $_FILES['images'];
    $names = is_array($files['name']) ? $files['name'] : [$files['name']];
    $tmpNames = is_array($files['tmp_name']) ? $files['tmp_name'] : [$files['tmp_name']];
    $errors = is_array($files['error']) ? $files['error'] : [$files['error']];
    $sizes = is_array($files['size']) ? $files['size'] : [$files['size']];

    $uploads = [];
    $fileInfo = new finfo(FILEINFO_MIME_TYPE);
    $mimeExtensions = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    foreach ($names as $index => $name) {
        $error = (int) ($errors[$index] ?? UPLOAD_ERR_NO_FILE);
        if ($error === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        if ($error !== UPLOAD_ERR_OK) {
            respondProductVariantError(400, 'Salah satu foto gagal diunggah. Pastikan ukuran file maksimal 2 MB.');
        }

        $size = (int) ($sizes[$index] ?? 0);
        if ($size > 2 * 1024 * 1024) {
            respondProductVariantError(400, 'Ukuran setiap foto maksimal 2 MB.');
        }

        $tmpName = $tmpNames[$index] ?? '';
        if (!is_string($tmpName) || !is_uploaded_file($tmpName)) {
            respondProductVariantError(400, 'File foto tidak valid.');
        }

        $mimeType = $fileInfo->file($tmpName);
        if (!isset($mimeExtensions[$mimeType]) || !@getimagesize($tmpName)) {
            respondProductVariantError(400, 'Foto harus berformat JPG, PNG, atau WebP.');
        }

        $uploads[] = [
            'temporary_path' => $tmpName,
            'extension' => $mimeExtensions[$mimeType],
        ];
    }

    if (count($uploads) > 8) {
        respondProductVariantError(400, 'Maksimal 8 foto per warna.');
    }

    return $uploads;
}

function moveVariantUploads(array $uploads) {
    if (!$uploads) {
        return [];
    }

    $directory = getProductVariantUploadDirectory();
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
        throw new RuntimeException('Folder penyimpanan foto varian tidak dapat dibuat.');
    }

    $stored = [];
    foreach ($uploads as $upload) {
        $fileName = bin2hex(random_bytes(16)) . '.' . $upload['extension'];
        $destination = $directory . DIRECTORY_SEPARATOR . $fileName;
        if (!move_uploaded_file($upload['temporary_path'], $destination)) {
            foreach ($stored as $savedItem) {
                $abs = $savedItem['absolute_path'] ?? '';
                if ($abs !== '' && is_file($abs)) {
                    @unlink($abs);
                }
            }
            throw new RuntimeException('Gagal menyimpan salah satu foto varian.');
        }
        $stored[] = [
            'absolute_path' => $destination,
            'relative_path' => 'uploads/product-variants/' . $fileName,
        ];
    }

    return $stored;
}

function streamProductVariantImage(PDO $pdo, $imageId) {
    $stmt = $pdo->prepare('SELECT image_path FROM product_variant_images WHERE id = ?');
    $stmt->execute([$imageId]);
    $imagePath = $stmt->fetchColumn();

    if (!$imagePath) {
        respondProductVariantError(404, 'Foto varian tidak ditemukan.');
    }

    if (strpos($imagePath, '/products/') === 0) {
        header('Location: ' . $imagePath, true, 302);
        exit;
    }

    $storedPath = getProductVariantStoredFilePath($imagePath);
    $realPath = $storedPath ? realpath($storedPath) : false;
    $realDirectory = realpath(getProductVariantUploadDirectory());
    if (!$realPath || !$realDirectory || strpos($realPath, $realDirectory . DIRECTORY_SEPARATOR) !== 0 || !is_file($realPath)) {
        respondProductVariantError(404, 'File foto varian tidak ditemukan.');
    }

    $fileInfo = new finfo(FILEINFO_MIME_TYPE);
    $mimeType = $fileInfo->file($realPath);
    if (!in_array($mimeType, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        respondProductVariantError(415, 'Format file foto tidak didukung.');
    }

    header('Content-Type: ' . $mimeType);
    header('Content-Length: ' . filesize($realPath));
    header('Cache-Control: public, max-age=86400');
    header('X-Content-Type-Options: nosniff');
    readfile($realPath);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' && isset($_GET['image_id'])) {
    $imageId = filter_var($_GET['image_id'], FILTER_VALIDATE_INT);
    if (!$imageId || $imageId < 1) {
        respondProductVariantError(400, 'ID foto varian tidak valid.');
    }
    try {
        streamProductVariantImage($pdo, $imageId);
    } catch (Throwable $e) {
        error_log('streamProductVariantImage error: ' . $e->getMessage());
        respondProductVariantError(500, 'Gagal memuat foto varian.');
    }
}

if ($method !== 'GET') {
    require_once __DIR__ . '/admin_auth.php';
    requireAdmin($pdo);
}

try {
    ensureProductVariantStockColumn($pdo);

    if ($method === 'GET') {
        $productId = filter_var($_GET['product_id'] ?? null, FILTER_VALIDATE_INT);
        if (!$productId || $productId < 1) {
            respondProductVariantError(400, 'ID produk wajib disertakan.');
        }

        $variants = getProductVariantsByProductIds($pdo, [$productId]);
        echo json_encode([
            'success' => true,
            'data' => $variants[$productId] ?? [],
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'POST') {
        $productId = filter_var($_POST['product_id'] ?? null, FILTER_VALIDATE_INT);
        $variantId = isset($_POST['id']) && $_POST['id'] !== ''
            ? filter_var($_POST['id'], FILTER_VALIDATE_INT)
            : null;
        $name = trim((string) ($_POST['color_name'] ?? ''));
        $hex = strtoupper(trim((string) ($_POST['color_hex'] ?? '')));
        $hasStockParam = array_key_exists('stock', $_POST) && $_POST['stock'] !== '' && $_POST['stock'] !== null;
        $requestedStock = $hasStockParam ? max(0, (int) $_POST['stock']) : 0;
        $sortOrder = max(0, (int) ($_POST['sort_order'] ?? 0));

        if (!$productId || $productId < 1) {
            respondProductVariantError(400, 'ID produk tidak valid.');
        }
        if ($name === '' || mb_strlen($name) > 80) {
            respondProductVariantError(400, 'Nama warna wajib diisi (maksimal 80 karakter).');
        }
        if (!preg_match('/^#[0-9A-F]{6}$/', $hex)) {
            respondProductVariantError(400, 'Kode warna harus berupa warna HEX, misalnya #D9A441.');
        }

        $productStmt = $pdo->prepare('SELECT id FROM products WHERE id = ?');
        $productStmt->execute([$productId]);
        if (!$productStmt->fetchColumn()) {
            respondProductVariantError(404, 'Produk tidak ditemukan.');
        }

        $uploads = getUploadedVariantImages();
        $legacyImageUrls = $_POST['image_urls'] ?? [];
        if (!is_array($legacyImageUrls)) {
            $legacyImageUrls = [$legacyImageUrls];
        }
        foreach ($legacyImageUrls as $imageUrl) {
            if (!is_string($imageUrl)
                || !preg_match('#^/products/[A-Za-z0-9_-][A-Za-z0-9._/-]*$#', $imageUrl)
                || strpos($imageUrl, '..') !== false
                || strpos($imageUrl, '//') !== false
            ) {
                respondProductVariantError(400, 'Path foto lama tidak valid.');
            }
        }

        $existingIds = $_POST['existing_image_ids'] ?? [];
        if (!is_array($existingIds)) {
            $existingIds = [$existingIds];
        }
        $existingIds = array_values(array_unique(array_filter(array_map('intval', $existingIds), function ($id) {
            return $id > 0;
        })));
        if ($variantId !== null && (!$variantId || $variantId < 1)) {
            respondProductVariantError(400, 'ID varian tidak valid.');
        }

        $pdo->beginTransaction();
        $storedUploads = [];
        $removedPaths = [];
        try {
            if ($variantId !== null) {
                $variantStmt = $pdo->prepare('SELECT id, stock FROM product_color_variants WHERE id = ? AND product_id = ? FOR UPDATE');
                $variantStmt->execute([$variantId, $productId]);
                $existingVariant = $variantStmt->fetch();
                if (!$existingVariant) {
                    throw new InvalidArgumentException('Varian warna tidak ditemukan pada produk ini.');
                }
                // Preserve existing stock if stock param was not explicitly provided
                $finalStock = $hasStockParam ? $requestedStock : max(0, (int) ($existingVariant['stock'] ?? 0));
                $updateStmt = $pdo->prepare(
                    'UPDATE product_color_variants SET color_name = ?, color_hex = ?, stock = ?, sort_order = ? WHERE id = ?'
                );
                $updateStmt->execute([$name, $hex, $finalStock, $sortOrder, $variantId]);
            } else {
                $insertStmt = $pdo->prepare(
                    'INSERT INTO product_color_variants (product_id, color_name, color_hex, stock, sort_order) VALUES (?, ?, ?, ?, ?)'
                );
                $insertStmt->execute([$productId, $name, $hex, $requestedStock, $sortOrder]);
                $variantId = (int) $pdo->lastInsertId();
            }

            $imageStmt = $pdo->prepare('SELECT id, image_path FROM product_variant_images WHERE variant_id = ?');
            $imageStmt->execute([$variantId]);
            $currentImages = $imageStmt->fetchAll();
            $currentById = [];
            foreach ($currentImages as $image) {
                $currentById[(int) $image['id']] = $image['image_path'];
            }
            foreach ($existingIds as $id) {
                if (!array_key_exists($id, $currentById)) {
                    throw new InvalidArgumentException('Foto yang dipilih tidak cocok dengan varian ini.');
                }
            }

            if (count($existingIds) + count($legacyImageUrls) + count($uploads) > 8) {
                throw new InvalidArgumentException('Maksimal 8 foto per warna.');
            }
            if (count($existingIds) + count($legacyImageUrls) + count($uploads) === 0) {
                throw new InvalidArgumentException('Setiap warna harus memiliki minimal satu foto produk.');
            }

            $keptIds = array_flip($existingIds);
            $deleteImageStmt = $pdo->prepare('DELETE FROM product_variant_images WHERE id = ? AND variant_id = ?');
            foreach ($currentImages as $image) {
                $imageId = (int) $image['id'];
                if (!isset($keptIds[$imageId])) {
                    $deleteImageStmt->execute([$imageId, $variantId]);
                    $removedPaths[] = $image['image_path'];
                }
            }

            // Reindex kept images sequentially in the exact order sent by existing_image_ids
            $sortStmt = $pdo->prepare('UPDATE product_variant_images SET sort_order = ? WHERE id = ?');
            foreach ($existingIds as $newIndex => $keptImageId) {
                $sortStmt->execute([$newIndex, $keptImageId]);
            }

            $nextSortOrder = count($existingIds);
            $insertImageStmt = $pdo->prepare(
                'INSERT INTO product_variant_images (variant_id, image_path, sort_order) VALUES (?, ?, ?)'
            );
            foreach ($legacyImageUrls as $imageUrl) {
                $insertImageStmt->execute([$variantId, $imageUrl, $nextSortOrder++]);
            }

            $storedUploads = moveVariantUploads($uploads);
            foreach ($storedUploads as $upload) {
                $insertImageStmt->execute([$variantId, $upload['relative_path'], $nextSortOrder++]);
            }

            syncProductTotalStockFromVariants($pdo, $productId);
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            foreach ($storedUploads as $upload) {
                if (is_file($upload['absolute_path'])) {
                    @unlink($upload['absolute_path']);
                }
            }
            throw $error;
        }

        foreach ($removedPaths as $removedPath) {
            deleteProductVariantStoredFile($removedPath);
        }

        $variants = getProductVariantsByProductIds($pdo, [$productId]);
        echo json_encode([
            'success' => true,
            'message' => 'Varian warna berhasil disimpan.',
            'data' => $variants[$productId] ?? [],
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $data = json_decode(file_get_contents('php://input'), true);
        if (!is_array($data)) {
            respondProductVariantError(400, 'Payload JSON tidak valid.');
        }

        $productId = filter_var($data['product_id'] ?? null, FILTER_VALIDATE_INT);
        $variantId = isset($data['variant_id']) && $data['variant_id'] !== '' && $data['variant_id'] !== null
            ? filter_var($data['variant_id'], FILTER_VALIDATE_INT)
            : null;
        $colorName = trim((string) ($data['color_name'] ?? ''));
        $colorHex = strtoupper(trim((string) ($data['color_hex'] ?? '#D9A441')));
        $imageUrl = trim((string) ($data['image_url'] ?? ''));
        $mode = strtolower(trim((string) ($data['mode'] ?? 'add')));
        $quantity = filter_var($data['quantity'] ?? null, FILTER_VALIDATE_INT);
        $seedVariants = is_array($data['seed_variants'] ?? null) ? $data['seed_variants'] : [];

        if (!$productId || $productId < 1) {
            respondProductVariantError(400, 'ID produk wajib dipilih.');
        }
        if (!in_array($mode, ['add', 'subtract', 'set'], true)) {
            respondProductVariantError(400, 'Mode perubahan stok tidak valid.');
        }
        if ($quantity === false || $quantity < 0) {
            respondProductVariantError(400, 'Jumlah stok harus berupa bilangan bulat 0 atau lebih.');
        }
        if (in_array($mode, ['add', 'subtract'], true) && $quantity < 1) {
            respondProductVariantError(400, 'Jumlah perubahan stok minimal 1 unit.');
        }
        if (!preg_match('/^#[0-9A-F]{6}$/', $colorHex)) {
            $colorHex = '#D9A441';
        }

        $pdo->beginTransaction();
        try {
            $productStmt = $pdo->prepare('SELECT id, stock, image FROM products WHERE id = ? LIMIT 1 FOR UPDATE');
            $productStmt->execute([$productId]);
            $product = $productStmt->fetch();
            if (!$product) {
                $pdo->rollBack();
                respondProductVariantError(404, 'Produk tidak ditemukan.');
            }

            $existingCountStmt = $pdo->prepare('SELECT COUNT(*) FROM product_color_variants WHERE product_id = ? FOR UPDATE');
            $existingCountStmt->execute([$productId]);
            $existingVariantCount = (int) $existingCountStmt->fetchColumn();

            if ($variantId === null && $colorName === '') {
                if ($existingVariantCount > 0) {
                    throw new InvalidArgumentException('Produk ini memiliki varian warna. Pilih warna yang ingin diperbarui stoknya.');
                }
                $currentStock = max(0, (int) ($product['stock'] ?? 0));
                if ($mode === 'subtract' && $quantity > $currentStock) {
                    throw new InvalidArgumentException('Stok produk tidak mencukupi untuk dikurangi sebanyak itu.');
                }
                $nextStock = $mode === 'add'
                    ? $currentStock + $quantity
                    : ($mode === 'subtract' ? $currentStock - $quantity : $quantity);
                $updateProductStmt = $pdo->prepare('UPDATE products SET stock = ? WHERE id = ?');
                $updateProductStmt->execute([$nextStock, $productId]);
                $pdo->commit();

                $variants = getProductVariantsByProductIds($pdo, [$productId]);
                echo json_encode([
                    'success' => true,
                    'message' => 'Stok produk berhasil diperbarui.',
                    'total_stock' => $nextStock,
                    'data' => $variants[$productId] ?? [],
                ], JSON_UNESCAPED_UNICODE);
                exit;
            }

            if ($existingVariantCount === 0 && count($seedVariants) > 0) {
                $seedInsertStmt = $pdo->prepare(
                    'INSERT IGNORE INTO product_color_variants (product_id, color_name, color_hex, stock, sort_order) VALUES (?, ?, ?, ?, ?)'
                );
                $seedImageStmt = $pdo->prepare(
                    'INSERT INTO product_variant_images (variant_id, image_path, sort_order) VALUES (?, ?, 0)'
                );
                foreach ($seedVariants as $idx => $seed) {
                    if (!is_array($seed)) continue;
                    $sName = trim((string) ($seed['color_name'] ?? $seed['label'] ?? ''));
                    if ($sName === '' || mb_strlen($sName) > 80) continue;
                    $sHex = strtoupper(trim((string) ($seed['color_hex'] ?? $seed['hex'] ?? '#D9A441')));
                    if (!preg_match('/^#[0-9A-F]{6}$/', $sHex)) $sHex = '#D9A441';
                    $sStock = max(0, (int) ($seed['stock'] ?? 0));
                    $seedInsertStmt->execute([$productId, $sName, $sHex, $sStock, (int) $idx]);
                    if ($seedInsertStmt->rowCount() > 0) {
                        $seededId = (int) $pdo->lastInsertId();
                        $sImg = trim((string) ($seed['image_url'] ?? $seed['image'] ?? ''));
                        if ($sImg !== '' && preg_match('#^/products/[A-Za-z0-9_-][A-Za-z0-9._/-]*$#', $sImg) && strpos($sImg, '..') === false) {
                            $seedImageStmt->execute([$seededId, $sImg]);
                        } elseif (!empty($product['image']) && strpos($product['image'], '/products/') === 0) {
                            $seedImageStmt->execute([$seededId, $product['image']]);
                        }
                    }
                }
            }

            $targetVariant = null;
            if ($variantId !== null) {
                $vStmt = $pdo->prepare('SELECT id, color_name, stock FROM product_color_variants WHERE id = ? AND product_id = ? LIMIT 1 FOR UPDATE');
                $vStmt->execute([$variantId, $productId]);
                $targetVariant = $vStmt->fetch();
                if (!$targetVariant) {
                    $pdo->rollBack();
                    respondProductVariantError(404, 'Varian warna tidak ditemukan.');
                }
            } elseif ($colorName !== '') {
                $vStmt = $pdo->prepare('SELECT id, color_name, stock FROM product_color_variants WHERE product_id = ? AND LOWER(color_name) = LOWER(?) LIMIT 1 FOR UPDATE');
                $vStmt->execute([$productId, $colorName]);
                $targetVariant = $vStmt->fetch();
            }

            if (!$targetVariant && $mode === 'subtract') {
                throw new InvalidArgumentException('Varian warna tidak ditemukan untuk pengurangan stok.');
            }

            if ($targetVariant) {
                $currentVarStock = max(0, (int) ($targetVariant['stock'] ?? 0));
                if ($mode === 'subtract' && $quantity > $currentVarStock) {
                    throw new InvalidArgumentException('Stok varian tidak mencukupi untuk dikurangi sebanyak itu.');
                }
                $nextVarStock = $mode === 'add'
                    ? $currentVarStock + $quantity
                    : ($mode === 'subtract' ? $currentVarStock - $quantity : $quantity);
                $uStmt = $pdo->prepare('UPDATE product_color_variants SET stock = ? WHERE id = ?');
                $uStmt->execute([$nextVarStock, (int) $targetVariant['id']]);
            } else {
                if ($colorName === '' || mb_strlen($colorName) > 80) {
                    throw new InvalidArgumentException('Nama warna wajib diisi (maksimal 80 karakter).');
                }
                $maxSortStmt = $pdo->prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 FROM product_color_variants WHERE product_id = ?');
                $maxSortStmt->execute([$productId]);
                $nextSort = (int) $maxSortStmt->fetchColumn();

                $iStmt = $pdo->prepare(
                    'INSERT INTO product_color_variants (product_id, color_name, color_hex, stock, sort_order) VALUES (?, ?, ?, ?, ?)'
                );
                $iStmt->execute([$productId, $colorName, $colorHex, $quantity, $nextSort]);
                $newVariantId = (int) $pdo->lastInsertId();

                $chosenImage = $imageUrl;
                if ($chosenImage === '' || !preg_match('#^/products/[A-Za-z0-9_-][A-Za-z0-9._/-]*$#', $chosenImage) || strpos($chosenImage, '..') !== false) {
                    $chosenImage = (!empty($product['image']) && strpos($product['image'], '/products/') === 0)
                        ? $product['image']
                        : '/products/beanbag_triangle_khaki.jpg';
                }
                $imgStmt = $pdo->prepare('INSERT INTO product_variant_images (variant_id, image_path, sort_order) VALUES (?, ?, 0)');
                $imgStmt->execute([$newVariantId, $chosenImage]);
            }

            syncProductTotalStockFromVariants($pdo, $productId);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $variants = getProductVariantsByProductIds($pdo, [$productId]);
        $totalStmt = $pdo->prepare('SELECT stock FROM products WHERE id = ?');
        $totalStmt->execute([$productId]);
        $totalStock = (int) $totalStmt->fetchColumn();

        echo json_encode([
            'success' => true,
            'message' => 'Stok warna berhasil diperbarui.',
            'total_stock' => $totalStock,
            'data' => $variants[$productId] ?? [],
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'DELETE') {
        $variantId = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$variantId || $variantId < 1) {
            respondProductVariantError(400, 'ID varian wajib disertakan.');
        }

        $pdo->beginTransaction();
        try {
            $variantStmt = $pdo->prepare('SELECT product_id FROM product_color_variants WHERE id = ? FOR UPDATE');
            $variantStmt->execute([$variantId]);
            $productId = $variantStmt->fetchColumn();
            if (!$productId) {
                $pdo->rollBack();
                respondProductVariantError(404, 'Varian warna tidak ditemukan.');
            }

            $imagesStmt = $pdo->prepare('SELECT image_path FROM product_variant_images WHERE variant_id = ?');
            $imagesStmt->execute([$variantId]);
            $imagePaths = $imagesStmt->fetchAll(PDO::FETCH_COLUMN);

            $deleteStmt = $pdo->prepare('DELETE FROM product_color_variants WHERE id = ?');
            $deleteStmt->execute([$variantId]);
            syncProductTotalStockFromVariants($pdo, $productId);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        foreach ($imagePaths as $imagePath) {
            deleteProductVariantStoredFile($imagePath);
        }

        echo json_encode([
            'success' => true,
            'message' => 'Varian warna berhasil dihapus.',
            'product_id' => (int) $productId,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    respondProductVariantError(405, 'Method not allowed.');
} catch (InvalidArgumentException $error) {
    respondProductVariantError(400, $error->getMessage());
} catch (PDOException $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($error->getCode() === '23000') {
        respondProductVariantError(409, 'Nama warna tersebut sudah digunakan untuk produk ini.');
    }
    error_log('product_variants.php PDO error: ' . $error->getMessage());
    respondProductVariantError(500, 'Gagal menyimpan varian warna ke database.');
} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('product_variants.php error: ' . $error->getMessage());
    respondProductVariantError(500, 'Terjadi kesalahan saat memproses varian warna.');
}
