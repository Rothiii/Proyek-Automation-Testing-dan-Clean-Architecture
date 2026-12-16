# Forum API

REST API forum diskusi bertema thread, komentar, dan balasan. Proyek ini dibuat untuk submission kelas **Menjadi Back-End Developer Expert dengan JavaScript** di Dicoding.

## Fitur

- Registrasi dan login pengguna dengan password ter-hash (bcrypt) serta JWT access token.
- Membuat thread dan melihat detail thread beserta komentar dan balasannya.
- Menambah dan menghapus komentar.
- Menambah dan menghapus balasan komentar.
- Penghapusan komentar dan balasan memakai **soft delete**, sehingga riwayat diskusi tetap utuh.
- Otorisasi berbasis kepemilikan resource: pengguna hanya bisa menghapus komentar atau balasannya sendiri.

## Teknologi

- Node.js 22
- Express 5
- PostgreSQL 16
- `instances-container` untuk dependency injection
- Vitest dan Supertest untuk pengujian
- node-pg-migrate untuk migrasi basis data

## Arsitektur

Proyek memakai Clean Architecture dengan pembagian lapisan sebagai berikut.

```
src/
  Domains/          entitas dan kontrak repository (tidak bergantung pada framework)
  Applications/     use case sebagai orkestrator alur bisnis
  Infrastructures/  implementasi repository, security, database, dan HTTP server
  Interfaces/       handler dan route Express
  Commons/          konfigurasi dan exception bersama
```

Ketergantungan antar lapisan selalu mengarah ke dalam. Lapisan `Domains` tidak mengetahui Express maupun PostgreSQL, sehingga aturan bisnis bisa diuji tanpa server dan tanpa basis data.

## Struktur Endpoint

| Method | Endpoint | Autentikasi |
| --- | --- | --- |
| POST | `/users` | Tidak |
| POST | `/authentications` | Tidak |
| PUT | `/authentications` | Tidak |
| DELETE | `/authentications` | Tidak |
| POST | `/threads` | Ya |
| GET | `/threads/:threadId` | Tidak |
| POST | `/threads/:threadId/comments` | Ya |
| DELETE | `/threads/:threadId/comments/:commentId` | Ya |
| POST | `/threads/:threadId/comments/:commentId/replies` | Ya |
| DELETE | `/threads/:threadId/comments/:commentId/replies/:replyId` | Ya |
| PUT | `/threads/:threadId/comments/:commentId/likes` | Ya |

Autentikasi memakai header `Authorization: Bearer <accessToken>`.

## Menjalankan Proyek

### 1. Siapkan basis data

```bash
docker compose up -d postgres
```

### 2. Siapkan environment

Salin berkas contoh lalu sesuaikan nilainya.

```bash
cp .env.example .env
```

### 3. Pasang dependensi dan migrasi

```bash
npm install
npm run migrate up
```

### 4. Jalankan server

```bash
npm run start
```

Server berjalan di `http://localhost:3000`.

## Pengujian

Pengujian memakai basis data terpisah agar data pengembangan tidak tersentuh.

```bash
docker compose up -d postgres-test
npm run migrate:test up
npm run test:coverage
```

Hasil terakhir:

- 47 berkas pengujian, 165 test, seluruhnya lulus.
- Cakupan kode 100 persen untuk statement, branch, function, dan line (484/484 statement, 120/120 branch, 148/148 function).

Pengujian mencakup unit test entitas, kontrak repository, use case, implementasi repository dengan PostgreSQL asli, serta functional test endpoint HTTP memakai Supertest.

## Fitur Menyukai Komentar

`PUT /threads/:threadId/comments/:commentId/likes` berfungsi sebagai tombol toggle:

- bila pengguna belum menyukai komentar, permintaan ini menambahkan suka;
- bila pengguna sudah menyukai komentar, permintaan ini membatalkan suka.

Setiap komentar pada `GET /threads/:threadId` menyertakan `likeCount`. Penghitung dibuat lewat tabel `comment_likes` dengan kunci primer gabungan `(comment_id, owner)`, jadi satu pengguna hanya bisa menyukai satu komentar satu kali.

## Continuous Integration

Berkas `.github/workflows/ci.yml` berjalan pada event `pull request` dan `push` ke `main`:

1. memasang dependensi dengan `npm ci`;
2. memeriksa gaya penulisan (`npm run lint`);
3. menjalankan migrasi pada service container PostgreSQL 16;
4. menjalankan seluruh pengujian dengan cakupan kode dan mengunggah artefak laporan.

## Continuous Deployment

Berkas `.github/workflows/cd.yml` berjalan pada `push` ke `main`:

1. membangun image Docker lalu menerbitkannya ke `ghcr.io/rothiii/forum-api`;
2. memicu deploy ke Render lewat Deploy Hook (`secrets.RENDER_DEPLOY_HOOK`).

Render membangun container dari `Dockerfile` (Node.js + nginx) dan menyediakan HTTPS otomatis. `render.yaml` mendefinisikan web service beserta database PostgreSQL-nya.

## Limit Access

`nginx.conf` di root proyek membatasi resource `/threads` beserta seluruh path di bawahnya sebanyak 90 request per menit per alamat IP (`limit_req_zone ... rate=90r/m`, `burst=20`, `limit_req_status 429`). Konfigurasi yang sama mengalihkan HTTP ke HTTPS.

## Protokol HTTPS

Aplikasi di-deploy ke Render sehingga tersedia di URL HTTPS publik (`https://<nama-service>.onrender.com`). nginx di dalam container mem-proxy ke Node.js di `127.0.0.1:3000` dan tetap menerapkan limit 90 request/menit pada `/threads` (`nginx.prod.conf.template`). Template `nginx.conf` di root tetap disertakan sebagai konfigurasi acuan lengkap dengan blok 443 dan pengalihan 301 dari port 80.

## Lisensi

ISC
