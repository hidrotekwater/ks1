const { getDb } = require('./database/db');
const db = getDb();

try {
    console.log('Veritabani semasi guncelleniyor...');

    // Sütunları tek tek eklemeyi dene (zaten varsa hata verir, catch ile yakala veya ignore et)
    try { db.prepare('ALTER TABLE certificates ADD COLUMN address TEXT').run(); console.log('address eklendi'); } catch (e) { console.log('address zaten var veya hata:', e.message); }
    try { db.prepare('ALTER TABLE certificates ADD COLUMN phone TEXT').run(); console.log('phone eklendi'); } catch (e) { console.log('phone zaten var veya hata:', e.message); }
    try { db.prepare('ALTER TABLE certificates ADD COLUMN email TEXT').run(); console.log('email eklendi'); } catch (e) { console.log('email zaten var veya hata:', e.message); }

    console.log('Guncelleme tamamlandi.');
} catch (error) {
    console.error('Genel Hata:', error);
}
