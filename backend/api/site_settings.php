<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/admin_auth.php';
requireAdmin($pdo);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$jsonKeys = [
    'hero_content' => 'Konten Hero dan slide beranda dalam format JSON',
    'promo_content' => 'Konten banner promo dalam format JSON',
    'gallery_content' => 'Judul dan profil bagian galeri dalam format JSON',
    'services_content' => 'Judul dan tombol bagian layanan dalam format JSON',
    'store_status' => 'Mode status buka/tutup toko dalam format JSON',
];

$profileTextKeys = [
    'site_name' => 'Nama website dan brand resmi',
    'tagline' => 'Tagline utama',
    'address' => 'Alamat toko dan workshop',
    'phone' => 'Nomor telepon resmi',
    'whatsapp' => 'Nomor WhatsApp untuk pesanan',
    'instagram' => 'Akun Instagram resmi',
    'email' => 'Email bisnis resmi',
    'linktree' => 'Linktree pemesanan',
    'shopee' => 'Toko resmi di Shopee',
    'tokopedia' => 'Toko resmi di Tokopedia',
    'tiktok' => 'Akun TikTok resmi',
    'operational_hours' => 'Jam operasional dan fast response',
    'google_maps_url' => 'Tautan Google Maps lokasi toko',
    'bank_name' => 'Nama bank rekening pembayaran toko',
    'bank_account_number' => 'Nomor rekening transfer pembayaran',
    'bank_account_holder' => 'Nama pemilik rekening pembayaran',
    'qris_info' => 'Instruksi pembayaran QRIS / E-Wallet',
    'qris_image_url' => 'URL foto QRIS resmi toko',
];

$urlProfileKeys = ['linktree', 'shopee', 'tokopedia', 'tiktok', 'google_maps_url', 'qris_image_url'];

function validateSettingEntry($key, $value, array $jsonKeys, array $profileTextKeys, array $urlProfileKeys) {
    if (!is_string($key) || !is_string($value)) {
        return 'Format pengaturan tidak valid.';
    }
    if (isset($jsonKeys[$key])) {
        if (strlen($value) > 50000 || !is_object(json_decode($value))) {
            return 'Nilai konten harus berupa objek JSON yang valid.';
        }
        return null;
    }
    if (isset($profileTextKeys[$key])) {
        $trimmed = trim($value);
        if (mb_strlen($trimmed) > 1000) {
            return 'Nilai pengaturan terlalu panjang (maksimal 1000 karakter).';
        }
        if ($trimmed !== '' && in_array($key, $urlProfileKeys, true)) {
            if ($key === 'qris_image_url') {
                if (!isSafeAssetUrl($trimmed, true)) {
                    return 'URL gambar QRIS tidak valid.';
                }
            } else {
                $parts = parse_url($trimmed);
                if (!is_array($parts) || empty($parts['scheme']) || !in_array(strtolower($parts['scheme']), ['http', 'https'], true) || empty($parts['host'])) {
                    return 'Tautan ' . $key . ' harus diawali http:// atau https://';
                }
            }
        }
        if ($trimmed !== '' && $key === 'email' && !filter_var($trimmed, FILTER_VALIDATE_EMAIL)) {
            return 'Format email bisnis tidak valid.';
        }
        return null;
    }
    return 'Kunci pengaturan tidak diizinkan: ' . $key;
}

try {
    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT key_name, value_text FROM site_settings");
        $all = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
        $filtered = [];
        foreach ($all as $k => $v) {
            if (strpos((string) $k, 'admin_') === 0) {
                continue;
            }
            $filtered[$k] = $v;
        }
        echo json_encode(['success' => true, 'data' => $filtered], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'POST' || $method === 'PUT') {
        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Payload JSON tidak valid.']);
            exit;
        }

        $entries = [];
        if (isset($input['settings']) && is_array($input['settings'])) {
            foreach ($input['settings'] as $k => $v) {
                $entries[(string) $k] = is_string($v) ? $v : '';
            }
        } else {
            $key = $input['key'] ?? '';
            $value = $input['value'] ?? null;
            if (!is_string($key) || !is_string($value)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Konten yang dikirim tidak valid.']);
                exit;
            }
            $entries[$key] = $value;
        }

        if (empty($entries)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Tidak ada pengaturan untuk disimpan.']);
            exit;
        }

        foreach ($entries as $k => $v) {
            $err = validateSettingEntry($k, $v, $jsonKeys, $profileTextKeys, $urlProfileKeys);
            if ($err !== null) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => $err]);
                exit;
            }
        }

        $pdo->beginTransaction();
        $upsertStmt = $pdo->prepare(
            'INSERT INTO site_settings (key_name, value_text, description)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE value_text = VALUES(value_text)'
        );
        foreach ($entries as $k => $v) {
            $desc = $jsonKeys[$k] ?? ($profileTextKeys[$k] ?? '');
            $valToStore = isset($jsonKeys[$k]) ? $v : trim($v);
            $upsertStmt->execute([$k, $valToStore, $desc]);
        }
        $pdo->commit();

        echo json_encode(['success' => true, 'message' => 'Pengaturan website berhasil disimpan.']);
        exit;
    }

    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('site_settings.php error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Gagal menyimpan pengaturan website.']);
}
