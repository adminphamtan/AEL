// Kill-switch: gỡ service worker cũ (cache-first) của bản trước để học sinh luôn nhận bản mới.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  try{for(const k of await caches.keys())await caches.delete(k)}catch(_){}
  await self.registration.unregister();
  const cs=await self.clients.matchAll({type:'window'});cs.forEach(c=>c.navigate(c.url));
})()));
