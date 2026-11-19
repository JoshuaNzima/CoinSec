<?php

/**
 * Laravel - PHP Built-In Development Server Router
 *
 * Serves static files from /public directly and forwards
 * everything else to the Laravel front controller.
 */

$publicPath = __DIR__ . '/public';

if (is_dir($publicPath) && is_file($publicPath . $_SERVER['SCRIPT_NAME'])) {
    return false;
}

require $publicPath . '/index.php';
