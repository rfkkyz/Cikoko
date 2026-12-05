<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/admin_auth.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

requireAdmin($pdo);

try {
    $stmt = $pdo->query('SELECT key_name, value_text FROM site_settings');
    $settings = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
    unset($settings['admin_user']);
    echo json_encode(['success' => true, 'data' => $settings], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    error_log('all_settings.php error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Gagal memuat seluruh pengaturan.']);
}
