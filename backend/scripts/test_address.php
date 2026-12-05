<?php
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Forbidden: CLI only.');
}
require_once __DIR__ . '/../api/db.php';

$stmt = $pdo->prepare('SELECT value_text FROM site_settings WHERE key_name = ? LIMIT 1');
$stmt->execute(['address']);
echo 'Address: ' . ($stmt->fetchColumn() ?: '(not set)') . "\n";
