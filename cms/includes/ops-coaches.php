<?php
declare(strict_types=1);

/**
 * Coaches: the public registration form and the admin side of team_members.
 *
 * Each person is active or inactive, and only active ones are offered when assigning a team to an
 * event. Someone who registers on the website starts inactive (the agreement requires training and
 * certification first). Rows that existed before this, and imported ones, count as active.
 *
 * Keep PHP 7.4-safe (no str_contains, match, union types).
 */

require_once __DIR__ . '/ops-store.php';
require_once __DIR__ . '/ops-games.php';
require_once __DIR__ . '/mail.php';

const CMS_COACH_MAX_RESUME_BYTES = 5 * 1024 * 1024;
const CMS_COACH_MAX_PER_HOUR = 5;

/* ---------------------------------------------------------------- storage */

/** Add the two columns the registration needs. Isolated so a failure cannot break other ops pages. */
function cms_coach_migrate_if_needed(): void
{
    static $attempted = false;
    if ($attempted || cms_dev_json_enabled()) {
        return;
    }
    $attempted = true;
    cms_ops_migrate_if_needed();
    if (!cms_ops_tables_exist()) {
        throw new RuntimeException('Operations tables are missing.');
    }
    $pdo = cms_db();
    $columns = [
        'status' => "VARCHAR(12) NOT NULL DEFAULT 'active'",
        'terms_accepted_at' => 'DATETIME DEFAULT NULL',
    ];
    foreach ($columns as $name => $definition) {
        if (!$pdo->query("SHOW COLUMNS FROM team_members LIKE '" . $name . "'")->fetch()) {
            $pdo->exec('ALTER TABLE team_members ADD COLUMN ' . $name . ' ' . $definition);
        }
    }
}

/** @return list<array<string, mixed>> raw rows, including the private resume_path */
function cms_coach_rows(): array
{
    if (cms_dev_json_enabled()) {
        $bundle = cms_ops_json_bundle();
        return array_values(array_filter($bundle['team'], static function ($row): bool {
            return is_array($row) && isset($row['id'], $row['name']);
        }));
    }
    cms_coach_migrate_if_needed();
    return cms_db()->query('SELECT * FROM team_members ORDER BY name ASC')->fetchAll() ?: [];
}

/** @return array<string, mixed>|null */
function cms_coach_find(int $id): ?array
{
    foreach (cms_coach_rows() as $row) {
        if ((int) $row['id'] === $id) {
            return $row;
        }
    }
    return null;
}

/**
 * What the admin screens get. The resume location stays on the server.
 *
 * @param array<string, mixed> $row
 * @return array<string, mixed>
 */
function cms_coach_view(array $row): array
{
    $text = static function (string $key) use ($row): ?string {
        $value = trim((string) ($row[$key] ?? ''));
        return $value !== '' ? $value : null;
    };
    return [
        'id' => (int) $row['id'],
        'name' => (string) $row['name'],
        'email' => $text('email'),
        'phone' => $text('phone'),
        'address' => $text('address'),
        'date_of_birth' => $text('date_of_birth'),
        'position' => $text('position') ?? 'Coach',
        'employment_status' => $text('employment_status'),
        'previous_company' => $text('previous_company'),
        'previous_post' => $text('previous_post'),
        'qualification' => $text('qualification'),
        'referral' => $text('referral'),
        'has_resume' => $text('resume_path') !== null,
        'has_vehicle' => (int) ($row['has_vehicle'] ?? 0) === 1,
        'willing_to_travel' => (int) ($row['willing_to_travel'] ?? 0) === 1,
        // 'new' is what the first release called a registration that was not active yet.
        'status' => in_array($row['status'] ?? '', ['inactive', 'new'], true) ? 'inactive' : 'active',
        'terms_accepted_at' => $text('terms_accepted_at'),
        'created_at' => $text('created_at'),
    ];
}

/** True when someone with this email or mobile number is already on the team list. */
function cms_coach_already_registered(string $email, string $phoneDigits): bool
{
    $tail = substr($phoneDigits, -10);
    foreach (cms_coach_rows() as $row) {
        if (strcasecmp(trim((string) ($row['email'] ?? '')), $email) === 0) {
            return true;
        }
        $other = preg_replace('/\D+/', '', (string) ($row['phone'] ?? '')) ?? '';
        if ($tail !== '' && substr($other, -10) === $tail) {
            return true;
        }
    }
    return false;
}

/* ------------------------------------------------------------- validation */

/**
 * @param array<string, mixed> $body
 * @return array{ok: true, data: array<string, mixed>}|array{ok: false, errors: array<string, string>}
 */
function cms_coach_validate(array $body): array
{
    $errors = [];
    $line = static function (string $key) use ($body): string {
        $value = $body[$key] ?? '';
        return is_string($value) ? trim(preg_replace('/\s+/', ' ', $value) ?? '') : '';
    };

    $email = strtolower($line('email'));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || cms_ops_text_len($email) > 255) {
        $errors['email'] = 'Enter a valid email address.';
    }

    $name = $line('name');
    if ($name === '' || cms_ops_text_len($name) > 120) {
        $errors['name'] = 'Enter your full name.';
    }

    $address = $line('address');
    if ($address === '' || cms_ops_text_len($address) > 500) {
        $errors['address'] = 'Enter your address.';
    }

    $phone = preg_replace('/\D+/', '', $line('phone')) ?? '';
    // Store Indian mobiles as 10 digits, whether typed with +91 or a leading 0.
    if (strlen($phone) === 12 && strpos($phone, '91') === 0) {
        $phone = substr($phone, 2);
    } elseif (strlen($phone) === 11 && $phone[0] === '0') {
        $phone = substr($phone, 1);
    }
    if (strlen($phone) < 10 || strlen($phone) > 15) {
        $errors['phone'] = 'Enter a 10 digit mobile number.';
    }

    $dob = $line('date_of_birth');
    if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $dob, $m) !== 1 || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
        $errors['date_of_birth'] = 'Enter your date of birth.';
    } elseif ($dob > gmdate('Y-m-d', strtotime('-14 years')) || $dob < gmdate('Y-m-d', strtotime('-90 years'))) {
        $errors['date_of_birth'] = 'Check your date of birth.';
    }

    $qualification = $line('qualification');
    if ($qualification === '' || cms_ops_text_len($qualification) > 255) {
        $errors['qualification'] = 'Enter your education qualification.';
    }

    $employment = $line('employment_status');
    if ($employment !== 'Employed' && $employment !== 'Unemployed') {
        $errors['employment_status'] = 'Choose your employment status.';
    }

    $company = $line('previous_company');
    if (cms_ops_text_len($company) > 255) {
        $errors['previous_company'] = 'Use 255 characters or fewer.';
    }
    $post = $line('previous_post');
    if (cms_ops_text_len($post) > 255) {
        $errors['previous_post'] = 'Use 255 characters or fewer.';
    }

    $vehicle = $line('has_vehicle');
    if ($vehicle !== 'yes' && $vehicle !== 'no') {
        $errors['has_vehicle'] = 'Choose Yes or No.';
    }
    $travel = $line('willing_to_travel');
    if ($travel !== 'yes' && $travel !== 'no') {
        $errors['willing_to_travel'] = 'Choose Yes or No.';
    }

    if (empty($body['agreed'])) {
        $errors['agreed'] = 'You need to agree to the terms to register.';
    }

    if ($errors !== []) {
        return ['ok' => false, 'errors' => $errors];
    }
    return [
        'ok' => true,
        'data' => [
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'address' => $address,
            'date_of_birth' => $dob,
            'qualification' => $qualification,
            'employment_status' => $employment,
            'previous_company' => $company !== '' ? $company : null,
            'previous_post' => $post !== '' ? $post : null,
            'has_vehicle' => $vehicle === 'yes' ? 1 : 0,
            'willing_to_travel' => $travel === 'yes' ? 1 : 0,
        ],
    ];
}

/* ---------------------------------------------------------------- resumes */

function cms_coach_resume_dir(): string
{
    $dir = cms_uploads_dir() . DIRECTORY_SEPARATOR . 'coach-resumes';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    // Resumes are private: nothing here may be fetched by URL. The API serves them after login.
    $guard = $dir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!is_file($guard)) {
        @file_put_contents($guard, "Require all denied\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
    }
    return $dir;
}

/**
 * Check and store an uploaded resume. The type is decided from the file's own first bytes.
 *
 * @param array<string, mixed> $file an entry of $_FILES
 * @return array{ok: true, path: string}|array{ok: false, error: string}
 */
function cms_coach_save_resume(array $file): array
{
    $error = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
    $tooBig = 'That file is too large. The limit is 5 MB.';
    if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
        return ['ok' => false, 'error' => $tooBig];
    }
    if ($error !== UPLOAD_ERR_OK || empty($file['tmp_name'])) {
        return ['ok' => false, 'error' => 'The resume could not be uploaded. Please try again.'];
    }
    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > CMS_COACH_MAX_RESUME_BYTES) {
        return ['ok' => false, 'error' => $tooBig];
    }

    $head = (string) file_get_contents((string) $file['tmp_name'], false, null, 0, 8);
    $nameExt = strtolower(pathinfo((string) ($file['name'] ?? ''), PATHINFO_EXTENSION));
    $ext = null;
    if (strncmp($head, '%PDF', 4) === 0) {
        $ext = 'pdf';
    } elseif (strncmp($head, "\xD0\xCF\x11\xE0", 4) === 0 && $nameExt === 'doc') {
        $ext = 'doc';
    } elseif (strncmp($head, "PK\x03\x04", 4) === 0 && $nameExt === 'docx') {
        $ext = 'docx';
    } elseif (strncmp($head, "\xFF\xD8\xFF", 3) === 0) {
        $ext = 'jpg';
    } elseif (strncmp($head, "\x89PNG", 4) === 0) {
        $ext = 'png';
    }
    if ($ext === null) {
        return ['ok' => false, 'error' => 'Upload a PDF, Word document, JPG or PNG.'];
    }

    $filename = 'resume_' . gmdate('Ymd_His') . '_' . bin2hex(random_bytes(6)) . '.' . $ext;
    $dest = cms_coach_resume_dir() . DIRECTORY_SEPARATOR . $filename;
    $saved = is_uploaded_file((string) $file['tmp_name'])
        ? move_uploaded_file((string) $file['tmp_name'], $dest)
        : copy((string) $file['tmp_name'], $dest);
    if (!$saved) {
        return ['ok' => false, 'error' => 'The resume could not be saved. Please try again.'];
    }
    return ['ok' => true, 'path' => 'coach-resumes/' . $filename];
}

/**
 * Where a coach's resume is: a private file here, or a link carried over from Bubble.
 *
 * @return array{type: 'file', path: string}|array{type: 'url', url: string}|null
 */
function cms_coach_resume(?string $stored): ?array
{
    $stored = trim((string) $stored);
    if ($stored === '') {
        return null;
    }
    if (strpos($stored, 'https://') === 0) {
        return ['type' => 'url', 'url' => $stored];
    }
    if (strpos($stored, 'coach-resumes/') !== 0) {
        return null;
    }
    $dir = realpath(cms_coach_resume_dir());
    $path = realpath(cms_uploads_dir() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $stored));
    if ($dir === false || $path === false || strpos($path, $dir . DIRECTORY_SEPARATOR) !== 0 || !is_file($path)) {
        return null;
    }
    return ['type' => 'file', 'path' => $path];
}

/* ---------------------------------------------------------------- writing */

/**
 * Insert ($id null) or update a person. Only the given fields are written.
 *
 * @param array<string, mixed> $fields column => value
 */
function cms_coach_write(?int $id, array $fields): int
{
    if (cms_dev_json_enabled()) {
        $bundle = cms_ops_json_bundle();
        if ($id === null) {
            $maxId = 0;
            foreach ($bundle['team'] as $existing) {
                $maxId = max($maxId, (int) ($existing['id'] ?? 0));
            }
            $id = $maxId + 1;
            $bundle['team'][] = ['id' => $id] + $fields;
        } else {
            foreach ($bundle['team'] as &$row) {
                if ((int) ($row['id'] ?? 0) === $id) {
                    $row = array_merge($row, $fields);
                }
            }
            unset($row);
        }
        cms_ops_json_save_bundle($bundle);
        return $id;
    }

    cms_coach_migrate_if_needed();
    $pdo = cms_db();
    $columns = array_keys($fields);
    if ($id === null) {
        $sql = 'INSERT INTO team_members (' . implode(', ', $columns) . ') VALUES (:' . implode(', :', $columns) . ')';
        $pdo->prepare($sql)->execute($fields);
        return (int) $pdo->lastInsertId();
    }
    $set = [];
    foreach ($columns as $column) {
        $set[] = $column . ' = :' . $column;
    }
    $pdo->prepare('UPDATE team_members SET ' . implode(', ', $set) . ' WHERE id = :row_id')
        ->execute($fields + ['row_id' => $id]);
    return $id;
}

/** Delete a stored resume file (links to Bubble are left alone). */
function cms_coach_forget_resume(?string $stored): void
{
    $resume = cms_coach_resume($stored);
    if ($resume !== null && $resume['type'] === 'file') {
        @unlink($resume['path']);
    }
}

/* ----------------------------------------------------------- registration */

/**
 * @param array<string, mixed> $data from cms_coach_validate()
 */
function cms_coach_create(array $data, ?string $resumePath): int
{
    return cms_coach_write(null, $data + [
        'position' => 'Coach',
        'status' => 'inactive',
        'resume_path' => $resumePath,
        'terms_accepted_at' => gmdate('Y-m-d H:i:s'),
        'created_at' => gmdate('Y-m-d H:i:s'),
    ]);
}

/** At most a few registrations an hour from one address, so the public form cannot be flooded. */
function cms_coach_rate_ok(string $ip): bool
{
    $file = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'tgh-coach-' . substr(hash('sha256', __DIR__), 0, 12) . '.json';
    $handle = @fopen($file, 'c+');
    if (!$handle) {
        return true;
    }
    flock($handle, LOCK_EX);
    $data = json_decode((string) stream_get_contents($handle), true);
    $data = is_array($data) ? $data : [];
    $cutoff = time() - 3600;
    foreach ($data as $key => $times) {
        $data[$key] = array_values(array_filter((array) $times, static function ($t) use ($cutoff): bool {
            return (int) $t > $cutoff;
        }));
        if ($data[$key] === []) {
            unset($data[$key]);
        }
    }
    $key = hash('sha256', $ip);
    $allowed = count($data[$key] ?? []) < CMS_COACH_MAX_PER_HOUR;
    if ($allowed) {
        $data[$key][] = time();
    }
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($data) ?: '{}');
    flock($handle, LOCK_UN);
    fclose($handle);
    return $allowed;
}

/**
 * Tell the admin someone registered. A mail problem must not lose the registration.
 *
 * @param array<string, mixed> $data
 */
function cms_coach_notify_admin(array $data, bool $hasResume): void
{
    try {
        $lines = [
            'A new coach has registered.',
            '',
            'Name: ' . $data['name'],
            'Phone: ' . $data['phone'],
            'Email: ' . $data['email'],
            'Address: ' . $data['address'],
            'Qualification: ' . $data['qualification'],
            'Employment: ' . $data['employment_status'],
            'Has a vehicle: ' . ($data['has_vehicle'] ? 'Yes' : 'No'),
            'Can travel to other cities: ' . ($data['willing_to_travel'] ? 'Yes' : 'No'),
            'Resume: ' . ($hasResume ? 'Uploaded' : 'Not uploaded'),
            '',
            'They are saved as inactive. Review them here: ' . cms_public_origin() . '/admin/team',
        ];
        cms_mail_send(
            cms_settings_notify_email(),
            'New coach registration: ' . $data['name'],
            implode("\n", $lines),
            $data['email'],
        );
    } catch (Throwable $e) {
        // The registration is already saved.
    }
}

/* ------------------------------------------------------------------ admin */

/**
 * Events per person: every assignment, and the ones attended (the date has passed or the event is
 * marked completed, and it was not cancelled).
 *
 * @return array<int, array{total: int, attended: int}>
 */
function cms_coach_event_counts(): array
{
    $today = (new DateTimeImmutable('now', new DateTimeZone('Asia/Kolkata')))->format('Y-m-d');
    $counts = [];
    if (cms_dev_json_enabled()) {
        foreach (cms_ops_json_bundle()['bookings'] as $booking) {
            $status = (string) ($booking['event_status'] ?? '');
            $date = substr((string) ($booking['event_date'] ?? ''), 0, 10);
            $attended = !in_array($status, ['cancelled', 'upcoming'], true)
                && ($status === 'completed' || ($date !== '' && $date < $today));
            foreach (cms_ops_int_ids($booking['team_ids'] ?? []) as $id) {
                $counts[$id]['total'] = ($counts[$id]['total'] ?? 0) + 1;
                $counts[$id]['attended'] = ($counts[$id]['attended'] ?? 0) + ($attended ? 1 : 0);
            }
        }
        return $counts;
    }
    $stmt = cms_db()->prepare(
        "SELECT et.team_member_id AS id, COUNT(*) AS total,
                SUM(CASE WHEN e.event_status NOT IN ('cancelled', 'upcoming')
                          AND (e.event_status = 'completed' OR e.event_date < :today) THEN 1 ELSE 0 END) AS attended
         FROM event_team et INNER JOIN events e ON e.id = et.event_id
         GROUP BY et.team_member_id",
    );
    $stmt->execute(['today' => $today]);
    foreach ($stmt->fetchAll() ?: [] as $row) {
        $counts[(int) $row['id']] = ['total' => (int) $row['total'], 'attended' => (int) $row['attended']];
    }
    return $counts;
}

/** @return list<array<string, mixed>> */
function cms_coach_list(): array
{
    $rows = cms_coach_rows();
    $counts = cms_coach_event_counts();
    $out = [];
    foreach ($rows as $row) {
        $view = cms_coach_view($row);
        $view['event_count'] = $counts[$view['id']]['total'] ?? 0;
        $view['attended_count'] = $counts[$view['id']]['attended'] ?? 0;
        $out[] = $view;
    }
    usort($out, static function (array $a, array $b): int {
        return strcasecmp($a['name'], $b['name']);
    });
    return $out;
}

/** Indian mobiles are kept as 10 digits, whether typed with +91 or a leading 0. */
function cms_coach_phone(string $raw): string
{
    $phone = preg_replace('/\D+/', '', $raw) ?? '';
    if (strlen($phone) === 12 && strpos($phone, '91') === 0) {
        return substr($phone, 2);
    }
    if (strlen($phone) === 11 && $phone[0] === '0') {
        return substr($phone, 1);
    }
    return $phone;
}

/**
 * The admin's add and edit form. Only name and mobile are required, so older records can be completed over time.
 *
 * @param array<string, mixed> $body
 * @return array{ok: true, data: array<string, mixed>}|array{ok: false, errors: array<string, string>}
 */
function cms_coach_validate_admin(array $body, ?int $id): array
{
    $errors = [];
    $line = static function (string $key) use ($body): string {
        $value = $body[$key] ?? '';
        return is_string($value) ? trim(preg_replace('/\s+/', ' ', $value) ?? '') : '';
    };

    $name = $line('name');
    if ($name === '' || cms_ops_text_len($name) > 120) {
        $errors['name'] = 'Enter the name.';
    }
    $phone = cms_coach_phone($line('phone'));
    if (strlen($phone) < 10 || strlen($phone) > 15) {
        $errors['phone'] = 'Enter a 10 digit mobile number.';
    }
    $email = strtolower($line('email'));
    if ($email !== '' && (!filter_var($email, FILTER_VALIDATE_EMAIL) || cms_ops_text_len($email) > 255)) {
        $errors['email'] = 'Enter a valid email address.';
    }

    $dob = $line('date_of_birth');
    if ($dob !== '') {
        if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $dob, $m) !== 1 || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])
            || $dob > gmdate('Y-m-d') || $dob < '1920-01-01') {
            $errors['date_of_birth'] = 'Check the date of birth.';
        }
    }

    $limits = ['address' => 500, 'qualification' => 255, 'previous_company' => 255, 'previous_post' => 255, 'referral' => 255];
    $text = [];
    foreach ($limits as $key => $limit) {
        $value = $line($key);
        if (cms_ops_text_len($value) > $limit) {
            $errors[$key] = 'Use ' . $limit . ' characters or fewer.';
        }
        $text[$key] = $value !== '' ? $value : null;
    }

    $employment = $line('employment_status');
    if (!in_array($employment, ['', 'Employed', 'Unemployed'], true)) {
        $errors['employment_status'] = 'Choose Employed or Unemployed.';
    }
    $status = $line('status');
    if ($status !== 'active' && $status !== 'inactive') {
        $errors['status'] = 'Choose Active or Inactive.';
    }

    // The same person should not be on the list twice.
    foreach (cms_coach_rows() as $row) {
        if ((int) $row['id'] === $id) {
            continue;
        }
        if ($email !== '' && !isset($errors['email']) && strcasecmp(trim((string) ($row['email'] ?? '')), $email) === 0) {
            $errors['email'] = trim((string) $row['name']) . ' already has this email.';
        }
        if (!isset($errors['phone']) && substr(cms_coach_phone((string) ($row['phone'] ?? '')), -10) === substr($phone, -10)) {
            $errors['phone'] = trim((string) $row['name']) . ' already has this number.';
        }
    }

    if ($errors !== []) {
        return ['ok' => false, 'errors' => $errors];
    }
    return [
        'ok' => true,
        'data' => [
            'name' => $name,
            'phone' => $phone,
            'email' => $email !== '' ? $email : null,
            'date_of_birth' => $dob !== '' ? $dob : null,
            'address' => $text['address'],
            'qualification' => $text['qualification'],
            'employment_status' => $employment !== '' ? $employment : null,
            'previous_company' => $text['previous_company'],
            'previous_post' => $text['previous_post'],
            'referral' => $text['referral'],
            'has_vehicle' => $line('has_vehicle') === 'yes' ? 1 : 0,
            'willing_to_travel' => $line('willing_to_travel') === 'yes' ? 1 : 0,
            'status' => $status,
        ],
    ];
}

function cms_coach_set_status(int $id, string $status): bool
{
    if (cms_coach_find($id) === null) {
        return false;
    }
    cms_coach_write($id, ['status' => $status]);
    return true;
}

/** Remove a person, their resume file and their event assignments. */
function cms_coach_delete(int $id): bool
{
    $row = cms_coach_find($id);
    if ($row === null) {
        return false;
    }
    if (cms_dev_json_enabled()) {
        $bundle = cms_ops_json_bundle();
        $bundle['team'] = array_values(array_filter($bundle['team'], static function ($item) use ($id): bool {
            return (int) ($item['id'] ?? 0) !== $id;
        }));
        foreach ($bundle['bookings'] as &$booking) {
            if (isset($booking['team_ids'])) {
                $booking['team_ids'] = array_values(array_diff(cms_ops_int_ids($booking['team_ids']), [$id]));
            }
        }
        unset($booking);
        cms_ops_json_save_bundle($bundle);
    } else {
        // event_team rows go with it (ON DELETE CASCADE).
        cms_db()->prepare('DELETE FROM team_members WHERE id = :id')->execute(['id' => $id]);
    }
    cms_coach_forget_resume($row['resume_path'] ?? null);
    return true;
}
