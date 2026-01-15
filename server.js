/**
 * Kosher Certification - Express Server
 */

require('dotenv').config();

const express = require('express');
const session = require('express-session');
const path = require('path');
const multer = require('multer');
const nodemailer = require('nodemailer');
const { settings, blog, submissions, users, stats } = require('./database/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, 'uploads'));
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (extname && mimetype) {
            return cb(null, true);
        }
        cb(new Error('Only image files are allowed!'));
    }
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
const isProduction = process.env.NODE_ENV === 'production';

// Trust proxy for reverse proxy setups (Nginx, Apache, etc.)
app.set('trust proxy', 1);

app.use(session({
    secret: process.env.SESSION_SECRET || 'kosher-secret-key-2025',
    resave: false,
    saveUninitialized: false,
    cookie: {
        // Only use secure cookies if explicitly using HTTPS
        // Set FORCE_HTTPS=true in .env if behind SSL terminating proxy
        secure: process.env.FORCE_HTTPS === 'true' || (isProduction && process.env.FORCE_HTTPS !== 'false'),
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Static files
app.use(express.static(path.join(__dirname)));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads directory exists
const fs = require('fs');
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Auth middleware
function requireAuth(req, res, next) {
    if (req.session && req.session.userId) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
}

// Language files directory
const langDir = path.join(__dirname, 'lang');

// Load language file
function loadLanguage(lang) {
    try {
        const filePath = path.join(langDir, `${lang}.json`);
        if (fs.existsSync(filePath)) {
            return JSON.parse(fs.readFileSync(filePath, 'utf8'));
        }
    } catch (e) {
        console.error('Language load error:', e);
    }
    // Default to Turkish
    return JSON.parse(fs.readFileSync(path.join(langDir, 'tr.json'), 'utf8'));
}

// Country to language mapping
const countryToLanguage = {
    'TR': 'tr',  // Turkey
    'US': 'en', 'GB': 'en', 'AU': 'en', 'CA': 'en', 'NZ': 'en', 'IE': 'en', // English speaking
    'DE': 'en', 'FR': 'en', 'IT': 'en', 'ES': 'en', 'NL': 'en', // EU - fallback to English
    'IL': 'en', // Israel - English for now (can add Hebrew later)
    'RU': 'en', 'UA': 'en', // Russian speaking - fallback to English
    'JP': 'en', 'CN': 'en', 'KR': 'en', // Asian - fallback to English
};

// Get language from IP using free IP-API
async function getLanguageFromIP(ip) {
    try {
        // Skip for localhost
        if (ip === '127.0.0.1' || ip === '::1' || ip.includes('localhost')) {
            return 'tr'; // Default for local development
        }

        // Use ip-api.com (free, no API key needed)
        const https = require('https');
        return new Promise((resolve) => {
            const cleanIP = ip.replace('::ffff:', '');
            https.get(`https://ipapi.co/${cleanIP}/country/`, (resp) => {
                let data = '';
                resp.on('data', (chunk) => { data += chunk; });
                resp.on('end', () => {
                    const country = data.trim().toUpperCase();
                    resolve(countryToLanguage[country] || 'en');
                });
            }).on('error', () => {
                resolve('tr'); // Default on error
            });
        });
    } catch (e) {
        return 'tr'; // Default on error
    }
}

// ==========================================
// PUBLIC API ROUTES
// ==========================================

// Get language based on IP
app.get('/api/lang/detect', async (req, res) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
        const lang = await getLanguageFromIP(ip);
        res.json({ lang, ip: ip.replace('::ffff:', '') });
    } catch (error) {
        res.json({ lang: 'tr', error: error.message });
    }
});

// Get language file
app.get('/api/lang/:code', (req, res) => {
    try {
        const lang = req.params.code || 'tr';
        const translations = loadLanguage(lang);
        res.json(translations);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get available languages
app.get('/api/lang', (req, res) => {
    try {
        const files = fs.readdirSync(langDir).filter(f => f.endsWith('.json'));
        const languages = files.map(f => {
            const data = JSON.parse(fs.readFileSync(path.join(langDir, f), 'utf8'));
            return { code: f.replace('.json', ''), name: data.lang_name || f };
        });
        res.json(languages);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get public settings
app.get('/api/settings', (req, res) => {
    try {
        const allSettings = settings.getAll();
        // Only return public settings
        const publicSettings = {
            site_name: allSettings.site_name,
            site_description: allSettings.site_description,
            logo: allSettings.logo,
            favicon: allSettings.favicon,
            whatsapp_number: allSettings.whatsapp_number,
            contact_email: allSettings.contact_email,
            contact_phone: allSettings.contact_phone,
            contact_address: allSettings.contact_address,
            facebook_url: allSettings.facebook_url,
            twitter_url: allSettings.twitter_url,
            instagram_url: allSettings.instagram_url,
            linkedin_url: allSettings.linkedin_url
        };
        res.json(publicSettings);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get published blog posts
app.get('/api/blog', (req, res) => {
    try {
        const status = req.query.status === 'published' ? 'published' : null;
        const posts = blog.getAll(status);
        res.json(posts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single blog post by slug
app.get('/api/blog/:slug', (req, res) => {
    try {
        const post = blog.getBySlug(req.params.slug);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        res.json(post);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Submit contact form
app.post('/api/contact', async (req, res) => {
    try {
        const { company_name, contact_name, phone, email, product_group, message } = req.body;

        // Validate required fields
        if (!company_name || !contact_name || !phone || !email || !product_group) {
            return res.status(400).json({ error: 'Tüm alanlar zorunludur' });
        }

        // Save to database
        const id = submissions.create({
            company_name,
            contact_name,
            phone,
            email,
            product_group,
            message: message || ''
        });

        // Try to send email notification
        const smtpSettings = settings.getAll();
        if (smtpSettings.smtp_host && smtpSettings.smtp_user) {
            try {
                const transporter = nodemailer.createTransport({
                    host: smtpSettings.smtp_host,
                    port: parseInt(smtpSettings.smtp_port) || 587,
                    secure: smtpSettings.smtp_secure === 'true',
                    auth: {
                        user: smtpSettings.smtp_user,
                        pass: smtpSettings.smtp_pass
                    }
                });

                await transporter.sendMail({
                    from: smtpSettings.smtp_from || smtpSettings.smtp_user,
                    to: smtpSettings.contact_email,
                    subject: `Yeni Kosher Başvurusu: ${company_name}`,
                    html: `
                        <h2>Yeni Başvuru</h2>
                        <p><strong>Firma Adı:</strong> ${company_name}</p>
                        <p><strong>Yetkili:</strong> ${contact_name}</p>
                        <p><strong>Telefon:</strong> ${phone}</p>
                        <p><strong>E-posta:</strong> ${email}</p>
                        <p><strong>Ürün Grubu:</strong> ${product_group}</p>
                        ${message ? `<p><strong>Mesaj:</strong> ${message}</p>` : ''}
                    `
                });
            } catch (emailError) {
                console.error('Email send error:', emailError);
                // Don't fail the request if email fails
            }
        }

        res.json({ success: true, id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Public Site Settings API (for frontend dynamic content)
app.get('/api/site-settings', (req, res) => {
    try {
        const allSettings = db.settings.getAll();
        // Only return public settings (not SMTP credentials)
        const publicSettings = {};
        const publicKeys = [
            'site_name', 'site_description', 'logo', 'favicon',
            'contact_email', 'contact_phone', 'contact_address', 'whatsapp_number',
            'facebook_url', 'twitter_url', 'instagram_url', 'linkedin_url',
            'header_menu', 'footer_description', 'footer_quick_links',
            'footer_services_links', 'footer_copyright', 'site_theme'
        ];

        publicKeys.forEach(key => {
            if (allSettings[key] !== undefined) {
                publicSettings[key] = allSettings[key];
            }
        });

        res.json(publicSettings);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Search certificates (for autocomplete - Public)
// Türkçe karakter normalize fonksiyonu
function turkishNormalize(str) {
    if (!str) return '';
    return str
        .toLowerCase()
        .replace(/İ/gi, 'i')
        .replace(/I/g, 'ı')
        .replace(/ı/g, 'i')
        .replace(/Ğ/gi, 'g')
        .replace(/Ü/gi, 'u')
        .replace(/Ş/gi, 's')
        .replace(/Ö/gi, 'o')
        .replace(/Ç/gi, 'c')
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c');
}

app.get('/api/search', (req, res) => {
    try {
        const { q } = req.query;
        if (!q || q.length < 1) {
            return res.json([]);
        }

        const db = require('./database/db').getDb();
        // Tüm sertifikaları al ve JavaScript'te filtrele (Türkçe karakter desteği için)
        const allCerts = db.prepare('SELECT company_name, certificate_no FROM certificates').all();

        const normalizedQuery = turkishNormalize(q);

        const results = allCerts.filter(cert => {
            const normalizedName = turkishNormalize(cert.company_name);
            const normalizedCertNo = turkishNormalize(cert.certificate_no);
            return normalizedName.includes(normalizedQuery) || normalizedCertNo.includes(normalizedQuery);
        }).slice(0, 10);

        res.json(results);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Verify certificate (Public)
app.post('/api/verify', (req, res) => {
    try {
        const { company_name } = req.body;
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

        if (!company_name) {
            return res.status(400).json({ error: 'Firma adı gereklidir' });
        }

        const { verification } = require('./database/db');
        const result = verification.verify(company_name, ip);

        if (result) {
            res.json({ success: true, certificate: result });
        } else {
            res.status(404).json({ error: 'Belirtilen isimde aktif bir sertifika bulunamadı.' });
        }
    } catch (error) {
        res.status(403).json({ error: error.message });
    }
});

// ==========================================
// AUTH ROUTES
// ==========================================

app.post('/api/auth/login', (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Kullanıcı adı ve şifre gerekli' });
        }

        const user = users.getByUsername(username);

        if (!user || !users.validatePassword(password, user.password)) {
            return res.status(401).json({ error: 'Geçersiz kullanıcı adı veya şifre' });
        }

        req.session.userId = user.id;
        req.session.username = user.username;

        res.json({
            success: true,
            user: {
                id: user.id,
                username: user.username,
                name: user.name
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ error: 'Logout failed' });
        }
        res.json({ success: true });
    });
});

app.get('/api/auth/check', (req, res) => {
    if (req.session && req.session.userId) {
        const user = users.getById(req.session.userId);
        res.json({ authenticated: true, user });
    } else {
        res.json({ authenticated: false });
    }
});

// ==========================================
// ADMIN API ROUTES (Protected)
// ==========================================

// Dashboard stats
app.get('/api/admin/stats', requireAuth, (req, res) => {
    try {
        const dashboardStats = stats.getDashboardStats();
        res.json(dashboardStats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Settings management
app.get('/api/admin/settings', requireAuth, (req, res) => {
    try {
        res.json(settings.getAll());
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/admin/settings', requireAuth, (req, res) => {
    try {
        settings.setMultiple(req.body);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Blog management
app.get('/api/admin/blog', requireAuth, (req, res) => {
    try {
        const posts = blog.getAll();
        res.json(posts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/admin/blog/:id', requireAuth, (req, res) => {
    try {
        const post = blog.getById(parseInt(req.params.id));
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        res.json(post);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/blog', requireAuth, (req, res) => {
    try {
        const id = blog.create(req.body);
        res.json({ success: true, id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/admin/blog/:id', requireAuth, (req, res) => {
    try {
        blog.update(parseInt(req.params.id), req.body);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/admin/blog/:id', requireAuth, (req, res) => {
    try {
        blog.delete(parseInt(req.params.id));
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Submissions management
app.get('/api/admin/submissions', requireAuth, (req, res) => {
    try {
        const allSubmissions = submissions.getAll();
        res.json(allSubmissions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/admin/submissions/:id/read', requireAuth, (req, res) => {
    try {
        submissions.markAsRead(parseInt(req.params.id));
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/admin/submissions/:id', requireAuth, (req, res) => {
    try {
        submissions.delete(parseInt(req.params.id));
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Certificate Management
const { verification } = require('./database/db');

app.get('/api/admin/certificates', requireAuth, (req, res) => {
    try {
        const certs = verification.getAllCertificates();
        res.json(certs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/admin/certificates/expiring', requireAuth, (req, res) => {
    try {
        const expiring = verification.getExpiringCertificates(30);
        res.json(expiring);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/certificates', requireAuth, (req, res) => {
    try {
        verification.addCertificate(req.body);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/admin/certificates/:id', requireAuth, (req, res) => {
    try {
        verification.updateCertificate(parseInt(req.params.id), req.body);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/admin/certificates/:id', requireAuth, (req, res) => {
    try {
        verification.deleteCertificate(parseInt(req.params.id));
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// File upload
app.post('/api/admin/upload', requireAuth, upload.single('image'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        res.json({
            success: true,
            url: '/uploads/' + req.file.filename
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Test SMTP connection
app.post('/api/admin/smtp/test', requireAuth, async (req, res) => {
    try {
        const { smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, smtp_from } = req.body;

        const transporter = nodemailer.createTransport({
            host: smtp_host,
            port: parseInt(smtp_port) || 587,
            secure: smtp_secure === 'true',
            auth: {
                user: smtp_user,
                pass: smtp_pass
            }
        });

        await transporter.verify();
        res.json({ success: true, message: 'SMTP bağlantısı başarılı!' });
    } catch (error) {
        res.status(400).json({ error: 'SMTP bağlantısı başarısız: ' + error.message });
    }
});

// ==========================================
// CATCH-ALL & ERROR HANDLING
// ==========================================

// Serve admin pages
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

app.get('/admin/*', (req, res) => {
    const filePath = path.join(__dirname, req.path + '.html');
    if (fs.existsSync(filePath)) {
        res.sendFile(filePath);
    } else {
        res.sendFile(path.join(__dirname, 'admin', 'index.html'));
    }
});

// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🔯 Kosher Certification Server Started                   ║
║                                                            ║
║   Local:   http://localhost:${PORT}                          ║
║   Admin:   http://localhost:${PORT}/admin                    ║
║                                                            ║
║   Default Admin Login:                                     ║
║   Username: admin                                          ║
║   Password: admin123                                       ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
    `);
});
