/**
 * Database Helper Module
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

// Database path
const DB_PATH = path.join(__dirname, 'kosher.db');

// Initialize database
function initDatabase() {
    const db = new Database(DB_PATH);

    // Enable WAL mode for better performance
    db.pragma('journal_mode = WAL');

    // Read and execute schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schema);

    // Create default admin user if not exists
    const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
    if (!adminExists) {
        const hashedPassword = bcrypt.hashSync('admin123', 10);
        db.prepare('INSERT INTO users (username, password, name, email, role) VALUES (?, ?, ?, ?, ?)').run(
            'admin',
            hashedPassword,
            'Administrator',
            'admin@koshercert.com',
            'admin'
        );
        console.log('Default admin user created: admin / admin123');
    }

    return db;
}

// Get database instance
let dbInstance = null;

function getDb() {
    if (!dbInstance) {
        dbInstance = initDatabase();
    }
    return dbInstance;
}

// Settings helpers
const settings = {
    get(key) {
        const db = getDb();
        const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
        return row ? row.value : null;
    },

    getAll() {
        const db = getDb();
        const rows = db.prepare('SELECT key, value FROM settings').all();
        const result = {};
        rows.forEach(row => {
            result[row.key] = row.value;
        });
        return result;
    },

    set(key, value) {
        const db = getDb();
        db.prepare('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)').run(key, value);
    },

    setMultiple(data) {
        const db = getDb();
        const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)');
        const transaction = db.transaction((items) => {
            for (const [key, value] of Object.entries(items)) {
                stmt.run(key, value);
            }
        });
        transaction(data);
    }
};

// Blog helpers
const blog = {
    getAll(status = null) {
        const db = getDb();
        if (status) {
            return db.prepare('SELECT * FROM blog_posts WHERE status = ? ORDER BY created_at DESC').all(status);
        }
        return db.prepare('SELECT * FROM blog_posts ORDER BY created_at DESC').all();
    },

    getBySlug(slug) {
        const db = getDb();
        return db.prepare('SELECT * FROM blog_posts WHERE slug = ?').get(slug);
    },

    getById(id) {
        const db = getDb();
        return db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id);
    },

    create(data) {
        const db = getDb();
        const result = db.prepare(`
            INSERT INTO blog_posts (title, slug, content, excerpt, featured_image, meta_title, meta_description, meta_keywords, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            data.title,
            data.slug,
            data.content,
            data.excerpt,
            data.featured_image,
            data.meta_title,
            data.meta_description,
            data.meta_keywords,
            data.status || 'draft'
        );
        return result.lastInsertRowid;
    },

    update(id, data) {
        const db = getDb();
        db.prepare(`
            UPDATE blog_posts 
            SET title = ?, slug = ?, content = ?, excerpt = ?, featured_image = ?, 
                meta_title = ?, meta_description = ?, meta_keywords = ?, status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(
            data.title,
            data.slug,
            data.content,
            data.excerpt,
            data.featured_image,
            data.meta_title,
            data.meta_description,
            data.meta_keywords,
            data.status,
            id
        );
    },

    delete(id) {
        const db = getDb();
        db.prepare('DELETE FROM blog_posts WHERE id = ?').run(id);
    }
};

// Submissions helpers
const submissions = {
    getAll() {
        const db = getDb();
        return db.prepare('SELECT * FROM submissions ORDER BY created_at DESC').all();
    },

    getById(id) {
        const db = getDb();
        return db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
    },

    create(data) {
        const db = getDb();
        const result = db.prepare(`
            INSERT INTO submissions (company_name, contact_name, phone, email, product_group, message)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            data.company_name,
            data.contact_name,
            data.phone,
            data.email,
            data.product_group,
            data.message || ''
        );
        return result.lastInsertRowid;
    },

    markAsRead(id) {
        const db = getDb();
        db.prepare('UPDATE submissions SET is_read = 1 WHERE id = ?').run(id);
    },

    delete(id) {
        const db = getDb();
        db.prepare('DELETE FROM submissions WHERE id = ?').run(id);
    },

    getUnreadCount() {
        const db = getDb();
        const result = db.prepare('SELECT COUNT(*) as count FROM submissions WHERE is_read = 0').get();
        return result.count;
    }
};

// Users helpers
const users = {
    getByUsername(username) {
        const db = getDb();
        return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    },

    getById(id) {
        const db = getDb();
        return db.prepare('SELECT id, username, name, email, role, created_at FROM users WHERE id = ?').get(id);
    },

    validatePassword(plainPassword, hashedPassword) {
        return bcrypt.compareSync(plainPassword, hashedPassword);
    },

    updatePassword(id, newPassword) {
        const db = getDb();
        const hashedPassword = bcrypt.hashSync(newPassword, 10);
        db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashedPassword, id);
    }
};

// Stats helpers
const stats = {
    getDashboardStats() {
        const db = getDb();

        const totalPosts = db.prepare('SELECT COUNT(*) as count FROM blog_posts').get().count;
        const publishedPosts = db.prepare('SELECT COUNT(*) as count FROM blog_posts WHERE status = ?').get('published').count;
        const totalSubmissions = db.prepare('SELECT COUNT(*) as count FROM submissions').get().count;
        const unreadSubmissions = db.prepare('SELECT COUNT(*) as count FROM submissions WHERE is_read = 0').get().count;
        const recentSubmissions = db.prepare('SELECT * FROM submissions ORDER BY created_at DESC LIMIT 5').all();

        return {
            totalPosts,
            publishedPosts,
            totalSubmissions,
            unreadSubmissions,
            recentSubmissions
        };
    }
};

// Certificates & Verification helpers
const verification = {
    // Şirket adına veya belge numarasına göre sertifika sorgula
    verify(searchTerm, ipAddress) {
        const db = getDb();

        // 1. IP Kısıtlaması Kontrolü: Bu IP kaç farklı şirket aramış?
        const previousSearches = db.prepare(`
            SELECT DISTINCT searched_company FROM verification_logs 
            WHERE ip_address = ?
        `).all(ipAddress);

        const searchTermLower = searchTerm.toLowerCase();

        // Daha önce aranan şirketlerden biri mi kontrol et
        const alreadySearched = previousSearches.some(
            s => s.searched_company.toLowerCase() === searchTermLower
        );

        // Eğer daha önce aramadığı yeni bir şirket ve 3 farklı şirket limitine ulaşmışsa engelle
        if (!alreadySearched && previousSearches.length >= 3) {
            throw new Error('Her kullanıcı (IP) en fazla 3 farklı firma/belge için sorgulama yapabilir.');
        }

        // 2. Log Kaydı
        db.prepare('INSERT INTO verification_logs (ip_address, searched_company) VALUES (?, ?)').run(ipAddress, searchTerm);

        // 3. Şirketi veya Belge Numarasını Bul
        const result = db.prepare(`
            SELECT * FROM certificates 
            WHERE LOWER(company_name) = LOWER(?) OR LOWER(certificate_no) = LOWER(?)
        `).get(searchTerm, searchTerm);

        return result;
    },

    // Admin için sertifika yönetimi
    addCertificate(data) {
        const db = getDb();
        return db.prepare(`
            INSERT INTO certificates (company_name, address, phone, email, certificate_no, status, issue_date, expiry_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            data.company_name,
            data.address,
            data.phone,
            data.email,
            data.certificate_no,
            data.status,
            data.issue_date,
            data.expiry_date
        );
    },

    updateCertificate(id, data) {
        const db = getDb();
        db.prepare(`
            UPDATE certificates 
            SET company_name = ?, address = ?, phone = ?, email = ?, certificate_no = ?, status = ?, issue_date = ?, expiry_date = ?
            WHERE id = ?
        `).run(
            data.company_name,
            data.address,
            data.phone,
            data.email,
            data.certificate_no,
            data.status,
            data.issue_date,
            data.expiry_date,
            id
        );
    },

    deleteCertificate(id) {
        const db = getDb();
        db.prepare('DELETE FROM certificates WHERE id = ?').run(id);
    },

    getCertificateById(id) {
        const db = getDb();
        return db.prepare('SELECT * FROM certificates WHERE id = ?').get(id);
    },

    getAllCertificates() {
        const db = getDb();
        return db.prepare('SELECT * FROM certificates ORDER BY created_at DESC').all();
    },

    // Süresi dolan veya 30 günden az kalan sertifikaları getir
    getExpiringCertificates(days = 30) {
        const db = getDb();
        return db.prepare(`
            SELECT * FROM certificates 
            WHERE status = 'active' 
            AND date(expiry_date) <= date('now', '+' || ? || ' days')
            ORDER BY expiry_date ASC
        `).all(days);
    }
};

module.exports = {
    getDb,
    settings,
    blog,
    submissions,
    users,
    stats,
    verification
};
