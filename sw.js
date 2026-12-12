/* Önbellek görevlisi: sayfalar her zaman güncel gelir (önce ağ),
   görsel ve videolar önbellekten anında gelir (önce önbellek).
   Video parça istekleri (Range) önbellekteki tam dosyadan karşılanır. */
const DOSYA='keko-dosya-v1', SAYFA='keko-sayfa-v1';
// Dört sayfa ve ortak dosyalar baştan önbelleğe alınır: hiç açılmamış sayfa da çevrimdışı açılır
const TEMEL=['./','index.html','urunler.html','hakkimizda.html','iletisim.html','404.html','fis.css','fis.js','hizli.js','logo.svg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(SAYFA).then(c=>c.addAll(TEMEL)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(![DOSYA,SAYFA].includes(k))await caches.delete(k);
  await self.clients.claim();
})()));

async function parca(istek,cevap){
  const aralik=istek.headers.get('range');
  if(!aralik)return cevap;
  const veri=await cevap.arrayBuffer(),boy=veri.byteLength;
  const m=/bytes=(\d*)-(\d*)/.exec(aralik)||[];
  let bas=m[1]?+m[1]:0,son=m[2]?+m[2]:boy-1;
  if(!m[1]&&m[2]){bas=boy-+m[2];son=boy-1}
  son=Math.min(son,boy-1);
  if(bas>=boy||bas>son)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${boy}`}});
  return new Response(veri.slice(bas,son+1),{status:206,headers:{
    'Content-Type':cevap.headers.get('Content-Type')||'application/octet-stream',
    'Content-Range':`bytes ${bas}-${son}/${boy}`,'Content-Length':String(son-bas+1),'Accept-Ranges':'bytes'}});
}

self.addEventListener('fetch',e=>{
  const istek=e.request,url=new URL(istek.url);
  if(istek.method!=='GET'||url.origin!==location.origin)return;
  const yol=url.pathname;
  // Sayfa, stil ve betikler: önce ağ, ağ yoksa önbellek
  if(istek.mode==='navigate'||/\.(html|css|js)$/.test(yol)||yol.endsWith('/')){
    e.respondWith((async()=>{
      try{const r=await fetch(istek);if(r.ok){const c=await caches.open(SAYFA);c.put(istek,r.clone())}return r}
      catch(_){return (await caches.match(istek,{ignoreSearch:true}))||(istek.mode==='navigate'&&await caches.match('404.html'))||Response.error()}
    })());
    return;
  }
  // Görsel ve videolar: önce önbellek
  if(/\.(webp|jpg|png|svg|mp4|webm)$/.test(yol)){
    e.respondWith((async()=>{
      const c=await caches.open(DOSYA);
      const anahtar=url.origin+yol;
      let r=await c.match(anahtar);
      if(!r){
        // Parça isteği ve önbellekte yok: ağdan ver (aynı dosyayı iki kez indirmemek için)
        try{
          if(istek.headers.get('range'))return await fetch(istek);
          r=await fetch(istek);
        }catch(_){return Response.error()}   // sayfadan çıkınca yarıda kalan istek
        if(r.ok&&r.status===200)c.put(anahtar,r.clone());
        return r;
      }
      return parca(istek,r);
    })());
  }
});
