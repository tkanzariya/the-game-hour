<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/bookings-store.php';
require_once __DIR__ . '/../includes/problem-log.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    cms_json_response(['error' => 'Method not allowed'], 405);
}

/** What the visitor is told when the fault is on our side. */
const CMS_BOOKING_OUR_FAULT = 'We could not save your booking because of a problem on our side. Please try again in a minute. If it keeps happening, contact us and we will book it for you.';

// A crash that PHP cannot catch (out of memory and the like) still leaves a line in the log.
register_shutdown_function(static function (): void {
    $last = error_get_last();
    if ($last !== null && in_array($last['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        cms_problem_log('booking', 'server', 'Fatal error: ' . $last['message'] . ' in ' . basename((string) $last['file']) . ':' . $last['line']);
    }
});

/**
 * Log a failed booking and answer with a message, the cause and a reference code.
 *
 * @param array<string, mixed> $context
 * @param array<string, string>|null $fields
 */
function cms_booking_fail(string $kind, string $logMessage, string $shown, array $context, int $status, ?array $fields = null): void
{
    $ref = cms_problem_log('booking', $kind, $logMessage, $context);
    cms_json_response([
        'ok' => false,
        'error' => $shown,
        'fields' => $fields ?? new stdClass(),
        'kind' => $kind,
        'ref' => $ref,
        // Our fault, not the visitor's: the page offers help from the team.
        'support' => in_array($kind, ['database', 'server', 'payload'], true),
    ], $status);
}

// A request bigger than post_max_size reaches PHP with no fields and no file at all.
$contentLength = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
$postMax = cms_problem_ini_bytes((string) ini_get('post_max_size'));
if ($postMax > 0 && $contentLength > $postMax) {
    cms_booking_fail(
        'too_large',
        'The upload was larger than the server accepts.',
        'That screenshot is too large to upload. Please choose a smaller image, or take a fresh screenshot.',
        [
            'content_length' => $contentLength,
            'post_max_size' => (string) ini_get('post_max_size'),
            'upload_max_filesize' => (string) ini_get('upload_max_filesize'),
        ],
        413,
    );
}

$payloadRaw = $_POST['payload'] ?? null;
if (!is_string($payloadRaw) || $payloadRaw === '') {
    cms_booking_fail('payload', 'The booking details did not arrive.', CMS_BOOKING_OUR_FAULT, ['content_length' => $contentLength], 400);
}

$payload = json_decode($payloadRaw, true);
if (!is_array($payload)) {
    cms_booking_fail('payload', 'The booking details were not readable.', CMS_BOOKING_OUR_FAULT, ['content_length' => $contentLength], 400);
}

$screenshot = $_FILES['payment_screenshot'] ?? [
    'name' => '',
    'type' => '',
    'tmp_name' => '',
    'error' => UPLOAD_ERR_NO_FILE,
    'size' => 0,
];

// Who to call back, kept with any failure so a visitor's report can be followed up.
$context = [
    'contact' => [
        'name' => (string) ($payload['contact_name'] ?? ''),
        'phone' => (string) ($payload['phone'] ?? ''),
        'email' => (string) ($payload['email'] ?? ''),
    ],
    'category' => (string) ($payload['event_category'] ?? ''),
    'event_date' => (string) ($payload['event_date'] ?? ''),
    'screenshot' => [
        'name' => (string) ($screenshot['name'] ?? ''),
        'type' => (string) ($screenshot['type'] ?? ''),
        'size' => (int) ($screenshot['size'] ?? 0),
        'error' => (int) ($screenshot['error'] ?? 0),
    ],
];

try {
    $result = cms_booking_create($payload, $screenshot);
} catch (Throwable $e) {
    cms_booking_fail('server', get_class($e) . ': ' . $e->getMessage(), CMS_BOOKING_OUR_FAULT, $context, 500);
    exit;
}

if (!$result['ok']) {
    $kind = (string) ($result['kind'] ?? 'validation');
    $fields = isset($result['fields']) && is_array($result['fields']) ? $result['fields'] : null;
    $logMessage = (string) ($result['detail'] ?? $result['error'] ?? 'Booking failed.');
    if ($fields !== null) {
        $context['fields'] = $fields;
    }
    $ourFault = in_array($kind, ['database', 'server'], true);
    cms_booking_fail(
        $kind,
        $logMessage,
        $ourFault ? CMS_BOOKING_OUR_FAULT : (string) ($result['error'] ?? 'Booking failed.'),
        $context,
        $ourFault ? 500 : 422,
        $fields,
    );
}

cms_json_response([
    'ok' => true,
    'bookingId' => $result['bookingId'],
    'message' => 'Booking submitted successfully.',
]);
