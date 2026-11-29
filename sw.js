const C='hr-v11b';
const F=['./','index.html','app.js','style.css','xlsx.mini.min.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>fetch(u,{cache:'reload'}).then(r=>c.put(u,r))))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^hr-v/.test(x)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const q=e.request;
 if(q.method==='POST'&&new URL(q.url).pathname.endsWith('/share-target')){e.respondWith((async()=>{try{const fd=await q.formData(),f=fd.get('file');if(f){const c=await caches.open('hr-share');await c.put('shared.xlsx',new Response(f))}}catch(x){}return Response.redirect(new URL('index.html?shared=1',self.registration.scope).href,303)})());return}
 if(q.method!=='GET'||new URL(q.url).origin!==self.location.origin)return;
 e.respondWith(fetch(q.url,{cache:'no-store'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(q,k))}return r}).catch(()=>caches.match(q)))});
