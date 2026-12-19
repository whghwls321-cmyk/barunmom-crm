/* 바른몸 CRM 서비스 워커: 화면은 항상 최신(네트워크 먼저), 인터넷이 끊겼을 때만 안내 화면을 보여 줍니다.
   데이터(Supabase)와 다른 요청은 건드리지 않습니다. */
const C='bm-offline-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['app/offline.html','app/icons/icon-192.png'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.mode!=='navigate')return;
  e.respondWith(fetch(r).catch(()=>caches.match('app/offline.html')));
});
