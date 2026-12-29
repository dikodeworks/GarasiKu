/* Garasiku service worker — di-generate oleh build.mjs (jangan edit sw.js langsung, edit sw.template.js).
 * Strategi: seluruh aplikasi di-precache per versi (cache-first) sehingga 100% jalan offline.
 * Versi baru = cache baru; pengguna diberi toast "Muat Ulang" sebelum berganti versi.
 *
 * Catatan hosting (Cloudflare Workers/Pages): "/index.html" di-redirect ke "/". Respons hasil redirect
 * TIDAK boleh dipakai untuk menjawab navigasi (browser menolak -> halaman gagal dibuka setelah refresh),
 * jadi halaman utama hanya di-cache lewat "./" dan semua respons "redirected" dibersihkan dulu. */
const VERSION = '27b4edca1d';
const CACHE = 'garasiku-' + VERSION;
const PRECACHE = [
  "./",
  "css/app.css",
  "css/carbon.svg",
  "css/fonts.css",
  "css/rollbar.svg",
  "fonts/google-sans.woff2",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "icons/favicon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "js/chart.umd.min.js",
  "js/lucide.min.js",
  "manifest.webmanifest"
];
const ROOT = new URL('./', self.registration.scope).href;

// Salin respons agar flag `redirected` hilang (aman dipakai untuk navigasi)
async function clean(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(PRECACHE.map(async (url) => {
      const req = new Request(url, { cache: 'reload' });
      const res = await fetch(req);
      if (!res.ok) throw new Error('Precache gagal: ' + url + ' (' + res.status + ')');
      await cache.put(req, await clean(res));
    }));
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'REMIND') event.waitUntil(remind(event.data.items));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('garasiku-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigasi (termasuk ?tab=... dan ?source=pwa) selalu dilayani dari halaman utama di cache
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cached = await caches.match(ROOT, { ignoreSearch: true });
      if (cached) return cached;
      try { return await clean(await fetch(req)); } catch (e) { return Response.error(); }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    } catch (e) {
      return Response.error();
    }
  })());
});

/* Pengingat jatuh tempo. Halaman mengirim daftar jadwal (REMIND) dan disimpan di cache 'pengingat', karena service
 * worker tidak bisa membaca localStorage. Dicek saat aplikasi dibuka dan lewat periodicsync saat aplikasi tertutup.
 * Tiap jadwal diberitahukan sekali per tahap: 30 hari, 7 hari, 1 hari, dan terlewat. */
function stage(due, now) {
  const [y, m, d] = due.split('-').map(Number);
  const days = Math.round((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return { days, step: days < 0 ? -1 : [1, 7, 30].find((n) => days <= n) };
}

let queue = Promise.resolve(); // satu per satu agar tidak ada notifikasi ganda
function remind(items) {
  queue = queue.catch(() => {}).then(async () => {
    const cache = await caches.open('pengingat');
    const saved = await cache.match('pengingat.json').then((r) => r && r.json()) || { items: [], seen: [] };
    if (items) saved.items = items;
    if (self.Notification && Notification.permission === 'granted') {
      const seen = [];
      for (const it of saved.items) {
        const { days, step } = stage(it.due, new Date());
        if (!step) continue;
        const key = [it.id, it.due, step].join('|');
        seen.push(key);
        if (saved.seen.includes(key)) continue;
        await self.registration.showNotification(it.title, {
          body: (days < 0 ? `Terlewat ${-days} hari` : days === 0 ? 'Jatuh tempo hari ini' : `Tinggal ${days} hari lagi`) + `, jatuh tempo ${it.dueText}.`,
          tag: it.id, icon: 'icons/icon-192.png', lang: 'id', data: { tab: it.tab }
        });
      }
      saved.seen = seen;
    }
    await cache.put('pengingat.json', new Response(JSON.stringify(saved)));
  });
  return queue;
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'pengingat') event.waitUntil(remind());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const tab = event.notification.data.tab;
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' });
    if (!open) return self.clients.openWindow('./?tab=' + tab);
    open.postMessage({ type: 'TAB', tab });
    return open.focus();
  })());
});
