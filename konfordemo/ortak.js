// ortak yardımcılar ve sayfa davranışları
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const kac=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sayi=n=>Number(n).toLocaleString('tr-TR');
const fiyat=x=>x.fiyat?sayi(x.fiyat)+' TL'+(x.durum==='Kiralık'?' / ay':''):'Fiyat için arayın';
const yer=x=>[x.ilce||'Konya',x.mahalle].filter(Boolean).join(', ');
const olcu=x=>[x.oda,x.net?sayi(x.net)+' m²'+(x.tur==='Fabrika'?' kapalı alan':' net'):x.brut?sayi(x.brut)+' m² brüt':''].filter(Boolean).join(' · ');
const gun=t=>t.split('-').reverse().join('.');
const WA='https://wa.me/905443499991?text=';
const Favori={al(){try{return JSON.parse(localStorage.getItem('konfor-favori')||'[]')}catch(e){return[]}},degis(no){const a=this.al(),i=a.indexOf(no);i<0?a.push(no):a.splice(i,1);try{localStorage.setItem('konfor-favori',JSON.stringify(a))}catch(e){}return i<0}};
const kalp='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.300 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.500 15.400 12 20 12 20z"/></svg>';
function kart(x){
  const f=Favori.al().includes(x.no);
  return `<article class="kart"><a href="${Depo.sayfa(x)}" data-no="${x.no}"><div class="gor">${x.foto[0]?`<img src="${kac(Depo.foto(x.foto[0]))}" alt="${kac(x.baslik)}" width="760" height="570" loading="lazy">`:''}<span class="tip">${kac(x.durum)} ${kac(x.tur.toLocaleLowerCase('tr'))}</span><b class="fy${x.fiyat?'':' sor'}">${fiyat(x)}</b></div><div class="yz"><h3>${kac(x.baslik)}</h3><p>${kac(yer(x))}</p><p class="ol"><span>${kac(olcu(x))}</span><time datetime="${x.tarih}">${gun(x.tarih)}</time></p></div></a><button class="fav" data-fav="${x.no}" aria-pressed="${f}" aria-label="Favorilere ekle: ${kac(x.baslik)}">${kalp}</button></article>`}
document.addEventListener('click',e=>{
  const f=e.target.closest('[data-fav]');if(f){f.setAttribute('aria-pressed',Favori.degis(+f.dataset.fav));document.dispatchEvent(new Event('favori'));return}
  const a=e.target.closest('a[data-no]');if(a)try{sessionStorage.setItem('konfor-no',a.dataset.no);localStorage.setItem('konfor-no',a.dataset.no)}catch(x){}
});
const mb=$('.mb');if(mb)mb.addEventListener('click',()=>{const o=$('#menu').classList.toggle('o');mb.setAttribute('aria-expanded',o);mb.textContent=o?'Kapat':'Menü'});

// ana sayfa
async function anaSayfa(){
  const L=await Depo.hepsi();
  $('#yeni').innerHTML=L.slice(0,8).map(kart).join('');
  const say=(d,t)=>L.filter(x=>x.durum===d&&(!t||t.includes(x.tur))).length;
  $$('[data-say]').forEach(e=>{const[d,t]=e.dataset.say.split('|');e.textContent=say(d,t&&t.split(','))});
  $('#ara').addEventListener('submit',e=>{e.preventDefault();const v=$('#q').value.trim(),n=L.find(x=>String(x.no)===v);location.href=n?Depo.sayfa(n):'ilanlar.html#q='+encodeURIComponent(v)});
  const f=$('#mulk'),up=()=>{const v=i=>$('#'+i).value.trim();$('#mgonder').href=WA+encodeURIComponent(['Merhaba, mülkümü değerlendirmek istiyorum.',v('mad')&&'Ad: '+v('mad'),'İşlem: '+v('mis'),'Tür: '+v('mtur'),v('mmah')&&'Konum: '+v('mmah')].filter(Boolean).join('\n'))};
  f.addEventListener('input',up);f.addEventListener('submit',e=>{e.preventDefault();$('#mgonder').click()});up();
}

// ilan listesi ve filtreler: seçimler adreste (#) durur, geri tuşu çalışır
async function liste(){
  const L=await Depo.hepsi(),F=$('#filtre');
  const sec=(id,a)=>$(id).insertAdjacentHTML('beforeend',[...new Set(a)].filter(Boolean).sort((x,y)=>x.localeCompare(y,'tr',{numeric:true})).map(v=>`<option>${kac(v)}</option>`).join(''));
  sec('#ftur',L.map(x=>x.tur));sec('#filce',L.map(x=>x.ilce));sec('#foda',L.map(x=>x.oda));
  const oku=()=>{const p=new URLSearchParams(location.hash.slice(1));[...F.elements].filter(e=>e.name).forEach(e=>{const v=p.get(e.name)||'';if(e.type==='radio')e.checked=e.value===v;else if(e.type==='checkbox')e.checked=!!v;else e.value=v})};
  const ciz=()=>{
    const d=new FormData(F),v=k=>(d.get(k)||'').trim(),fav=Favori.al(),q=v('q').toLocaleLowerCase('tr');
    let a=L.filter(x=>(!v('durum')||x.durum===v('durum'))&&(!v('tur')||v('tur').split(',').includes(x.tur))&&(!v('ilce')||x.ilce===v('ilce'))&&(!v('oda')||x.oda===v('oda'))&&(!+v('max')||x.fiyat&&x.fiyat<=+v('max'))&&(!v('fav')||fav.includes(x.no))&&(!q||[x.no,x.baslik,x.ilce,x.mahalle,x.tur,x.durum,x.oda].join(' ').toLocaleLowerCase('tr').includes(q)));
    const s=v('sira');if(s==='ucuz')a.sort((x,y)=>(x.fiyat||9e15)-(y.fiyat||9e15));if(s==='pahali')a.sort((x,y)=>(y.fiyat||0)-(x.fiyat||0));if(s==='buyuk')a.sort((x,y)=>(y.net||y.brut||0)-(x.net||x.brut||0));
    $('#sonuc').innerHTML=a.map(kart).join('');$('#adet').textContent=a.length+' ilan';$('#bos').hidden=!!a.length;
  };
  const yaz=()=>{const p=new URLSearchParams();new FormData(F).forEach((v,k)=>v&&p.set(k,v));history.replaceState(null,'','#'+p);ciz()};
  F.addEventListener('input',yaz);$('#sira').addEventListener('input',yaz);F.addEventListener('submit',e=>e.preventDefault());$('#temizle').addEventListener('click',()=>{F.reset();$$('[name=durum]',F)[0].checked=true;yaz()});
  addEventListener('hashchange',()=>{oku();ciz()});document.addEventListener('favori',ciz);oku();ciz();
}

// ilan sayfası
async function ilanSayfa(){
  const K=$('#ilan');let no=K.dataset.no||new URLSearchParams(location.search).get('no');if(!no)try{no=sessionStorage.getItem('konfor-no')||localStorage.getItem('konfor-no')}catch(e){}
  const x=await Depo.getir(no);
  if(!x||!x.yayin){K.innerHTML='<div class="w yok"><h1>Bu ilan yayında değil</h1><p>Satılmış, kiralanmış ya da kaldırılmış olabilir.</p><a class="btn" href="ilanlar.html">Diğer ilanlara bakın</a></div>';return}
  document.title=x.baslik+' · Konfor Gayrimenkul';
  const F=x.foto.map(f=>kac(Depo.foto(f))),msj=WA+encodeURIComponent(`Merhaba, ${x.no} numaralı ilan (${x.baslik}) hakkında bilgi almak istiyorum.`);
  const bilgi=[['İlan no',x.no],['Oda',x.oda],['Net alan',x.net&&sayi(x.net)+' m²'],['Brüt alan',x.brut&&sayi(x.brut)+' m²'],...(x.kunye||[])].filter(r=>r[1]);
  K.innerHTML=`<div class="w"><nav class="yol" aria-label="Konum"><a href="ilanlar.html">İlanlar</a><a href="ilanlar.html#durum=${encodeURIComponent(x.durum)}">${kac(x.durum)}</a><span>${kac(x.tur)}</span></nav>
  <div class="ib"><div><h1>${kac(x.baslik)}</h1><p>${kac(yer(x))}${olcu(x)?' · '+kac(olcu(x)):''}</p></div><b class="fy${x.fiyat?'':' sor'}">${fiyat(x)}</b></div>
  <div class="ig"><div class="gal"><button class="buyuk" aria-label="Fotoğrafı büyüt">${F[0]?`<img src="${F[0]}" alt="${kac(x.baslik)}, fotoğraf 1" width="760" height="570">`:''}</button>${F.length>1?`<button class="ok g" aria-label="Önceki fotoğraf">‹</button><button class="ok i" aria-label="Sonraki fotoğraf">›</button><span class="kac"></span>`:''}<div class="kucuk">${F.length>1?F.map((f,i)=>`<button data-i="${i}" aria-label="Fotoğraf ${i+1}"><img src="${f}" alt="" width="760" height="570" loading="lazy"></button>`).join(''):''}</div></div>
  <aside><p class="tip">${kac(x.durum)} ${kac(x.tur.toLocaleLowerCase('tr'))}</p><dl>${bilgi.map(r=>`<div><dt>${kac(r[0])}</dt><dd>${kac(r[1])}</dd></div>`).join('')}</dl><a class="btn" href="${msj}" target="_blank" rel="noopener">WhatsApp'tan sorun</a><a class="btn ln" href="tel:+905443499991">0544 349 99 91</a><div class="mini"><button data-fav="${x.no}" aria-pressed="${Favori.al().includes(x.no)}">${kalp}<span>Favori</span></button><button id="kopya">Bağlantıyı kopyala</button></div></aside></div>
  <div class="ic"><section><h2>İlan hakkında</h2><p>${kac(x.aciklama).replace(/\n/g,'<br>')}</p>${x.video?`<a class="tl" href="${kac(x.video)}" target="_blank" rel="noopener">Videoyu Instagram'da izleyin</a>`:''}</section>${x.ozellik?.length?`<section><h2>Özellikler</h2><ul>${x.ozellik.map(o=>`<li>${kac(o)}</li>`).join('')}</ul></section>`:''}
  <section><h2>Konum</h2><p>${kac(yer(x))}, Konya. Açık adres randevu sırasında paylaşılır.</p><a class="tl" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.mahalle,x.ilce,'Konya'].filter(Boolean).join(' '))}" target="_blank" rel="noopener">Bölgeyi haritada açın</a></section></div></div>`;
  let i=0;const git=n=>{i=(n+F.length)%F.length;const m=$('.buyuk img',K);m.src=F[i];m.alt=`${x.baslik}, fotoğraf ${i+1}`;$('.kac',K).textContent=`${i+1} / ${F.length}`;$$('.kucuk button',K).forEach((b,j)=>b.setAttribute('aria-current',j===i));$('#tam img').src=F[i]};
  if(F.length>1){$('.g',K).onclick=()=>git(i-1);$('.i',K).onclick=()=>git(i+1);$$('.kucuk button',K).forEach(b=>b.onclick=()=>git(+b.dataset.i));git(0);
    let bx;const g=$('.gal',K);g.addEventListener('touchstart',e=>bx=e.touches[0].clientX,{passive:true});g.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-bx;if(Math.abs(d)>45)git(i+(d<0?1:-1))})}
  const T=$('#tam');if(F[0]){$('.buyuk',K).onclick=()=>{$('img',T).src=F[i];T.showModal()};T.onclick=()=>T.close()}
  addEventListener('keydown',e=>{if(F.length>1&&!e.target.matches('input,textarea'))e.key==='ArrowRight'?git(i+1):e.key==='ArrowLeft'&&git(i-1)});
  $('#kopya').onclick=async e=>{try{await navigator.clipboard.writeText(location.href);e.target.textContent='Kopyalandı'}catch(x){e.target.textContent='Kopyalanamadı'}};
  const B=(await Depo.hepsi()).filter(y=>y.no!==x.no).sort((a,b)=>((b.tur===x.tur)*2+(b.durum===x.durum)+(b.ilce===x.ilce&&!!x.ilce))-((a.tur===x.tur)*2+(a.durum===x.durum)+(a.ilce===x.ilce&&!!x.ilce))).slice(0,4);
  $('#benzer').innerHTML=B.map(kart).join('');
}
({ana:anaSayfa,liste,ilan:ilanSayfa}[document.body.dataset.s]||(()=>{}))();
