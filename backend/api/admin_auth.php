<?php
if (!function_exists('startSecureSession')) {
    require_once __DIR__ . '/db.php';
}

function getOrCreateCsrfToken() {
    startSecureSession();
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function isAdminSessionValid($pdo = null) {
    startSecureSession();
    if (empty($_SESSION['admin_id'])) {
        return false;
    }

    if (!$pdo && isset($GLOBALS['pdo']) && $GLOBALS['pdo'] instanceof PDO) {
        $pdo = $GLOBALS['pdo'];
    }

    if ($pdo instanceof PDO) {
        try {
            $stmt = $pdo->prepare('SELECT id, username FROM admin_users WHERE id = ? LIMIT 1');
            $stmt->execute([(int) $_SESSION['admin_id']]);
            $admin = $stmt->fetch();
            if (!$admin) {
                $_SESSION = [];
                return false;
            }
            $_SESSION['admin_username'] = $admin['username'];
        } catch (Throwable $e) {
            return false;
        }
    }

    return true;
}

if (
    ($_SERVER['REQUEST_METHOD'] ?? '') === 'GET'
    && isset($_SERVER['SCRIPT_FILENAME'])
    && realpath($_SERVER['SCRIPT_FILENAME']) === __FILE__
) {
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');

    $authenticated = isAdminSessionValid($pdo ?? null);
    echo json_encode([
        'success' => true,
        'authenticated' => $authenticated,
        'username' => $authenticated ? ($_SESSION['admin_username'] ?? null) : null,
        'csrf_token' => $authenticated ? getOrCreateCsrfToken() : null,
    ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
    exit;
}

function requireAdmin($pdo = null) {
    if (!isAdminSessionValid($pdo)) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'message' => 'Sesi admin berakhir atau belum login. Silakan login kembali.',
        ]);
        exit;
    }

    $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    if (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        $secFetchSite = strtolower((string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? ''));
        if ($secFetchSite === 'cross-site') {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'message' => 'Permintaan lintas situs ditolak (CSRF).',
            ]);
            exit;
        }

        $expected = getOrCreateCsrfToken();
        $provided = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['_csrf'] ?? ''));
        if ($provided === '' || !hash_equals($expected, $provided)) {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'message' => 'Token keamanan (CSRF) tidak valid. Muat ulang halaman admin.',
            ]);
            exit;
        }
    }
}
