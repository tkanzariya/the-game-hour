-- Invoices: one per event. The same invoice is sent again as payments come in.
-- Payment state is read from the event, so only what is typed on the invoice is stored here.

CREATE TABLE IF NOT EXISTS invoices (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id INT UNSIGNED NOT NULL,
  invoice_number VARCHAR(24) NOT NULL,
  invoice_date DATE NOT NULL,
  item_name VARCHAR(160) NOT NULL,
  hours DECIMAL(5,2) DEFAULT NULL,
  -- inclusive: amount is the event price (GST inside). exclusive: amount is the taxable value (GST added).
  -- none: GST switched off, amount is the total.
  gst_mode ENUM('inclusive','exclusive','none') NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  bill_name VARCHAR(160) NOT NULL,
  bill_address TEXT DEFAULT NULL,
  bill_phone VARCHAR(20) DEFAULT NULL,
  bill_email VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_invoices_event (event_id),
  UNIQUE KEY uq_invoices_number (invoice_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS invoice_sends (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT UNSIGNED NOT NULL,
  sent_at DATETIME NOT NULL,
  -- email: sent from the site. whatsapp, mailto, gmail: opened for the person to send themselves.
  channel VARCHAR(12) NOT NULL DEFAULT 'email',
  sent_to VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  payment_state ENUM('unpaid','advance','paid') NOT NULL,
  total DECIMAL(12,2) NOT NULL,
  due DECIMAL(12,2) NOT NULL,
  KEY idx_invoice_sends_invoice (invoice_id),
  CONSTRAINT fk_invoice_sends_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
