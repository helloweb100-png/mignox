/* ==========================================================================
   MIGNOX · «La forja que nunca se apaga»
   JS vanilla: cargador, chispas (canvas), scroll, riel, galería, formulario.
   ========================================================================== */

/* ÚNICA fuente del número de WhatsApp (formato internacional sin +). */
const WHATSAPP_NUMBER = "529992742038";

(function () {
  'use strict';

  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { return t * t * (3 - 2 * t); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var heroReady = false;
  var scrollY = window.pageYOffset || 0;
  var scrollVel = 0;

  /* ------------------------------------------------------------------
     WhatsApp
     ------------------------------------------------------------------ */
  var HAS_WA = !!(WHATSAPP_NUMBER && String(WHATSAPP_NUMBER).replace(/\D/g, '').length >= 10);
  function waUrl(text) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);
  }
  if (!HAS_WA) {
    root.classList.add('no-wa');
  } else {
    $$('[data-wa]').forEach(function (a) {
      a.setAttribute('href', waUrl(a.getAttribute('data-wa')));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
  }
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ------------------------------------------------------------------
     Palabras de titulares (máscara por palabra)
     ------------------------------------------------------------------ */
  function splitWords(el) {
    var i = 0, step = el.hasAttribute('data-hero') ? 0.09 : 0.06;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var w = doc.createElement('span'); w.className = 'w';
            var s = doc.createElement('span'); s.textContent = p;
            s.style.setProperty('--wd', Math.min(i++ * step, 0.9).toFixed(2) + 's');
            w.appendChild(s); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    })(el);
  }
  $$('[data-split]').forEach(splitWords);

  /* ------------------------------------------------------------------
     Revelados (IntersectionObserver + respaldo por geometría)
     ------------------------------------------------------------------ */
  var revealables = $$('[data-reveal],[data-split],.cell');
  function countUp(el) {
    var to = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (reduce) { el.textContent = to; return; }
    var t0 = performance.now(), dur = 1400;
    (function step(now) {
      var k = clamp((now - t0) / dur, 0, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step); else el.textContent = to;
    })(t0);
  }
  function show(el) {
    if (el.classList.contains('in')) return;
    if (el.hasAttribute('data-hero') && !heroReady) return;
    el.classList.add('in');
    $$('[data-count]', el).forEach(countUp);
  }
  var io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    revealables.forEach(function (el) { io.observe(el); });
  }
  function geometryPass() {
    var vh = window.innerHeight;
    revealables.forEach(function (el) {
      if (el.classList.contains('in')) return;
      if (el.getBoundingClientRect().top < vh * 0.92) show(el);
    });
  }
  function revealEverything() { revealables.forEach(function (el) { show(el); }); }
  setTimeout(geometryPass, 2000);
  setTimeout(geometryPass, 3000);
  setTimeout(function () { geometryPass(); }, 5000);
  setTimeout(function () { heroReady = true; revealEverything(); }, 9000);

  function startHero() {
    if (heroReady) return;
    heroReady = true;
    root.classList.add('ready');
    $$('[data-hero]').forEach(show);
    geometryPass();
  }

  /* ------------------------------------------------------------------
     Cargador «Ignición»
     ------------------------------------------------------------------ */
  var loader = $('#loader');
  var loaderDone = false;
  function endLoader() {
    if (loaderDone) return;
    loaderDone = true;
    if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
    startHero();
  }
  (function runLoader() {
    if (!loader) { startHero(); return; }
    var T = reduce ? 400 : 1600;
    var num = $('#ldNum'), dot = $('#ldDot'), outer = $('#ldOuter'), mark = $('.ld-mark', loader);
    var L = 0;
    try { L = outer.getTotalLength(); } catch (e) { L = 0; }
    var t0 = performance.now(), lastSp = 0, flashed = false;
    loader.classList.add('run');
    (function tick(now) {
      if (loaderDone) return;
      var t = now - t0, p = clamp(t / T, 0, 1);
      if (num) num.textContent = ('00' + Math.round(p * 100)).slice(-3).replace(/^0+(?=\d{2})/, function (m) { return m; });
      if (L && dot && mark) {
        var pt = outer.getPointAtLength(p * L), sc = mark.clientWidth / 64;
        var x = pt.x * sc, y = pt.y * sc;
        dot.style.left = x + 'px'; dot.style.top = y + 'px';
        if (!reduce && now - lastSp > 110 && p < 1) {
          lastSp = now;
          var s = doc.createElement('i'); s.className = 'ld-sp';
          s.style.left = x + 'px'; s.style.top = y + 'px';
          s.style.setProperty('--sx', (Math.random() * 28 - 14).toFixed(0) + 'px');
          s.style.setProperty('--sy', (8 + Math.random() * 20).toFixed(0) + 'px');
          mark.appendChild(s);
          setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 650);
        }
      }
      if (p >= 1 && !flashed) {
        flashed = true;
        if (num) num.textContent = '100';
        loader.classList.add('flash');
        setTimeout(function () { loader.classList.add('open'); }, 150);
        setTimeout(endLoader, reduce ? 500 : 700);
        return;
      }
      if (!flashed) requestAnimationFrame(tick);
    })(t0);
    setTimeout(endLoader, 2350);      /* respaldo duro */
  })();
  setTimeout(startHero, 2600);        /* respaldo: el hero siempre arranca */

  /* ------------------------------------------------------------------
     Menú móvil
     ------------------------------------------------------------------ */
  var burger = $('#burger'), menu = $('#menu'), header = $('#header');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) { var f = $('.menu-nav a', menu); if (f) setTimeout(function () { f.focus(); }, 60); }
    else if (doc.activeElement && menu.contains(doc.activeElement)) burger.focus();
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root.classList.contains('menu-open')) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------
     Elementos y estado del scroll
     ------------------------------------------------------------------ */
  var hero = $('#inicio'), plaque = $('#plaque'), plaqueTilt = $('#plaqueTilt'), heroCopy = $('#heroCopy');
  var openSec = $('#detalle'), openFrame = $('#openFrame');
  var openSteps = $$('#openText .ot');
  var rail = $('#soldadura'), railTrack = $('#railTrack'), railBar = $('#railBar'), railCount = $('#railCount');
  var railDots = $$('#railDots i'), procs = $$('.proc', railTrack);
  var wheel = $('#wheel'), plan = $('#plan'), timeline = $('#timeline');
  var progress = $('.progress');
  var navLinks = $$('.nav-d a'), navLine = $('#navLine');
  var navSecs = ['soldadura', 'torneria', 'rines', 'materiales', 'proceso', 'trabajos', 'contacto'].map(function (id) { return $('#' + id); });
  var lightSec = $('#materiales');
  var sp = 0;              /* progreso del scroll dentro del hero */
  var railDist = 0, railPinned = false;
  var lastY = scrollY, hdrHidden = false, activeNav = -1;

  function setupRail() {
    if (!rail || !railTrack) return;
    var want = window.innerWidth >= 900 && !reduce;
    if (want) {
      rail.classList.add('pinned');
      railDist = Math.max(0, railTrack.scrollWidth - window.innerWidth);
      rail.style.height = (window.innerHeight + railDist) + 'px';
      railPinned = true;
    } else {
      rail.classList.remove('pinned');
      rail.style.height = '';
      railTrack.style.transform = '';
      railPinned = false;
    }
  }
  setupRail();

  function updateOpen() {
    if (!openSec || !openFrame) return;
    var r = openSec.getBoundingClientRect();
    var p = reduce ? 1 : clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
    var e = smooth(clamp(p / 0.75, 0, 1));
    var mobile = window.innerWidth < 900;
    var iy = mobile ? 12 : 30, ix = mobile ? 6 : 24;
    openFrame.style.setProperty('--iy', (iy * (1 - e)).toFixed(2) + '%');
    openFrame.style.setProperty('--ix', (ix * (1 - e)).toFixed(2) + '%');
    openFrame.style.setProperty('--r', (14 * (1 - e)).toFixed(1) + 'px');
    openFrame.style.setProperty('--s', (1.3 - 0.3 * e).toFixed(3));
    var idx = reduce ? 2 : (p < 0.35 ? 0 : (p < 0.7 ? 1 : 2));
    openSteps.forEach(function (s, i) { s.classList.toggle('on', i === idx); });
  }

  function updateRail() {
    if (!rail) return;
    if (railPinned) {
      var r = rail.getBoundingClientRect();
      var p = clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
      railTrack.style.transform = 'translate3d(' + (-p * railDist).toFixed(1) + 'px,0,0)';
      if (railBar) railBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      var best = 0, bd = 1e9, cx = window.innerWidth / 2;
      procs.forEach(function (el, i) {
        var b = el.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - cx);
        if (d < bd) { bd = d; best = i; }
      });
      if (railCount) railCount.textContent = '0' + (best + 1) + ' / 04';
    }
  }
  function updateDots() {
    if (railPinned || !railTrack) return;
    var cx = railTrack.scrollLeft + railTrack.clientWidth / 2, best = 0, bd = 1e9;
    procs.forEach(function (el, i) {
      var d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - cx);
      if (d < bd) { bd = d; best = i; }
    });
    railDots.forEach(function (d, i) { d.classList.toggle('on', i === best); });
  }
  if (railTrack) railTrack.addEventListener('scroll', function () { requestAnimationFrame(updateDots); }, { passive: true });

  function updateParallax() {
    if (reduce) return;
    var vh = window.innerHeight;
    $$('[data-par]').forEach(function (img) {
      var f = img.parentNode.getBoundingClientRect();
      if (f.bottom < -120 || f.top > vh + 120) return;
      var rel = clamp(((f.top + f.height / 2) - vh / 2) / (vh / 2 + f.height / 2), -1, 1);
      img.style.transform = 'translate3d(0,' + (-rel * 7).toFixed(2) + '%,0)';
    });
  }

  function updatePlan() {
    if (!plan) return;
    var r = plan.getBoundingClientRect(), vh = window.innerHeight;
    var p = reduce ? 1 : clamp((vh * 0.92 - r.top) / (r.height + vh * 0.25), 0, 1);
    $$('.dr', plan).forEach(function (el) {
      var i = parseFloat(el.getAttribute('data-i')) || 0;
      var k = clamp((p - i * 0.05) / 0.32, 0, 1);
      el.style.strokeDashoffset = (1 - k).toFixed(3);
    });
    plan.classList.toggle('done', p > 0.9);
  }

  function updateTimeline() {
    if (!timeline) return;
    var r = timeline.getBoundingClientRect(), vh = window.innerHeight;
    var p = clamp((vh * 0.6 - r.top) / Math.max(1, r.height), 0, 1);
    timeline.style.setProperty('--bp', p.toFixed(4));
    var headY = r.top + p * r.height;
    $$('.step', timeline).forEach(function (s) {
      var n = $('.node', s), nb = n.getBoundingClientRect();
      var lit = nb.top + nb.height / 2 <= headY + 2 && p > 0;
      n.classList.toggle('lit', lit); s.classList.toggle('lit', lit);
    });
  }

  function updateNav() {
    var vh = window.innerHeight, cur = -1;
    navSecs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= vh * 0.38) cur = i; });
    /* secciones intermedias sin enlace propio */
    var coc = $('#cocinas'), faq = $('#preguntas');
    if (cur === 2 && coc && coc.getBoundingClientRect().top <= vh * 0.38) cur = 2;
    if (faq && faq.getBoundingClientRect().top <= vh * 0.38 && cur === 5) cur = 6;
    if (cur === activeNav) return;
    activeNav = cur;
    navLinks.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
    placeNavLine();
  }
  function placeNavLine() {
    if (!navLine) return;
    var a = navLinks[activeNav];
    if (!a) { navLine.style.width = '0px'; return; }
    navLine.style.left = a.offsetLeft + 'px';
    navLine.style.width = a.offsetWidth + 'px';
  }

  function updateHeroScroll() {
    if (!hero) return;
    var r = hero.getBoundingClientRect();
    sp = clamp(-r.top / (r.height * 0.85), 0, 1);
    if (heroCopy) heroCopy.style.opacity = (1 - 0.3 * sp).toFixed(3);
  }

  var ticking = false;
  function onScroll() {
    var y = window.pageYOffset;
    scrollVel = lerp(scrollVel, Math.abs(y - scrollY), 0.35);
    scrollY = y;
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y2 = window.pageYOffset, h = doc.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.setProperty('--p', (h > 0 ? clamp(y2 / h, 0, 1) : 0).toFixed(4));
      if (header && !root.classList.contains('menu-open')) {
        if (y2 > 140 && y2 > lastY + 5) { if (!hdrHidden) { hdrHidden = true; header.classList.add('hide'); } }
        else if (y2 < lastY - 5 || y2 < 140) { if (hdrHidden) { hdrHidden = false; header.classList.remove('hide'); } }
      }
      lastY = y2;
      updateHeroScroll(); updateOpen(); updateRail(); updateParallax();
      updatePlan(); updateTimeline(); updateNav(); geometryPass();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  var resizeT;
  window.addEventListener('resize', function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () {
      setupRail(); sizeCanvas(); measureGallery(); placeNavLine();
      if (window.innerWidth >= 900 && root.classList.contains('menu-open')) setMenu(false);
      onScroll(); geometryPass();
    }, 80);
  });
  window.addEventListener('load', function () { setupRail(); measureGallery(); onScroll(); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { setupRail(); placeNavLine(); onScroll(); });

  /* ------------------------------------------------------------------
     HERO · chispas y cordón
     ------------------------------------------------------------------ */
  var cv = $('#sparks'), ctx = cv ? cv.getContext('2d') : null;
  var W = 0, H = 0, DPR = 1;
  function sizeCanvas() {
    if (!cv || !hero) return;
    var r = hero.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  var cordPath = $('#cordPath'), cComet = $('#cordComet'), cT1 = $('#cordTrail1'), cT2 = $('#cordTrail2');
  var CL = 0;
  try { CL = cordPath.getTotalLength(); } catch (e) { CL = 4264; }
  function setDash(el, len) { if (el) el.style.strokeDasharray = len + ' ' + (CL - len); }
  setDash(cComet, 180); setDash(cT1, 700); setDash(cT2, 300);
  function setCord(pos) {
    if (cComet) cComet.style.strokeDashoffset = (180 - pos).toFixed(1);
    if (cT1) cT1.style.strokeDashoffset = (700 - pos).toFixed(1);
    if (cT2) cT2.style.strokeDashoffset = (300 - pos).toFixed(1);
  }
  setCord(CL * 0.3);

  var P = [];
  var MAXP = window.innerWidth < 700 ? 55 : 110;
  function emit(x, y, ang, spd) {
    if (P.length >= MAXP) P.shift();
    var life = 0.5 + Math.random() * 0.9;
    P.push({ x: x, y: y, px: x, py: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: life, max: life });
  }
  function col(u, a) {
    var r, g, b, k;
    if (u < 0.45) { k = u / 0.45; r = 255; g = 243 - 89 * k; b = 196 - 136 * k; }
    else { k = (u - 0.45) / 0.55; r = 255 - 115 * k; g = 154 - 112 * k; b = 60 - 50 * k; }
    return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a.toFixed(2) + ')';
  }
  function stepParticles(dt, speedMul) {
    var fr = Math.pow(0.985, dt * 60);
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i];
      p.px = p.x; p.py = p.y;
      p.vy += 900 * dt * speedMul; p.vx *= fr; p.vy *= fr;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > H - 2) { p.y = H - 2; p.vy *= -0.35; p.vx *= 0.8; }
      p.life -= dt;
      if (p.life <= 0) P.splice(i, 1);
    }
  }
  function drawParticles() {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (var i = 0; i < P.length; i++) {
      var p = P[i], a = clamp(p.life / p.max, 0, 1);
      ctx.strokeStyle = col(1 - a, a);
      ctx.lineWidth = 0.8 + 1.8 * a;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function headInfo(pos) {
    var pt = cordPath.getPointAtLength(pos);
    var pr = plaque.getBoundingClientRect(), hr = hero.getBoundingClientRect();
    var n;
    if (pos < 1164) n = [0, -1]; else if (pos < 2132) n = [1, 0]; else if (pos < 3296) n = [0, 1]; else n = [-1, 0];
    return {
      x: pr.left - hr.left + pt.x / 1200 * pr.width,
      y: pr.top - hr.top + pt.y / 1004 * pr.height,
      nx: n[0], ny: n[1]
    };
  }

  var emitAcc = 0, burstT = 0, tiltX = 0, tiltY = 0, tgtX = 0, tgtY = 0;
  function heroFrame(dt, t) {
    var pos = ((t % 9) / 9) * CL;
    setCord(pos);
    var h = headInfo(pos);
    var speedMul = 1 + 0.25 * sp;
    emitAcc += dt * 45 * (MAXP < 100 ? 0.8 : 1);
    var base = Math.atan2(h.ny, h.nx);
    while (emitAcc >= 1) {
      emitAcc -= 1;
      emit(h.x, h.y, base + (Math.random() - 0.5) * 2 * 1.22, (140 + Math.random() * 300) * speedMul);
    }
    burstT += dt;
    if (burstT > 2.5) {
      burstT = 0;
      for (var i = 0; i < 25; i++) emit(h.x, h.y, base + (Math.random() - 0.5) * 2 * 1.22, (160 + Math.random() * 280) * speedMul);
    }
    stepParticles(dt, 1);
    drawParticles();
    /* inclinación 3D + scroll */
    var k = 1 - Math.pow(0.001, dt);
    tiltX = lerp(tiltX, tgtX, k * 0.5); tiltY = lerp(tiltY, tgtY, k * 0.5);
    var s = 1 - 0.14 * sp;
    plaqueTilt.style.transform = 'rotateX(' + (tiltX - 6 * sp).toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg) translateY(' + (-sp * 40).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
  }
  function staticHero() {
    sizeCanvas();
    var pos = CL * 0.3; setCord(pos);
    var h = headInfo(pos), base = Math.atan2(h.ny, h.nx);
    for (var i = 0; i < 45; i++) emit(h.x, h.y, base + (Math.random() - 0.5) * 2.4, 140 + Math.random() * 300);
    for (var j = 0; j < 12; j++) stepParticles(0.03, 1);
    drawParticles();
  }
  if (hero && cv && plaque) {
    sizeCanvas();
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      if (!reduce) {
        var x = e.clientX - r.left, y = e.clientY - r.top;
        if (!heroPtr || Math.hypot(x - heroPtr.x, y - heroPtr.y) > 14) {
          heroPtr = { x: x, y: y };
          for (var i = 0; i < 3; i++) emit(x, y, -Math.PI / 2 + (Math.random() - 0.5) * 2.4, 100 + Math.random() * 220);
        }
      }
      if (finePointer && e.pointerType === 'mouse') {
        var pr = plaque.getBoundingClientRect();
        var nx = (e.clientX - (pr.left + pr.width / 2)) / pr.width;
        var ny = (e.clientY - (pr.top + pr.height / 2)) / pr.height;
        tgtY = clamp(nx * 14, -7, 7); tgtX = clamp(-ny * 14, -7, 7);
      }
    });
    hero.addEventListener('pointerleave', function () { tgtX = 0; tgtY = 0; heroPtr = null; });
  }
  var heroPtr = null;

  /* ------------------------------------------------------------------
     Cinta (marquee)
     ------------------------------------------------------------------ */
  var mqTrack = $('#mqTrack'), mqX = 0, mqW = 0, mqBoost = 0;
  function measureMq() { var g = mqTrack && $('.mq-g', mqTrack); mqW = g ? g.offsetWidth : 0; }
  function mqFrame(dt) {
    if (!mqW) measureMq();
    if (!mqW) return;
    mqBoost = lerp(mqBoost, Math.min(scrollVel * 28, 320), 0.08);
    scrollVel *= 0.9;
    mqX -= (60 + mqBoost) * dt;
    if (mqX <= -mqW) mqX += mqW;
    mqTrack.style.transform = 'translate3d(' + mqX.toFixed(1) + 'px,0,0)';
  }
  if (mqTrack && !reduce) mqTrack.setAttribute('data-js', '');

  /* ------------------------------------------------------------------
     Rin de fondo
     ------------------------------------------------------------------ */
  var wheelAng = 0;
  function wheelFrame(dt) {
    wheelAng += dt * 3;
    if (wheel) wheel.style.transform = 'rotate(' + (wheelAng + scrollY * 0.12).toFixed(2) + 'deg)';
  }
  if (wheel && reduce) wheel.style.transform = 'rotate(0deg)';

  /* ------------------------------------------------------------------
     Galería en movimiento + visor
     ------------------------------------------------------------------ */
  var gRows = $('#gRows'), gT1 = $('#gTrack1'), gT2 = $('#gTrack2');
  var gOrig = gT1 ? $$('.g-card', gT1) : [];
  var gItems = gOrig.map(function (c) {
    var im = $('img', c); return { src: im.getAttribute('src'), alt: im.getAttribute('alt'), cap: $('.cap', c).textContent };
  });
  var gHalf1 = 0, gHalf2 = 0, gX1 = 0, gX2 = 0, gPause = false, gTouchT;
  function cloneCards(list, hidden) {
    return list.map(function (c) {
      var n = c.cloneNode(true);
      if (hidden) { n.setAttribute('aria-hidden', 'true'); n.setAttribute('tabindex', '-1'); }
      return n;
    });
  }
  function buildGallery() {
    if (!gT1 || !gT2 || reduce) return;
    cloneCards(gOrig, true).forEach(function (n) { gT1.appendChild(n); });
    var rev = gOrig.slice().reverse();
    cloneCards(rev, true).forEach(function (n) { gT2.appendChild(n); });
    cloneCards(rev, true).forEach(function (n) { gT2.appendChild(n); });
    $$('.g-card', gT2).forEach(function (n) { n.setAttribute('tabindex', '-1'); });
    gRows.classList.add('run');
    measureGallery();
    gX2 = -gHalf2;
  }
  function measureGallery() {
    if (!gRows || !gRows.classList.contains('run')) return;
    var a = $$('.g-card', gT1), b = $$('.g-card', gT2), n = gOrig.length;
    if (a.length > n) gHalf1 = a[n].offsetLeft - a[0].offsetLeft;
    if (b.length > n) gHalf2 = b[n].offsetLeft - b[0].offsetLeft;
  }
  function gFrame(dt) {
    if (gPause || !gHalf1) return;
    gX1 -= 45 * dt; if (gX1 <= -gHalf1) gX1 += gHalf1;
    gX2 += 45 * dt; if (gX2 >= 0) gX2 -= gHalf2;
    gT1.style.transform = 'translate3d(' + gX1.toFixed(1) + 'px,0,0)';
    gT2.style.transform = 'translate3d(' + gX2.toFixed(1) + 'px,0,0)';
  }
  if (gRows) {
    gRows.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') gPause = true; });
    gRows.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') gPause = false; });
    gRows.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { gPause = true; clearTimeout(gTouchT); } });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      gRows.addEventListener(ev, function (e) { if (e.pointerType !== 'mouse') { clearTimeout(gTouchT); gTouchT = setTimeout(function () { gPause = false; }, 1200); } });
    });
    gRows.addEventListener('click', function (e) {
      var c = e.target.closest ? e.target.closest('.g-card') : null;
      if (!c) return;
      openViewer(gItems, parseInt(c.getAttribute('data-i'), 10) || 0, c);
    });
  }
  buildGallery();

  /* visor */
  var viewer = $('#viewer'), vImg = $('#vImg'), vCap = $('#vCap');
  var vList = [], vIdx = 0, vOpener = null;
  function renderViewer() {
    var it = vList[vIdx]; if (!it) return;
    vImg.src = it.src; vImg.alt = it.alt; vCap.textContent = it.alt;
  }
  function openViewer(list, i, opener) {
    if (!viewer) return;
    vList = list; vIdx = (i + list.length) % list.length; vOpener = opener || null;
    renderViewer();
    if (typeof viewer.showModal === 'function') { if (!viewer.open) viewer.showModal(); }
    else viewer.setAttribute('open', '');
  }
  function stepViewer(d) { vIdx = (vIdx + d + vList.length) % vList.length; renderViewer(); }
  function closeViewer() {
    if (typeof viewer.close === 'function') viewer.close(); else viewer.removeAttribute('open');
    if (vOpener && vOpener.focus) { try { vOpener.focus(); } catch (e) { } }
  }
  if (viewer) {
    $('#vClose').addEventListener('click', closeViewer);
    $('#vPrev').addEventListener('click', function () { stepViewer(-1); });
    $('#vNext').addEventListener('click', function () { stepViewer(1); });
    viewer.addEventListener('click', function (e) { if (e.target === viewer) closeViewer(); });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepViewer(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepViewer(1); }
      else if (e.key === 'Escape' && typeof viewer.showModal !== 'function') closeViewer();
    });
    var tx = null;
    viewer.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    viewer.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50) stepViewer(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ------------------------------------------------------------------
     Rines: lupa de inspección
     ------------------------------------------------------------------ */
  var bentoItems = [];
  $$('.cell[data-zoom]').forEach(function (cell, i) {
    var img = $('img', cell);
    bentoItems.push({ src: img.getAttribute('src'), alt: img.getAttribute('alt') });
    var pos = (cell.getAttribute('data-pos') || '50 50').split(' ').map(function (n) { return parseFloat(n) / 100; });
    var lens = doc.createElement('div'); lens.className = 'lens'; lens.setAttribute('aria-hidden', 'true');
    cell.appendChild(lens);
    cell.setAttribute('tabindex', '0'); cell.setAttribute('role', 'button');
    cell.setAttribute('aria-label', 'Ver foto en grande: ' + img.getAttribute('alt'));
    function move(e) {
      var r = cell.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var nw = img.naturalWidth || 1200, nh = img.naturalHeight || 900;
      var s = Math.max(r.width / nw, r.height / nh), dw = nw * s, dh = nh * s;
      var ox = (r.width - dw) * pos[0], oy = (r.height - dh) * pos[1], z = 2.5;
      lens.style.left = x + 'px'; lens.style.top = y + 'px';
      lens.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")';
      lens.style.backgroundSize = (dw * z) + 'px ' + (dh * z) + 'px';
      lens.style.backgroundPosition = (73 - (x - ox) * z) + 'px ' + (73 - (y - oy) * z) + 'px';
      lens.classList.add('on');
    }
    cell.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') move(e); });
    cell.addEventListener('pointerleave', function () { lens.classList.remove('on'); });
    cell.addEventListener('click', function () { lens.classList.remove('on'); openViewer(bentoItems, i, cell); });
    cell.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openViewer(bentoItems, i, cell); } });
  });

  /* ------------------------------------------------------------------
     Materiales: fichas
     ------------------------------------------------------------------ */
  $$('button.flip').forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect(), f = $('.front', b);
      f.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      f.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });

  /* ------------------------------------------------------------------
     FAQ
     ------------------------------------------------------------------ */
  var faqs = $$('details');
  faqs.forEach(function (d) {
    var s = $('summary', d);
    s.addEventListener('click', function (e) {
      e.preventDefault();
      if (d.open && d.classList.contains('is-open')) {
        d.classList.remove('is-open');
        setTimeout(function () { if (!d.classList.contains('is-open')) d.open = false; }, reduce ? 10 : 470);
      } else {
        faqs.forEach(function (o) {
          if (o !== d && o.open) { o.classList.remove('is-open'); (function (x) { setTimeout(function () { if (!x.classList.contains('is-open')) x.open = false; }, reduce ? 10 : 470); })(o); }
        });
        d.open = true;
        requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add('is-open'); }); });
      }
    });
  });

  /* ------------------------------------------------------------------
     Horario en vivo (Mérida)
     ------------------------------------------------------------------ */
  function meridaNow() {
    var dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var wd = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Merida', weekday: 'short' }).format(new Date());
    var parts = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Merida', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    var h = 0, m = 0;
    parts.forEach(function (p) { if (p.type === 'hour') h = parseInt(p.value, 10) % 24; if (p.type === 'minute') m = parseInt(p.value, 10); });
    return { day: dayMap[wd], mins: h * 60 + m };
  }
  function updateHours() {
    var open = false, day = new Date().getDay();
    try {
      var n = meridaNow(); day = n.day;
      if (day >= 1 && day <= 5) open = n.mins >= 540 && n.mins < 1020;
      else if (day === 6) open = n.mins >= 540 && n.mins < 840;
    } catch (e) { return; }
    $$('[data-open-badge]').forEach(function (el) {
      el.classList.toggle('off', !open);
      $('span', el).textContent = open ? 'Abierto ahora' : 'Fuera de horario';
    });
    var b = $('#openBadge');
    if (b) {
      b.classList.toggle('off', !open);
      $('span', b).textContent = open ? 'Abierto ahora · atendemos por cita' : 'Fuera de horario · escríbenos y te respondemos al abrir';
    }
    $$('.hours tr').forEach(function (tr) {
      var days = tr.getAttribute('data-days').split(',').map(Number);
      tr.classList.toggle('today', days.indexOf(day) > -1);
    });
  }
  updateHours();
  setInterval(updateHours, 60000);

  /* ------------------------------------------------------------------
     Formulario → WhatsApp
     ------------------------------------------------------------------ */
  var form = $('#contactForm');
  if (form) {
    var live = $('#formLive');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!HAS_WA) return;
      var nombre = form.nombre.value.trim(), serv = form.servicio.value, mat = form.material.value, msg = form.mensaje.value.trim();
      var bad = null;
      [['nombre', nombre, 'Dinos tu nombre para saludarte.'], ['serv', serv, 'Elige qué necesitas para armar tu mensaje.']].forEach(function (c) {
        var inp = c[0] === 'nombre' ? form.nombre : form.servicio, err = $('#e-' + c[0]);
        if (!c[1]) {
          err.textContent = c[2]; inp.classList.add('invalid'); inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', 'e-' + c[0]);
          if (!bad) bad = inp;
        } else { err.textContent = ''; inp.classList.remove('invalid'); inp.removeAttribute('aria-invalid'); }
      });
      if (bad) { live.textContent = 'Revisa los campos marcados.'; bad.focus(); return; }
      var text = 'Hola MIGNOX, soy ' + nombre + '. Necesito: ' + serv + '. Material: ' + mat + '. ' +
        (msg ? msg.replace(/[.\s]+$/, '') + '. ' : '') + '¿Cuándo puedo agendar mi cita?';
      live.textContent = 'Abriendo WhatsApp con tu mensaje…';
      var w = window.open(waUrl(text), '_blank', 'noopener');
      if (!w) window.location.href = waUrl(text);
    });
    ['nombre', 'servicio'].forEach(function (n) {
      form[n].addEventListener('input', function () { this.classList.remove('invalid'); });
    });
  }

  /* ------------------------------------------------------------------
     WhatsApp flotante: etiqueta única a los 6 s
     ------------------------------------------------------------------ */
  var tip = $('#waTip');
  if (tip && HAS_WA) {
    setTimeout(function () { tip.classList.add('show'); setTimeout(function () { tip.classList.remove('show'); }, 5000); }, 6000);
  }

  /* ------------------------------------------------------------------
     Antorcha del cursor + botones magnéticos
     ------------------------------------------------------------------ */
  var torch = $('#torch'), tX = -999, tY = -999, cX = -999, cY = -999;
  if (finePointer && torch && !reduce) {
    window.addEventListener('pointermove', function (e) {
      tX = e.clientX; tY = e.clientY;
      if (cX === -999) { cX = tX; cY = tY; }
      if (lightSec) {
        var r = lightSec.getBoundingClientRect();
        torch.classList.toggle('off', tY > r.top && tY < r.bottom);
      }
    }, { passive: true });
    $$('.magnetic').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = clamp((e.clientX - (r.left + r.width / 2)) * 0.2, -8, 8);
        var dy = clamp((e.clientY - (r.top + r.height / 2)) * 0.2, -8, 8);
        b.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }
  function torchFrame() {
    if (!torch || tX === -999) return;
    cX = lerp(cX, tX, 0.12); cY = lerp(cY, tY, 0.12);
    torch.style.transform = 'translate3d(' + cX.toFixed(1) + 'px,' + cY.toFixed(1) + 'px,0)';
  }

  /* ------------------------------------------------------------------
     Bucle maestro (solo trabaja lo que está en pantalla)
     ------------------------------------------------------------------ */
  var vis = { hero: true, mq: false, g: false, wheel: false };
  function watch(el, key) {
    if (!el || !('IntersectionObserver' in window)) { vis[key] = true; return; }
    new IntersectionObserver(function (en) { vis[key] = en[0].isIntersecting; }, { rootMargin: '100px 0px' }).observe(el);
  }
  watch(hero, 'hero'); watch($('.marquee'), 'mq'); watch($('#gRows'), 'g'); watch($('#rines'), 'wheel');

  if (reduce) {
    if (hero && cv && plaque) staticHero();
  } else {
    var last = performance.now(), time = 0;
    (function frame(now) {
      var dt = Math.min((now - last) / 1000, 0.05); last = now; time += dt;
      if (vis.hero && hero && cv && plaque) heroFrame(dt, time);
      if (vis.mq && mqTrack) mqFrame(dt);
      if (vis.g) gFrame(dt);
      if (vis.wheel) wheelFrame(dt);
      torchFrame();
      requestAnimationFrame(frame);
    })(last);
  }

  /* arranque */
  updateHeroScroll(); updateOpen(); updateRail(); updateDots(); updateParallax();
  updatePlan(); updateTimeline(); updateNav();
  geometryPass();
})();
