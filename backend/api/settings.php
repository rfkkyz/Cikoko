<?php
require_once __DIR__ . '/db.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    $stmt = $pdo->query("SELECT key_name, value_text FROM site_settings");
    $rows = $stmt->fetchAll();
    $settings = [];
    foreach ($rows as $row) {
        $key = (string) ($row['key_name'] ?? '');
        if ($key === '' || strpos($key, 'admin_') === 0) {
            continue;
        }
        $settings[$key] = $row['value_text'];
    }

    echo json_encode([
        'success' => true,
        'data' => $settings,
    ], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    error_log('settings.php error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Gagal memuat pengaturan toko.']);
}
