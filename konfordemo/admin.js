// yönetim paneli
{
const oturum={al(){try{return sessionStorage.getItem('konfor-yonetim')==='1'}catch(e){return window._ot}},koy(v){try{v?sessionStorage.setItem('konfor-yonetim','1'):sessionStorage.removeItem('konfor-yonetim')}catch(e){}window._ot=v}};
const G=$('#giris'),P=$('#panel'),F=$('#form'),Lk=$('#liste');let fotolar=[],duzen=null;
const goster=()=>{const o=oturum.al();G.hidden=o;P.hidden=!o;if(o)listele()};
// Demo girişi. Gerçek sürümde kullanıcı adı ve şifre sunucuda kontrol edilir.
G.addEventListener('submit',e=>{e.preventDefault();const ok=$('#ku').value.trim()==='konfor'&&$('#si').value==='demo42';$('#gh').hidden=ok;if(ok){oturum.koy(true);goster()}});
$('#cikis').onclick=()=>{oturum.koy(false);goster()};
const bildir=t=>{const b=$('#bildir');b.innerHTML=t;b.hidden=false;clearTimeout(bildir.t);bildir.t=setTimeout(()=>b.hidden=true,7000)};

async function listele(){
  const q=$('#aq').value.trim().toLocaleLowerCase('tr'),L=await Depo.hepsi(true),a=L.filter(x=>!q||[x.no,x.baslik,x.ilce,x.mahalle,x.tur,x.durum].join(' ').toLocaleLowerCase('tr').includes(q));
  $('#ozet').textContent=`${L.filter(x=>x.yayin).length} yayında, ${L.filter(x=>!x.yayin).length} yayında değil`;
  Lk.innerHTML=a.map(x=>`<li data-no="${x.no}"${x.yayin?'':' class="pasif"'}>${x.foto[0]?`<img src="${kac(Depo.foto(x.foto[0]))}" alt="" width="96" height="72" loading="lazy">`:'<i></i>'}<div><b>${kac(x.baslik)}</b><span>${x.no} · ${kac(x.durum)} ${kac(x.tur.toLocaleLowerCase('tr'))} · ${kac(yer(x))}</span></div><strong>${fiyat(x)}</strong><p><button data-i="yayin" aria-pressed="${!!x.yayin}">${x.yayin?'Yayında':'Yayında değil'}</button><button data-i="duzenle">Düzenle</button><a href="${Depo.sayfa(x)}" data-no="${x.no}" target="_blank" rel="noopener">Gör</a><button data-i="sil" class="sil">Sil</button></p></li>`).join('')||'<li class="yok2">Bu aramada ilan yok.</li>';
}
$('#aq').addEventListener('input',listele);
Lk.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-i]');if(!b)return;const no=+b.closest('li').dataset.no,x=await Depo.getir(no);
  try{
    if(b.dataset.i==='yayin'){await Depo.kaydet({...x,yayin:x.yayin?0:1});listele()}
    if(b.dataset.i==='duzenle')formuAc(x);
    if(b.dataset.i==='sil'){if(b.dataset.emin){await Depo.sil(no);bildir(`${kac(x.baslik)} silindi.`);listele()}else{b.dataset.emin=1;b.textContent='Silinsin mi?';setTimeout(()=>{delete b.dataset.emin;b.textContent='Sil'},3500)}}
  }catch(h){bildir('Kaydedilemedi. Tarayıcı bu sayfada veri saklamaya izin vermiyor.')}
});

const alan=['durum','tur','baslik','ilce','mahalle','fiyat','oda','net','brut','aciklama','video'];
function formuAc(x){
  duzen=x||null;F.reset();fotolar=x?[...x.foto]:[];$('#fb').textContent=x?`${x.no} numaralı ilanı düzenle`:'Yeni ilan';
  if(x){alan.forEach(k=>F.elements[k].value=x[k]??'');F.elements.ozellik.value=(x.ozellik||[]).join('\n');F.elements.kunye.value=(x.kunye||[]).map(r=>r.join(': ')).join('\n')}
  fotoCiz();fiyatYaz();$('#hata').hidden=true;F.hidden=false;$('#yeniilan').hidden=true;F.scrollIntoView({block:'start'});F.elements.baslik.focus({preventScroll:true});
}
const kapat=()=>{F.hidden=true;$('#yeniilan').hidden=false;duzen=null};
$('#yeniilan').onclick=()=>formuAc();$('#vazgec').onclick=kapat;
const fiyatYaz=()=>{const v=+F.elements.fiyat.value;$('#fo').textContent=v?sayi(v)+' TL'+(F.elements.durum.value==='Kiralık'?' / ay':''):'Boş bırakırsanız "Fiyat için arayın" yazar.'};
F.addEventListener('input',fiyatYaz);

// fotoğraflar: küçültülür, ilk sıradaki kapak olur
const kucult=async f=>{const b=await createImageBitmap(f,{imageOrientation:'from-image'}),o=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*o);c.height=Math.round(b.height*o);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.84))};
async function ekle(d){const h=[];for(const f of d){if(!f.type.startsWith('image/')){h.push(f.name);continue}try{fotolar.push(await kucult(f))}catch(e){h.push(f.name)}fotoCiz()}if(h.length)bildir('Açılamayan dosya: '+kac(h.join(', ')))}
$('#dosya').addEventListener('change',async e=>{await ekle([...e.target.files]);e.target.value=''});
const Y=$('#yukle');['dragover','dragleave','drop'].forEach(t=>Y.addEventListener(t,e=>{e.preventDefault();Y.classList.toggle('ust',t==='dragover');if(t==='drop')ekle([...e.dataTransfer.files])}));
function fotoCiz(){$('#fotolar').innerHTML=fotolar.map((f,i)=>`<li><img src="${kac(Depo.foto(f))}" alt="Fotoğraf ${i+1}">${i?`<button type="button" data-k="${i}">Kapak yap</button>`:'<em>Kapak</em>'}<button type="button" class="x" data-x="${i}" aria-label="Fotoğraf ${i+1} kaldır">×</button></li>`).join('')}
$('#fotolar').addEventListener('click',e=>{const k=e.target.dataset.k,x=e.target.dataset.x;if(k){fotolar.unshift(...fotolar.splice(+k,1));fotoCiz()}if(x){fotolar.splice(+x,1);fotoCiz()}});

F.addEventListener('submit',async e=>{
  e.preventDefault();const v=k=>F.elements[k].value.trim(),h=[];
  if(!v('baslik'))h.push('Başlık yazın.');if(!v('mahalle'))h.push('Mahalle ya da semt yazın.');if(!fotolar.length)h.push('En az bir fotoğraf ekleyin.');
  if(v('video')&&!/^https:\/\//.test(v('video')))h.push('Video bağlantısı https:// ile başlamalı.');
  $('#hata').hidden=!h.length;$('#hata').textContent=h.join(' ');if(h.length)return;
  const t=new Date(),x={...(duzen||{}),no:duzen?duzen.no:await Depo.yeniNo(),durum:v('durum'),tur:v('tur'),baslik:v('baslik'),ilce:v('ilce'),mahalle:v('mahalle'),fiyat:+v('fiyat')||null,oda:v('oda'),net:+v('net')||null,brut:+v('brut')||null,aciklama:v('aciklama'),video:v('video'),
    ozellik:v('ozellik').split('\n').map(s=>s.trim()).filter(Boolean),kunye:v('kunye').split('\n').map(s=>{const i=s.indexOf(':');return i<0?null:[s.slice(0,i).trim(),s.slice(i+1).trim()]}).filter(r=>r&&r[0]&&r[1]),
    foto:fotolar,tarih:duzen?duzen.tarih:[t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-'),yayin:duzen?duzen.yayin:1};
  const b=$('#kaydet');b.disabled=true;
  try{await Depo.kaydet(x);bildir(`${duzen?'Değişiklikler kaydedildi':'İlan yayında'}. <a href="${Depo.sayfa(x)}" data-no="${x.no}" target="_blank" rel="noopener">İlan sayfasını aç</a>`);kapat();await listele();scrollTo({top:0})}
  catch(z){$('#hata').hidden=false;$('#hata').textContent='Kaydedilemedi. Tarayıcı bu sayfada veri saklamaya izin vermiyor ya da yer kalmadı.'}
  b.disabled=false;
});
$('#sifirla').onclick=async e=>{const b=e.target;if(b.dataset.emin){await Depo.sifirla();delete b.dataset.emin;b.textContent='Demoyu ilk haline döndür';bildir('Demo ilk haline döndü.');listele()}else{b.dataset.emin=1;b.textContent='Girdikleriniz silinecek, emin misiniz?';setTimeout(()=>{delete b.dataset.emin;b.textContent='Demoyu ilk haline döndür'},4000)}};
goster();
}
