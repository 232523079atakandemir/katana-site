/* Tarihi Yeniköy Kahvesi — giriş sahnesi, menü, arama, Wi‑Fi */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var SNAP = window.CELEBI_SNAPSHOT || {};
  var CAL = SNAP.calories || {};
  var LIVE = location.protocol === 'http:' || location.protocol === 'https:';
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function slug(s) {
    var map = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'c', 'Ğ': 'g', 'Ö': 'o', 'Ş': 's', 'Ü': 'u' };
    return 'k-' + String(s).replace(/[çğıİöşüÇĞÖŞÜ]/g, function (c) { return map[c]; }).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function fold(s) { return String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i'); }
  var toastTimer;
  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ---------------- 1. Giriş sahnesi: tek kaydırma saati ---------------- */
  var dome = document.querySelector('.dome');
  var stage = dome && dome.querySelector('.dome__stage');
  var ticking = false;
  function update() {
    ticking = false;
    if (!dome || !root.classList.contains('cine')) return;
    var r = dome.getBoundingClientRect();
    var span = r.height - innerHeight;
    var p = span > 0 ? clamp(-r.top / span, 0, 1) : 0;
    stage.style.setProperty('--p', p.toFixed(4));
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  function applyMode() {
    if (reduce.matches) { root.classList.remove('cine'); if (stage) stage.style.removeProperty('--p'); }
    else { root.classList.add('cine'); update(); }
  }
  applyMode();
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  if (reduce.addEventListener) reduce.addEventListener('change', applyMode);

  /* ---------------- 2. Menü ---------------- */
  var body = $('menu-govde'), chipsEl = $('chips');
  var menuData = SNAP.menu || [];

  function kcalOf(cat, item) {
    var v = item[5];
    if (v !== undefined && v !== null && v !== '' && isFinite(Number(v))) return Number(v);
    var c = CAL[cat];
    return c && Object.prototype.hasOwnProperty.call(c, item[0]) ? c[item[0]] : null;
  }
  function tidy(desc) { return String(desc || '').replace(/\s*,\s*(?=\S)/g, ', ').replace(/\s*;\s*/g, '; ').trim(); }
  function price(v) { var n = Number(v); return isFinite(n) ? n.toLocaleString('tr-TR') + '<span class="tl"> ₺</span>' : esc(v); }

  // Not: aynı şablon assets/data için önizleme HTML'i üretirken de kullanılır (tools/build-menu.py).
  function renderItem(cat, item) {
    var photo = item[3] ? String(item[3]) : '';
    var kcal = kcalOf(cat, item);
    var desc = tidy(item[2]);
    return '<li class="item' + (photo ? ' has-photo' : '') + '" data-q="' + esc(fold(item[0] + ' ' + desc + ' ' + cat)) + '">' +
      (photo ? '<img class="item__photo" src="' + esc(photo) + '" alt="' + esc(item[0]) + '" loading="lazy" decoding="async" width="74" height="88">' : '') +
      '<div class="item__main"><div class="item__row"><h4 class="item__name">' + esc(item[0]) + '</h4><span class="item__dots" aria-hidden="true"></span>' +
      '<span class="item__price">' + price(item[1]) + '</span></div>' +
      (desc ? '<p class="item__desc">' + esc(desc) + '</p>' : '') +
      (kcal ? '<span class="item__kcal" title="Ortalama kalori">≈ ' + kcal + ' kcal</span>' : '') +
      '</div></li>';
  }
  function render(data) {
    if (!body || !Array.isArray(data) || !data.length) return;
    var html = '', chips = '';
    data.forEach(function (sec) {
      if (!sec || !Array.isArray(sec.items)) return;
      var id = slug(sec.category);
      chips += '<a class="chip" href="#' + id + '" data-target="' + id + '">' + esc(sec.category) + '</a>';
      html += '<section class="cat" id="' + id + '" data-cat="' + esc(sec.category) + '" aria-labelledby="' + id + '-t">' +
        '<h3 class="cat__title" id="' + id + '-t">' + esc(sec.category) + ' <span class="cat__count">' + sec.items.length + ' ürün</span></h3>' +
        '<ul class="items" role="list">' + sec.items.map(function (it) { return renderItem(sec.category, it); }).join('') + '</ul></section>';
    });
    body.innerHTML = html + '<p class="menu__empty" id="menu-bos" hidden>Aramanızla eşleşen bir lezzet bulamadık. Başka bir kelime deneyin.</p>';
    chipsEl.innerHTML = chips;
    menuData = data;
    window.menuData = data; // istatistik betiği kategori adını buradan okur
    bindSpy();
    if (q) filter(q);
  }

  // Canlı sitede güncel menüyü sunucudan al; önizlemede gömülü kopya kullanılır.
  if (false && LIVE) {
    fetch('/api/menu', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { if (Array.isArray(d) && d.length) render(d); })
      .catch(function () { /* gömülü kopya ekranda kalır */ });
  }
  if (!body.querySelector('.cat') && menuData.length) render(menuData);
  else { window.menuData = menuData; }

  /* Aktif kategori: kaydırma konumuna göre şeritte işaretlenir */
  var cats = [], chipLinks = [], current = -1;
  function bindSpy() {
    cats = Array.prototype.slice.call(body.querySelectorAll('.cat'));
    chipLinks = Array.prototype.slice.call(chipsEl.querySelectorAll('.chip'));
    current = -1; spy();
  }
  function spy() {
    var line = 90, idx = -1;
    for (var i = 0; i < cats.length; i++) {
      if (cats[i].hidden) continue;
      if (idx === -1 || cats[i].getBoundingClientRect().top - line <= 0) idx = i; else break;
    }
    if (idx === current || !chipLinks[idx]) return;
    chipLinks.forEach(function (c) { c.removeAttribute('aria-current'); });
    current = idx;
    var c = chipLinks[idx];
    c.setAttribute('aria-current', 'true');
    var track = chipsEl, left = c.offsetLeft - track.clientWidth / 2 + c.clientWidth / 2;
    track.scrollTo({ left: left, behavior: reduce.matches ? 'auto' : 'smooth' });
  }
  var spyTick = false;
  addEventListener('scroll', function () { if (!spyTick) { spyTick = true; requestAnimationFrame(function () { spyTick = false; spy(); }); } }, { passive: true });
  bindSpy();

  chipsEl.addEventListener('click', function (e) {
    var a = e.target.closest('.chip'); if (!a) return;
    var t = document.getElementById(a.dataset.target); if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', '#' + a.dataset.target);
    try { if (window.celebiStat) window.celebiStat({ type: 'cat', cat: t.dataset.cat }); } catch (err) {}
  });

  /* Arama */
  var input = $('ara'), result = $('ara-sonuc'), searchBox = document.querySelector('.search'), q = '';
  function filter(text) {
    q = text;
    var f = fold(text.trim()), total = 0;
    searchBox.classList.toggle('has-query', !!text);
    cats.forEach(function (cat, i) {
      var shown = 0;
      Array.prototype.forEach.call(cat.querySelectorAll('.item'), function (li) {
        var ok = !f || li.dataset.q.indexOf(f) !== -1;
        li.hidden = !ok; if (ok) shown++;
      });
      cat.hidden = shown === 0; total += shown;
      if (chipLinks[i]) chipLinks[i].hidden = shown === 0; // şeritte yalnızca eşleşen kategoriler
    });
    var empty = $('menu-bos'); if (empty) empty.hidden = total !== 0;
    result.textContent = f ? (total ? total + ' ürün bulundu' : 'Sonuç yok') : '';
    current = -1; spy();
  }
  var searchTimer;
  input.addEventListener('input', function () { clearTimeout(searchTimer); searchTimer = setTimeout(function () { filter(input.value); }, 120); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); input.blur(); var first = body.querySelector('.cat:not([hidden])'); if (first) first.scrollIntoView({ block: 'start' }); } });
  $('ara-temizle').addEventListener('click', function () { input.value = ''; filter(''); input.focus(); });

  /* "Menüyü keşfet" → menü bölümüne odak */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#menu"]');
    if (a) setTimeout(function () { $('menu').focus({ preventScroll: true }); }, 0);
  });

  /* ---------------- 3. Wi‑Fi ---------------- */
  var wifi = $('wifi');
  if (wifi) wifi.addEventListener('click', function () {
    var pass = wifi.dataset.wifi, status = $('wifi-status');
    function done(ok) {
      status.textContent = ok ? 'Kopyalandı · Şifre: ' + pass : 'Şifre: ' + pass;
      wifi.classList.add('is-copied');
      toast(ok ? 'Wi‑Fi şifresi kopyalandı' : 'Şifre: ' + pass);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(pass).then(function () { done(true); }, function () { done(false); });
    else {
      try { var ta = document.createElement('textarea'); ta.value = pass; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); done(ok); }
      catch (err) { done(false); }
    }
  });

  /* ---------------- 4. Şarkı isteği ---------------- */
  var sheet = $('sarki'), list = $('sarki-liste'), sendBtn = $('sarki-gonder'), msg = $('sarki-mesaj'), songSearch = $('sarki-ara');
  var loaded = false, previewOnly = !LIVE;
  function setMsg(t, kind) { msg.textContent = t || ''; msg.className = 'sheet__msg' + (kind ? ' ' + kind : ''); }
  function showTracks(pl) {
    if (!pl || pl.available === false || !Array.isArray(pl.tracks) || !pl.tracks.length) {
      list.innerHTML = '<p class="tracks__empty">Bu ay için şarkı listesi henüz hazır değil.</p>'; return;
    }
    if (pl.name) $('sarki-liste-adi').textContent = 'Bu ayın listesi: ' + pl.name;
    list.innerHTML = pl.tracks.map(function (t) {
      return '<label class="track" data-q="' + esc(fold(t.title + ' ' + t.artist)) + '"><input type="radio" name="sarki" value="' + esc(t.id) + '">' +
        '<span><b>' + esc(t.title) + '</b><small>' + esc(t.artist) + '</small></span></label>';
    }).join('');
    if (previewOnly) setMsg('Önizleme: istekler yalnızca canlı sitede işletmeye iletilir.', 'info');
  }
  function loadTracks() {
    if (loaded) return; loaded = true;
    if (!LIVE) { showTracks(SNAP.playlist); return; }
    fetch('/api/playlist', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(showTracks)
      .catch(function () { previewOnly = true; showTracks(SNAP.playlist); });
  }
  function openSheet() {
    if (!sheet) return;
    loadTracks();
    if (typeof sheet.showModal === 'function') sheet.showModal(); else sheet.setAttribute('open', '');
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-open-song]'), function (b) { b.addEventListener('click', openSheet); });
  if (sheet) {
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
    list.addEventListener('change', function () { sendBtn.disabled = previewOnly; if (!previewOnly) setMsg(''); });
    songSearch.addEventListener('input', function () {
      var f = fold(songSearch.value.trim());
      Array.prototype.forEach.call(list.querySelectorAll('.track'), function (l) { l.hidden = !!f && l.dataset.q.indexOf(f) === -1; });
    });
    sendBtn.addEventListener('click', function () {
      var chosen = list.querySelector('input:checked');
      if (!chosen || previewOnly) return;
      sendBtn.disabled = true; setMsg('Gönderiliyor…', 'info');
      fetch('/api/playlist/pick', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trackId: chosen.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'İstek gönderilemedi.'); }); })
        .then(function () { setMsg('İsteğiniz iletildi, teşekkürler!', 'ok'); setTimeout(function () { if (sheet.open) sheet.close(); }, 2200); })
        .catch(function (err) { setMsg(err.message || 'İstek gönderilemedi.', 'error'); sendBtn.disabled = false; });
    });
  }
})();
