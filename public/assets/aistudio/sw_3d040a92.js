const CACHE='gamura-cal-v2';
const ASSETS=['./','index.html','festivals.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
/* Network first: new deployments show up at once, cache covers offline. */
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{
    if(res.ok){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(r,copy)))}
    return res;
  }).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const day=e.notification.data&&e.notification.data.day;
  e.waitUntil(self.clients.matchAll({type:'window'}).then(list=>{
    if(list.length){list[0].postMessage({day});return list[0].focus()}
    return self.clients.openWindow('./');
  }));
});
