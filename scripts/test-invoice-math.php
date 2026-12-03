<?php
/**
 * Prints the GST split for a list of amounts, one JSON line per amount, so scripts/test-invoice-math.mjs can
 * check that the browser and the server agree to the paisa.
 * Run: php scripts/test-invoice-math.php
 */
declare(strict_types=1);

require_once __DIR__ . '/../cms/includes/bootstrap.php';
require_once __DIR__ . '/../cms/includes/ops-invoices.php';

$rows = [];
foreach (['inclusive', 'exclusive', 'none'] as $mode) {
    for ($paise = 0; $paise <= 2500000; $paise += 733) {
        $t = cms_invoice_totals($mode, $paise / 100);
        $rows[] = [$mode, $paise, (int) round($t['taxable'] * 100), (int) round($t['cgst'] * 100), (int) round($t['sgst'] * 100), (int) round($t['total'] * 100)];
    }
    foreach ([5900, 59, 1300000, 800000, 99999, 1, 50, 150, 10050] as $paise) {
        $t = cms_invoice_totals($mode, $paise / 100);
        $rows[] = [$mode, $paise, (int) round($t['taxable'] * 100), (int) round($t['cgst'] * 100), (int) round($t['sgst'] * 100), (int) round($t['total'] * 100)];
    }
}
echo json_encode($rows), "\n";
