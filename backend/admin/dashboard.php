<?php
$dbPath = __DIR__ . '/../api/db.php';
if (!file_exists($dbPath)) {
    $dbPath = __DIR__ . '/../db.php';
}
require_once $dbPath;
startSecureSession();

if (empty($_SESSION['admin_id'])) {
    header('Location: login.php');
    exit;
}

header('Location: /?admin=1');
exit;
