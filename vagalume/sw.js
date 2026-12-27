// Guarda o Vagalume 3D no aparelho: com internet busca a versão nova; sem internet usa a guardada.
const CACHE='vagalume-3d-v1',FILES=['3d.html','app.webmanifest','icones/icone-192.png','icones/icone-512.png','icones/icone-mascara.png','icones/icone-apple.png'];
const URLS=new Set(FILES.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('vagalume-3d-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=e.request.url.split(/[?#]/)[0];if(e.request.method!=='GET'||!URLS.has(u))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(CACHE).then(k=>k.put(u,c)))}return r}).catch(()=>caches.match(u)))});
