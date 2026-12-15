<?php
declare(strict_types=1);

require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/ops-store.php';
require_once __DIR__ . '/../../includes/problem-log.php';

header('Cache-Control: no-store');

cms_ops_require_json_admin();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    cms_json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
}

cms_json_response(['ok' => true, 'problems' => cms_problem_log_read(300)]);
