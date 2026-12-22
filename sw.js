/* Faz o app abrir sem internet. Ao mudar arquivos de ocr/ ou lib/, troque o número da versão. */
const V='valet-1',A=['./','modelos.js','manifest.json','icone-192.png','logo.png','lib/supabase.js','ocr/tesseract.min.js','ocr/worker.min.js','ocr/core-a.js','ocr/core.js','ocr/dados.js','ocr/dados-b.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('valet-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;const meu=u.origin===location.origin&&u.href.startsWith(self.registration.scope),fonte=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(!meu&&!fonte)return;
const fixo=fonte||/\/(ocr|lib)\//.test(u.pathname),chave=e.request.mode==='navigate'?self.registration.scope:e.request;
e.respondWith((async()=>{const c=await caches.open(V),g=await c.match(chave,{ignoreSearch:true});if(fixo&&g)return g;const r=fetch(e.request).then(x=>{if(x.ok)c.put(chave,x.clone());return x});if(!g)return r;r.catch(()=>{});return Promise.race([r.catch(()=>g),new Promise(k=>setTimeout(()=>k(g),3000))])})())});
