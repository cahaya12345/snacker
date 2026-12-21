# Panduan Deploy Gratis & Setup Produksi — SNACKER (Laravel)

Aplikasi **SNACKER** dibangun dengan **Laravel + SQLite** secara default sehingga siap di-deploy ke layanan hosting gratis/terjangkau tanpa perlu konfigurasi server MySQL terpisah (tetapi tetap 100% kompatibel dengan MySQL/PostgreSQL cukup melalui `.env`).

---

## 1. Setup Lokal (Laragon / Localhost)

1. Arahkan *Document Root* Laragon ke folder `public/` (atau jalankan `php artisan serve` di root `c:\laragon\www\snacker`).
2. Pastikan symlink storage aktif agar foto upload admin tampil di katalog:
   ```bash
   php artisan storage:link
   ```
3. Jalankan migrasi & *seeder* awal (67 menu SNACKER, pengaturan resto/ongkir/pembayaran, dan akun admin):
   ```bash
   php artisan migrate --seed
   ```
4. Akses aplikasi di `http://127.0.0.1:8000` atau `http://snacker.test`.

### Akses Admin Tersembunyi
- **Desktop:** tekan `Ctrl + Shift + A` (Windows/Linux) atau `Cmd + Shift + A` (macOS) di halaman utama.
- **Mobile/Tablet:** ketuk **logo SNACKER di header** atau teks **`© SNACKER` di footer** sebanyak **5 kali cepat** dalam 2,5 detik.
- **Kredensial awal hasil seeder** *(wajib segera diganti melalui menu **Akun Admin** setelah deploy)*:
  - Username: `admin` *(atau `admin@snacker.local`)*
  - Password: lihat komentar pada `database/seeders/AdminUserSeeder.php` atau atur lewat variabel `.env` `SNACKER_ADMIN_PASSWORD` sebelum menjalankan seeder.

---

## 2. Variabel Environment Produksi (`.env`)

Atur variabel berikut pada dashboard hosting Anda (Render, Railway, Fly.io, Koyeb, Leapcell, atau Shared Hosting PHP 8.2+):

```dotenv
APP_NAME=SNACKER
APP_ENV=production
APP_KEY=base64:GENERATE_DENGAN_PHP_ARTISAN_KEY_GENERATE
APP_DEBUG=false
APP_URL=https://domain-anda.com
APP_LOCALE=id
APP_TIMEZONE=Asia/Jakarta

DB_CONNECTION=sqlite
# Opsional: gunakan path disk persisten jika hosting menyediakan volume
# DB_DATABASE=/data/database.sqlite

SESSION_DRIVER=database
CACHE_STORE=database
QUEUE_CONNECTION=sync

# Konfigurasi SNACKER (opsional jika ingin ubah nilai awal sebelum seed)
SNACKER_WHATSAPP_PRIMARY=6287741646989
SNACKER_WHATSAPP_SECONDARY=628977486801
SNACKER_RESTAURANT_LAT=-6.399987
SNACKER_RESTAURANT_LNG=107.478203
SNACKER_RESTAURANT_MAPS_URL="https://maps.app.goo.gl/5pHACaWEuvPqSvpy7?g_st=ic"
SNACKER_DELIVERY_BASE_KM=2.0
SNACKER_DELIVERY_BASE_FEE=5000
SNACKER_DELIVERY_EXTRA_FEE=3000
SNACKER_DELIVERY_MAX_RADIUS_KM=10.0
```

> **Catatan:** Untuk menghasilkan `APP_KEY` baru secara aman:
> ```bash
> php artisan key:generate --show
> ```

---

## 3. Build & Start Command (PaaS / Container)

Project sudah menyertakan [`Procfile`](Procfile) untuk platform seperti Render, Railway, atau Heroku-compatible runners:

- **Build Command:**
  ```bash
  composer install --no-dev --optimize-autoloader
  touch database/database.sqlite
  php artisan storage:link
  php artisan config:cache
  php artisan route:cache
  php artisan view:cache
  ```
- **Release / First-Run Command:**
  ```bash
  php artisan migrate --force --seed
  ```
- **Start Command:**
  ```bash
  php artisan serve --host=0.0.0.0 --port=${PORT:-8000}
  ```

---

## 4. Checklist Sebelum Go-Live

- [ ] `APP_ENV=production` dan `APP_DEBUG=false`
- [ ] `APP_KEY` sudah terisi nilai unik
- [ ] `php artisan storage:link` sudah dijalankan (`public/storage` terhubung ke `storage/app/public`)
- [ ] `php artisan migrate --force --seed` berhasil tanpa error
- [ ] Login ke `/admin/dashboard` lalu ganti kata sandi default di tab **Akun Admin**
- [ ] Tes fitur tambah pesanan, pilih Delivery/Pickup, pin peta & ongkir otomatis, serta tombol kirim ke WhatsApp
- [ ] Jika menggunakan hosting *ephemeral filesystem* (seperti free tier Render), pasang *persistent disk/volume* untuk `database/database.sqlite` dan `storage/app/public`, atau arahkan `DB_CONNECTION=mysql` / `pgsql` ke database cloud gratis (misalnya Neon, Turso, atau Aiven).
