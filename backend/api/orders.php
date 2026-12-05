<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/product_variants_lib.php';

function ensureOrderColumns(PDO $pdo) {
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    $columns = $pdo->query("SHOW COLUMNS FROM orders")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('delivery_method', $columns, true)) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN delivery_method varchar(30) DEFAULT 'delivery' AFTER total_amount");
    }
    if (!in_array('payment_status', $columns, true)) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN payment_status varchar(30) DEFAULT 'unpaid' AFTER payment_method");
    }
    if (!in_array('payment_proof', $columns, true)) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN payment_proof varchar(255) DEFAULT NULL AFTER payment_status");
    }
    if (!in_array('paid_at', $columns, true)) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN paid_at timestamp NULL DEFAULT NULL AFTER payment_proof");
    }
    if (!in_array('status_updated_at', $columns, true)) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN status_updated_at timestamp NULL DEFAULT NULL AFTER status");
    }
    if (!in_array('stock_deducted', $columns, true)) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN stock_deducted tinyint(1) NOT NULL DEFAULT 0 AFTER status_updated_at");
    }
}

function normalizeOrderStatus($status) {
    $value = strtolower(trim((string) $status));
    $aliases = [
        'menunggu' => 'pending',
        'pending' => 'pending',
        'diproses' => 'processing',
        'processing' => 'processing',
        'review' => 'review',
        'selesai' => 'completed',
        'completed' => 'completed',
        'batal' => 'cancelled',
        'cancelled' => 'cancelled',
    ];
    return $aliases[$value] ?? null;
}

function normalizePaymentStatus($paymentStatus) {
    $value = strtolower(trim((string) $paymentStatus));
    $aliases = [
        'unpaid' => 'unpaid',
        'belum_bayar' => 'unpaid',
        'pending_verification' => 'pending_verification',
        'menunggu_verifikasi' => 'pending_verification',
        'paid' => 'paid',
        'sudah_bayar' => 'paid',
    ];
    return $aliases[$value] ?? null;
}

function normalizeDeliveryMethod($deliveryMethod) {
    $value = strtolower(trim((string) $deliveryMethod));
    if (in_array($value, ['pickup', 'ambil_di_toko', 'ambil di toko', 'self-pickup'], true)) {
        return 'pickup';
    }
    return 'delivery';
}

function getPaymentProofUploadDirectory() {
    return __DIR__ . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'payment-proofs';
}

function fetchStoreAddress(PDO $pdo) {
    try {
        $stmt = $pdo->prepare("SELECT value_text FROM site_settings WHERE key_name = 'address' LIMIT 1");
        $stmt->execute();
        $addr = trim((string) $stmt->fetchColumn());
        if ($addr !== '') {
            return $addr;
        }
    } catch (Throwable $e) {
        // fallback below
    }
    return 'Jl. Pattimura no. 12 Sumber Rejo Kemiling, Bandar Lampung 35153';
}

function fetchPublicOrderByCode(PDO $pdo, $orderCode) {
    $stmt = $pdo->prepare(
        "SELECT id, order_code, customer_name, city, total_amount, delivery_method, payment_method, payment_status, payment_proof, paid_at, status, status_updated_at, items_json, created_at
         FROM orders
         WHERE order_code = ?
         LIMIT 1"
    );
    $stmt->execute([$orderCode]);
    return $stmt->fetch();
}

function saveUploadedPaymentProof(array $file) {
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        throw new InvalidArgumentException('Gagal mengunggah bukti pembayaran. Pastikan ukuran file maksimal 3 MB.');
    }
    if ((int) ($file['size'] ?? 0) > 3 * 1024 * 1024) {
        throw new InvalidArgumentException('Ukuran foto bukti pembayaran maksimal 3 MB.');
    }
    $tmp = $file['tmp_name'] ?? '';
    if (!is_string($tmp) || !is_uploaded_file($tmp)) {
        throw new InvalidArgumentException('File bukti pembayaran tidak valid.');
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmp);
    $extMap = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];
    if (!isset($extMap[$mime]) || !@getimagesize($tmp)) {
        throw new InvalidArgumentException('Bukti pembayaran harus berupa gambar JPG, PNG, atau WebP.');
    }
    $dir = getPaymentProofUploadDirectory();
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
        throw new RuntimeException('Folder penyimpanan bukti pembayaran tidak dapat dibuat.');
    }
    $fileName = bin2hex(random_bytes(16)) . '.' . $extMap[$mime];
    $dest = $dir . DIRECTORY_SEPARATOR . $fileName;
    if (!move_uploaded_file($tmp, $dest)) {
        throw new RuntimeException('Gagal menyimpan file bukti pembayaran.');
    }
    return '/api/orders.php?proof_file=' . $fileName;
}

function restoreOrderStock(PDO $pdo, array $items) {
    ensureProductVariantStockColumn($pdo);
    foreach ($items as $item) {
        if (!is_array($item)) {
            continue;
        }
        $productId = (int) ($item['id'] ?? $item['product_id'] ?? 0);
        $qty = max(0, (int) ($item['quantity'] ?? 0));
        if ($productId <= 0 || $qty <= 0) {
            continue;
        }

        $variantId = isset($item['selectedVariantId']) && $item['selectedVariantId'] !== '' && $item['selectedVariantId'] !== null
            ? (int) $item['selectedVariantId']
            : null;
        $variantLabel = trim((string) ($item['selectedVariant'] ?? ''));

        $restoredVariant = false;
        if ($variantId) {
            $vStmt = $pdo->prepare('SELECT id FROM product_color_variants WHERE id = ? AND product_id = ? FOR UPDATE');
            $vStmt->execute([$variantId, $productId]);
            if ($vStmt->fetchColumn()) {
                $pdo->prepare('UPDATE product_color_variants SET stock = stock + ? WHERE id = ?')
                    ->execute([$qty, $variantId]);
                syncProductTotalStockFromVariants($pdo, $productId);
                $restoredVariant = true;
            }
        }
        if (!$restoredVariant && $variantLabel !== '') {
            $vStmt = $pdo->prepare('SELECT id FROM product_color_variants WHERE product_id = ? AND LOWER(color_name) = LOWER(?) FOR UPDATE');
            $vStmt->execute([$productId, $variantLabel]);
            $foundVariantId = $vStmt->fetchColumn();
            if ($foundVariantId) {
                $pdo->prepare('UPDATE product_color_variants SET stock = stock + ? WHERE id = ?')
                    ->execute([$qty, (int) $foundVariantId]);
                syncProductTotalStockFromVariants($pdo, $productId);
                $restoredVariant = true;
            }
        }
        if (!$restoredVariant) {
            $pdo->prepare('UPDATE products SET stock = stock + ? WHERE id = ?')
                ->execute([$qty, $productId]);
        }
    }
}

function incrementOrderSoldCounts(PDO $pdo, array $items) {
    foreach ($items as $item) {
        if (!is_array($item)) {
            continue;
        }
        $productId = (int) ($item['id'] ?? $item['product_id'] ?? 0);
        $qty = max(0, (int) ($item['quantity'] ?? 0));
        if ($productId > 0 && $qty > 0) {
            $pdo->prepare('UPDATE products SET sold_count = COALESCE(sold_count, 0) + ? WHERE id = ?')
                ->execute([$qty, $productId]);
        }
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' && isset($_GET['proof_file'])) {
    $fileName = (string) $_GET['proof_file'];
    if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/i', $fileName)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Nama file bukti pembayaran tidak valid.']);
        exit;
    }

    require_once __DIR__ . '/admin_auth.php';
    $isAuthorized = isAdminSessionValid($pdo);
    if (!$isAuthorized && !empty($_GET['order_code'])) {
        $checkStmt = $pdo->prepare('SELECT payment_proof FROM orders WHERE order_code = ? LIMIT 1');
        $checkStmt->execute([trim((string) $_GET['order_code'])]);
        $proofPath = (string) $checkStmt->fetchColumn();
        if ($proofPath === '/api/orders.php?proof_file=' . $fileName) {
            $isAuthorized = true;
        }
    }
    if (!$isAuthorized) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Akses bukti pembayaran ditolak.']);
        exit;
    }

    $dir = getPaymentProofUploadDirectory();
    $realDir = realpath($dir);
    $realPath = realpath($dir . DIRECTORY_SEPARATOR . $fileName);
    if (!$realDir || !$realPath || strpos($realPath, $realDir . DIRECTORY_SEPARATOR) !== 0 || !is_file($realPath)) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'File bukti pembayaran tidak ditemukan.']);
        exit;
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($realPath);
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        http_response_code(415);
        echo json_encode(['success' => false, 'message' => 'Format file tidak didukung.']);
        exit;
    }

    header('Content-Type: ' . $mime);
    header('Content-Length: ' . filesize($realPath));
    header('Cache-Control: private, max-age=3600');
    header('X-Content-Type-Options: nosniff');
    readfile($realPath);
    exit;
}

try {
    ensureOrderColumns($pdo);
} catch (Exception $e) {
    error_log('ensureOrderColumns error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Gagal menyiapkan struktur tabel pesanan.']);
    exit;
}

if ($method === 'POST') {
    $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
    $isMultipart = strpos($contentType, 'multipart/form-data') !== false;
    $data = $isMultipart ? $_POST : json_decode(file_get_contents('php://input'), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Data tidak valid']);
        exit;
    }

    $action = trim((string) ($data['action'] ?? 'create'));

    if ($action === 'confirm_payment') {
        $order_code = trim((string) ($data['order_code'] ?? ''));
        $payment_method = trim((string) ($data['payment_method'] ?? ''));

        if ($order_code === '' || strlen($order_code) > 50) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Kode pesanan wajib diisi']);
            exit;
        }

        try {
            $existing = fetchPublicOrderByCode($pdo, $order_code);
            if (!$existing) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Pesanan tidak ditemukan']);
                exit;
            }
            if (($existing['status'] ?? '') === 'cancelled') {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Pesanan yang sudah dibatalkan tidak dapat dikonfirmasi pembayarannya.']);
                exit;
            }
            if (($existing['payment_status'] ?? '') === 'paid') {
                echo json_encode([
                    'success' => true,
                    'message' => 'Pembayaran pesanan ini sudah diverifikasi lunas oleh admin.',
                    'data' => $existing,
                ]);
                exit;
            }

            $proofUrl = null;
            if (isset($_FILES['proof']) && is_array($_FILES['proof']) && ($_FILES['proof']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
                $proofUrl = saveUploadedPaymentProof($_FILES['proof']);
            }

            $updates = ["payment_status = 'pending_verification'"];
            $params = [];
            if ($payment_method !== '' && mb_strlen($payment_method) <= 50) {
                $updates[] = 'payment_method = ?';
                $params[] = $payment_method;
            }
            if ($proofUrl !== null) {
                $updates[] = 'payment_proof = ?';
                $params[] = $proofUrl;
            }
            $params[] = $order_code;

            $stmt = $pdo->prepare('UPDATE orders SET ' . implode(', ', $updates) . ' WHERE order_code = ?');
            $stmt->execute($params);

            $updated = fetchPublicOrderByCode($pdo, $order_code);
            echo json_encode([
                'success' => true,
                'message' => 'Konfirmasi pembayaran diterima! Menunggu verifikasi admin sebelum pesanan diproses.',
                'data' => $updated,
            ]);
        } catch (InvalidArgumentException $e) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        } catch (Exception $e) {
            error_log('confirm_payment error: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Gagal mengonfirmasi pembayaran. Silakan coba lagi.']);
        }
        exit;
    }

    // Create Order
    $customer_name = trim((string) ($data['customer_name'] ?? ''));
    $customer_phone = trim((string) ($data['customer_phone'] ?? ''));
    $delivery_method = normalizeDeliveryMethod($data['delivery_method'] ?? 'delivery');
    $customer_address = trim((string) ($data['customer_address'] ?? ''));
    $city = trim((string) ($data['city'] ?? ($delivery_method === 'pickup' ? 'Ambil di Toko' : 'Bandar Lampung')));
    if ($delivery_method === 'pickup') {
        if ($city === '') {
            $city = 'Ambil di Toko';
        }
        if ($customer_address === '') {
            $customer_address = 'Ambil di Toko (' . fetchStoreAddress($pdo) . ')';
        }
    }
    $notes = trim((string) ($data['notes'] ?? ''));
    $payment_method = trim((string) ($data['payment_method'] ?? 'Transfer Bank (BCA / Mandiri / BRI)'));
    $items = $data['items'] ?? [];

    if ($customer_name === '' || $customer_phone === '') {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Nama dan nomor WhatsApp wajib diisi.']);
        exit;
    }
    if (mb_strlen($customer_name) > 150 || mb_strlen($customer_phone) > 50 || mb_strlen($city) > 100 || mb_strlen($payment_method) > 50) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Panjang data pemesan melebihi batas maksimum.']);
        exit;
    }
    if ($delivery_method === 'delivery' && $customer_address === '') {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Alamat lengkap pengiriman wajib diisi untuk pengiriman ke alamat.']);
        exit;
    }
    if (!is_array($items) || count($items) === 0 || count($items) > 50) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Keranjang pesanan tidak boleh kosong.']);
        exit;
    }

    // Always force unpaid on public checkout creation
    $payment_status = 'unpaid';

    try {
        ensureProductVariantStockColumn($pdo);
        $pdo->beginTransaction();

        $verifiedItems = [];
        $calculatedTotal = 0.0;

        foreach ($items as $rawItem) {
            if (!is_array($rawItem)) {
                throw new InvalidArgumentException('Format item pesanan tidak valid.');
            }
            $productId = (int) ($rawItem['id'] ?? $rawItem['product_id'] ?? 0);
            $quantity = (int) ($rawItem['quantity'] ?? 0);
            if ($productId <= 0 || $quantity <= 0 || $quantity > 1000) {
                throw new InvalidArgumentException('Jumlah atau produk pada pesanan tidak valid.');
            }

            $prodStmt = $pdo->prepare('SELECT id, name, price, stock, variants_managed, image, dimensions, material FROM products WHERE id = ? FOR UPDATE');
            $prodStmt->execute([$productId]);
            $product = $prodStmt->fetch();
            if (!$product) {
                throw new InvalidArgumentException('Salah satu produk dalam keranjang sudah tidak tersedia.');
            }

            $selectedVariantId = isset($rawItem['selectedVariantId']) && $rawItem['selectedVariantId'] !== '' && $rawItem['selectedVariantId'] !== null
                ? (int) $rawItem['selectedVariantId']
                : null;
            $selectedVariantLabel = trim((string) ($rawItem['selectedVariant'] ?? ''));

            // Check if product has managed color variants in DB
            $varListStmt = $pdo->prepare('SELECT id, color_name, stock FROM product_color_variants WHERE product_id = ? FOR UPDATE');
            $varListStmt->execute([$productId]);
            $dbVariants = $varListStmt->fetchAll();

            if (count($dbVariants) > 0) {
                $matchedVariant = null;
                if ($selectedVariantId) {
                    foreach ($dbVariants as $v) {
                        if ((int) $v['id'] === $selectedVariantId) {
                            $matchedVariant = $v;
                            break;
                        }
                    }
                }
                if (!$matchedVariant && $selectedVariantLabel !== '') {
                    foreach ($dbVariants as $v) {
                        if (strtolower($v['color_name']) === strtolower($selectedVariantLabel)) {
                            $matchedVariant = $v;
                            break;
                        }
                    }
                }
                if (!$matchedVariant) {
                    throw new InvalidArgumentException('Pilih varian warna yang valid untuk produk "' . $product['name'] . '".');
                }
                $available = max(0, (int) $matchedVariant['stock']);
                if ($available < $quantity) {
                    throw new InvalidArgumentException(
                        'Stok warna "' . $matchedVariant['color_name'] . '" pada produk "' . $product['name'] . '" tidak mencukupi (tersisa ' . $available . ' unit).'
                    );
                }
                $pdo->prepare('UPDATE product_color_variants SET stock = stock - ? WHERE id = ?')
                    ->execute([$quantity, (int) $matchedVariant['id']]);
                syncProductTotalStockFromVariants($pdo, $productId);

                $selectedVariantId = (int) $matchedVariant['id'];
                $selectedVariantLabel = $matchedVariant['color_name'];
            } else {
                $available = max(0, (int) $product['stock']);
                if ($available < $quantity) {
                    throw new InvalidArgumentException(
                        'Stok produk "' . $product['name'] . '" tidak mencukupi (tersisa ' . $available . ' unit).'
                    );
                }
                $pdo->prepare('UPDATE products SET stock = stock - ? WHERE id = ?')
                    ->execute([$quantity, $productId]);
                if ($selectedVariantLabel === '') {
                    $selectedVariantLabel = 'Standard Ready Stock';
                }
            }

            $unitPrice = (float) $product['price'];
            $calculatedTotal += $unitPrice * $quantity;
            $verifiedItems[] = [
                'id' => (int) $product['id'],
                'name' => $product['name'],
                'price' => $unitPrice,
                'quantity' => $quantity,
                'selectedVariant' => $selectedVariantLabel,
                'selectedVariantId' => $selectedVariantId,
                'image' => isSafeAssetUrl($rawItem['image'] ?? '', true) ? $rawItem['image'] : $product['image'],
                'dimensions' => $product['dimensions'] ?? '',
                'material' => $product['material'] ?? '',
            ];
        }

        // Generate cryptographically random unique order code with retry
        $order_code = '';
        $order_id = 0;
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $order_code = 'CIK-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(4)));
            try {
                $stmt = $pdo->prepare(
                    "INSERT INTO orders (
                        order_code, customer_name, customer_phone, customer_address, city, notes,
                        total_amount, delivery_method, payment_method, payment_status, paid_at, status, status_updated_at, stock_deducted, items_json
                     ) VALUES (
                        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'pending', CURRENT_TIMESTAMP, 1, ?
                     )"
                );
                $stmt->execute([
                    $order_code,
                    $customer_name,
                    $customer_phone,
                    $customer_address,
                    $city,
                    $notes,
                    $calculatedTotal,
                    $delivery_method,
                    $payment_method,
                    $payment_status,
                    json_encode($verifiedItems, JSON_UNESCAPED_UNICODE),
                ]);
                $order_id = (int) $pdo->lastInsertId();
                break;
            } catch (PDOException $dupErr) {
                if ($dupErr->getCode() !== '23000' || $attempt === 4) {
                    throw $dupErr;
                }
            }
        }

        $pdo->commit();
        $createdOrder = fetchPublicOrderByCode($pdo, $order_code);

        http_response_code(201);
        echo json_encode([
            'success' => true,
            'message' => 'Pesanan berhasil disimpan di database!',
            'order_code' => $order_code,
            'order_id' => $order_id,
            'total_amount' => $calculatedTotal,
            'delivery_method' => $delivery_method,
            'status' => 'pending',
            'payment_status' => $payment_status,
            'data' => $createdOrder,
        ]);
    } catch (InvalidArgumentException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('create order error: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Gagal menyimpan pesanan. Silakan coba lagi.']);
    }
    exit;
}

if ($method === 'PUT' || $method === 'PATCH') {
    require_once __DIR__ . '/admin_auth.php';
    requireAdmin($pdo);

    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Data pembaruan status tidak valid']);
        exit;
    }

    $id = isset($data['id']) ? intval($data['id']) : 0;
    $orderCode = trim((string) ($data['order_code'] ?? ''));
    $hasStatus = array_key_exists('status', $data);
    $hasPaymentStatus = array_key_exists('payment_status', $data);

    if ($id <= 0 && $orderCode === '') {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'ID atau kode pesanan wajib disertakan']);
        exit;
    }

    if (!$hasStatus && !$hasPaymentStatus) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Status pesanan atau pembayaran wajib diisi']);
        exit;
    }

    $normalizedStatus = null;
    if ($hasStatus) {
        $normalizedStatus = normalizeOrderStatus($data['status']);
        if ($normalizedStatus === null) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Status pesanan tidak dikenal']);
            exit;
        }
    }

    $normalizedPayment = null;
    if ($hasPaymentStatus) {
        $normalizedPayment = normalizePaymentStatus($data['payment_status']);
        if ($normalizedPayment === null) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Status pembayaran tidak dikenal']);
            exit;
        }
    }

    try {
        $pdo->beginTransaction();

        if ($id > 0) {
            $stmt = $pdo->prepare("SELECT * FROM orders WHERE id = ? LIMIT 1 FOR UPDATE");
            $stmt->execute([$id]);
        } else {
            $stmt = $pdo->prepare("SELECT * FROM orders WHERE order_code = ? LIMIT 1 FOR UPDATE");
            $stmt->execute([$orderCode]);
        }
        $existing = $stmt->fetch();

        if (!$existing) {
            $pdo->rollBack();
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Pesanan tidak ditemukan']);
            exit;
        }

        $currentStatus = normalizeOrderStatus($existing['status'] ?? 'pending') ?? 'pending';
        $updates = [];
        $params = [];

        if ($hasStatus && $normalizedStatus !== $currentStatus) {
            // Enforce sensible state transitions
            if ($currentStatus === 'cancelled') {
                throw new InvalidArgumentException('Pesanan yang sudah dibatalkan tidak dapat diubah statusnya lagi.');
            }
            if ($currentStatus === 'completed' && in_array($normalizedStatus, ['pending', 'cancelled'], true)) {
                throw new InvalidArgumentException('Pesanan yang sudah selesai tidak dapat dikembalikan ke menunggu atau dibatalkan.');
            }

            $updates[] = 'status = ?';
            $updates[] = 'status_updated_at = CURRENT_TIMESTAMP';
            $params[] = $normalizedStatus;

            $orderItems = json_decode((string) ($existing['items_json'] ?? '[]'), true);
            if (!is_array($orderItems)) {
                $orderItems = [];
            }

            // Restore stock on cancellation if stock was previously deducted
            if ($normalizedStatus === 'cancelled' && !empty($existing['stock_deducted'])) {
                restoreOrderStock($pdo, $orderItems);
                $updates[] = 'stock_deducted = 0';
            }

            // Increment sold_count when order reaches completed
            if ($normalizedStatus === 'completed') {
                incrementOrderSoldCounts($pdo, $orderItems);
            }
        }

        if ($hasPaymentStatus) {
            $updates[] = 'payment_status = ?';
            $params[] = $normalizedPayment;
            if ($normalizedPayment === 'paid') {
                $updates[] = 'paid_at = COALESCE(paid_at, CURRENT_TIMESTAMP)';
            } else {
                $updates[] = 'paid_at = NULL';
            }
        }

        if (!empty($updates)) {
            $sql = 'UPDATE orders SET ' . implode(', ', $updates) . ' WHERE id = ?';
            $params[] = $existing['id'];
            $updateStmt = $pdo->prepare($sql);
            $updateStmt->execute($params);
        }

        $refreshStmt = $pdo->prepare("SELECT * FROM orders WHERE id = ? LIMIT 1");
        $refreshStmt->execute([$existing['id']]);
        $updated = $refreshStmt->fetch();

        $pdo->commit();

        echo json_encode([
            'success' => true,
            'message' => 'Status pesanan berhasil diperbarui',
            'data' => $updated,
        ]);
    } catch (InvalidArgumentException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('update order error: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Gagal memperbarui status pesanan.']);
    }
    exit;
}

if ($method === 'GET') {
    $orderCode = trim((string) ($_GET['order_code'] ?? ''));
    $codesParam = trim((string) ($_GET['codes'] ?? ''));

    if ($orderCode !== '') {
        try {
            $order = fetchPublicOrderByCode($pdo, $orderCode);
            if (!$order) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Kode pesanan tidak ditemukan']);
                exit;
            }
            echo json_encode(['success' => true, 'data' => $order]);
        } catch (Exception $e) {
            error_log('get order error: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Gagal memuat pesanan.']);
        }
        exit;
    }

    if ($codesParam !== '') {
        $codes = array_values(array_unique(array_filter(array_map('trim', explode(',', $codesParam)))));
        $codes = array_slice($codes, 0, 20);
        if (empty($codes)) {
            echo json_encode(['success' => true, 'data' => []]);
            exit;
        }

        try {
            $placeholders = implode(',', array_fill(0, count($codes), '?'));
            $stmt = $pdo->prepare(
                "SELECT id, order_code, customer_name, city, total_amount, delivery_method, payment_method, payment_status, payment_proof, paid_at, status, status_updated_at, items_json, created_at
                 FROM orders
                 WHERE order_code IN ($placeholders)
                 ORDER BY created_at DESC"
            );
            $stmt->execute($codes);
            echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
        } catch (Exception $e) {
            error_log('get batch orders error: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Gagal memuat status pesanan.']);
        }
        exit;
    }

    // Admin list all orders
    require_once __DIR__ . '/admin_auth.php';
    requireAdmin($pdo);

    try {
        $limit = isset($_GET['limit']) ? max(1, min(500, (int) $_GET['limit'])) : 200;
        $stmt = $pdo->prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT ?");
        $stmt->bindValue(1, $limit, PDO::PARAM_INT);
        $stmt->execute();
        $orders = $stmt->fetchAll();
        echo json_encode(['success' => true, 'data' => $orders]);
    } catch (Exception $e) {
        error_log('admin list orders error: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Gagal memuat daftar pesanan.']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Metode tidak diizinkan']);
