<?php
declare(strict_types=1);

/**
 * A plain log of what went wrong for a visitor on a public form (today: the booking form).
 *
 * One JSON object per line in uploads/problem-logs/. It is a file rather than a table so it still
 * works when the database is the thing that is down. Every visitor-facing failure gets a short
 * reference code (BK-7F3K2) that the visitor sees and quotes, and the same code is in the log.
 *
 * Nothing in here may throw: logging a problem must never become a second problem.
 */

const CMS_PROBLEM_LOG_MAX_BYTES = 1048576; // roll over at 1 MB, keep one older file
const CMS_PROBLEM_MAX_PER_HOUR = 30; // browser reports from one address
const CMS_PROBLEM_REF_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** @return list<string> the kinds a log line can have */
function cms_problem_kinds(): array
{
    return ['validation', 'upload', 'too_large', 'database', 'server', 'payload', 'network', 'timeout', 'response'];
}

function cms_problem_dir(): string
{
    $dir = cms_uploads_dir() . DIRECTORY_SEPARATOR . 'problem-logs';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    // Private: the log holds visitors' contact details. Only the admin API reads it.
    $guard = $dir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!is_file($guard)) {
        @file_put_contents($guard, "Require all denied\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
    }
    return $dir;
}

function cms_problem_new_ref(string $prefix = 'BK'): string
{
    $out = '';
    $max = strlen(CMS_PROBLEM_REF_ALPHABET) - 1;
    for ($i = 0; $i < 5; $i++) {
        $out .= CMS_PROBLEM_REF_ALPHABET[random_int(0, $max)];
    }
    return $prefix . '-' . $out;
}

function cms_problem_valid_ref(string $ref): bool
{
    return (bool) preg_match('/^BK-[A-HJKMNP-Z2-9]{5}$/', $ref);
}

/** @param mixed $value */
function cms_problem_clean($value, int $max = 300)
{
    if (is_array($value)) {
        $out = [];
        foreach (array_slice($value, 0, 30, true) as $key => $item) {
            $out[is_string($key) ? substr(preg_replace('/[^A-Za-z0-9_.-]/', '', $key) ?? '', 0, 40) : $key] = cms_problem_clean($item, $max);
        }
        return $out;
    }
    if (is_bool($value) || is_int($value) || is_float($value) || $value === null) {
        return $value;
    }
    $text = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', (string) $value) ?? '';
    return function_exists('mb_substr') ? mb_substr($text, 0, $max, 'UTF-8') : substr($text, 0, $max);
}

/**
 * Record a problem and return its reference code. Never throws.
 *
 * @param array<string, mixed> $context contact (name, phone, email), fields, status and the like
 */
function cms_problem_log(string $form, string $kind, string $message, array $context = [], ?string $ref = null): string
{
    $ref = $ref !== null && cms_problem_valid_ref($ref) ? $ref : cms_problem_new_ref();
    try {
        if (!in_array($kind, cms_problem_kinds(), true)) {
            $kind = 'server';
        }
        $line = [
            'ref' => $ref,
            'at' => gmdate('Y-m-d\TH:i:s\Z'),
            'form' => $form,
            'kind' => $kind,
            'message' => cms_problem_clean($message, 500),
            'context' => cms_problem_clean($context),
            'agent' => cms_problem_clean($_SERVER['HTTP_USER_AGENT'] ?? '', 180),
        ];
        $json = json_encode($line, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR);
        if ($json === false) {
            return $ref;
        }
        $dir = cms_problem_dir();
        $file = $dir . DIRECTORY_SEPARATOR . 'problems.log';
        if (is_file($file) && (int) @filesize($file) > CMS_PROBLEM_LOG_MAX_BYTES) {
            @rename($file, $dir . DIRECTORY_SEPARATOR . 'problems.old.log');
        }
        @file_put_contents($file, $json . "\n", FILE_APPEND | LOCK_EX);
    } catch (Throwable $e) {
        // Logging is best effort.
    }
    return $ref;
}

/**
 * The newest entries first.
 *
 * @return list<array<string, mixed>>
 */
function cms_problem_log_read(int $limit = 300): array
{
    $rows = [];
    try {
        $dir = cms_problem_dir();
        // The current file first, then the rolled-over one; each is oldest-first on disk.
        foreach (['problems.log', 'problems.old.log'] as $name) {
            $file = $dir . DIRECTORY_SEPARATOR . $name;
            if (!is_file($file)) {
                continue;
            }
            $lines = @file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
            foreach (array_reverse($lines) as $text) {
                $row = json_decode($text, true);
                if (is_array($row) && isset($row['ref'])) {
                    $rows[] = $row;
                }
            }
        }
    } catch (Throwable $e) {
        return [];
    }
    return array_slice($rows, 0, max(1, $limit));
}

/** At most a few reports an hour from one address, so the public report address cannot be flooded. */
function cms_problem_rate_ok(string $ip): bool
{
    $file = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'tgh-problem-' . substr(hash('sha256', __DIR__), 0, 12) . '.json';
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
    $allowed = count($data[$key] ?? []) < CMS_PROBLEM_MAX_PER_HOUR;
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

/** "8M", "512K" or "1G" from php.ini as bytes; 0 when it is unlimited or unreadable. */
function cms_problem_ini_bytes(string $value): int
{
    $value = trim($value);
    if ($value === '' || $value === '0' || $value === '-1') {
        return 0;
    }
    $number = (int) $value;
    switch (strtolower(substr($value, -1))) {
        case 'g':
            return $number * 1073741824;
        case 'm':
            return $number * 1048576;
        case 'k':
            return $number * 1024;
    }
    return $number;
}
