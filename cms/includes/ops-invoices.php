<?php
declare(strict_types=1);

/**
 * Invoices for booked events.
 *
 * One invoice per event. The same invoice is sent again as payments come in, so payment state is
 * never stored here: the browser reads it from the event when the PDF is made. What is stored is
 * only what is typed on the invoice (number, date, item, price, bill-to) plus a log of what was emailed.
 *
 * The company profile (GSTIN, bank, UPI, terms) lives in cms_settings and is edited on the Invoice
 * settings screen, so none of it is committed to the (public) repository.
 *
 * Keep PHP 7.4-safe (no str_contains, match, union types).
 */

require_once __DIR__ . '/ops-store.php';
require_once __DIR__ . '/ops-games.php';
require_once __DIR__ . '/mail.php';

const CMS_INVOICE_MAX_PDF_BYTES = 5 * 1024 * 1024;
const CMS_INVOICE_MAX_SIGNATURE_BYTES = 1024 * 1024;

/* ------------------------------------------------------------------ money */

/**
 * GST split in whole paise. Mirrors computeTotals() in src/lib/ops/invoice.ts: change both together
 * (scripts/test-invoice-math.mjs and scripts/test-invoice-math.php check they agree).
 *
 * inclusive: $amount is the event price and stays the total. exclusive: $amount is the taxable value.
 * none: GST is switched off, so $amount is the total and there is no tax.
 *
 * @return array{taxable: float, cgst: float, sgst: float, total_tax: float, total: float}
 */
function cms_invoice_totals(string $mode, float $amount): array
{
    $paise = max(0, (int) round($amount * 100));
    if ($mode === 'none') {
        $half = 0;
        $taxable = $paise;
        $total = $paise;
    } elseif ($mode === 'inclusive') {
        $half = intdiv(2 * $paise * 9 + 118, 236);
        $taxable = $paise - 2 * $half;
        $total = $paise;
    } else {
        $half = intdiv(2 * $paise * 9 + 100, 200);
        $taxable = $paise;
        $total = $paise + 2 * $half;
    }
    return [
        'taxable' => $taxable / 100,
        'cgst' => $half / 100,
        'sgst' => $half / 100,
        'total_tax' => (2 * $half) / 100,
        'total' => $total / 100,
    ];
}

/* ---------------------------------------------------------------- profile */

/** @return list<string> */
function cms_invoice_profile_keys(): array
{
    return [
        'company_name', 'email', 'phone', 'website', 'gstin', 'signatory',
        'upi_id', 'upi_name', 'bank_name', 'bank_account_name', 'bank_account_number', 'bank_ifsc', 'terms',
    ];
}

/** @return array<string, string> */
function cms_invoice_profile_defaults(): array
{
    return [
        'company_name' => 'The Game Hour',
        'email' => cms_settings_default_notify_email(),
        'phone' => '+91 9924007700',
        'website' => 'www.thegamehour.com',
        'gstin' => '',
        'signatory' => '',
        'upi_id' => '',
        'upi_name' => '',
        'bank_name' => '',
        'bank_account_name' => '',
        'bank_account_number' => '',
        'bank_ifsc' => '',
        'terms' => implode("\n", [
            'A 50% deposit is required at the time of booking to confirm the event. The remaining 50% balance is due upon completion of the event.',
            'Food and travel expenses are not included in this invoice and are the responsibility of the billed party.',
            'Advance refund will not be provided if the event is cancelled by the customer.',
        ]),
    ];
}

/** @return array<string, string> */
function cms_invoice_profile(): array
{
    $profile = cms_invoice_profile_defaults();
    $stored = json_decode(cms_settings_get('invoice_profile', ''), true);
    if (is_array($stored)) {
        foreach (cms_invoice_profile_keys() as $key) {
            if (isset($stored[$key]) && is_string($stored[$key])) {
                $profile[$key] = $stored[$key];
            }
        }
    }
    return $profile;
}

/**
 * @param array<string, mixed> $body
 * @return array{ok: true, data: array<string, string>}|array{ok: false, errors: array<string, string>}
 */
function cms_invoice_profile_validate(array $body): array
{
    $errors = [];
    $data = [];
    $limits = [
        'company_name' => 120, 'email' => 255, 'phone' => 30, 'website' => 120, 'gstin' => 15, 'signatory' => 120,
        'upi_id' => 80, 'upi_name' => 100, 'bank_name' => 100, 'bank_account_name' => 100,
        'bank_account_number' => 20, 'bank_ifsc' => 11, 'terms' => 2000,
    ];
    foreach (cms_invoice_profile_keys() as $key) {
        $value = $body[$key] ?? '';
        $value = is_string($value) ? trim(str_replace("\r\n", "\n", $value)) : '';
        if ($key !== 'terms') {
            $value = trim(preg_replace('/\s+/', ' ', $value) ?? '');
        }
        if (cms_ops_text_len($value) > $limits[$key]) {
            $errors[$key] = 'Use ' . $limits[$key] . ' characters or fewer.';
        }
        $data[$key] = $value;
    }
    if ($data['company_name'] === '') {
        $errors['company_name'] = 'Enter the company name.';
    }
    if ($data['email'] !== '' && !filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Enter a valid email address.';
    }
    $data['gstin'] = strtoupper($data['gstin']);
    if ($data['gstin'] !== '' && preg_match('/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/', $data['gstin']) !== 1) {
        $errors['gstin'] = 'A GSTIN has 15 characters, like 24ABCDE1234F1ZX.';
    }
    if ($data['upi_id'] !== '' && preg_match('/^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,64}$/', $data['upi_id']) !== 1) {
        $errors['upi_id'] = 'A UPI ID looks like name@bank.';
    }
    if ($data['bank_account_number'] !== '' && preg_match('/^\d{6,20}$/', $data['bank_account_number']) !== 1) {
        $errors['bank_account_number'] = 'Use digits only, 6 to 20 of them.';
    }
    $data['bank_ifsc'] = strtoupper($data['bank_ifsc']);
    if ($data['bank_ifsc'] !== '' && preg_match('/^[A-Z]{4}0[A-Z0-9]{6}$/', $data['bank_ifsc']) !== 1) {
        $errors['bank_ifsc'] = 'An IFSC code has 11 characters, like ABCD0123456.';
    }
    if ($errors !== []) {
        return ['ok' => false, 'errors' => $errors];
    }
    return ['ok' => true, 'data' => $data];
}

/** @param array<string, string> $data */
function cms_invoice_profile_save(array $data): bool
{
    return cms_settings_set('invoice_profile', json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{}');
}

/* -------------------------------------------------------------- signature */

function cms_invoice_asset_dir(): string
{
    $dir = cms_uploads_dir() . DIRECTORY_SEPARATOR . 'invoice-assets';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    // Private: only the API serves it, after login.
    $guard = $dir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!is_file($guard)) {
        @file_put_contents($guard, "Require all denied\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
    }
    return $dir;
}

/** Absolute path of the stored signature image, or null. */
function cms_invoice_signature_file(): ?string
{
    foreach (['png', 'jpg'] as $ext) {
        $path = cms_invoice_asset_dir() . DIRECTORY_SEPARATOR . 'signature.' . $ext;
        if (is_file($path)) {
            return $path;
        }
    }
    return null;
}

function cms_invoice_delete_signature(): void
{
    foreach (['png', 'jpg'] as $ext) {
        $path = cms_invoice_asset_dir() . DIRECTORY_SEPARATOR . 'signature.' . $ext;
        if (is_file($path)) {
            @unlink($path);
        }
    }
}

/**
 * Check and store the signature image (PNG or JPG, decided from the file's own bytes).
 *
 * @param array<string, mixed> $file an entry of $_FILES
 * @return array{ok: true}|array{ok: false, error: string}
 */
function cms_invoice_save_signature(array $file): array
{
    $error = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
        return ['ok' => false, 'error' => 'That image is too large. The limit is 1 MB.'];
    }
    if ($error !== UPLOAD_ERR_OK || empty($file['tmp_name'])) {
        return ['ok' => false, 'error' => 'The image could not be uploaded. Please try again.'];
    }
    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > CMS_INVOICE_MAX_SIGNATURE_BYTES) {
        return ['ok' => false, 'error' => 'That image is too large. The limit is 1 MB.'];
    }
    $head = (string) file_get_contents((string) $file['tmp_name'], false, null, 0, 16);
    $ext = null;
    if (strncmp($head, "\x89PNG\r\n\x1A\n", 8) === 0) {
        $ext = 'png';
    } elseif (strncmp($head, "\xFF\xD8\xFF", 3) === 0) {
        $ext = 'jpg';
    }
    if ($ext === null) {
        return ['ok' => false, 'error' => 'Upload a PNG or JPG image.'];
    }
    cms_invoice_delete_signature();
    $dest = cms_invoice_asset_dir() . DIRECTORY_SEPARATOR . 'signature.' . $ext;
    $saved = is_uploaded_file((string) $file['tmp_name'])
        ? move_uploaded_file((string) $file['tmp_name'], $dest)
        : copy((string) $file['tmp_name'], $dest);
    if (!$saved) {
        return ['ok' => false, 'error' => 'The image could not be saved. Please try again.'];
    }
    return ['ok' => true];
}

/* ---------------------------------------------------------------- storage */

/** Create the invoice tables on first use. Isolated so a failure cannot break other ops pages. */
function cms_invoice_migrate_if_needed(): void
{
    static $attempted = false;
    if ($attempted || cms_dev_json_enabled()) {
        return;
    }
    $attempted = true;
    cms_ops_migrate_if_needed();
    $path = __DIR__ . '/../sql/migrate-invoices.sql';
    if (!is_file($path)) {
        throw new RuntimeException('Missing migration file: migrate-invoices.sql');
    }
    $pdo = cms_db();
    foreach (cms_events_split_sql_statements((string) file_get_contents($path)) as $statement) {
        $pdo->exec($statement);
    }
    // GST can be switched off since the first release: allow 'none' in older tables.
    $mode = $pdo->query("SHOW COLUMNS FROM invoices LIKE 'gst_mode'")->fetch();
    if ($mode && strpos((string) $mode['Type'], "'none'") === false) {
        $pdo->exec("ALTER TABLE invoices MODIFY gst_mode ENUM('inclusive','exclusive','none') NOT NULL");
    }
    // The send log gained a channel column after the first release.
    $column = $pdo->query("SHOW COLUMNS FROM invoice_sends LIKE 'channel'")->fetch();
    if (!$column) {
        $pdo->exec("ALTER TABLE invoice_sends ADD COLUMN channel VARCHAR(12) NOT NULL DEFAULT 'email' AFTER sent_at");
    }
}

/**
 * @param array<string, mixed> $row
 * @return array<string, mixed>
 */
function cms_invoice_normalize(array $row): array
{
    $hours = $row['hours'] ?? null;
    return [
        'id' => (int) $row['id'],
        'event_id' => (int) $row['event_id'],
        'invoice_number' => (string) $row['invoice_number'],
        'invoice_date' => substr((string) $row['invoice_date'], 0, 10),
        'item_name' => (string) $row['item_name'],
        'hours' => $hours !== null && $hours !== '' ? (float) $hours : null,
        'gst_mode' => in_array($row['gst_mode'] ?? '', ['exclusive', 'none'], true) ? (string) $row['gst_mode'] : 'inclusive',
        'amount' => (float) $row['amount'],
        'bill_name' => (string) $row['bill_name'],
        'bill_address' => (string) ($row['bill_address'] ?? ''),
        'bill_phone' => (string) ($row['bill_phone'] ?? ''),
        'bill_email' => (string) ($row['bill_email'] ?? ''),
        'created_at' => !empty($row['created_at']) ? (string) $row['created_at'] : gmdate('Y-m-d H:i:s'),
    ];
}

/** @return list<array<string, mixed>> */
function cms_invoice_json_rows(string $key): array
{
    $bundle = cms_ops_json_bundle();
    $rows = isset($bundle[$key]) && is_array($bundle[$key]) ? $bundle[$key] : [];
    return array_values(array_filter($rows, 'is_array'));
}

/** @param list<array<string, mixed>> $rows */
function cms_invoice_json_save(string $key, array $rows): void
{
    $bundle = cms_ops_json_bundle();
    $bundle[$key] = array_values($rows);
    cms_ops_json_save_bundle($bundle);
}

/** @return array<string, mixed>|null */
function cms_invoice_find_by_event(int $eventId): ?array
{
    if (cms_dev_json_enabled()) {
        foreach (cms_invoice_json_rows('invoices') as $row) {
            if ((int) ($row['event_id'] ?? 0) === $eventId) {
                return cms_invoice_normalize($row);
            }
        }
        return null;
    }
    cms_invoice_migrate_if_needed();
    $stmt = cms_db()->prepare('SELECT * FROM invoices WHERE event_id = :id LIMIT 1');
    $stmt->execute(['id' => $eventId]);
    $row = $stmt->fetch();
    return $row ? cms_invoice_normalize($row) : null;
}

/** @return array<string, mixed>|null */
function cms_invoice_find_by_number(string $number): ?array
{
    if (cms_dev_json_enabled()) {
        foreach (cms_invoice_json_rows('invoices') as $row) {
            if (strcasecmp((string) ($row['invoice_number'] ?? ''), $number) === 0) {
                return cms_invoice_normalize($row);
            }
        }
        return null;
    }
    cms_invoice_migrate_if_needed();
    $stmt = cms_db()->prepare('SELECT * FROM invoices WHERE invoice_number = :n LIMIT 1');
    $stmt->execute(['n' => $number]);
    $row = $stmt->fetch();
    return $row ? cms_invoice_normalize($row) : null;
}

/**
 * Invoice numbers already used in a month, other than the one belonging to $exceptEventId.
 *
 * @return list<string>
 */
function cms_invoice_numbers_with_prefix(string $prefix, int $exceptEventId): array
{
    $out = [];
    if (cms_dev_json_enabled()) {
        foreach (cms_invoice_json_rows('invoices') as $row) {
            $number = (string) ($row['invoice_number'] ?? '');
            if ((int) ($row['event_id'] ?? 0) !== $exceptEventId && strpos($number, $prefix) === 0) {
                $out[] = $number;
            }
        }
        return $out;
    }
    cms_invoice_migrate_if_needed();
    $stmt = cms_db()->prepare('SELECT invoice_number FROM invoices WHERE invoice_number LIKE :p AND event_id <> :e');
    $stmt->execute(['p' => $prefix . '%', 'e' => $exceptEventId]);
    foreach ($stmt->fetchAll() ?: [] as $row) {
        $out[] = (string) $row['invoice_number'];
    }
    return $out;
}

/**
 * Insert or update the invoice of an event. Throws RuntimeException('number_taken') when another
 * invoice already has the number.
 *
 * @param array<string, mixed> $rec
 * @return array<string, mixed>
 */
function cms_invoice_put(array $rec): array
{
    $eventId = (int) $rec['event_id'];
    $other = cms_invoice_find_by_number((string) $rec['invoice_number']);
    if ($other !== null && (int) $other['event_id'] !== $eventId) {
        throw new RuntimeException('number_taken');
    }

    if (cms_dev_json_enabled()) {
        $rows = cms_invoice_json_rows('invoices');
        $index = null;
        $maxId = 0;
        foreach ($rows as $i => $row) {
            $maxId = max($maxId, (int) ($row['id'] ?? 0));
            if ((int) ($row['event_id'] ?? 0) === $eventId) {
                $index = $i;
            }
        }
        if ($index === null) {
            $rec['id'] = $maxId + 1;
            $rec['created_at'] = gmdate('Y-m-d H:i:s');
            $rows[] = $rec;
        } else {
            $rec['id'] = (int) $rows[$index]['id'];
            $rec['created_at'] = $rows[$index]['created_at'] ?? gmdate('Y-m-d H:i:s');
            $rows[$index] = $rec;
        }
        cms_invoice_json_save('invoices', $rows);
        return cms_invoice_normalize($rec);
    }

    cms_invoice_migrate_if_needed();
    $params = [
        'event_id' => $eventId,
        'number' => $rec['invoice_number'],
        'date' => $rec['invoice_date'],
        'item' => $rec['item_name'],
        'hours' => $rec['hours'],
        'mode' => $rec['gst_mode'],
        'amount' => $rec['amount'],
        'name' => $rec['bill_name'],
        'address' => $rec['bill_address'] !== '' ? $rec['bill_address'] : null,
        'phone' => $rec['bill_phone'] !== '' ? $rec['bill_phone'] : null,
        'email' => $rec['bill_email'] !== '' ? $rec['bill_email'] : null,
    ];
    $pdo = cms_db();
    try {
        if (cms_invoice_find_by_event($eventId) !== null) {
            $pdo->prepare(
                'UPDATE invoices SET invoice_number = :number, invoice_date = :date, item_name = :item, hours = :hours,
                        gst_mode = :mode, amount = :amount, bill_name = :name, bill_address = :address,
                        bill_phone = :phone, bill_email = :email
                 WHERE event_id = :event_id',
            )->execute($params);
        } else {
            $pdo->prepare(
                'INSERT INTO invoices (event_id, invoice_number, invoice_date, item_name, hours, gst_mode, amount,
                        bill_name, bill_address, bill_phone, bill_email)
                 VALUES (:event_id, :number, :date, :item, :hours, :mode, :amount, :name, :address, :phone, :email)',
            )->execute($params);
        }
    } catch (PDOException $e) {
        if ((string) $e->getCode() === '23000') {
            throw new RuntimeException('number_taken');
        }
        throw $e;
    }
    $saved = cms_invoice_find_by_event($eventId);
    if ($saved === null) {
        throw new RuntimeException('Invoice could not be saved.');
    }
    return $saved;
}

/* ------------------------------------------------------------- send log */

/** @return list<array<string, mixed>> newest first */
function cms_invoice_sends_for(int $invoiceId): array
{
    $out = [];
    if (cms_dev_json_enabled()) {
        foreach (cms_invoice_json_rows('invoice_sends') as $row) {
            if ((int) ($row['invoice_id'] ?? 0) === $invoiceId) {
                $out[] = $row;
            }
        }
    } else {
        cms_invoice_migrate_if_needed();
        $stmt = cms_db()->prepare('SELECT * FROM invoice_sends WHERE invoice_id = :id');
        $stmt->execute(['id' => $invoiceId]);
        $out = $stmt->fetchAll() ?: [];
    }
    usort($out, static function (array $a, array $b): int {
        return strcmp((string) $b['sent_at'], (string) $a['sent_at']);
    });
    $view = [];
    foreach ($out as $row) {
        $ts = strtotime((string) $row['sent_at'] . ' UTC');
        $view[] = [
            'sent_at' => $ts === false ? null : gmdate('c', $ts),
            'channel' => (string) ($row['channel'] ?? 'email'),
            'sent_to' => (string) $row['sent_to'],
            'subject' => (string) $row['subject'],
            'payment_state' => (string) $row['payment_state'],
            'total' => (float) $row['total'],
            'due' => (float) $row['due'],
        ];
    }
    return $view;
}

function cms_invoice_record_send(int $invoiceId, string $channel, string $to, string $subject, string $state, float $total, float $due): void
{
    $row = [
        'invoice_id' => $invoiceId,
        'sent_at' => gmdate('Y-m-d H:i:s'),
        'channel' => $channel,
        'sent_to' => $to,
        'subject' => $subject,
        'payment_state' => $state,
        'total' => $total,
        'due' => $due,
    ];
    if (cms_dev_json_enabled()) {
        $rows = cms_invoice_json_rows('invoice_sends');
        $rows[] = $row;
        cms_invoice_json_save('invoice_sends', $rows);
        return;
    }
    cms_invoice_migrate_if_needed();
    cms_db()->prepare(
        'INSERT INTO invoice_sends (invoice_id, sent_at, channel, sent_to, subject, payment_state, total, due)
         VALUES (:invoice_id, :sent_at, :channel, :sent_to, :subject, :payment_state, :total, :due)',
    )->execute($row);
}

/* ---------------------------------------------------------------- number */

/**
 * INV_ + year + month of the event + a running number. The number is the event's position among that
 * month's events (not cancelled, by date then time); if that number is already on another invoice, the
 * next free one is used. Only a suggestion: the person can change it before the first save.
 *
 * @param array<string, mixed> $event a serialized event
 */
function cms_invoice_suggest_number(array $event): string
{
    $date = (string) ($event['event_date'] ?? '');
    if (preg_match('/^(\d{4})-(\d{2})-\d{2}/', $date, $m) !== 1) {
        $m = [gmdate('Y-m-d'), gmdate('Y'), gmdate('m')];
    }
    $monthKey = $m[1] . '-' . $m[2];
    $prefix = 'INV_' . $m[1] . $m[2];
    $thisId = (int) $event['id'];

    $inMonth = [];
    foreach (cms_ops_list_events(['category' => '', 'status' => '', 'q' => '', 'from' => '', 'to' => '']) as $other) {
        $sameMonth = substr((string) ($other['event_date'] ?? ''), 0, 7) === $monthKey;
        if ($sameMonth && ((int) $other['id'] === $thisId || ($other['event_status'] ?? '') !== 'cancelled')) {
            $inMonth[] = $other;
        }
    }
    usort($inMonth, static function (array $a, array $b): int {
        $byDate = strcmp((string) $a['event_date'] . ' ' . (string) $a['event_time'], (string) $b['event_date'] . ' ' . (string) $b['event_time']);
        return $byDate !== 0 ? $byDate : ((int) $a['id'] <=> (int) $b['id']);
    });
    $position = count($inMonth) + 1;
    foreach ($inMonth as $i => $other) {
        if ((int) $other['id'] === $thisId) {
            $position = $i + 1;
            break;
        }
    }

    $used = [];
    foreach (cms_invoice_numbers_with_prefix($prefix, $thisId) as $number) {
        $used[(int) substr($number, strlen($prefix))] = true;
    }
    $n = max(1, $position);
    while (isset($used[$n])) {
        $n++;
    }
    return $prefix . str_pad((string) $n, 2, '0', STR_PAD_LEFT);
}

/* ------------------------------------------------------------ validation */

/**
 * @param array<string, mixed> $body
 * @return array{ok: true, data: array<string, mixed>}|array{ok: false, errors: array<string, string>}
 */
function cms_invoice_validate(array $body, int $eventId): array
{
    $errors = [];

    $number = strtoupper(trim((string) ($body['invoice_number'] ?? '')));
    if (preg_match('/^INV_\d{6}\d{2,}$/', $number) !== 1) {
        $errors['invoice_number'] = 'Use INV_ then the year, month and number, like INV_20261101.';
    } else {
        $other = cms_invoice_find_by_number($number);
        if ($other !== null && (int) $other['event_id'] !== $eventId) {
            $errors['invoice_number'] = 'Another invoice already has this number.';
        }
    }

    $date = trim((string) ($body['invoice_date'] ?? ''));
    if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $date, $d) !== 1 || !checkdate((int) $d[2], (int) $d[3], (int) $d[1])) {
        $errors['invoice_date'] = 'Choose the invoice date.';
    }

    $item = trim(preg_replace('/\s+/', ' ', (string) ($body['item_name'] ?? '')) ?? '');
    if ($item === '') {
        $errors['item_name'] = 'Enter what the invoice is for, like Birthday Game.';
    } elseif (cms_ops_text_len($item) > 160) {
        $errors['item_name'] = 'Use 160 characters or fewer.';
    }

    $hours = $body['hours'] ?? null;
    $hoursValue = null;
    if ($hours !== null && $hours !== '') {
        if (!is_numeric($hours) || (float) $hours <= 0 || (float) $hours > 24) {
            $errors['hours'] = 'Enter the hours, like 1.5 or 2.';
        } else {
            $hoursValue = round((float) $hours, 2);
        }
    }

    $mode = (string) ($body['gst_mode'] ?? '');
    if (!in_array($mode, ['inclusive', 'exclusive', 'none'], true)) {
        $errors['gst_mode'] = 'Choose whether GST is included or added.';
    }

    $amount = $body['amount'] ?? null;
    $amountValue = 0.0;
    if (!is_numeric($amount) || (float) $amount < 0 || (float) $amount > 10000000) {
        $errors['amount'] = 'Enter the price, like 8000.';
    } else {
        $amountValue = round((float) $amount, 2);
    }

    $name = trim(preg_replace('/\s+/', ' ', (string) ($body['bill_name'] ?? '')) ?? '');
    if ($name === '') {
        $errors['bill_name'] = 'Enter the customer name.';
    } elseif (cms_ops_text_len($name) > 160) {
        $errors['bill_name'] = 'Use 160 characters or fewer.';
    }

    $address = trim(str_replace("\r\n", "\n", (string) ($body['bill_address'] ?? '')));
    if (cms_ops_text_len($address) > 500) {
        $errors['bill_address'] = 'Use 500 characters or fewer.';
    }

    $phone = trim((string) ($body['bill_phone'] ?? ''));
    if ($phone !== '') {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (strlen($digits) < 8 || strlen($digits) > 15 || cms_ops_text_len($phone) > 20) {
            $errors['bill_phone'] = 'Enter a valid phone number.';
        }
    }

    $email = trim((string) ($body['bill_email'] ?? ''));
    if ($email !== '' && (!filter_var($email, FILTER_VALIDATE_EMAIL) || cms_ops_text_len($email) > 255)) {
        $errors['bill_email'] = 'Enter a valid email address.';
    }

    if ($errors !== []) {
        return ['ok' => false, 'errors' => $errors];
    }
    return [
        'ok' => true,
        'data' => [
            'event_id' => $eventId,
            'invoice_number' => $number,
            'invoice_date' => $date,
            'item_name' => $item,
            'hours' => $hoursValue,
            'gst_mode' => $mode,
            'amount' => $amountValue,
            'bill_name' => $name,
            'bill_address' => $address,
            'bill_phone' => $phone,
            'bill_email' => $email,
        ],
    ];
}

/* ------------------------------------------------------------------ view */

/**
 * @param array<string, mixed> $invoice
 * @return array<string, mixed>
 */
function cms_invoice_view(array $invoice): array
{
    $totals = cms_invoice_totals((string) $invoice['gst_mode'], (float) $invoice['amount']);
    return [
        'id' => $invoice['id'],
        'event_id' => $invoice['event_id'],
        'invoice_number' => $invoice['invoice_number'],
        'invoice_date' => $invoice['invoice_date'],
        'item_name' => $invoice['item_name'],
        'hours' => $invoice['hours'],
        'gst_mode' => $invoice['gst_mode'],
        'amount' => $invoice['amount'],
        'bill_name' => $invoice['bill_name'],
        'bill_address' => $invoice['bill_address'],
        'bill_phone' => $invoice['bill_phone'],
        'bill_email' => $invoice['bill_email'],
        'total' => $totals['total'],
    ];
}

/* ----------------------------------------------------------------- email */

/**
 * Email the finished PDF through Resend.
 *
 * @param array<string, string> $profile
 * @return array{ok: bool, error?: string}
 */
function cms_invoice_send_email(array $profile, string $number, string $to, string $subject, string $message, string $pdfBytes): array
{
    $paragraphs = '';
    foreach (preg_split('/\n{2,}/', trim(str_replace("\r\n", "\n", $message))) ?: [] as $block) {
        $paragraphs .= '<p style="margin:0 0 14px">'
            . nl2br(htmlspecialchars($block, ENT_QUOTES, 'UTF-8'), false)
            . '</p>';
    }
    $html = '<div style="font-family:Arial,sans-serif;color:#1f2a44;font-size:15px;line-height:1.55;max-width:560px">'
        . $paragraphs . '</div>';
    // Replies go to the sender address, so a customer's answer reaches the same inbox.
    $replyTo = cms_mail_sender_email();

    return cms_mail_send(
        $to,
        $subject,
        $message,
        $replyTo,
        $html,
        [['filename' => $number . '.pdf', 'content' => base64_encode($pdfBytes)]],
        [],
        cms_mail_sender_header((string) ($profile['company_name'] ?? '')),
    );
}

/* ------------------------------------------------------------ mail settings */

/** @return array{from_email: string, key_source: ?string, key_hint: ?string, ready: bool} */
function cms_invoice_mail_settings(): array
{
    $key = cms_mail_resend_api_key();
    return [
        'from_email' => cms_mail_sender_email(),
        'key_source' => cms_mail_key_source(),
        'key_hint' => $key !== '' ? substr($key, -4) : null,
        'ready' => cms_mail_configured(),
    ];
}

/**
 * Save the sender address and, when one is given, the Resend key.
 *
 * @param array<string, mixed> $body
 * @return array{ok: true}|array{ok: false, errors: array<string, string>}
 */
function cms_invoice_mail_settings_save(array $body): array
{
    $errors = [];
    $from = trim((string) ($body['from_email'] ?? ''));
    if ($from === '' || !filter_var($from, FILTER_VALIDATE_EMAIL) || cms_ops_text_len($from) > 190) {
        $errors['from_email'] = 'Enter an email address, like info@thegamehour.com.';
    }
    $key = trim((string) ($body['resend_api_key'] ?? ''));
    if ($key !== '' && preg_match('/^re_[A-Za-z0-9_\-]{10,200}$/', $key) !== 1) {
        $errors['resend_api_key'] = 'A Resend key starts with re_ and has no spaces. Copy it again from Resend.';
    }
    if ($errors !== []) {
        return ['ok' => false, 'errors' => $errors];
    }
    cms_settings_set('mail_from_email', $from);
    if ($key !== '') {
        cms_settings_set('resend_api_key', $key);
    } elseif (!empty($body['remove_key'])) {
        cms_settings_set('resend_api_key', '');
    }
    return ['ok' => true];
}

/** Send a short test message from the invoice sender address, to show exactly what Resend says. */
function cms_invoice_mail_test(string $to, string $companyName): array
{
    return cms_mail_send(
        $to,
        'Test email from ' . ($companyName !== '' ? $companyName : 'The Game Hour'),
        "This is a test.\n\nIf you can read this, invoices can be emailed from " . cms_mail_sender_email() . '.',
        cms_mail_sender_email(),
        null,
        [],
        [],
        cms_mail_sender_header($companyName),
    );
}
