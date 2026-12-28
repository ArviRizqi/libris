## Deploy Libris ke Vercel

Vercel membangun branch `main` dari Root Directory `libris-frontend`.
Katalog dan teks terkompresi di `public/reading` ikut Git. Push biasa tidak
memerlukan Laravel atau ekspor ulang. Jangan sertakan database atau .env.

Jika koleksi berubah, dari libris-api jalankan `php artisan books:download`
lalu `php -d memory_limit=768M artisan books:export`. Periksa lalu commit
perubahan public/reading bersama perubahan aplikasi. Untuk menguji mode
produksi lokal, atur NEXT_PUBLIC_STATIC_BOOKS=1 sebelum build.

# Libris (Next.js + Tailwind + GSAP)

Jalankan API dulu (di folder `libris-api`): `php artisan serve`

Lalu di folder ini:
```
npm install
npm run dev
```
Buka http://localhost:3000.

Kalau API tidak di http://localhost:8000, salin `.env.example` menjadi `.env.local` dan ubah alamatnya.
