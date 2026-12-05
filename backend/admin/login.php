<?php
$dbPath = __DIR__ . '/../api/db.php';
if (!file_exists($dbPath)) {
    $dbPath = __DIR__ . '/../db.php';
}
require_once $dbPath;
startSecureSession();
header('Content-Type: text/html; charset=utf-8');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');

if (empty($_SESSION['login_csrf']) || !is_string($_SESSION['login_csrf'])) {
    $_SESSION['login_csrf'] = bin2hex(random_bytes(32));
}

$now = time();
$windowSeconds = 300;
$maxAttempts = 5;
$_SESSION['login_attempts'] = array_values(array_filter(
    is_array($_SESSION['login_attempts'] ?? null) ? $_SESSION['login_attempts'] : [],
    function ($ts) use ($now, $windowSeconds) {
        return ($now - (int) $ts) < $windowSeconds;
    }
));

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $postedCsrf = (string) ($_POST['_csrf'] ?? '');
    if ($postedCsrf === '' || !hash_equals($_SESSION['login_csrf'], $postedCsrf)) {
        http_response_code(403);
        $error = 'Sesi formulir kedaluwarsa. Muat ulang halaman dan coba lagi.';
    } elseif (count($_SESSION['login_attempts']) >= $maxAttempts) {
        http_response_code(429);
        $error = 'Terlalu banyak percobaan login gagal. Silakan tunggu 5 menit lagi.';
    } else {
        $username = trim((string) ($_POST['username'] ?? ''));
        $password = (string) ($_POST['password'] ?? '');
        try {
            $stmt = $pdo->prepare('SELECT id, username, password_hash FROM admin_users WHERE username = ? LIMIT 1');
            $stmt->execute([$username]);
            $admin = $stmt->fetch();
            if ($admin && password_verify($password, $admin['password_hash'])) {
                session_regenerate_id(true);
                $_SESSION['admin_id'] = (int) $admin['id'];
                $_SESSION['admin_username'] = $admin['username'];
                $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
                $_SESSION['login_attempts'] = [];
                header('Location: dashboard.php');
                exit;
            }
            $_SESSION['login_attempts'][] = $now;
            $error = 'Username atau password salah.';
        } catch (PDOException $e) {
            error_log('Admin login error: ' . $e->getMessage());
            http_response_code(500);
            $error = 'Akun admin belum dikonfigurasi. Jalankan migrasi admin_users.sql terlebih dahulu.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Login Admin - Cikoko Collection</title>
    <style>
        :root {
            color-scheme: light;
            font-family: "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif;
            color: #24211b;
            background: #fffdf5;
            font-synthesis: none;
            text-rendering: optimizeLegibility;
            -webkit-font-smoothing: antialiased;
        }
        * { box-sizing: border-box; }
        body {
            min-width: 320px;
            min-height: 100vh;
            min-height: 100svh;
            margin: 0;
            display: grid;
            place-items: center;
            overflow-x: hidden;
            padding: 32px 18px;
            background:
                radial-gradient(ellipse at 12% 12%, rgba(251, 191, 36, .18), transparent 34%),
                radial-gradient(ellipse at 90% 88%, rgba(217, 119, 6, .10), transparent 30%),
                #fffdf5;
        }
        .decoration {
            position: fixed;
            z-index: 0;
            width: 290px;
            aspect-ratio: 1;
            border: 1px solid rgba(217, 119, 6, .14);
            border-radius: 50%;
            pointer-events: none;
        }
        .decoration::after {
            position: absolute;
            inset: 18px;
            border: 1px solid rgba(217, 119, 6, .10);
            border-radius: inherit;
            content: "";
        }
        .decoration-top { top: -190px; left: -125px; }
        .decoration-bottom { right: -170px; bottom: -205px; width: 390px; }
        .login {
            position: relative;
            z-index: 1;
            width: min(100%, 440px);
            padding: 42px;
            border: 1px solid rgba(120, 87, 30, .12);
            border-radius: 28px;
            background: rgba(255, 255, 255, .88);
            box-shadow: 0 24px 70px rgba(77, 58, 20, .12), 0 3px 12px rgba(77, 58, 20, .05);
            backdrop-filter: blur(12px);
        }
        .brand {
            display: flex;
            justify-content: center;
            margin: 0 0 22px;
        }
        .brand img {
            display: block;
            width: 82px;
            height: 82px;
            border: 4px solid #fff;
            border-radius: 25px;
            object-fit: cover;
            box-shadow: 0 8px 22px rgba(120, 87, 30, .16);
        }
        .login h1 {
            margin: 0;
            text-align: center;
            font-size: clamp(1.7rem, 6vw, 2rem);
            font-weight: 800;
            letter-spacing: -.055em;
        }
        .intro {
            margin: 9px 0 28px;
            color: #787166;
            text-align: center;
            font-size: .92rem;
            letter-spacing: .04em;
        }
        .form-fields { display: grid; gap: 15px; }
        .field-label {
            display: block;
            margin: 0 0 8px 2px;
            color: #49443a;
            font-size: .82rem;
            font-weight: 700;
        }
        .input-wrap {
            display: flex;
            min-height: 58px;
            align-items: center;
            gap: 12px;
            padding: 0 15px;
            border: 1px solid #e8e2d5;
            border-radius: 15px;
            background: #fffefa;
            transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
        }
        .input-wrap:focus-within {
            border-color: #eab308;
            background: #fff;
            box-shadow: 0 0 0 4px rgba(234, 179, 8, .14);
        }
        .input-icon {
            flex: 0 0 auto;
            width: 20px;
            height: 20px;
            color: #8a7952;
        }
        .input-wrap input {
            width: 100%;
            min-width: 0;
            height: 54px;
            padding: 0;
            border: 0;
            outline: 0;
            background: transparent;
            color: #24211b;
            font: inherit;
            font-size: .94rem;
        }
        .input-wrap input::placeholder { color: #a49d90; }
        .password-toggle {
            flex: 0 0 auto;
            padding: 7px 2px 7px 8px;
            border: 0;
            background: transparent;
            color: #776b53;
            font: inherit;
            font-size: .78rem;
            font-weight: 700;
            cursor: pointer;
        }
        .password-toggle:hover { color: #9a6500; }
        .password-toggle:focus-visible,
        .submit:focus-visible {
            outline: 3px solid rgba(180, 118, 0, .45);
            outline-offset: 3px;
        }
        .error {
            margin: 0 0 17px;
            padding: 12px 14px;
            border: 1px solid #fecaca;
            border-radius: 12px;
            background: #fef2f2;
            color: #b42318;
            font-size: .88rem;
            line-height: 1.5;
        }
        .submit {
            display: flex;
            width: 100%;
            min-height: 58px;
            align-items: center;
            justify-content: center;
            gap: 10px;
            margin-top: 21px;
            padding: 12px 18px;
            border: 0;
            border-radius: 16px;
            background: linear-gradient(105deg, #fbbf24, #f59e0b);
            box-shadow: 0 10px 24px rgba(217, 119, 6, .24);
            color: #211a0d;
            font: inherit;
            font-size: .98rem;
            font-weight: 800;
            cursor: pointer;
            transition: transform .18s ease, box-shadow .18s ease, filter .18s ease;
        }
        .submit:hover {
            transform: translateY(-1px);
            box-shadow: 0 13px 28px rgba(217, 119, 6, .30);
            filter: saturate(1.08);
        }
        .submit:active { transform: translateY(0); }
        .submit svg { width: 19px; height: 19px; }
        .support {
            margin: 22px 0 0;
            color: #837b6e;
            text-align: center;
            font-size: .78rem;
            line-height: 1.6;
        }
        .support strong { color: #5c4b2b; }
        .divider {
            display: flex;
            align-items: center;
            gap: 12px;
            margin: 23px 0 14px;
            color: #a19a8c;
            font-size: .68rem;
            font-weight: 700;
            letter-spacing: .15em;
            text-transform: uppercase;
        }
        .divider::before,
        .divider::after {
            height: 1px;
            flex: 1;
            background: #eee8dc;
            content: "";
        }
        .brand-name {
            margin: 0;
            color: #8b7b59;
            text-align: center;
            font-size: .7rem;
            font-weight: 800;
            letter-spacing: .24em;
        }
        @media (max-width: 480px) {
            body { padding: 20px 14px; }
            .login { padding: 32px 24px; border-radius: 24px; }
            .decoration { width: 220px; }
        }
        @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
        }
    </style>
</head>
<body>
<div class="decoration decoration-top" aria-hidden="true"></div>
<div class="decoration decoration-bottom" aria-hidden="true"></div>
<div class="login">
    <div class="brand">
        <img src="logo.png" alt="Logo Cikoko Collection" width="82" height="82">
    </div>
    <h1>Selamat Datang</h1>
    <p class="intro">Masuk untuk mengelola Cikoko Collection</p>
    <?php if (!empty($error)): ?>
        <div class="error" role="alert"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div>
    <?php endif; ?>
    <form method="POST" action="">
        <input type="hidden" name="_csrf" value="<?= htmlspecialchars($_SESSION['login_csrf'], ENT_QUOTES, 'UTF-8') ?>">
        <div class="form-fields">
            <div>
                <label class="field-label" for="username">Username</label>
                <div class="input-wrap">
                    <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <circle cx="12" cy="8" r="4"></circle>
                        <path d="M4.5 20a7.5 7.5 0 0 1 15 0v1h-15z"></path>
                    </svg>
                    <input id="username" type="text" name="username" autocomplete="username" placeholder="Masukkan username" required autofocus>
                </div>
            </div>
            <div>
                <label class="field-label" for="password">Password</label>
                <div class="input-wrap">
                    <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <rect x="4" y="10" width="16" height="11" rx="2"></rect>
                        <path d="M8 10V7a4 4 0 0 1 8 0v3"></path>
                        <path d="M12 14v3"></path>
                    </svg>
                    <input id="password" type="password" name="password" autocomplete="current-password" placeholder="Masukkan password" required>
                    <button class="password-toggle" type="button" aria-controls="password" aria-label="Tampilkan password" aria-pressed="false">Tampilkan</button>
                </div>
            </div>
        </div>
        <button class="submit" type="submit">
            <span>Masuk ke Admin</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6"></path>
            </svg>
        </button>
    </form>
    <div class="divider">Area Admin</div>
    <p class="brand-name">CIKOKO COLLECTION</p>
    <p class="support">Lupa password? <strong>Hubungi pengelola toko.</strong></p>
</div>
<script>
    const passwordInput = document.getElementById('password');
    const passwordToggle = document.querySelector('.password-toggle');
    passwordToggle.addEventListener('click', () => {
        const isVisible = passwordInput.type === 'text';
        passwordInput.type = isVisible ? 'password' : 'text';
        passwordToggle.textContent = isVisible ? 'Tampilkan' : 'Sembunyikan';
        passwordToggle.setAttribute('aria-label', isVisible ? 'Tampilkan password' : 'Sembunyikan password');
        passwordToggle.setAttribute('aria-pressed', String(!isVisible));
    });
</script>
</body>
</html>
