<?php
require_once __DIR__ . '/db.php';

function respondSiteMediaError($status, $message) {
    http_response_code($status);
    echo json_encode(['success' => false, 'message' => $message]);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $fileName = $_GET['file'] ?? '';
    if (!is_string($fileName) || !preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/i', $fileName)) {
        respondSiteMediaError(400, 'Nama foto tidak valid.');
    }

    $directory = __DIR__ . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'site-content';
    $realDirectory = realpath($directory);
    $realPath = realpath($directory . DIRECTORY_SEPARATOR . $fileName);
    if (!$realDirectory || !$realPath || strpos($realPath, $realDirectory . DIRECTORY_SEPARATOR) !== 0 || !is_file($realPath)) {
        respondSiteMediaError(404, 'Foto konten tidak ditemukan.');
    }

    $fileInfo = new finfo(FILEINFO_MIME_TYPE);
    $mimeType = $fileInfo->file($realPath);
    if (!in_array($mimeType, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        respondSiteMediaError(415, 'Format foto konten tidak didukung.');
    }

    header('Content-Type: ' . $mimeType);
    header('Content-Length: ' . filesize($realPath));
    header('Cache-Control: public, max-age=86400');
    header('X-Content-Type-Options: nosniff');
    readfile($realPath);
    exit;
}

if ($method !== 'POST') {
    respondSiteMediaError(405, 'Method not allowed.');
}

require_once __DIR__ . '/admin_auth.php';
requireAdmin($pdo);

if (!isset($_FILES['image']) || !is_array($_FILES['image'])) {
    respondSiteMediaError(400, 'Pilih satu foto untuk diunggah.');
}

$upload = $_FILES['image'];
if ($upload['error'] !== UPLOAD_ERR_OK) {
    respondSiteMediaError(400, 'Foto gagal diunggah. Pastikan ukuran maksimal 2 MB.');
}
if ((int) $upload['size'] > 2 * 1024 * 1024) {
    respondSiteMediaError(400, 'Ukuran foto maksimal 2 MB.');
}

$fileInfo = new finfo(FILEINFO_MIME_TYPE);
$mimeType = $fileInfo->file($upload['tmp_name']);
$mimeExtensions = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
];
if (!isset($mimeExtensions[$mimeType]) || !getimagesize($upload['tmp_name'])) {
    respondSiteMediaError(400, 'Foto harus berformat JPG, PNG, atau WebP.');
}

$directory = __DIR__ . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'site-content';
if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
    respondSiteMediaError(500, 'Folder penyimpanan foto konten tidak dapat dibuat.');
}

$fileName = bin2hex(random_bytes(16)) . '.' . $mimeExtensions[$mimeType];
$destination = $directory . DIRECTORY_SEPARATOR . $fileName;
if (!move_uploaded_file($upload['tmp_name'], $destination)) {
    respondSiteMediaError(500, 'Foto konten gagal disimpan.');
}

echo json_encode([
    'success' => true,
    'image_url' => '/api/site_media.php?file=' . $fileName,
]);
