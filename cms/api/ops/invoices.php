<?php
declare(strict_types=1);

require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/ops-invoices.php';

header('Cache-Control: no-store');

cms_ops_require_json_admin();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$resource = trim((string) ($_GET['resource'] ?? ''));
$action = trim((string) ($_GET['action'] ?? ''));
$eventIdRaw = trim((string) ($_GET['event_id'] ?? ''));

function invoice_fail(string $message, int $status = 400, array $errors = []): void
{
    $payload = ['ok' => false, 'error' => $message];
    if ($errors !== []) {
        $payload['errors'] = $errors;
    }
    cms_json_response($payload, $status);
}

/** @return array{profile: array<string, string>, has_signature: bool} */
function invoice_profile_payload(): array
{
    return ['profile' => cms_invoice_profile(), 'has_signature' => cms_invoice_signature_file() !== null];
}

try {
    /* ------------------------------------------------- company profile */
    if ($resource === 'profile') {
        if ($method === 'GET') {
            cms_json_response(['ok' => true] + invoice_profile_payload());
        }
        if ($method !== 'POST') {
            invoice_fail('Method not allowed', 405);
        }
        cms_ops_verify_json_csrf();
        $checked = cms_invoice_profile_validate(cms_ops_read_json_body());
        if (!$checked['ok']) {
            invoice_fail('Check the highlighted fields.', 422, $checked['errors']);
        }
        if (!cms_invoice_profile_save($checked['data'])) {
            invoice_fail('Could not save the settings. Please try again.', 500);
        }
        cms_json_response(['ok' => true] + invoice_profile_payload());
    }

    /* ----------------------------------------------------- email sending */
    if ($resource === 'mail') {
        if ($method === 'GET') {
            cms_json_response(['ok' => true, 'mail' => cms_invoice_mail_settings()]);
        }
        if ($method !== 'POST') {
            invoice_fail('Method not allowed', 405);
        }
        cms_ops_verify_json_csrf();
        $body = cms_ops_read_json_body();
        if ($action === 'test') {
            $to = trim((string) ($body['to'] ?? ''));
            if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
                invoice_fail('Enter an email address to send the test to.', 422, ['to' => 'Enter a valid email address.']);
            }
            if (!cms_mail_configured()) {
                invoice_fail('There is no Resend key yet. Paste it above, save, and try again.', 503);
            }
            $sent = cms_invoice_mail_test($to, cms_invoice_profile()['company_name']);
            if (!$sent['ok']) {
                invoice_fail($sent['error'] ?? 'The test email could not be sent.', 502);
            }
            cms_json_response(['ok' => true, 'message' => 'Test email sent to ' . $to . '. Check the inbox (and spam).']);
        }
        $checked = cms_invoice_mail_settings_save($body);
        if (!$checked['ok']) {
            invoice_fail('Check the highlighted fields.', 422, $checked['errors']);
        }
        cms_json_response(['ok' => true, 'mail' => cms_invoice_mail_settings()]);
    }

    /* -------------------------------------------------------- signature */
    if ($resource === 'signature') {
        if ($method === 'GET') {
            $path = cms_invoice_signature_file();
            if ($path === null) {
                http_response_code(404);
                header('Content-Type: text/plain; charset=utf-8');
                echo 'No signature uploaded.';
                exit;
            }
            header('Content-Type: ' . (substr($path, -4) === '.png' ? 'image/png' : 'image/jpeg'));
            header('Content-Length: ' . (string) filesize($path));
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: private, no-cache');
            readfile($path);
            exit;
        }
        cms_ops_verify_json_csrf();
        if ($method === 'DELETE') {
            cms_invoice_delete_signature();
            cms_json_response(['ok' => true] + invoice_profile_payload());
        }
        if ($method !== 'POST') {
            invoice_fail('Method not allowed', 405);
        }
        if (!isset($_FILES['signature'])) {
            invoice_fail('Choose an image to upload.', 422);
        }
        $saved = cms_invoice_save_signature($_FILES['signature']);
        if (!$saved['ok']) {
            invoice_fail($saved['error'], 422);
        }
        cms_json_response(['ok' => true] + invoice_profile_payload());
    }

    /* ------------------------------------------------ one event's invoice */
    if ($eventIdRaw === '' || !ctype_digit($eventIdRaw)) {
        invoice_fail('Missing event id.', 400);
    }
    $eventId = (int) $eventIdRaw;
    $event = cms_ops_get_event($eventIdRaw);
    if ($event === null) {
        invoice_fail('Event not found.', 404);
    }
    $invoice = cms_invoice_find_by_event($eventId);

    // Just enough for the badge on the event page.
    if ($method === 'GET' && !empty($_GET['brief'])) {
        $sends = $invoice === null ? [] : cms_invoice_sends_for((int) $invoice['id']);
        cms_json_response([
            'ok' => true,
            'invoice' => $invoice === null ? null : [
                'invoice_number' => $invoice['invoice_number'],
                'total' => cms_invoice_view($invoice)['total'],
                'last_sent' => $sends[0] ?? null,
            ],
        ]);
    }

    if ($method === 'GET') {
        cms_json_response([
            'ok' => true,
            'invoice' => $invoice === null ? null : cms_invoice_view($invoice),
            'suggested_number' => $invoice === null ? cms_invoice_suggest_number($event) : $invoice['invoice_number'],
            'sends' => $invoice === null ? [] : cms_invoice_sends_for((int) $invoice['id']),
            'mail_ready' => cms_mail_configured(),
            'mail_from' => cms_mail_sender_email(),
        ] + invoice_profile_payload());
    }

    if ($method !== 'POST') {
        invoice_fail('Method not allowed', 405);
    }
    cms_ops_verify_json_csrf();

    /* ------------------------------------------------------ send by email */
    if ($action === 'send') {
        if ($invoice === null) {
            invoice_fail('Save the invoice before sending it.', 409);
        }
        $body = cms_ops_read_json_body();
        $errors = [];

        $to = trim((string) ($body['to'] ?? ''));
        if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
            $errors['to'] = 'Enter a valid email address.';
        }
        $subject = trim(preg_replace('/[\r\n]+/', ' ', (string) ($body['subject'] ?? '')) ?? '');
        if ($subject === '' || cms_ops_text_len($subject) > 200) {
            $errors['subject'] = 'Enter a subject of up to 200 characters.';
        }
        $message = trim((string) ($body['message'] ?? ''));
        if ($message === '' || cms_ops_text_len($message) > 5000) {
            $errors['message'] = 'Enter a message of up to 5000 characters.';
        }
        $state = (string) ($body['payment_state'] ?? '');
        if (!in_array($state, ['unpaid', 'advance', 'paid'], true)) {
            $errors['payment_state'] = 'Unknown payment state.';
        }

        $pdfBytes = '';
        $file = $_FILES['pdf'] ?? null;
        if (!is_array($file) || (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || empty($file['tmp_name'])) {
            $errors['pdf'] = 'The invoice PDF did not arrive. Please try again.';
        } elseif ((int) $file['size'] <= 0 || (int) $file['size'] > CMS_INVOICE_MAX_PDF_BYTES) {
            $errors['pdf'] = 'The invoice PDF is too large. The limit is 5 MB.';
        } else {
            $pdfBytes = (string) file_get_contents((string) $file['tmp_name']);
            if (strncmp($pdfBytes, '%PDF', 4) !== 0) {
                $errors['pdf'] = 'That file is not a PDF.';
            }
        }
        if ($errors !== []) {
            invoice_fail('Check the highlighted fields.', 422, $errors);
        }
        if (!cms_mail_configured()) {
            invoice_fail('Email is not set up on the server yet. Download the PDF and send it yourself, or add the Resend key in cms/config.php.', 503);
        }

        $sent = cms_invoice_send_email(cms_invoice_profile(), (string) $invoice['invoice_number'], $to, $subject, $message, $pdfBytes);
        if (!$sent['ok']) {
            invoice_fail($sent['error'] ?? 'The email could not be sent.', 502);
        }
        $totals = cms_invoice_totals((string) $invoice['gst_mode'], (float) $invoice['amount']);
        cms_invoice_record_send(
            (int) $invoice['id'],
            'email',
            $to,
            $subject,
            $state,
            $totals['total'],
            is_numeric($body['due'] ?? null) ? max(0.0, (float) $body['due']) : 0.0,
        );
        cms_json_response(['ok' => true, 'sends' => cms_invoice_sends_for((int) $invoice['id'])]);
    }

    /* ------------------------------------- log a send done outside the site */
    if ($action === 'log') {
        if ($invoice === null) {
            invoice_fail('Save the invoice first.', 409);
        }
        $body = cms_ops_read_json_body();
        $channel = (string) ($body['channel'] ?? '');
        $state = (string) ($body['payment_state'] ?? '');
        if (!in_array($channel, ['whatsapp', 'mailto', 'gmail'], true) || !in_array($state, ['unpaid', 'advance', 'paid'], true)) {
            invoice_fail('Unknown channel or payment state.', 422);
        }
        $to = trim((string) ($body['to'] ?? ''));
        $subject = trim(preg_replace('/[\r\n]+/', ' ', (string) ($body['subject'] ?? '')) ?? '');
        $totals = cms_invoice_totals((string) $invoice['gst_mode'], (float) $invoice['amount']);
        cms_invoice_record_send(
            (int) $invoice['id'],
            $channel,
            cms_ops_text_len($to) > 255 ? '' : $to,
            cms_ops_text_len($subject) > 255 ? '' : $subject,
            $state,
            $totals['total'],
            is_numeric($body['due'] ?? null) ? max(0.0, (float) $body['due']) : 0.0,
        );
        cms_json_response(['ok' => true, 'sends' => cms_invoice_sends_for((int) $invoice['id'])]);
    }

    /* --------------------------------------------------- create or update */
    if ($action !== '') {
        invoice_fail('Unknown action.', 400);
    }
    $body = cms_ops_read_json_body();
    $checked = cms_invoice_validate($body, $eventId);
    if (!$checked['ok']) {
        invoice_fail('Check the highlighted fields.', 422, $checked['errors']);
    }
    $creating = $invoice === null;
    try {
        $saved = cms_invoice_put($checked['data']);
    } catch (RuntimeException $e) {
        if ($e->getMessage() === 'number_taken') {
            invoice_fail('Check the highlighted fields.', 422, ['invoice_number' => 'Another invoice already has this number.']);
        }
        throw $e;
    }

    // The event price is the amount the customer pays, GST included. Keep it in step with the invoice.
    $eventPriceUpdated = null;
    if (!empty($body['sync_event_price'])) {
        $total = cms_invoice_totals((string) $saved['gst_mode'], (float) $saved['amount'])['total'];
        $update = cms_ops_update_event($eventIdRaw, ['price' => $total]);
        $eventPriceUpdated = !empty($update['ok']);
    }

    cms_json_response(
        [
            'ok' => true,
            'invoice' => cms_invoice_view($saved),
            'sends' => cms_invoice_sends_for((int) $saved['id']),
            'event_price_updated' => $eventPriceUpdated,
        ],
        $creating ? 201 : 200,
    );
} catch (Throwable $e) {
    cms_json_response(['ok' => false, 'error' => 'Could not complete that. Please try again.'], 500);
}
