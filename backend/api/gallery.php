<?php
require_once __DIR__ . '/db.php';

function respondGalleryError($status, $message) {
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
        $category = $_GET['category'] ?? null;
        $sql = 'SELECT * FROM gallery WHERE 1=1';
        $params = [];

        if ($category && $category !== 'all') {
            $sql .= ' AND category = ?';
            $params[] = $category;
        }

        $sql .= ' ORDER BY sort_order ASC, id ASC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $gallery = $stmt->fetchAll();

        echo json_encode([
            'success' => true,
            'count' => count($gallery),
            'data' => $gallery,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'PATCH') {
        $input = json_decode(file_get_contents('php://input'), true);
        $order = is_array($input['order'] ?? null) ? $input['order'] : [];
        if (empty($order)) {
            respondGalleryError(400, 'Urutan galeri tidak valid.');
        }

        $pdo->beginTransaction();
        $stmt = $pdo->prepare('UPDATE gallery SET sort_order = ? WHERE id = ?');
        foreach (array_values($order) as $index => $rawId) {
            $id = filter_var($rawId, FILTER_VALIDATE_INT);
            if ($id && $id > 0) {
                $stmt->execute([$index, $id]);
            }
        }
        $pdo->commit();

        echo json_encode(['success' => true, 'message' => 'Urutan galeri berhasil disimpan.']);
        exit;
    }

    if ($method === 'POST' || $method === 'PUT') {
        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) {
            respondGalleryError(400, 'Data galeri tidak valid.');
        }

        $id = isset($input['id']) && $input['id'] !== '' ? filter_var($input['id'], FILTER_VALIDATE_INT) : null;
        $title = trim((string) ($input['title'] ?? ''));
        $category = trim((string) ($input['category'] ?? ''));
        $imageUrl = trim((string) ($input['image_url'] ?? ''));
        $caption = trim((string) ($input['caption'] ?? ''));
        $location = trim((string) ($input['location'] ?? ''));
        $sortOrder = max(0, (int) ($input['sort_order'] ?? 0));
        $categories = ['Event', 'Cafe', 'Home', 'Product'];

        if ($title === '' || mb_strlen($title) > 150) {
            respondGalleryError(400, 'Judul galeri wajib diisi (maksimal 150 karakter).');
        }
        if (!in_array($category, $categories, true)) {
            respondGalleryError(400, 'Kategori galeri tidak valid.');
        }
        if (!isSafeAssetUrl($imageUrl, true) || strlen($imageUrl) > 255) {
            respondGalleryError(400, 'URL foto galeri tidak valid.');
        }
        if (mb_strlen($location) > 150) {
            respondGalleryError(400, 'Lokasi maksimal 150 karakter.');
        }
        if ($id !== null && (!$id || $id < 1)) {
            respondGalleryError(400, 'ID galeri tidak valid.');
        }

        if ($id !== null) {
            $stmt = $pdo->prepare(
                'UPDATE gallery SET title = ?, category = ?, image_url = ?, caption = ?, location = ?, sort_order = ? WHERE id = ?'
            );
            $stmt->execute([$title, $category, $imageUrl, $caption, $location, $sortOrder, $id]);
            $galleryId = $id;
        } else {
            $stmt = $pdo->prepare(
                'INSERT INTO gallery (title, category, image_url, caption, location, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([$title, $category, $imageUrl, $caption, $location, $sortOrder]);
            $galleryId = (int) $pdo->lastInsertId();
        }

        $savedStmt = $pdo->prepare('SELECT * FROM gallery WHERE id = ?');
        $savedStmt->execute([$galleryId]);
        $saved = $savedStmt->fetch();
        if (!$saved) {
            respondGalleryError(404, 'Data galeri tidak ditemukan.');
        }

        echo json_encode(['success' => true, 'data' => $saved], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'DELETE') {
        $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id < 1) {
            respondGalleryError(400, 'ID galeri tidak valid.');
        }

        $stmt = $pdo->prepare('DELETE FROM gallery WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            respondGalleryError(404, 'Data galeri tidak ditemukan.');
        }

        echo json_encode(['success' => true, 'message' => 'Foto galeri berhasil dihapus.']);
        exit;
    }

    respondGalleryError(405, 'Method not allowed.');
} catch (PDOException $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('gallery.php error: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Operasi galeri gagal disimpan.']);
}
