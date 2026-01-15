# Kosher Certification - Deployment Rehberi

## 🚀 kosheral.com'a Deploy

### 1. Sunucu Gereksinimleri

- **Node.js** 18+ (Önerilen: 20.x LTS)
- **NPM** 9+
- **SSL Sertifikası** (Let's Encrypt ücretsiz)
- **PM2** (Process Manager) - önerilir
- **Nginx** veya **Apache** (Reverse Proxy için)

---

### 2. Dosya Yükleme

```bash
# Sunucuya FTP/SFTP ile yükle veya:
scp -r kosher/ user@kosheral.com:/var/www/kosheral/
```

**Önemli:** `node_modules` klasörünü YÜKLEME! Sunucuda `npm install` çalıştır.

---

### 3. Sunucu Kurulumu

```bash
# Proje dizinine git
cd /var/www/kosheral

# Bağımlılıkları yükle
npm install

# .env dosyasını oluştur
cp .env.example .env
nano .env  # Değerleri düzenle
```

**.env Dosyasını Düzenle:**
```env
PORT=3000
NODE_ENV=production
SESSION_SECRET=super-gizli-anahtariniz-buraya-yazin
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=mail@kosheral.com
SMTP_PASS=uygulama-sifresi
```

---

### 4. PM2 ile Başlatma

```bash
# PM2 kurulumu (henüz yoksa)
npm install -g pm2

# Uygulamayı başlat
pm2 start server.js --name kosheral

# Otomatik başlatma
pm2 startup
pm2 save

# Logları izle
pm2 logs kosheral
```

---

### 5. Nginx Reverse Proxy

`/etc/nginx/sites-available/kosheral` dosyası:

```nginx
server {
    listen 80;
    server_name kosheral.com www.kosheral.com;
    return 301 https://kosheral.com$request_uri;
}

server {
    listen 443 ssl http2;
    server_name kosheral.com www.kosheral.com;

    ssl_certificate /etc/letsencrypt/live/kosheral.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/kosheral.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Upload limit
    client_max_body_size 10M;
}
```

```bash
# Aktifleştir
ln -s /etc/nginx/sites-available/kosheral /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

---

### 6. SSL Sertifikası (Let's Encrypt)

```bash
# Certbot kurulumu
apt install certbot python3-certbot-nginx

# SSL al
certbot --nginx -d kosheral.com -d www.kosheral.com

# Otomatik yenileme testi
certbot renew --dry-run
```

---

### 7. Kontrol Listesi

- [ ] `.env` dosyası düzenlendi
- [ ] `npm install` çalıştırıldı
- [ ] Veritabanı klasör izinleri ayarlandı (`chmod 755 database/`)
- [ ] Uploads klasör izinleri ayarlandı (`chmod 755 uploads/`)
- [ ] PM2 ile uygulama başlatıldı
- [ ] Nginx yapılandırıldı
- [ ] SSL sertifikası alındı
- [ ] Admin paneli test edildi (https://kosheral.com/admin)
- [ ] Ana sayfa test edildi

---

### 8. Admin Panel Erişimi

- **URL:** https://kosheral.com/admin
- **Kullanıcı:** admin
- **Şifre:** admin123

> ⚠️ **ÖNEMLİ:** İlk girişten sonra şifreyi değiştirin!

---

### 9. Sorun Giderme

**Sunucu başlamıyor:**
```bash
cd /var/www/kosheral
node server.js  # Manuel test
pm2 logs kosheral  # Hata logları
```

**Admin paneline girilemiyor:**
- Session cookie'leri kontrol et (HTTPS gerekli)
- `NODE_ENV=production` ayarlandı mı?
- Nginx `X-Forwarded-Proto` header'ı gönderiyor mu?

**Veritabanı hatası:**
```bash
chmod 755 database/
chmod 644 database/kosher.db
```
