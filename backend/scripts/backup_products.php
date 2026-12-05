<?php
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Forbidden: CLI only.');
}
require_once __DIR__ . '/../api/db.php';

$pdo->exec('DROP TABLE IF EXISTS products_backup');
$pdo->exec('CREATE TABLE products_backup LIKE products');
$pdo->exec('INSERT INTO products_backup SELECT * FROM products');

echo "Backup completed: products_backup now contains a copy of products.\n";
