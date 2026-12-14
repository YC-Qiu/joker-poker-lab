const prefix='joker-lab:'+self.registration.scope+':';
const version=prefix+'1.4.2-1';
const files=['index.html','style.css','extras.css','icon.svg','icon-192.png','icon-512.png',
  'manifest.webmanifest','app.js','games.js','engine.js','worker.js','voice.js','rtp.js',
  'rtp-worker.js','paytable.js','language.js','photo.js','recognize.js'];
const urls=new Set(files.map(file=>new URL(file,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  // Cache only the static app, never redirects, sign-in pages or user data.
  const cache=await caches.open(version);
  await Promise.all([...urls].map(async url=>{
    const response=await fetch(url,{cache:'reload',redirect:'error'});
    if(!response.ok)throw Error('Missing app asset');
    if(url.endsWith('index.html')){
      if(!(await response.clone().text()).includes('id="photo-dialog"'))throw Error('Unexpected HTML');
    }else if(response.headers.get('content-type')?.includes('text/html'))throw Error('Unexpected HTML');
    await cache.put(url,response);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  url.search='';
  if(url.href===self.registration.scope)url.pathname+='index.html';
  if(!urls.has(url.href))return;
  event.respondWith(fetch(event.request).catch(async()=>{
    const cached=await (await caches.open(version)).match(url.href);
    return cached||Response.error();
  }));
});
