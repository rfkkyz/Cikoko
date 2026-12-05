<?php
$dbPath = __DIR__ . '/../api/db.php';
if (!file_exists($dbPath)) {
    $dbPath = __DIR__ . '/../db.php';
}
require_once $dbPath;
startSecureSession();

$_SESSION = [];

if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires' => time() - 42000,
        'path' => $params['path'] ?: '/',
        'domain' => $params['domain'] ?? '',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

session_destroy();
header('Location: login.php');
exit;
