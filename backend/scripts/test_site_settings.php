<?php
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Forbidden: CLI only.');
}
require_once __DIR__ . '/../api/db.php';

$stmt = $pdo->query('SELECT key_name, value_text FROM site_settings ORDER BY key_name ASC');
foreach ($stmt->fetchAll() as $row) {
    echo $row['key_name'] . ' = ' . $row['value_text'] . "\n";
}
