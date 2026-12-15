<?php
declare(strict_types=1);

/**
 * The booking page calls this when a submit failed in a way the server never saw: the connection dropped,
 * timed out, or something in front of PHP answered with an error page. It only ever writes to the problem log.
 */

require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/problem-log.php';

header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    cms_json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
}

$raw = file_get_contents('php://input', false, null, 0, 8193);
if (!is_string($raw) || $raw === '' || strlen($raw) > 8192) {
    cms_json_response(['ok' => false, 'error' => 'Invalid report.'], 400);
}
$body = json_decode($raw, true);
if (!is_array($body)) {
    cms_json_response(['ok' => false, 'error' => 'Invalid report.'], 400);
}

$ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
if (!cms_problem_rate_ok($ip)) {
    cms_json_response(['ok' => false, 'error' => 'Too many reports.'], 429);
}

$kind = (string) ($body['kind'] ?? '');
if (!in_array($kind, ['network', 'timeout', 'response'], true)) {
    $kind = 'network';
}
$contact = isset($body['contact']) && is_array($body['contact']) ? $body['contact'] : [];

$ref = cms_problem_log(
    'booking',
    $kind,
    (string) ($body['message'] ?? 'The booking did not reach the server.'),
    [
        'contact' => [
            'name' => (string) ($contact['name'] ?? ''),
            'phone' => (string) ($contact['phone'] ?? ''),
            'email' => (string) ($contact['email'] ?? ''),
        ],
        'category' => (string) ($body['category'] ?? ''),
        'event_date' => (string) ($body['event_date'] ?? ''),
        'http_status' => (int) ($body['status'] ?? 0),
        'reply_start' => (string) ($body['reply_start'] ?? ''),
        'screenshot_kb' => (int) ($body['screenshot_kb'] ?? 0),
        'reported_by' => 'browser',
    ],
    isset($body['ref']) ? (string) $body['ref'] : null,
);

cms_json_response(['ok' => true, 'ref' => $ref]);
