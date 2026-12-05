<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method !== 'GET') {
    require_once __DIR__ . '/admin_auth.php';
    requireAdmin($pdo);
}

try {
    if ($method === 'GET') {
        $stmt = $pdo->query(
            "SELECT c.*,
                    CASE
                        WHEN c.slug = 'all' THEN (SELECT COUNT(*) FROM products)
                        ELSE (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id)
                    END AS product_count
             FROM categories c
             ORDER BY c.id ASC"
        );
        $categories = $stmt->fetchAll();

        echo json_encode([
            'success' => true,
            'data' => $categories,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'POST' || $method === 'PUT') {
        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Data kategori tidak valid.']);
            exit;
        }

        $id = isset($input['id']) && $input['id'] !== '' ? filter_var($input['id'], FILTER_VALIDATE_INT) : null;
        $name = trim((string) ($input['name'] ?? ''));
        $slug = strtolower(trim((string) ($input['slug'] ?? '')));
        if ($slug === '' && $name !== '') {
            $slug = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($name)), '-');
        }
        $description = trim((string) ($input['description'] ?? ''));
        $icon = trim((string) ($input['icon'] ?? 'Sofa'));

        if ($name === '' || mb_strlen($name) > 100) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Nama kategori wajib diisi (maksimal 100 karakter).']);
            exit;
        }
        if ($slug === '' || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) || mb_strlen($slug) > 100) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Slug kategori tidak valid.']);
            exit;
        }

        if ($id) {
            $stmt = $pdo->prepare('UPDATE categories SET name = ?, slug = ?, description = ?, icon = ? WHERE id = ?');
            $stmt->execute([$name, $slug, $description, $icon, $id]);
            $catId = $id;
        } else {
            $stmt = $pdo->prepare('INSERT INTO categories (name, slug, description, icon) VALUES (?, ?, ?, ?)');
            $stmt->execute([$name, $slug, $description, $icon]);
            $catId = (int) $pdo->lastInsertId();
        }

        $savedStmt = $pdo->prepare('SELECT * FROM categories WHERE id = ?');
        $savedStmt->execute([$catId]);
        echo json_encode(['success' => true, 'data' => $savedStmt->fetch()], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'DELETE') {
        $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id < 1) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'ID kategori tidak valid.']);
            exit;
        }

        $catStmt = $pdo->prepare('SELECT slug FROM categories WHERE id = ?');
        $catStmt->execute([$id]);
        $slug = $catStmt->fetchColumn();
        if (!$slug) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Kategori tidak ditemukan.']);
            exit;
        }
        if ($slug === 'all') {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Kategori Semua Produk tidak dapat dihapus.']);
            exit;
        }

        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
        $countStmt->execute([$id]);
        if ((int) $countStmt->fetchColumn() > 0) {
            http_response_code(409);
            echo json_encode(['success' => false, 'message' => 'Kategori masih digunakan oleh produk. Pindahkan produk terlebih dahulu.']);
            exit;
        }

        $pdo->prepare('DELETE FROM categories WHERE id = ?')->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Kategori berhasil dihapus.']);
        exit;
    }

    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        http_response_code(409);
        echo json_encode(['success' => false, 'message' => 'Slug kategori sudah digunakan.']);
        exit;
    }
    error_log('categories.php error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Gagal memproses data kategori.']);
}
