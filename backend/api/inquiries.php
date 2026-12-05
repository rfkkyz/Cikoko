<?php
require_once __DIR__ . '/db.php';

function ensureInquiryColumns(PDO $pdo) {
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;
    $columns = $pdo->query("SHOW COLUMNS FROM inquiries")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('status', $columns, true)) {
        $pdo->exec("ALTER TABLE inquiries ADD COLUMN status varchar(30) NOT NULL DEFAULT 'unread' AFTER message");
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    ensureInquiryColumns($pdo);

    if ($method === 'POST') {
        $raw = file_get_contents('php://input');
        $data = json_decode($raw, true);
        if (!is_array($data)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Payload JSON tidak valid.']);
            exit;
        }

        $name = trim((string) ($data['name'] ?? ''));
        $phone = trim((string) ($data['phone'] ?? ''));
        $email = trim((string) ($data['email'] ?? ''));
        $service_interest = trim((string) ($data['service_interest'] ?? 'Konsultasi Produk'));
        $message = trim((string) ($data['message'] ?? ''));

        if ($name === '' || $phone === '' || $message === '') {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Nama, nomor telepon, dan pesan wajib diisi.']);
            exit;
        }
        if (mb_strlen($name) > 150 || mb_strlen($phone) > 50 || mb_strlen($service_interest) > 100 || mb_strlen($message) > 5000) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Panjang pesan atau data melebihi batas maksimum.']);
            exit;
        }
        if ($email !== '' && (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 150)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Format alamat email tidak valid.']);
            exit;
        }

        $stmt = $pdo->prepare("INSERT INTO inquiries (name, phone, email, service_interest, message, status) VALUES (?, ?, ?, ?, ?, 'unread')");
        $stmt->execute([$name, $phone, $email !== '' ? $email : null, $service_interest, $message]);

        http_response_code(201);
        echo json_encode([
            'success' => true,
            'message' => 'Pesan/pertanyaan Anda telah berhasil tersimpan di sistem!',
            'inquiry_id' => (int) $pdo->lastInsertId(),
        ]);
        exit;
    }

    require_once __DIR__ . '/admin_auth.php';
    requireAdmin($pdo);

    if ($method === 'GET') {
        $limit = isset($_GET['limit']) ? max(1, min(300, (int) $_GET['limit'])) : 100;
        $stmt = $pdo->prepare("SELECT * FROM inquiries ORDER BY created_at DESC LIMIT ?");
        $stmt->bindValue(1, $limit, PDO::PARAM_INT);
        $stmt->execute();
        echo json_encode(['success' => true, 'data' => $stmt->fetchAll()], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $data = json_decode(file_get_contents('php://input'), true);
        if (!is_array($data)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Data pembaruan pesan tidak valid.']);
            exit;
        }
        $id = filter_var($data['id'] ?? ($_GET['id'] ?? null), FILTER_VALIDATE_INT);
        $status = strtolower(trim((string) ($data['status'] ?? '')));
        if (!$id || $id < 1 || !in_array($status, ['unread', 'read', 'replied'], true)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'ID atau status pesan tidak valid.']);
            exit;
        }

        $stmt = $pdo->prepare('UPDATE inquiries SET status = ? WHERE id = ?');
        $stmt->execute([$status, $id]);
        if ($stmt->rowCount() === 0) {
            $check = $pdo->prepare('SELECT id FROM inquiries WHERE id = ?');
            $check->execute([$id]);
            if (!$check->fetchColumn()) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Pesan tidak ditemukan.']);
                exit;
            }
        }

        $updated = $pdo->prepare('SELECT * FROM inquiries WHERE id = ?');
        $updated->execute([$id]);
        echo json_encode(['success' => true, 'data' => $updated->fetch()], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'DELETE') {
        $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id < 1) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'ID pesan tidak valid.']);
            exit;
        }
        $stmt = $pdo->prepare('DELETE FROM inquiries WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Pesan tidak ditemukan.']);
            exit;
        }
        echo json_encode(['success' => true, 'message' => 'Pesan berhasil dihapus.']);
        exit;
    }

    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
} catch (Exception $e) {
    error_log('inquiries.php error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Gagal memproses pesan masuk.']);
}
