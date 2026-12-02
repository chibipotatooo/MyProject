<?php
declare(strict_types=1);

$root = realpath(__DIR__);
$requestPath = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
$target = realpath($root . DIRECTORY_SEPARATOR . ltrim(str_replace('/', DIRECTORY_SEPARATOR, $requestPath), DIRECTORY_SEPARATOR));

if ($root === false || $target === false || stripos($target, $root . DIRECTORY_SEPARATOR) !== 0) {
    http_response_code(404);
    exit;
}

$relativePath = strtolower(substr($target, strlen($root) + 1));
$blockedDirectories = ['config', 'database', 'scripts', 'node_modules', 'android', 'android-webview-backup', 'www', '.git'];
foreach ($blockedDirectories as $directory) {
    if ($relativePath === $directory || strpos($relativePath, $directory . DIRECTORY_SEPARATOR) === 0) {
        http_response_code(404);
        exit;
    }
}

if (preg_match('/(^|[\\\\\\/])\./', $relativePath) || preg_match('/\.(env|sql|md|mjs)$/i', $relativePath)) {
    http_response_code(404);
    exit;
}

if (is_file($target)) {
    return false;
}

http_response_code(404);
exit;
