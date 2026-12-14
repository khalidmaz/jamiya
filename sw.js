const CACHE = 'jamiya-v16';
// الخط Tajawal ملفات داخل التطبيق (من 1.4.0)، فما نحتاج كاش خطوط Google
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'fonts/Tajawal-Regular.ttf', 'fonts/Tajawal-Medium.ttf', 'fonts/Tajawal-Bold.ttf'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Firebase وGemini ومواقع الصور تروح للشبكة مباشرة
  if (url.origin !== self.location.origin) return;

  // فحص الإصدار الجديد (index.html?u=...) يروح للشبكة دايماً
  if (url.searchParams.has('u')) return;

  // فتح الصفحة (حتى مع ?d= لرابط السائق) يرجع ملف التطبيق
  if (req.mode === 'navigate') {
    e.respondWith(
      // cache: 'no-cache' يتجاوز نسخة المتصفح (GitHub يخليها 10 دقايق) عشان التحديث يوصل على طول
      fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); } return res; })
        .catch(() => caches.match('index.html'))
    );
    return;
  }

  e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req)));
});
