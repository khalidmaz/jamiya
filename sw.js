const CACHE = 'jamiya-v39';
// الخط Rubik ملف داخل التطبيق (من 2.0.0)، فما نحتاج كاش خطوط Google
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'fonts/Rubik-VariableFont_wght.ttf'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

// 2.2.5: يمسح كاش لستة القديم بس (باقي التطبيقات على نفس الموقع وتشترك في مخزن الكاش)
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('jamiya-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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

// تنبيه «القائمة جاهزة» (من 1.8.0): يُعرض دائماً (الآيفون يشترط)، والنص يكتبه خادم jamiya-push
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  const url = /^\.\//.test(String(d.url || '')) ? d.url : './';
  e.waitUntil(self.registration.showNotification(String(d.title || 'لستة'), {
    body: String(d.body || ''), tag: String(d.tag || 'jamiya'), icon: 'icon-192.png', badge: 'icon-192.png', lang: 'ar', dir: 'rtl', data: {url}
  }));
});

// الضغط على التنبيه: يرجع للتطبيق المفتوح، وإلا يفتحه (يقبل بس روابط تبدأ بـ ./)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus() : self.clients.openWindow(url);
  }));
});
