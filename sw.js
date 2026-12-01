const C='hr-v108';
const F=['./','index.html','app.js','style.css','nsa-ar.woff2','nsa-lat.woff2','xlsx.mini.min.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>fetch(u,{cache:'reload'}).then(r=>c.put(u,r))))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^hr-v/.test(x)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const q=e.request;
 if(q.method==='POST'&&new URL(q.url).pathname.endsWith('/share-target')){e.respondWith((async()=>{try{const fd=await q.formData(),f=fd.get('file');if(f){const c=await caches.open('hr-share');await c.put('shared.xlsx',new Response(f))}}catch(x){}return Response.redirect(new URL('index.html?shared=1',self.registration.scope).href,303)})());return}
 if(q.method!=='GET'||new URL(q.url).origin!==self.location.origin)return;
 e.respondWith(fetch(q.url,{cache:'no-store'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(q,k))}return r}).catch(()=>caches.match(q)))});

self.addEventListener('periodicsync',e=>{if(e.tag==='hr-daily')e.waitUntil(snapSw())});
function snapSw(){return new Promise(res=>{try{const q=indexedDB.open('hr-docs',2);q.onupgradeneeded=()=>{const d=q.result;if(!d.objectStoreNames.contains('d'))d.createObjectStore('d');if(!d.objectStoreNames.contains('m'))d.createObjectStore('m')};q.onerror=()=>res();q.onsuccess=()=>{const db=q.result;try{const t=db.transaction('m','readwrite'),s=t.objectStore('m'),g=s.get('cur');g.onsuccess=()=>{const c=g.result;if(c&&c.t){s.put({at:Date.now(),t:c.t,auto:1},'b'+new Date().toISOString().slice(0,10));const ks=s.getAllKeys();ks.onsuccess=()=>{const bk=ks.result.filter(x=>/^b\d/.test(x)).sort();bk.slice(0,Math.max(0,bk.length-14)).forEach(x=>s.delete(x))}}};t.oncomplete=()=>{db.close();res()};t.onerror=()=>{db.close();res()}}catch(x){res()}}}catch(x){res()}})}
