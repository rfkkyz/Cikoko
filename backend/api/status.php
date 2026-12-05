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
    $dbName = (string) $pdo->query("SELECT DATABASE()")->fetchColumn();
    $stmt = $pdo->query("SHOW TABLES");
    $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);

    $product_count = (int) $pdo->query("SELECT COUNT(*) FROM products")->fetchColumn();
    $order_count = (int) $pdo->query("SELECT COUNT(*) FROM orders")->fetchColumn();

    echo json_encode([
        'success' => true,
        'database' => $dbName ?: 'cikoko_collection',
        'status' => 'connected',
        'tables_count' => count($tables),
        'tables' => $tables,
        'product_count' => $product_count,
        'order_count' => $order_count,
        'php_version' => PHP_VERSION,
        'server_time' => date('Y-m-d H:i:s'),
    ]);
} catch (Exception $e) {
    error_log('status.php error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'database' => 'cikoko_collection',
        'status' => 'error',
        'message' => 'Gagal memeriksa status database.',
    ]);
}
