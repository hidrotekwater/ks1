-- Kosher Certification Database Schema

-- Site Settings
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Insert default settings
INSERT OR IGNORE INTO settings (key, value) VALUES 
    ('site_name', 'Kosher Certification'),
    ('site_description', 'Güvenilir Kosher Belgelendirme Hizmetleri'),
    ('logo', '/images/logo.png'),
    ('favicon', '/images/favicon.png'),
    ('meta_title', 'Kosher Sertifikasyon - Güvenilir Kosher Belgelendirme'),
    ('meta_description', 'Güvenilir Kosher Sertifikası - Küresel uyum ve güvenilir Kosher belgelendirme hizmetleri'),
    ('meta_keywords', 'kosher, sertifika, belgelendirme, helal, gıda güvenliği'),
    ('whatsapp_number', '+902120000000'),
    ('contact_email', 'info@koshercert.com'),
    ('contact_phone', '+90 (212) 000 00 00'),
    ('contact_address', 'İstanbul, Türkiye'),
    ('smtp_host', ''),
    ('smtp_port', '587'),
    ('smtp_user', ''),
    ('smtp_pass', ''),
    ('smtp_from', ''),
    ('smtp_secure', 'false'),
    ('facebook_url', '#'),
    ('twitter_url', '#'),
    ('instagram_url', '#'),
    ('linkedin_url', '#'),
    ('header_menu', 'ANA SAYFA | /
KOSHER BELGESİ | #hizmetler
İLETİŞİM | #iletisim
BAŞVUR | #basvuru
BELGE TAKİP | /verify.html'),
    ('footer_description', 'Güvenilir ve uluslararası standartlarda Kosher belgelendirme hizmetleri sunuyoruz. Ürünlerinizi global pazarlara taşıyın.'),
    ('footer_quick_links', 'Ana Sayfa | /
Hizmetlerimiz | #hizmetler
Süreç | #surec
S.S.S. | #sss
Blog | /blog.html
Başvuru | #basvuru'),
    ('footer_services_links', 'Kosher Sertifikası | #
Danışmanlık | #
Denetim | #
Eğitim | #'),
    ('footer_copyright', '© 2025 Kosher Certification. Tüm hakları saklıdır.');

-- Blog Posts
CREATE TABLE IF NOT EXISTS blog_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    content TEXT,
    excerpt TEXT,
    featured_image TEXT,
    meta_title TEXT,
    meta_description TEXT,
    meta_keywords TEXT,
    status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'published')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Form Submissions
CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT,
    contact_name TEXT,
    phone TEXT,
    email TEXT,
    product_group TEXT,
    message TEXT,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Admin Users
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT,
    email TEXT,
    role TEXT DEFAULT 'admin',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Sertifikalı şirketler (Sorgu için)
CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT UNIQUE NOT NULL,
    address TEXT,
    phone TEXT,
    email TEXT,
    certificate_no TEXT UNIQUE,
    status TEXT DEFAULT 'active', -- active, expired, suspended
    issue_date DATE,
    expiry_date DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- IP Takip Logları
CREATE TABLE IF NOT EXISTS verification_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ip_address TEXT NOT NULL,
    searched_company TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_blog_slug ON blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_status ON blog_posts(status);
CREATE INDEX IF NOT EXISTS idx_submissions_read ON submissions(is_read);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_certs_company ON certificates(company_name);
CREATE INDEX IF NOT EXISTS idx_vlogs_ip ON verification_logs(ip_address);
