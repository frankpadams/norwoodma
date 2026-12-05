<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    header('Allow: GET');
    exit;
}

// Fixed endpoint and fixed Norwood search area: this relay cannot be used as a proxy for arbitrary URLs.
$url = 'https://api.adsb.lol/v2/lat/42.1945/lon/-71.1990/dist/15';
$cachePath = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'norwood-aircraft-feed-v1.json';
$lockPath = $cachePath . '.lock';
$cacheSeconds = 180;

$lock = @fopen($lockPath, 'c');
if ($lock === false || !flock($lock, LOCK_EX)) {
    http_response_code(503);
    echo json_encode(['error' => 'Aircraft data is temporarily unavailable.']);
    exit;
}

$cached = @file_get_contents($cachePath);
if (is_string($cached) && strlen($cached) > 0 && (time() - (int) @filemtime($cachePath)) < $cacheSeconds) {
    flock($lock, LOCK_UN);
    fclose($lock);
    echo $cached;
    exit;
}

$body = false;
$status = 0;
$retryAfter = null;
if (function_exists('curl_init')) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 3,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_HTTPHEADER => ['Accept: application/json'],
        CURLOPT_USERAGENT => 'Norwood.ma live aircraft map',
        CURLOPT_HEADERFUNCTION => static function ($curl, string $line) use (&$retryAfter): int {
            if (preg_match('/^Retry-After:\\s*(\\d+)/i', trim($line), $match)) {
                $retryAfter = (int) $match[1];
            }
            return strlen($line);
        },
    ]);
    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
} else {
    $context = stream_context_create([
        'http' => [
            'method' => 'GET',
            'timeout' => 12,
            'ignore_errors' => true,
            'header' => "Accept: application/json\r\nUser-Agent: Norwood.ma live aircraft map\r\n",
        ],
    ]);
    $body = @file_get_contents($url, false, $context);
    foreach ($http_response_header ?? [] as $header) {
        if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $match)) {
            $status = (int) $match[1];
        }
    }
}

$data = is_string($body) ? json_decode($body, true) : null;
if ($status < 200 || $status >= 300 || !is_array($data) || !isset($data['ac']) || !is_array($data['ac'])) {
    flock($lock, LOCK_UN);
    fclose($lock);
    http_response_code($status === 429 ? 429 : 502);
    if ($status === 429) header('Retry-After: ' . max(180, min(86400, $retryAfter ?? 180)));
    echo json_encode(['error' => 'ADSB.lol aircraft data is temporarily unavailable.']);
    exit;
}

$cleanBody = json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
if (is_string($cleanBody)) {
    $temporary = $cachePath . '.' . bin2hex(random_bytes(6)) . '.tmp';
    if (@file_put_contents($temporary, $cleanBody, LOCK_EX) !== false) {
        @rename($temporary, $cachePath);
    }
    echo $cleanBody;
} else {
    http_response_code(502);
    echo json_encode(['error' => 'Aircraft data could not be encoded.']);
}

flock($lock, LOCK_UN);
fclose($lock);
