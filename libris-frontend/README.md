## Deploy Libris ke Vercel

Produksi memakai katalog publik dan potongan teks terkompresi, bukan API localhost.
Dari folder backend, jalankan `php artisan books:download` lalu
`php -d memory_limit=768M artisan books:export`. Ekspor membutuhkan database katalog
dan teks lokal. Dari folder frontend, jalankan `npx vercel deploy --prod --archive=tgz`.
Folder public/reading tidak masuk Git; deploy langsung dari Git tanpa ekspor
tidak menyertakan buku. Untuk uji lokal versi ini, atur NEXT_PUBLIC_STATIC_BOOKS=1
sebelum menjalankan build. Untuk pengembangan biasa, gunakan API Laravel.

# Libris (Next.js + Tailwind + GSAP)

Jalankan API dulu (di folder `libris-api`): `php artisan serve`

Lalu di folder ini:
```
npm install
npm run dev
```
Buka http://localhost:3000.

Kalau API tidak di http://localhost:8000, salin `.env.example` menjadi `.env.local` dan ubah alamatnya.
