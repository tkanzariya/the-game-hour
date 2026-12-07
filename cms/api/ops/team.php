<?php
declare(strict_types=1);

require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/ops-coaches.php';

header('Cache-Control: no-store');

cms_ops_require_json_admin();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$id = (int) ($_GET['id'] ?? 0);

try {
    if ($method === 'GET' && $id > 0 && !empty($_GET['resume'])) {
        $row = cms_coach_find($id);
        $resume = $row === null ? null : cms_coach_resume($row['resume_path'] ?? null);
        if ($resume === null) {
            http_response_code(404);
            header('Content-Type: text/plain; charset=utf-8');
            echo 'No resume on file.';
            exit;
        }
        if ($resume['type'] === 'url') {
            header('Location: ' . $resume['url'], true, 302);
            exit;
        }
        $types = [
            'pdf' => 'application/pdf',
            'doc' => 'application/msword',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'jpg' => 'image/jpeg',
            'png' => 'image/png',
        ];
        $ext = strtolower(pathinfo($resume['path'], PATHINFO_EXTENSION));
        $name = trim(preg_replace('/[^A-Za-z0-9 _-]+/', '', (string) $row['name']) ?? '') ?: 'coach';
        header('Content-Type: ' . ($types[$ext] ?? 'application/octet-stream'));
        header('Content-Length: ' . (string) filesize($resume['path']));
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, no-store');
        $disposition = in_array($ext, ['pdf', 'jpg', 'png'], true) ? 'inline' : 'attachment';
        header('Content-Disposition: ' . $disposition . '; filename="Resume - ' . $name . '.' . $ext . '"');
        readfile($resume['path']);
        exit;
    }

    if ($method === 'GET') {
        cms_json_response(['ok' => true, 'team' => cms_coach_list()]);
    }

    cms_ops_verify_json_csrf();

    if ($method === 'DELETE') {
        if ($id <= 0 || !cms_coach_delete($id)) {
            cms_json_response(['ok' => false, 'error' => 'That person was not found.'], 404);
        }
        cms_json_response(['ok' => true, 'team' => cms_coach_list()]);
    }

    if ($method === 'POST') {
        $status = (string) (cms_ops_read_json_body()['status'] ?? '');
        if ($status !== 'new' && $status !== 'active') {
            cms_json_response(['ok' => false, 'error' => 'Unknown status.'], 422);
        }
        if ($id <= 0 || !cms_coach_set_status($id, $status)) {
            cms_json_response(['ok' => false, 'error' => 'That person was not found.'], 404);
        }
        cms_json_response(['ok' => true, 'team' => cms_coach_list()]);
    }

    cms_json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
} catch (Throwable $e) {
    cms_json_response(['ok' => false, 'error' => 'Could not load the team. Please try again.'], 500);
}
