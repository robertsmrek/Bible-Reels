const V='biblia-0fa61d6987d1',F=["./", "app.js", "art.js", "data.enc", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "intros.js", "manifest.webmanifest", "start.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('biblia-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||caches.match(e.request)).then(r=>r||fetch(e.request)))});
