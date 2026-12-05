<?php
if (!function_exists('isHttpsRequest')) {
    function isHttpsRequest() {
        if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
            return true;
        }
        if (isset($_SERVER['SERVER_PORT']) && (int) $_SERVER['SERVER_PORT'] === 443) {
            return true;
        }
        if (!empty($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string) $_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https') {
            return true;
        }
        return false;
    }
}

if (!function_exists('startSecureSession')) {
    function startSecureSession() {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        $cookieParams = session_get_cookie_params();
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => $cookieParams['path'] ?: '/',
            'domain' => $cookieParams['domain'] ?? '',
            'secure' => isHttpsRequest(),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

if (!function_exists('isSafeAssetUrl')) {
    function isSafeAssetUrl($url, $allowHttpExternal = false) {
        if (!is_string($url)) {
            return false;
        }
        $url = trim($url);
        if ($url === '' || strlen($url) > 500 || strpos($url, '..') !== false) {
            return false;
        }
        if (preg_match('#^/products/[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)*$#', $url)) {
            return true;
        }
        if (preg_match('#^/api/site_media\.php\?file=[a-f0-9]{32}\.(jpg|png|webp)$#i', $url)) {
            return true;
        }
        if (preg_match('#^/api/product_variants\.php\?image_id=[1-9][0-9]*$#', $url)) {
            return true;
        }
        if ($url === '/logo.png') {
            return true;
        }
        $parts = parse_url($url);
        if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
            return false;
        }
        $scheme = strtolower($parts['scheme']);
        $allowedSchemes = $allowHttpExternal ? ['https', 'http'] : ['https'];
        if (!in_array($scheme, $allowedSchemes, true)) {
            return false;
        }
        $host = strtolower($parts['host']);
        if (in_array($host, ['localhost', '127.0.0.1', '::1'], true)) {
            return false;
        }
        return true;
    }
}

if (PHP_SAPI !== 'cli') {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
        header('Access-Control-Allow-Credentials: true');
    } else {
        header('Access-Control-Allow-Origin: *');
    }
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-CSRF-Token');
    header('X-Content-Type-Options: nosniff');
    header('Content-Type: application/json; charset=utf-8');

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}

$host = getenv('CIKOKO_DB_HOST') ?: 'localhost';
$dbname = getenv('CIKOKO_DB_NAME') ?: 'cikoko_collection';
$username = getenv('CIKOKO_DB_USER') ?: 'root';
$password = getenv('CIKOKO_DB_PASS');
if ($password === false) {
    $password = '';
}

try {
    $pdo = new PDO("mysql:host={$host};dbname={$dbname};charset=utf8mb4", $username, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (PDOException $e) {
    error_log('Cikoko DB connection error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Gagal terkoneksi ke database. Pastikan layanan MySQL aktif.'
    ]);
    exit;
}
