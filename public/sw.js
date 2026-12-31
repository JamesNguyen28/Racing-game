// Offline support: every file of the game is cached on the first visit.
const CACHE='wetline-v1',FILES=[/*BUILD*/'./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Online: take the newest version and refresh the cache. Offline or slow: serve the cached copy.
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);if(r.url.includes('/assets/')){const h=await c.match(r);if(h)return h}const hit=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('./index.html'):null);
  const net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x});if(!hit)return net;e.waitUntil(net.catch(()=>{}));
  return Promise.race([net.catch(()=>hit),new Promise(z=>setTimeout(()=>z(hit),2500))])})())});
