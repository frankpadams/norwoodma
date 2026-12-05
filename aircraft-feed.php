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

function distanceFromNorwoodNm(float $latitude, float $longitude): float
{
    $earthRadiusNm = 3440.065;
    $norwoodLatitude = deg2rad(42.1945);
    $norwoodLongitude = deg2rad(-71.1990);
    $aircraftLatitude = deg2rad($latitude);
    $aircraftLongitude = deg2rad($longitude);
    $latitudeDelta = $aircraftLatitude - $norwoodLatitude;
    $longitudeDelta = $aircraftLongitude - $norwoodLongitude;
    $a = sin($latitudeDelta / 2) ** 2
        + cos($norwoodLatitude) * cos($aircraftLatitude) * sin($longitudeDelta / 2) ** 2;
    return 2 * $earthRadiusNm * asin(min(1.0, sqrt($a)));
}

function displayedAircraftCount(array $data): int
{
    $count = 0;
    foreach ($data['ac'] ?? [] as $aircraft) {
        if (!is_array($aircraft) || !is_numeric($aircraft['lat'] ?? null) || !is_numeric($aircraft['lon'] ?? null)) {
            continue;
        }
        $age = $aircraft['seen_pos'] ?? null;
        if (is_numeric($age) && (float) $age > 180) {
            continue;
        }
        if (distanceFromNorwoodNm((float) $aircraft['lat'], (float) $aircraft['lon']) > 15) {
            continue;
        }
        $count++;
    }
    return $count;
}

function refreshSeconds(array $data): int
{
    $now = new DateTimeImmutable('now', new DateTimeZone('America/New_York'));
    $hour = (int) $now->format('G');
    $awakeHours = $hour >= 6 && $hour < 22;
    $busy = displayedAircraftCount($data) >= 8;

    if ($awakeHours) {
        return $busy ? 150 : 300;
    }
    return $busy ? 300 : 480;
}

// Fixed regional endpoint; callers cannot proxy arbitrary URLs or locations.
$url = 'https://api.adsb.lol/v2/point/42.1945/-71.1990/250';
$cachePath = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'norwood-aircraft-feed-v2.json';
$lockPath = $cachePath . '.lock';

$lock = @fopen($lockPath, 'c');
if ($lock === false || !flock($lock, LOCK_EX)) {
    http_response_code(503);
    echo json_encode(['error' => 'Aircraft data is temporarily unavailable.']);
    exit;
}

$cached = @file_get_contents($cachePath);
$cachedData = is_string($cached) ? json_decode($cached, true) : null;
if (is_string($cached) && strlen($cached) > 0 && is_array($cachedData) && isset($cachedData['ac']) && is_array($cachedData['ac'])) {
    $cacheSeconds = refreshSeconds($cachedData);
    if ((time() - (int) @filemtime($cachePath)) < $cacheSeconds) {
        header('X-Aircraft-Refresh-After: ' . $cacheSeconds);
        flock($lock, LOCK_UN);
        fclose($lock);
        echo $cached;
        exit;
    }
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
        if (preg_match('/^HTTP\\/\\S+\\s+(\\d{3})/', $header, $match)) {
            $status = (int) $match[1];
        } elseif (preg_match('/^Retry-After:\\s*(\\d+)/i', $header, $match)) {
            $retryAfter = (int) $match[1];
        }
    }
}

$data = is_string($body) ? json_decode($body, true) : null;
if ($status < 200 || $status >= 300 || !is_array($data) || !isset($data['ac']) || !is_array($data['ac'])) {
    flock($lock, LOCK_UN);
    fclose($lock);
    http_response_code($status === 429 ? 429 : 502);
    if ($status === 429) {
        header('Retry-After: ' . max(180, min(86400, $retryAfter ?? 180)));
    }
    echo json_encode(['error' => 'ADSB.lol aircraft data is temporarily unavailable.']);
    exit;
}

$cleanBody = json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
if (is_string($cleanBody)) {
    $cacheSeconds = refreshSeconds($data);
    header('X-Aircraft-Refresh-After: ' . $cacheSeconds);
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
