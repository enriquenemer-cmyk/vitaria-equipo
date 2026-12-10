/* Service worker: app instalable, arranque sin conexión y avisos */
const PREFIX='vitaria-app-',CACHE=PREFIX+'v2';
const SDK='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
self.addEventListener('install',e=>{
  /* se guardan la app y el SDK de la base de datos para poder abrirla sin conexión */
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all([c.add('./'),c.add(SDK).catch(()=>{})])).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
));
/* la app se carga siempre de la red; si no hay conexión, se abre la última versión guardada */
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>{
      if(res.ok){const c=res.clone();e.waitUntil(caches.open(CACHE).then(k=>k.put('./',c)))}
      return res;
    }).catch(()=>caches.match('./').then(m=>m||Response.error())));
    return;
  }
  if(r.url===SDK){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{
      if(res.ok||res.type==='opaque'){const c=res.clone();e.waitUntil(caches.open(CACHE).then(k=>k.put(r,c)))}
      return res;
    })));
  }
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(_){d={title:'Aviso',body:e.data?e.data.text():''}}
  e.waitUntil(self.registration.showNotification(d.title||'Aviso',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||undefined,data:{url:d.url||'./'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if('focus' in c){if('navigate' in c)c.navigate(url).catch(()=>{});return c.focus()}}
    return clients.openWindow(url);
  }));
});
