/* 峴港會安離線快取：所有頁面 + PDF + KML/CSV。
   Vietnam 訊號死角（美山、五行山、飛機上）照睇。改版時只改 CACHE 版本號。 */
const CACHE = 'danang-hoian-v40';
const ASSETS = [
  './',
  'index.html',
  'guide.html',
  'places.html',
  'spots.html',
  'map.html',
  'import.html',
  'vendor/leaflet.js',
  'vendor/leaflet.css',
  'audit.html',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-512.png',
  'DaNang-HoiAn-2026.kml',
  'DaNang-HoiAn-D1.kml',
  'DaNang-HoiAn-D2.kml',
  'DaNang-HoiAn-D3.kml',
  'DaNang-HoiAn-D4.kml',
  'DaNang-HoiAn-D5.kml',
  'DaNang-HoiAn-2026.csv',
  'DaNang-NonViet-Food.kml',
  '%E5%B3%B4%E6%B8%AF%E6%9C%83%E5%AE%89-%E6%94%BB%E7%95%A5.pdf'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // 逐個加，單一檔案失敗唔好拖死整個 install
    await Promise.all(ASSETS.map(async (u) => {
      try { await c.add(new Request(u, { cache: 'reload' })); } catch (err) {}
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  e.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) {
      // 背景更新，下次開就係新版；離線時照用舊版
      e.waitUntil((async () => {
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            const c = await caches.open(CACHE);
            await c.put(req, fresh.clone());
          }
        } catch (err) {}
      })());
      return cached;
    }
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) {
        const c = await caches.open(CACHE);
        c.put(req, fresh.clone());
      }
      return fresh;
    } catch (err) {
      return (await caches.match('index.html')) || Response.error();
    }
  })());
});
