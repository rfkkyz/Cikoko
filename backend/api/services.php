<?php
require_once __DIR__ . '/db.php';

function respondServicesError($status, $message) {
    http_response_code($status);
    echo json_encode(['success' => false, 'message' => $message]);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'GET') {
    require_once __DIR__ . '/admin_auth.php';
    requireAdmin($pdo);
}

try {
    if ($method === 'GET') {
        $stmt = $pdo->query('SELECT * FROM services ORDER BY sort_order ASC, id ASC');
        echo json_encode([
            'success' => true,
            'data' => $stmt->fetchAll(),
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'PATCH') {
        $input = json_decode(file_get_contents('php://input'), true);
        $order = is_array($input['order'] ?? null) ? $input['order'] : [];
        if (empty($order)) {
            respondServicesError(400, 'Urutan layanan tidak valid.');
        }

        $pdo->beginTransaction();
        $stmt = $pdo->prepare('UPDATE services SET sort_order = ? WHERE id = ?');
        foreach (array_values($order) as $index => $rawId) {
            $id = filter_var($rawId, FILTER_VALIDATE_INT);
            if ($id && $id > 0) {
                $stmt->execute([$index, $id]);
            }
        }
        $pdo->commit();

        echo json_encode(['success' => true, 'message' => 'Urutan layanan berhasil disimpan.']);
        exit;
    }

    if ($method === 'POST' || $method === 'PUT') {
        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) {
            respondServicesError(400, 'Data layanan tidak valid.');
        }

        $id = isset($input['id']) && $input['id'] !== '' ? filter_var($input['id'], FILTER_VALIDATE_INT) : null;
        $title = trim((string) ($input['title'] ?? ''));
        $slug = strtolower(trim((string) ($input['slug'] ?? '')));
        $summary = trim((string) ($input['summary'] ?? ''));
        $description = trim((string) ($input['description'] ?? ''));
        $targetMarket = trim((string) ($input['target_market'] ?? ''));
        $rawBenefits = $input['benefits'] ?? '';
        if (is_array($rawBenefits)) {
            $cleanedBenefits = array_values(array_filter(array_map(function ($b) {
                return trim((string) $b);
            }, $rawBenefits), function ($b) {
                return $b !== '';
            }));
            $benefits = json_encode($cleanedBenefits, JSON_UNESCAPED_UNICODE);
        } else {
            $benefits = is_string($rawBenefits) ? $rawBenefits : '';
        }
        $icon = trim((string) ($input['icon'] ?? 'Sparkles'));
        $sortOrder = max(0, (int) ($input['sort_order'] ?? 0));
        $allowedIcons = ['ShoppingBag', 'CalendarCheck', 'Coffee', 'Home', 'Wrench', 'Sparkles'];

        if ($title === '' || mb_strlen($title) > 150) {
            respondServicesError(400, 'Nama layanan wajib diisi (maksimal 150 karakter).');
        }
        if ($slug === '' || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) || mb_strlen($slug) > 150) {
            respondServicesError(400, 'Slug layanan harus berupa huruf kecil, angka, dan tanda hubung.');
        }
        if ($summary === '' || mb_strlen($summary) > 255) {
            respondServicesError(400, 'Ringkasan layanan wajib diisi (maksimal 255 karakter).');
        }
        if ($description === '') {
            respondServicesError(400, 'Deskripsi layanan wajib diisi.');
        }
        if (mb_strlen($targetMarket) > 150) {
            respondServicesError(400, 'Target pelanggan maksimal 150 karakter.');
        }
        if (!is_string($benefits) || mb_strlen($benefits) > 5000) {
            respondServicesError(400, 'Daftar keunggulan layanan tidak valid.');
        }
        if (!in_array($icon, $allowedIcons, true)) {
            respondServicesError(400, 'Ikon layanan tidak valid.');
        }
        if ($id !== null && (!$id || $id < 1)) {
            respondServicesError(400, 'ID layanan tidak valid.');
        }

        if ($id !== null) {
            $stmt = $pdo->prepare(
                'UPDATE services SET title = ?, slug = ?, summary = ?, description = ?, target_market = ?, benefits = ?, icon = ?, sort_order = ? WHERE id = ?'
            );
            $stmt->execute([$title, $slug, $summary, $description, $targetMarket, $benefits, $icon, $sortOrder, $id]);
            $serviceId = $id;
        } else {
            $stmt = $pdo->prepare(
                'INSERT INTO services (title, slug, summary, description, target_market, benefits, icon, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([$title, $slug, $summary, $description, $targetMarket, $benefits, $icon, $sortOrder]);
            $serviceId = (int) $pdo->lastInsertId();
        }

        $savedStmt = $pdo->prepare('SELECT * FROM services WHERE id = ?');
        $savedStmt->execute([$serviceId]);
        $saved = $savedStmt->fetch();
        if (!$saved) {
            respondServicesError(404, 'Data layanan tidak ditemukan.');
        }

        echo json_encode(['success' => true, 'data' => $saved], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'DELETE') {
        $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id < 1) {
            respondServicesError(400, 'ID layanan tidak valid.');
        }

        $stmt = $pdo->prepare('DELETE FROM services WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            respondServicesError(404, 'Data layanan tidak ditemukan.');
        }

        echo json_encode(['success' => true, 'message' => 'Layanan berhasil dihapus.']);
        exit;
    }

    respondServicesError(405, 'Method not allowed.');
} catch (PDOException $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($error->getCode() === '23000') {
        respondServicesError(409, 'Slug layanan sudah digunakan. Pilih slug lain.');
    }
    error_log('services.php error: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Operasi layanan gagal disimpan.']);
}
