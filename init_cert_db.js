const { getDb } = require('./database/db');
const fs = require('fs');
const path = require('path');
const db = getDb();

try {
    console.log('Tablolar olusturuluyor...');

    // Schema.sql'i manuel oku ve calistir
    const schemaPath = path.join(__dirname, 'database', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schema);

    console.log('Tablolar olusturuldu. Test verileri ekleniyor...');

    const insertCert = db.prepare('INSERT OR IGNORE INTO certificates (company_name, certificate_no, status, issue_date, expiry_date) VALUES (?, ?, ?, ?, ?)');

    insertCert.run('Test Gida LTD', 'KSH-2025-001', 'active', '2025-01-01', '2026-01-01');
    insertCert.run('Ornek Lojistik', 'KSH-2025-002', 'expired', '2024-01-01', '2025-01-01');

    console.log('Islem tamamlandi.');
} catch (error) {
    console.error('Hata:', error);
} finally {
    process.exit();
}
