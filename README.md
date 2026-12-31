# Garasiku PWA v1.5.0 — by DikodeWorks

Pengingat servis, pajak PKB, dan masa berlaku SIM. Data tersimpan **lokal** (localStorage), semua aset di-bundle
(tanpa CDN), sehingga aplikasi berjalan **offline** setelah dibuka sekali.

## 1. Coba lokal
```bash
npx serve . -l 8080        # atau: python3 -m http.server 8080
```
Buka `http://localhost:8080`. `localhost` dianggap aman sehingga service worker aktif.
Membuka `index.html` langsung (`file://`) **tidak** bisa menjadi PWA.

## 2. Deploy (wajib HTTPS)
Unggah seluruh isi folder ini (tanpa `node_modules`) ke hosting statis apa pun: Cloudflare Pages, GitHub Pages,
Netlify, atau nginx. Pastikan `sw.js`, `index.html`, dan `manifest.webmanifest` tidak di-cache lama.

- Cloudflare Pages / Netlify: file `_headers` sudah disediakan.
- nginx:
```nginx
location = /sw.js                { add_header Cache-Control "no-cache"; }
location = /index.html           { add_header Cache-Control "no-cache"; }
location = /manifest.webmanifest { default_type application/manifest+json; add_header Cache-Control "no-cache"; }
```

## 3. Cara pasang
| Platform | Langkah |
|---|---|
| Android (Chrome) | Tombol **Pasang Garasiku** di Pengaturan, atau menu ⋮ → Instal aplikasi |
| iPhone / iPad | Safari → **Bagikan** → **Tambah ke Layar Utama** (iOS 16.4+ juga bisa dari browser lain) |
| macOS | Safari 17+: **File → Tambahkan ke Dock**. Chrome/Edge: ikon pasang di address bar |
| Windows | Edge/Chrome: ikon pasang di address bar, atau menu ⋯ → Aplikasi → Instal |

## 4. Update aplikasi
Setelah mengubah `index.html` (atau berkas lain):
```bash
npm install      # sekali saja
npm run build    # rebuild Tailwind (css/app.css) + stempel versi baru di sw.js
```
Deploy ulang. Pengguna akan melihat toast **"Versi baru tersedia → Muat Ulang"**.
Jika lupa `npm run build`, perubahan tidak akan terdeteksi oleh service worker.

> **Cloudflare Workers/Pages:** `/index.html` di-redirect ke `/`. Karena itu `index.html` sengaja *tidak* di-precache langsung;
> halaman utama di-cache lewat `./` dan respons hasil redirect dibersihkan di `sw.template.js`. Jangan ditambahkan kembali.
> Jika browser masih menyimpan service worker lama yang rusak: DevTools → Application → Service Workers → Unregister, lalu Clear site data.

Skrip lain: `npm test` (cek logika jatuh tempo, kalender & notifikasi), `npm run vendor` (salin Chart.js/Lucide/font dari node_modules), `npm run icons` (buat ulang ikon).

## 5. Catatan data
- **Notifikasi perangkat:** diaktifkan lewat lonceng. Muncul sekali di tiap tahap: 30 hari, 7 hari, 1 hari sebelum jatuh tempo, dan saat terlewat.
  Dicek setiap aplikasi dibuka. Saat aplikasi tertutup hanya jalan di Chrome/Edge dengan aplikasi terpasang (Periodic Background Sync, waktunya
  ditentukan browser); iPhone tidak mendukungnya tanpa server push.
- **Google Calendar:** tombolnya membuat acara 30 hari sebelum jatuh tempo pajak/SIM dan 7 hari sebelum servis. Jika hari itu sudah lewat,
  acara dibuat di hari jatuh tempo (atau hari ini bila terlewat).
- Data milik **satu browser + satu domain**. Ganti domain/subdomain = data tidak ikut. Pindahkan dengan Export/Import JSON.
- **iOS:** aplikasi di Layar Utama memakai penyimpanan terpisah dari Safari. Impor backup setelah memasang.
- **Foto kwitansi:** salinannya disimpan di perangkat (IndexedDB), tidak diunggah, dan **tidak ikut** di Export Backup JSON.
- Lakukan **Export Backup JSON** berkala (Pengaturan). Membersihkan data situs di browser akan menghapus data.

## Struktur
Header mengikuti gaya kartu menu Titik Temu (blok CSS "Header" di `index.html`). Latar: abu-abu muda polos `#F5F5F5` (`bg-neutral-100` di `<body>`; samakan dengan `theme-color`) dengan dua cahaya bergerak berwarna logo (`body::before`/`::after`, berhenti saat `prefers-reduced-motion`). Logo aktif: `logo/v2`; `logo/final` adalah logo lama.

```
index.html            aplikasi (Tailwind class discan dari file ini)
manifest.webmanifest  identitas PWA + pintasan (Servis, Pajak, SIM)
sw.js                 service worker (HASIL BUILD — edit sw.template.js)
css/ js/ fonts/       aset lokal (Tailwind terkompilasi, Chart.js, Lucide, Google Sans)
icons/                ikon any + maskable + apple-touch + favicon
```
