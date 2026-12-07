<?php
declare(strict_types=1);

/** Public coach registration (multipart: `payload` JSON and an optional `resume` file). */

require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/ops-coaches.php';

header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    cms_json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
}

$payload = json_decode((string) ($_POST['payload'] ?? ''), true);
if (!is_array($payload)) {
    // An upload over the server's post limit arrives with nothing at all.
    cms_json_response(['ok' => false, 'error' => 'The form did not arrive. If you attached a resume, try a smaller file.'], 400);
}

// A field no person can see. Anything that fills it in is a bot: say thanks and save nothing.
if (trim((string) ($payload['website'] ?? '')) !== '') {
    cms_json_response(['ok' => true]);
}

try {
    $checked = cms_coach_validate($payload);
    if (!$checked['ok']) {
        cms_json_response(['ok' => false, 'error' => 'Check the highlighted fields.', 'errors' => $checked['errors']], 422);
    }
    $data = $checked['data'];

    if (cms_coach_already_registered((string) $data['email'], (string) $data['phone'])) {
        cms_json_response([
            'ok' => false,
            'error' => 'We already have a registration with this email or phone number. Message us on WhatsApp if your details have changed.',
        ], 409);
    }
    if (!cms_coach_rate_ok((string) ($_SERVER['REMOTE_ADDR'] ?? ''))) {
        cms_json_response(['ok' => false, 'error' => 'Too many registrations from this connection. Please try again in an hour.'], 429);
    }

    $resumePath = null;
    $file = $_FILES['resume'] ?? null;
    if (is_array($file) && (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
        $saved = cms_coach_save_resume($file);
        if (!$saved['ok']) {
            cms_json_response(['ok' => false, 'error' => 'Check the highlighted fields.', 'errors' => ['resume' => $saved['error']]], 422);
        }
        $resumePath = $saved['path'];
    }

    try {
        cms_coach_create($data, $resumePath);
    } catch (Throwable $e) {
        $stored = cms_coach_resume($resumePath);
        if ($stored !== null && $stored['type'] === 'file') {
            @unlink($stored['path']);
        }
        throw $e;
    }

    cms_coach_notify_admin($data, $resumePath !== null);
    cms_json_response(['ok' => true], 201);
} catch (Throwable $e) {
    cms_json_response(['ok' => false, 'error' => 'Something went wrong on our side. Please try again.'], 500);
}
