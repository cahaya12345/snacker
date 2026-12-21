<?php

/**
 * Router entry point for PHP's built-in web server (Wasmer Edge / CLI server).
 * Serves existing static files directly from `public/` and routes all Laravel
 * requests cleanly through `public/index.php`.
 */

$publicPath = __DIR__ . '/public';
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');

if ($uri !== '/' && is_file($publicPath . $uri)) {
    return false;
}

require_once $publicPath . '/index.php';
