(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* --- page wipe (first, so the page is never left covered) --- */
  const wipe = document.querySelector('.wipe');
  if (wipe) {
    if (reduce) wipe.classList.add('gone');
    else {
      setTimeout(() => { wipe.classList.add('anim'); wipe.classList.remove('cover','start'); wipe.classList.add('gone'); }, 120);
      addEventListener('pageshow', e => { if (e.persisted) { wipe.classList.remove('anim','cover','start'); wipe.classList.add('gone'); } });
      document.addEventListener('click', e => {
        const a = e.target.closest('a[href]');
        if (!a || a.target === '_blank' || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const url = new URL(a.getAttribute('href'), location.href);
        if (url.protocol !== location.protocol || url.host !== location.host) return;
        if (!/(\.html|\/)$/.test(url.pathname)) return;
        if (url.pathname === location.pathname && url.hash) return;
        e.preventDefault();
        document.body.classList.remove('menu-open'); document.body.style.overflow = '';
        wipe.classList.remove('anim','gone'); wipe.classList.add('start'); void wipe.offsetWidth;
        wipe.classList.add('anim'); wipe.classList.remove('start'); wipe.classList.add('cover');
        setTimeout(() => { location.href = url.href; }, 600);
      });
    }
  }
  const yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* --- h1 word split --- */
  const h1 = document.getElementById('h1');
  let i = 0;
  const wrapWords = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w';
          const s = document.createElement('span'); s.style.setProperty('--i', i++); s.textContent = part;
          w.appendChild(s); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrapWords(n);
    });
  };
  if (h1) wrapWords(h1);

  /* --- nav --- */
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, {passive:true}); onScroll();
  const burger = document.getElementById('burger'), mm = document.getElementById('mobileMenu');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); mm.setAttribute('aria-hidden', !open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  mm.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* --- QR generator --- */
  function makeQR(svg, seed){
    const N = 25; let s = seed;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const finder = (x,y) => {
      let r = '';
      r += `<rect x="${x}" y="${y}" width="7" height="7" fill="#111"/><rect x="${x+1}" y="${y+1}" width="5" height="5" fill="#fff"/><rect x="${x+2}" y="${y+2}" width="3" height="3" fill="#111"/>`;
      return r;
    };
    let out = '';
    const inFinder = (x,y) => (x<8&&y<8)||(x>N-9&&y<8)||(x<8&&y>N-9);
    for (let y=0;y<N;y++) for (let x=0;x<N;x++) {
      if (inFinder(x,y)) continue;
      if (rnd() > .52) out += `<rect x="${x}" y="${y}" width="1" height="1" fill="#111"/>`;
    }
    out += finder(0,0) + finder(N-7,0) + finder(0,N-7);
    out += `<rect x="16" y="16" width="5" height="5" fill="#111"/><rect x="17" y="17" width="3" height="3" fill="#fff"/><rect x="18" y="18" width="1" height="1" fill="#111"/>`;
    svg.innerHTML = out;
  }
  const q1 = document.getElementById('qrSvg'), q2 = document.getElementById('qrSmall');
  if (q1) makeQR(q1, 42); if (q2) makeQR(q2, 7);

  if (reduce) {
    document.querySelectorAll('[data-timer] b').forEach((b,k)=>{ b.textContent = ['45:23','19:40','06:05'][k] || '00:00'; });
    document.querySelectorAll('[data-ps]').forEach(b=>{ const t=+b.dataset.ps; b.textContent = fmt3(t); b.nextElementSibling.textContent = '₺' + Math.round(t/3600*120); });
    const dtx = document.getElementById('domainTxt'); if (dtx) { dtx.textContent = 'isletmeniz.com.tr'; document.getElementById('domainBox').classList.add('secure'); }
  }

  function fmt3(t){ const h=Math.floor(t/3600), m=Math.floor(t%3600/60), s=t%60; return [h,m,s].map(v=>String(v).padStart(2,'0')).join(':'); }

  /* --- hidden-tab safe ticker --- */
  if (!reduce) {
    const start = Date.now();
    const timers = [...document.querySelectorAll('[data-timer]')];
    const ps = [...document.querySelectorAll('[data-ps]')];
    const tick = () => {
      const el = Math.floor((Date.now() - start) / 1000);
      timers.forEach(t => { const v = +t.dataset.timer + el; t.querySelector('b').textContent = String(Math.floor(v/60)).padStart(2,'0') + ':' + String(v%60).padStart(2,'0'); });
      ps.forEach(b => { const v = +b.dataset.ps + el; b.textContent = fmt3(v); b.nextElementSibling.textContent = '₺' + Math.round(v/3600*120); });
    };
    tick(); setInterval(tick, 1000);

    /* admin price loop */
    const rows = [...document.querySelectorAll('[data-row]')], toast = document.getElementById('toast');
    let r = 0;
    if (rows.length && toast) setInterval(() => {
      rows.forEach(x => x.classList.remove('flash'));
      const row = rows[r % rows.length], p = row.querySelector('.price');
      const val = parseInt(p.textContent.replace(/\D/g,''),10);
      const base = +p.dataset.base || (p.dataset.base = val, val); const next = val >= base + 30 ? base : val + 10;
      row.classList.add('flash'); p.textContent = '₺' + next;
      toast.classList.add('on'); setTimeout(() => toast.classList.remove('on'), 1500);
      r++;
    }, 3000);

    /* domain typing loop */
    const dt = document.getElementById('domainTxt'), db = document.getElementById('domainBox');
    const names = ['isletmeniz.com.tr','kafeniz.com','restoraniniz.com.tr'];
    let n = 0;
    if (dt) {
    const typeLoop = () => {
      const word = names[n++ % names.length]; let k = 0;
      db.classList.remove('secure'); dt.textContent = '';
      const t = setInterval(() => {
        dt.textContent = word.slice(0, ++k);
        if (k >= word.length) { clearInterval(t); setTimeout(() => db.classList.add('secure'), 250); setTimeout(typeLoop, 2400); }
      }, 75);
    };
    typeLoop();
    }

    /* phone flow */
    const phone = document.querySelector('[data-phone]');
    const steps = [['welcome',2300],['tap-menu',650],['menu',1900],['menu-cat',1700],['tap-item',650],['detail',2400]];
    let st = 0;
    if (phone) {
    const run = () => { const [name, t] = steps[st]; phone.dataset.step = name; st = (st + 1) % steps.length; setTimeout(run, t); };
    run();
    }
  } else {
    const ph = document.querySelector('[data-phone]'); if (ph) ph.dataset.step = 'menu';
  }

  if (document.getElementById('blade')) {
  /* --- hero blade canvas --- */
  const cv = document.getElementById('blade'), ctx = cv.getContext('2d'), hero = document.getElementById('hero');
  let W=0, H=0, pts=[], slashes=[], mouse={x:-999,y:-999}, running=!reduce, raf=0, nextSlash=performance.now()+5000;
  const SLASH_MS = 300, FADE_MS = 1100;

  function resize(){
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W*dpr; cv.height = H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
    const g = W < 700 ? 24 : 30; pts = [];
    for (let y=g/2; y<H; y+=g) for (let x=g/2; x<W; x+=g) pts.push({x,y,dx:0,dy:0,vx:0,vy:0,e:0,at:0,ix:0,iy:0});
    if (!running) draw(performance.now());
  }

  function slash(x0, y0){
    const now = performance.now();
    let x1,y1,x2,y2;
    const ang = (Math.random()*.7 - .35) + (Math.random()<.5 ? 0 : Math.PI);
    const cx = x0 ?? W*(.2+Math.random()*.6), cy = y0 ?? H*(.2+Math.random()*.6);
    const L = Math.hypot(W,H);
    x1 = cx - Math.cos(ang)*L; y1 = cy - Math.sin(ang)*L;
    x2 = cx + Math.cos(ang)*L; y2 = cy + Math.sin(ang)*L;
    const s = {x1,y1,x2,y2,t0:now};
    slashes.push(s);
    const ux = x2-x1, uy = y2-y1, len2 = ux*ux+uy*uy, len = Math.sqrt(len2), nx = -uy/len, ny = ux/len;
    pts.forEach(p => {
      let t = ((p.x-x1)*ux + (p.y-y1)*uy)/len2; t = Math.max(0,Math.min(1,t));
      const qx = x1+ux*t, qy = y1+uy*t, d = Math.hypot(p.x-qx, p.y-qy);
      if (d < 110) {
        const side = ((p.x-x1)*nx + (p.y-y1)*ny) > 0 ? 1 : -1;
        const f = (1 - d/110) * 14 * side;
        p.at = now + t*SLASH_MS; p.ix = nx*f; p.iy = ny*f;
      }
    });
  }

  function draw(now){
    ctx.clearRect(0,0,W,H);
    // points
    ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.strokeStyle = 'rgba(250,248,243,.11)';
    const hot = [];
    for (const p of pts) {
      if (p.at && now >= p.at) { p.vx += p.ix; p.vy += p.iy; p.e = 1; p.at = 0; }
      p.vx = (p.vx - p.dx*.07) * .84; p.vy = (p.vy - p.dy*.07) * .84;
      p.dx += p.vx; p.dy += p.vy; p.e *= .965;
      const md = Math.hypot(p.x-mouse.x, p.y-mouse.y), m = md < 160 ? 1 - md/160 : 0;
      const x = p.x+p.dx, y = p.y+p.dy;
      if (p.e > .05 || m > .05) hot.push([x,y,p.e,m]);
      else { ctx.moveTo(x-3,y+3); ctx.lineTo(x+3,y-3); }
    }
    ctx.stroke();
    for (const [x,y,e,m] of hot) {
      const a = Math.max(e, m*.6);
      ctx.strokeStyle = e > m*.6 ? `rgba(${Math.round(205+50*(1-e))},${Math.round(242+13*(1-e))},${Math.round(43+200*(1-e))},${.15+.75*e})` : `rgba(250,248,243,${.13+.5*m})`;
      ctx.lineWidth = 1.2 + a*1.2;
      ctx.beginPath(); ctx.moveTo(x-3-a*2,y+3+a*2); ctx.lineTo(x+3+a*2,y-3-a*2); ctx.stroke();
    }
    // slashes
    slashes = slashes.filter(s => now - s.t0 < SLASH_MS + FADE_MS);
    for (const s of slashes) {
      const el = now - s.t0, p = Math.min(1, el/SLASH_MS);
      const fade = el > SLASH_MS ? 1 - (el-SLASH_MS)/FADE_MS : 1;
      const hx = s.x1 + (s.x2-s.x1)*p, hy = s.y1 + (s.y2-s.y1)*p;
      const tail = Math.max(0, p - (el > SLASH_MS ? 1 : .55));
      const tx = s.x1 + (s.x2-s.x1)*tail, ty = s.y1 + (s.y2-s.y1)*tail;
      const g = ctx.createLinearGradient(tx,ty,hx,hy);
      g.addColorStop(0, `rgba(205,242,43,0)`);
      g.addColorStop(.7, `rgba(205,242,43,${.5*fade})`);
      g.addColorStop(1, `rgba(255,255,255,${fade})`);
      ctx.strokeStyle = `rgba(205,242,43,${.12*fade})`; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(hx,hy); ctx.stroke();
      ctx.strokeStyle = g; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(hx,hy); ctx.stroke();
    }
  }

  function loop(now){
    if (now >= nextSlash) { slash(); nextSlash = now + 3200 + Math.random()*1200; }
    draw(now);
    raf = running ? requestAnimationFrame(loop) : 0;
  }

  resize();
  addEventListener('resize', () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 120); });
  hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; if (!running) draw(performance.now()); });
  hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  hero.addEventListener('click', e => {
    if (e.target.closest('a,button')) return;
    const r = cv.getBoundingClientRect(); slash(e.clientX - r.left, e.clientY - r.top);
    nextSlash = performance.now() + 3500;
    if (!running) { running = true; setPause(false); raf = requestAnimationFrame(loop); }
  });

  const pauseBtn = document.getElementById('pauseBtn'), pTxt = document.getElementById('pauseTxt'), pIcon = document.getElementById('pauseIcon');
  function setPause(paused){
    pauseBtn.setAttribute('aria-pressed', paused);
    pTxt.textContent = paused ? 'OYNAT' : 'DURDUR';
    pauseBtn.setAttribute('aria-label', paused ? 'Arka plan animasyonunu başlat' : 'Arka plan animasyonunu durdur');
    pIcon.innerHTML = paused ? '<path d="M7 5l12 7-12 7z"/>' : '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>';
  }
  pauseBtn.addEventListener('click', () => {
    running = !running; setPause(!running);
    if (running && !raf) raf = requestAnimationFrame(loop);
  });
  if (reduce) setPause(true);

  // stop drawing when hero off-screen
  new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) { cancelAnimationFrame(raf); raf = 0; }
    else if (running && !raf) raf = requestAnimationFrame(loop);
  }).observe(hero);

  if (running) raf = requestAnimationFrame(loop); else draw(performance.now());

  }

  /* hide floating CTA where a main CTA is already on screen */
  const fab = document.querySelector('.fab'), seen = new Set();
  const fio = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
    if (fab) fab.classList.toggle('hide', seen.size > 0);
  });
  if (fab) document.querySelectorAll('#hero .actions, [data-hide-fab]').forEach(el => fio.observe(el));

  /* contact form -> WhatsApp */
  const form = document.getElementById('teklifForm');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form);
    const msg = `Merhaba Katana,\nAdım: ${f.get('ad')}\nFirma/İşletme: ${f.get('isletme')}\nİhtiyacım: ${f.get('ihtiyac')}` + (f.get('mesaj') ? `\n\n${f.get('mesaj')}` : '');
    window.open('https://wa.me/905010531693?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });
})();
