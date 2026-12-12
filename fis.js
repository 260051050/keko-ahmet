/* Sipariş fişi: sepet düğmesi, panel, kart düğmeleri. Fiş tarayıcıda saklanır. */
(function(){
  const ANAHTAR='keko-fis';
  const TL=n=>n.toLocaleString('tr-TR',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})+' ₺';
  let fis=[];
  try{fis=JSON.parse(localStorage.getItem(ANAHTAR))||[]}catch(e){fis=[]}
  fis.forEach(k=>{if(k.foto)k.foto=k.foto.replace(/^urunler\/([a-z-]+)\.jpg$/,'urunler/$1.webp')});   // eski fişlerdeki görsel yolları
  const kaydet=()=>{try{localStorage.setItem(ANAHTAR,JSON.stringify(fis))}catch(e){}};
  const bul=id=>fis.find(k=>k.id===id);
  const say=()=>fis.length;
  const toplam=()=>fis.reduce((t,k)=>t+k.adet*k.fiyat,0);

  // Sepet düğmesi
  const dugme=document.createElement('button');
  dugme.type='button';dugme.className='sepet-dugme';dugme.setAttribute('aria-label','Sipariş fişini aç');
  dugme.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"/><path d="M9 8h6M9 11h4"/><path d="M9 14.5h6" stroke-width="2.2"/></svg><span class="rozet-say" aria-hidden="true"></span>';
  document.body.appendChild(dugme);
  const rozet=dugme.querySelector('.rozet-say');

  // Panel
  const perde=document.createElement('div');perde.className='perde';
  const panel=document.createElement('aside');panel.className='fis';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Sipariş fişi');panel.tabIndex=-1;
  panel.innerHTML='<div class="fis-bas"><div><h2>Sipariş fişi</h2><small>KEKO Ahmet İnşaat Malzemeleri</small></div><button type="button" class="kapat" aria-label="Kapat">×</button></div><div class="fis-govde"></div>';
  document.body.append(perde,panel);
  const govde=panel.querySelector('.fis-govde');
  let sonOdak=null,durum='liste';

  function ac(){sonOdak=document.activeElement;durum=durum==='tamam'?'tamam':'liste';ciz();perde.classList.add('acik');panel.classList.add('acik');document.body.classList.add('kilit');setTimeout(()=>panel.focus(),50)}
  function kapat(){perde.classList.remove('acik');panel.classList.remove('acik');document.body.classList.remove('kilit');if(durum==='tamam'){durum='liste'}if(sonOdak)sonOdak.focus()}
  dugme.addEventListener('click',ac);perde.addEventListener('click',kapat);panel.querySelector('.kapat').addEventListener('click',kapat);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('acik'))kapat()});

  function rozetGuncelle(zipla){
    const n=say();rozet.textContent=n>99?'99+':n;rozet.classList.toggle('var',n>0);
    dugme.setAttribute('aria-label',n?`Sipariş fişini aç, ${n} çeşit ürün`:'Sipariş fişini aç');
    if(zipla&&n){rozet.classList.remove('zipla');void rozet.offsetWidth;rozet.classList.add('zipla')}
  }
  const ekOf=k=>k.kiralik?'gün':(k.birim==='ton'?'ton':'');
  const adetHtml=(id,n,kucuk,ek)=>`<div class="adet${kucuk?' kucuk':''}${ek?' gun':''}" data-id="${id}"><button type="button" data-d="-1" aria-label="${ek?'Bir '+ek+' azalt':'Bir azalt'}">−</button><span aria-live="polite">${n}${ek?' '+ek:''}</span><button type="button" data-d="1" aria-label="${ek?'Bir '+ek+' artır':'Bir artır'}">+</button></div>`;

  function ciz(){
    if(durum==='tamam')return;
    if(!fis.length){
      const urunSayfasi=/urunler\.html$/.test(location.pathname);
      govde.innerHTML='<div class="bos"><b>Fişiniz boş</b>Ürünler sayfasından malzeme ekleyerek listenizi oluşturun.'+(urunSayfasi?'':'<br><a href="urunler.html">Ürünlere git →</a>')+'</div>';return;
    }
    govde.innerHTML=fis.map(k=>`<div class="satir"><img src="${k.foto}" alt=""><b>${k.ad}</b><span class="tutar">${TL(k.adet*k.fiyat)}</span><span class="bir">${TL(k.fiyat)} / ${k.birim}</span>${adetHtml(k.id,k.adet,true,ekOf(k))}</div>`).join('')+
      `<div class="toplam"><span>Ara toplam</span><strong>${TL(toplam())}</strong></div><div class="toplam-not">Teslimat ücreti telefonda bildirilir.</div><button type="button" class="temizle">Fişi temizle</button>
      <form novalidate>
        <h3 class="form-bas">İletişim bilgileriniz</h3>
        <p class="form-not">Siparişinizi aldıktan sonra sizi arayıp teyit edeceğiz.${fis.some(k=>k.kiralik)?' Kiralık makinelerin teslim tarihini de bu görüşmede birlikte belirleriz.':''}</p>
        <label class="alan-f"><span>Ad soyad</span><input name="ad" autocomplete="name" required><em class="hata">Adınızı yazın.</em></label>
        <label class="alan-f"><span>Telefon</span><input name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="05xx xxx xx xx" required><em class="hata">Geçerli bir telefon numarası yazın.</em></label>
        <label class="alan-f"><span>Teslimat adresi</span><textarea name="adres" autocomplete="street-address" rows="2" required></textarea><em class="hata">Teslimat adresini yazın.</em></label>
        <label class="alan-f"><span>Not <small style="font-weight:400;color:var(--soluk)">(isteğe bağlı)</small></span><input name="not" placeholder="Örn. sabah teslim olsun"></label>
        <button class="gonder" type="submit">Siparişi gönder · ${TL(toplam())}</button>
      </form>`;
  }

  function degistir(id,d){
    const k=bul(id);if(!k)return;k.adet+=d;
    if(k.adet<=0)fis=fis.filter(x=>x!==k);
    kaydet();rozetGuncelle(d>0);ciz();kartlariGuncelle();
  }
  govde.addEventListener('click',e=>{
    const b=e.target.closest('.adet button');
    if(b){const id=b.parentElement.dataset.id;degistir(id,+b.dataset.d);const yeni=govde.querySelector(`.adet[data-id="${id}"] button[data-d="${b.dataset.d}"]`);if(yeni)yeni.focus();return}
    if(e.target.closest('.temizle')){fis=[];kaydet();rozetGuncelle();ciz();kartlariGuncelle();return}
    if(e.target.closest('.yeni')){durum='liste';ciz()}
  });
  govde.addEventListener('submit',e=>{
    e.preventDefault();const f=e.target;let ilk=null;
    const kontrol=(ad,gecerli)=>{const a=f[ad].closest('.alan-f');a.classList.toggle('yanlis',!gecerli);if(!gecerli&&!ilk)ilk=f[ad]};
    kontrol('ad',f.ad.value.trim().length>=3);
    kontrol('tel',f.tel.value.replace(/\D/g,'').length>=10);
    kontrol('adres',f.adres.value.trim().length>=8);
    if(ilk){ilk.focus();return}
    const no='KA-'+String(Date.now()).slice(-6);
    const ad=f.ad.value.trim().replace(/\s+/g,' ');
    fis=[];kaydet();rozetGuncelle();kartlariGuncelle();durum='tamam';
    govde.innerHTML=`<div class="tamam"><div class="isaret-t"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h3>Siparişiniz alınmıştır</h3><p>Sayın ${ad.replace(/[<>&"]/g,'')}, siparişiniz için teşekkür ederiz. Müşteri temsilcimiz en kısa sürede sizinle iletişime geçerek sipariş ayrıntılarını ve teslimat zamanını teyit edecektir.</p><span class="no">Sipariş numaranız: ${no}</span><br><button type="button" class="gonder yeni">Yeni sipariş oluştur</button></div>`;
  });
  govde.addEventListener('input',e=>{const a=e.target.closest('.alan-f');if(a)a.classList.remove('yanlis')});

  // Ürün kartları (sadece ürünler sayfasında)
  const kartlar=[...document.querySelectorAll('[data-id][data-fiyat]')];
  function kartlariGuncelle(){
    kartlar.forEach(kart=>{
      const id=kart.dataset.id,k=bul(id),yer=kart.querySelector('.kart-alt');
      const odakta=yer.contains(document.activeElement)?(document.activeElement.dataset.d||'ekle'):null;
      yer.innerHTML=k?adetHtml(id,k.adet,false,ekOf(k)):`<button type="button" class="ekle">${kart.dataset.kiralik?'Fişe ekle · 1 gün':kart.dataset.birim==='ton'?'Fişe ekle · 1 ton':'Fişe ekle'}</button>`;
      if(odakta){const h=odakta==='ekle'?yer.querySelector('.adet button[data-d="1"]')||yer.querySelector('.ekle'):yer.querySelector(`button[data-d="${odakta}"]`)||yer.querySelector('.ekle');if(h)h.focus()}
    });
  }
  kartlar.forEach(kart=>{
    kart.addEventListener('click',e=>{
      const id=kart.dataset.id;
      if(e.target.closest('.ekle')){
        fis.push({id,ad:kart.dataset.ad,birim:kart.dataset.birim,fiyat:+kart.dataset.fiyat,foto:(kart.querySelector('img').getAttribute('src')||kart.querySelector('img').dataset.src),adet:1,kiralik:!!kart.dataset.kiralik});
        kaydet();rozetGuncelle(true);kartlariGuncelle();return;
      }
      const b=e.target.closest('.adet button');if(b)degistir(id,+b.dataset.d);
    });
  });
  window.addEventListener('storage',e=>{if(e.key===ANAHTAR){try{fis=JSON.parse(e.newValue)||[]}catch(x){fis=[]}rozetGuncelle();ciz();kartlariGuncelle()}});

  rozetGuncelle();kartlariGuncelle();
})();

/* Telefon ve adres: dokununca açılır, basılı tutunca kopyalanır */
(function(){
  let bilgi=null,zaman=null,uzun=false;
  function goster(metin){
    if(!bilgi){bilgi=document.createElement('div');bilgi.className='kopyalandi';bilgi.setAttribute('role','status');document.body.appendChild(bilgi)}
    bilgi.textContent=metin;bilgi.classList.add('goster');
    clearTimeout(bilgi._z);bilgi._z=setTimeout(()=>bilgi.classList.remove('goster'),1600);
  }
  async function kopyala(metin){
    try{await navigator.clipboard.writeText(metin)}
    catch(e){const t=document.createElement('textarea');t.value=metin;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(_){}t.remove()}
    goster('Kopyalandı: '+metin);
  }
  document.querySelectorAll('a.kopya').forEach(a=>{
    a.addEventListener('pointerdown',()=>{uzun=false;clearTimeout(zaman);zaman=setTimeout(()=>{uzun=true;kopyala(a.dataset.kopyala||a.textContent.trim());if(navigator.vibrate)navigator.vibrate(15)},550)});
    ['pointerup','pointerleave','pointercancel'].forEach(t=>a.addEventListener(t,()=>clearTimeout(zaman)));
    a.addEventListener('click',e=>{if(uzun){e.preventDefault();uzun=false}});
    a.addEventListener('contextmenu',e=>e.preventDefault());
  });
})();

/* Sağ tık menüsü kapalı; yalnızca yazı alanlarında (yapıştırmak için) açık */
document.addEventListener('contextmenu',e=>{if(!e.target.closest('input,textarea,select'))e.preventDefault()});
