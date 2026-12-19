/* 바른몸 CRM 서비스 워커: 화면은 항상 최신(네트워크 먼저), 인터넷이 끊겼을 때만 안내 화면을 보여 줍니다.
   데이터(Supabase)와 다른 요청은 건드리지 않습니다. */
const C='bm-offline-v2';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['app/offline.html','app/icons/icon-192.png'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.mode!=='navigate')return;
  e.respondWith(fetch(r).catch(()=>caches.match('app/offline.html')));
});
/* 레슨 푸시 알림 */
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'바른몸 레슨 알림',{body:d.body||'',icon:'app/icons/icon-192.png',badge:'app/icons/icon-192.png',tag:d.tag||undefined,renotify:!!d.tag,data:{url:d.url||'./?m'},lang:'ko'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||'./?m';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus'in c){c.navigate&&c.navigate(u);return c.focus()}}return self.clients.openWindow(u)}))});
