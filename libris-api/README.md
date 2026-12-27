# Libris API (Laravel)

Butuh PHP 8.3+ dan Composer (di Windows bisa lewat Laragon atau Laravel Herd).

## Pasang
```
composer create-project laravel/laravel libris-api
cd libris-api
php artisan install:api
```
Salin folder `app`, `config`, `database`, `routes`, `tests` dari paket ini ke `libris-api`, timpa file yang sama.

Opsional di `.env` (kalau kata sandi tidak diisi, dibuat acak dan ditampilkan saat seeding):
```
ADMIN_EMAIL=admin@libris.test
ADMIN_PASSWORD=isi-sendiri
```

```
php artisan migrate:fresh --seed
php artisan test
php artisan serve
```
`migrate:fresh` menghapus isi database; jangan dipakai lagi kalau datanya sudah berharga.

Database bawaan SQLite. Untuk MySQL, ubah `DB_CONNECTION=mysql` dan isi `DB_*` di `.env`.

Tambah buku dari Gutendex: `php artisan libris:import 120`

## Endpoint (kirim header `Accept: application/json`)
| Method | URL | Fungsi |
|---|---|---|
| GET | /api/books?q=&category=&available=1&per_page= | Daftar buku |
| GET | /api/books/{id} | Detail |
| GET | /api/categories | Kategori |
| POST | /api/loans (book_id, name, email) | Pinjam |
| GET | /api/loans/{code} | Cek pinjaman |
| POST | /api/admin/login (email, password) | Dapat token |
| POST | /api/admin/logout | Keluar |
| GET | /api/admin/stats | Dashboard |
| POST, PUT, DELETE | /api/admin/books[/{id}] | Kelola buku |
| GET | /api/admin/loans?status= | Daftar pinjaman |
| POST | /api/admin/loans/{id}/return | Pengembalian |

Rute admin memakai header `Authorization: Bearer <token>`.
