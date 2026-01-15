const { getDb } = require('./database/db');
const db = getDb();

try {
    console.log('Header ve Footer ayarlari ekleniyor...');

    const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');

    insertSetting.run('header_menu', `ANA SAYFA | /
KOSHER BELGESİ | #hizmetler
İLETİŞİM | #iletisim
BAŞVUR | #basvuru
BELGE TAKİP | /verify.html`);

    insertSetting.run('footer_description', 'Güvenilir ve uluslararası standartlarda Kosher belgelendirme hizmetleri sunuyoruz. Ürünlerinizi global pazarlara taşıyın.');

    insertSetting.run('footer_quick_links', `Ana Sayfa | /
Hizmetlerimiz | #hizmetler
Süreç | #surec
S.S.S. | #sss
Blog | /blog.html
Başvuru | #basvuru`);

    insertSetting.run('footer_services_links', `Kosher Sertifikası | #
Danışmanlık | #
Denetim | #
Eğitim | #`);

    insertSetting.run('footer_copyright', '© 2025 Kosher Certification. Tüm hakları saklıdır.');

    console.log('Ayarlar basariyla eklendi.');
} catch (error) {
    console.error('Hata:', error);
}
