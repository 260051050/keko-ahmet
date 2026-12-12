/* Hızlı yükleme: önbellek, dosya indirme ve boşta önden indirme.
   Sıra: 1) açık sayfanın ilk ekranı (tarayıcı yükler), 2) açık sayfanın geri kalanı,
   3) site boşta kalınca diğer sayfaların ağır dosyaları, olası gidiş sırasına göre. */
(function(){
  const ONBELLEK='keko-dosya-v1';
  const guvenli=location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
  const cacheVar=guvenli&&'caches' in window;
  const baglanti=navigator.connection||{};
  const tasarruf=false;   // önden indirme her bağlantıda yapılır (hız öncelikli)

  // Safari saydam WebM oynatamaz; duvar için ayrı dosya kullanılır
  const SAFARI=/^((?!chrome|chromium|android|crios|fxios|edg|opr).)*safari/i.test(navigator.userAgent);
  // Kesitler için tarayıcının en küçük oynatabildiği biçim
  const dene=document.createElement('video');
  const VIDEO=!SAFARI&&dene.canPlayType('video/webm; codecs="vp9"')==='probably'?'webm':'mp4';   // Safari'de donanımla çözülen MP4

  // Çevrimdışı ve tekrar ziyaretler için önbellek görevlisi
  if(guvenli&&'serviceWorker' in navigator){
    addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
  }

  const surenler=new Map();   // aynı dosya iki kez indirilmesin
  // Dosyayı tamamen indirir; bitince oynatılabilir bir adres döndürür
  function al(url,oncelik){
    if(surenler.has(url))return surenler.get(url);
    const p=(async()=>{
      if(!window.fetch||location.protocol==='file:')return {adres:url,tam:false};
      try{
        if(cacheVar){
          const c=await caches.open(ONBELLEK);
          let r=await c.match(url);
          if(!r){
            r=await fetch(url,{priority:oncelik||'auto'});
            if(!r.ok)throw 0;
            await c.put(url,r.clone());
          }
          return {adres:URL.createObjectURL(await r.blob()),tam:true};
        }
        const r=await fetch(url,{priority:oncelik||'auto'});
        if(!r.ok)throw 0;
        return {adres:URL.createObjectURL(await r.blob()),tam:true};
      }catch(e){return {adres:url,tam:false}}
    })();
    surenler.set(url,p);
    return p;
  }
  // Sadece önbelleğe al (gösterme)
  async function onden(url){
    if(surenler.has(url))return surenler.get(url);
    if(!cacheVar){surenler.set(url,fetch(url,{priority:'low'}).catch(()=>{}));return surenler.get(url)}
    const p=(async()=>{try{const c=await caches.open(ONBELLEK);if(await c.match(url))return;const r=await fetch(url,{priority:'low'});if(r.ok)await c.put(url,r)}catch(e){}})();
    surenler.set(url,p);return p;
  }

  const KLIPLER=['depo-acilis','yola-cikis','vinc-palet','forklift','tugla-istif','cimento-torba','betoniyer','demir','yolda-kamyon','duvar-orme'];
  const genis=matchMedia('(min-width:1300px)').matches||devicePixelRatio>1.5;
  const SAYFA={
    'index.html':[genis?'gorseller/forklift-gunbatimi.webp':'gorseller/forklift-gunbatimi-1200.webp','gorseller/duvar-ilk-kare.webp','gorseller/duvar-son-kare.webp',...(SAFARI?['gorseller/duvar-acilma-safari.mp4','gorseller/duvar-kapanma-safari.mp4']:['gorseller/duvar-acilma.webm','gorseller/duvar-kapanma.webm']),'gorseller/depo-koridor.webp',genis?'gorseller/drone-santiye.webp':'gorseller/drone-santiye-1200.webp'],
    'urunler.html':['gorseller/makine-betoniyer.webp','gorseller/makine-kompaktor.webp','gorseller/makine-kirici.webp','gorseller/makine-jenerator.webp',
      ...['cimento','demir','tugla','bims','orgu-harci','siva','levha','mantolama','aksesuar','alci','ic-boya','dis-boya'].map(a=>'urunler/'+a+'.webp')],
    'hakkimizda.html':['gorseller/hero/kapak.webp','gorseller/reklam-kapak.webp',...KLIPLER.map(k=>'gorseller/hero/'+k+'.'+VIDEO)],
    'iletisim.html':[]
  };
  // Olası gidiş sırası: en çok Ürünler'e, sonra ana sayfaya, sonra Hakkımızda'ya gidilir
  const SIRA=['urunler.html','index.html','hakkimizda.html','iletisim.html'];
  const bu=(location.pathname.split('/').pop()||'index.html');

  function bosta(f){(window.requestIdleCallback||((g)=>setTimeout(g,300)))(f,{timeout:3000})}
  async function ondenSirayla(){
    const liste=[];
    SIRA.filter(s=>s!==bu).forEach(s=>SAYFA[s].forEach(u=>liste.includes(u)||liste.push(u)));
    for(const u of liste){
      if(document.hidden)await new Promise(r=>document.addEventListener('visibilitychange',function f(){if(!document.hidden){document.removeEventListener('visibilitychange',f);r()}}));
      await new Promise(r=>bosta(r));
      await onden(u);
    }
  }
  // Açık sayfa kendi dosyalarını yükledikten sonra başla
  addEventListener('load',()=>setTimeout(()=>{(window.KEKO.bekle||Promise.resolve()).then(ondenSirayla)},1500));

  window.KEKO=Object.assign(window.KEKO||{},{al,onden,VIDEO,KLIPLER,tasarruf,SAFARI});
})();
