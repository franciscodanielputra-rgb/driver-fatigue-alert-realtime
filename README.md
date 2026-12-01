# Driver Fatigue Alert Tech — versi real-time

Aplikasi web pendamping pengemudi dengan peringatan istirahat berbasis durasi mengemudi,
mode admin (kelola pengemudi, log kejadian, SOS darurat), dan data **real-time** antar perangkat.

- **Frontend:** `public/index.html` (HTML + CSS + JavaScript murni)
- **Backend:** fungsi serverless Vercel di folder `api/`
- **Database:** Neon (PostgreSQL)

Cara kerja real-time:
- **HP pengemudi** mengirim status ke server tiap 10 detik, dan langsung saat status atau peringatan berubah.
- **HP admin** mengambil data terbaru tiap 3 detik.
- **SOS** dari pengemudi muncul di admin dalam ±3 detik, lengkap dengan lokasi GPS. Saat admin menekan **Tangani**, layar pengemudi ikut berubah.

---

## Isi proyek

```
api/        fungsi server: login, me, password, trip, events, sos, drivers, feed
lib/        koneksi database & autentikasi
public/     index.html (aplikasi)
db/         schema.sql (tabel database + akun admin awal)
package.json
```

---

## Langkah deploy (±15 menit, semua gratis)

### 1. Neon — buat database
1. Masuk ke **neon.tech** (bisa pakai akun GitHub/Google), lalu **Create project**.
   Pilih region **AWS Asia Pacific (Singapore)** supaya cepat dari Indonesia.
2. Di dashboard proyek, buka **SQL Editor**.
3. Salin seluruh isi `db/schema.sql`, tempel ke editor, lalu klik **Run**.
   Langkah ini membuat tabel dan akun admin awal.
4. Klik **Connect** (atau **Connection string**), lalu salin URL yang diawali `postgresql://…`.
   Simpan URL ini untuk langkah 3.

### 2. GitHub — unggah kode
1. Masuk ke **github.com**, klik **New repository**, beri nama misalnya `driver-fatigue-alert`.
   Repository boleh **Private**. Klik **Create repository**.
2. Di halaman repository baru, klik **uploading an existing file**.
3. Ekstrak file zip proyek ini, lalu seret **isi** foldernya ke halaman itu:
   folder `api`, `lib`, `public`, `db`, serta file `package.json`, `README.md`, dan `.gitignore`.
   > `.gitignore` adalah file tersembunyi. Kalau tidak terlihat, file ini boleh dilewati.
4. Klik **Commit changes**.

### 3. Vercel — online-kan aplikasinya
1. Masuk ke **vercel.com** dengan akun GitHub, lalu **Add New… → Project**.
2. Pilih repository `driver-fatigue-alert`, lalu klik **Import**.
3. **Framework Preset:** `Other`. Biarkan Build Command dan Output Directory kosong.
4. Buka **Environment Variables**, lalu tambahkan dua variabel ini:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | URL dari Neon (langkah 1.4) |
   | `AUTH_SECRET` | teks acak panjang, minimal 32 karakter (contoh: `k9Q2vX7…` — buat sendiri, jangan dibagikan) |

5. Klik **Deploy**. Setelah selesai, Anda mendapat alamat `https://driver-fatigue-alert.vercel.app`.

> **Alternatif langkah 1 + DATABASE_URL:** di Vercel, buka proyek → **Storage → Create Database → Neon**.
> Vercel otomatis membuat database dan mengisi `DATABASE_URL`. Setelah itu jalankan
> `db/schema.sql` di SQL Editor Neon (tombol **Open in Neon**), lalu **Redeploy**.

### 4. Pertama kali dipakai
1. Buka alamat Vercel Anda, lalu masuk dengan **admin / admin123**.
2. **Segera ganti kata sandi admin:** ketuk inisial **AP** di pojok kanan atas, lalu pilih **Ganti kata sandi**.
3. Buka tab **Pengemudi**, lalu **+ Tambah akun pengemudi** (misalnya `pengemudi1` dan `pengemudi2`).
4. Di HP pengemudi, buka alamat yang sama, masuk, lalu tekan **Mulai mengemudi**.
   Saat diminta, izinkan **lokasi** supaya SOS mengirim posisi GPS.

### Memperbarui aplikasi
Ubah atau unggah ulang file di GitHub (**Add file → Upload files**). Vercel otomatis
men-deploy ulang dalam ±1 menit.

---

## Catatan
- **Real-time memakai polling** (admin tiap 3 detik, pengemudi tiap 10 detik). Cara ini cocok untuk
  paket gratis Vercel, karena fungsi serverless tidak bisa menahan koneksi WebSocket.
- **Paket gratis Neon** punya batas jam komputasi per bulan. Database otomatis "tidur" kalau tidak
  ada yang membuka aplikasi. Selama layar admin terbuka, database tetap aktif.
- **Kata sandi** disimpan sebagai hash (scrypt), tidak pernah disimpan apa adanya. Sesi login berlaku 30 hari.
- **GPS dan getar** hanya berjalan di alamat `https://` (Vercel sudah memakainya). Getar hanya berfungsi di HP Android.
- **Bukan pengganti layanan darurat:** permintaan derek, mekanik, helper, rest area, dan Eco Route masih
  data contoh. SOS benar-benar terkirim ke admin, tetapi tidak menghubungi layanan darurat. Untuk keadaan
  yang mengancam jiwa, hubungi **112**.
