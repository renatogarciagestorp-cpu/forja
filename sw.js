/* Forja: funciona sem internet.
   Páginas e código: tenta a rede primeiro (sempre a versão nova) e usa a cópia guardada quando não há sinal.
   Imagens: usa a cópia guardada e atualiza em segundo plano. */
const C='forja-v1';
const CORE=['./','index.html','css/app.css','js/data.js','js/anim.js','js/app.js','manifest.json','img/icon-180.png','img/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 const key=u.pathname.match(/\.(?:js|css)$/)?new Request(u.origin+u.pathname):r;
 if(/\.(?:jpg|jpeg|png|webp|svg)$/.test(u.pathname)){e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(r);const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);return hit||net}));return}
 e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp))}return res}).catch(async()=>(await caches.match(key))||(await caches.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?caches.match('index.html'):undefined)))});
