const { getDb } = require('./database/db');
const db = getDb();

try {
    const insertCert = db.prepare('INSERT OR IGNORE INTO certificates (company_name, certificate_no, status, issue_date, expiry_date) VALUES (?, ?, ?, ?, ?)');

    insertCert.run('Test Gıda LTD', 'KSH-2025-001', 'active', '2025-01-01', '2026-01-01');
    insertCert.run('Örnek Lojistik', 'KSH-2025-002', 'expired', '2024-01-01', '2025-01-01');

    console.log('Test verileri basariyla eklendi.');
} catch (error) {
    console.error('Hata:', error);
} finally {
    process.exit();
}
