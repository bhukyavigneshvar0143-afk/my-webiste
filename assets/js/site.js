/* United Digital Agency — shared interactions for every page */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  // Run a scroll handler at most once per frame (phones fire scroll far more often than they paint)
  var rafThrottle = function (fn) {
    var queued = false;
    return function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(); });
    };
  };
  window.UDA = window.UDA || {};
  window.UDA.rafThrottle = rafThrottle;

  root.classList.add('js');
  if (!hasGsap) root.classList.add('no-gsap');
  if (reduced) root.classList.add('reduced');

  // How long the intro overlay holds the page (home.js and headline reveals wait on it)
  window.UDA = window.UDA || {};
  window.UDA.introDelay = root.classList.contains('intro') ? 1.7 : 0.15;
  setTimeout(function () { root.classList.remove('intro'); }, 2600);

  /* ---------- Smooth scroll (Lenis) synced with ScrollTrigger ---------- */
  var lenis = null;
  // Touch screens keep their native momentum scroll: smoothing it fights the finger and stutters on phones
  var touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (touch) root.classList.add('touch');
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    // The mobile address bar resizes the viewport while scrolling; don't re-measure every trigger (that causes jumps)
    ScrollTrigger.config({ ignoreMobileResize: true });
  }
  if (window.Lenis && !reduced && !touch) {
    lenis = new Lenis({ lerp: 0.1 });
    window.UDA.lenis = lenis;
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    }
  }
  var scrollToTarget = function (target) {
    if (lenis) lenis.scrollTo(target, { offset: -80 });
    else if (typeof target === 'number') window.scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  };
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      scrollToTarget(el);
    });
  });

  /* ---------- Header: solid after scroll, hides on scroll down ---------- */
  var header = $('.site-header');
  var toTop = $('.to-top');
  var lastY = 0;
  var onScroll = function () {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle('scrolled', y > 40);
      header.classList.toggle('hide', y > 500 && y > lastY && !document.body.classList.contains('menu-open'));
    }
    if (toTop) {
      toTop.classList.toggle('show', y > 700);
      var max = document.documentElement.scrollHeight - window.innerHeight;
      toTop.style.setProperty('--p', max > 0 ? (y / max).toFixed(3) : 0);
    }
    lastY = y;
  };
  window.addEventListener('scroll', rafThrottle(onScroll), { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function () { scrollToTarget(0); });

  /* ---------- Mobile drawer ---------- */
  var navToggle = $('.nav-toggle');
  var setMenu = function (open) {
    document.body.classList.toggle('menu-open', open);
    if (navToggle) navToggle.setAttribute('aria-expanded', String(open));
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  if (navToggle) {
    navToggle.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
    $$('.drawer a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- Theme (dark default, light optional) ---------- */
  var setTheme = function (light) {
    root.classList.add('theme-anim');
    if (light) root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
    $$('.theme-toggle, .theme-switch').forEach(function (b) { b.setAttribute('aria-pressed', String(light)); });
    try { sessionStorage.setItem('udaTheme', light ? 'light' : 'dark'); } catch (e) {}
    setTimeout(function () { root.classList.remove('theme-anim'); }, 500);
  };
  $$('.theme-toggle, .theme-switch').forEach(function (b) {
    b.setAttribute('aria-pressed', String(root.getAttribute('data-theme') === 'light'));
    b.addEventListener('click', function () { setTheme(root.getAttribute('data-theme') !== 'light'); });
  });

  /* ---------- Split headlines into rising words ---------- */
  var splitWords = function (el) {
    var i = 0;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var line = document.createElement('span');
            line.className = 'split-line';
            var w = document.createElement('span');
            w.className = 'split-word';
            w.style.setProperty('--i', i++);
            w.textContent = p;
            line.appendChild(w);
            frag.appendChild(line);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(el);
  };
  $$('[data-split]').forEach(function (el) {
    if (reduced) return;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    splitWords(el);
    $$('.split-line', el).forEach(function (s) { s.setAttribute('aria-hidden', 'true'); });
    if (el.hasAttribute('data-split-now')) {
      el.style.setProperty('--d', window.UDA.introDelay + 's');
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); });
    } else {
      el.classList.add('reveal-split');
    }
  });

  /* ---------- Reveal on scroll ---------- */
  // One continuous gradient across each accent phrase, even after it is split into words
  var alignAccent = function () {
    $$('.script').forEach(function (s) {
      var words = s.querySelectorAll('.split-word');
      if (!words.length) return;
      var r = s.getBoundingClientRect();
      Array.prototype.forEach.call(words, function (w) {
        var wr = w.getBoundingClientRect();
        w.style.backgroundSize = Math.max(r.width, 1) + 'px 100%';
        w.style.backgroundPosition = (r.left - wr.left) + 'px 0';
      });
    });
  };
  alignAccent();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignAccent);
  window.addEventListener('load', alignAccent);
  var accentT; window.addEventListener('resize', function () { clearTimeout(accentT); accentT = setTimeout(alignAccent, 150); });

  var revealEls = $$('.reveal, .reveal-scale, .reveal-split, .reveal-clip, .journey li');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Counters ---------- */
  $$('[data-count]').forEach(function (el) {
    var target = +el.dataset.count, suffix = el.dataset.suffix || '';
    if (reduced || !('IntersectionObserver' in window)) { el.textContent = target + suffix; return; }
    el.textContent = '0' + suffix;
    var o = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      o.disconnect();
      var start = performance.now();
      (function tick(now) {
        var p = clamp((now - start) / 1600, 0, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      })(start);
    }, { threshold: 0.5 });
    o.observe(el);
  });

  /* ---------- Glowing-edge cards: pointer glow, tilt, intro sweep ---------- */
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var r3 = function (v) { return parseFloat(v.toFixed(3)); };
  $$('[data-gec]').forEach(function (card) {
    var tween = function (o) {
      var t0 = performance.now() + (o.delay || 0);
      setTimeout(function () {
        (function step() {
          var p = Math.min((performance.now() - t0) / o.duration, 1);
          var from = o.from || 0, to = o.to === undefined ? 100 : o.to;
          o.update(from + (to - from) * o.ease(p));
          if (p < 1) requestAnimationFrame(step); else if (o.done) o.done();
        })();
      }, o.delay || 0);
    };
    var out = function (p) { return 1 - Math.pow(1 - p, 3); };
    var inn = function (p) { return p * p * p; };
    var sweep = function () {
      var a = 110, b = 465;
      card.style.setProperty('--pointer-angle', a + 'deg');
      tween({ ease: out, duration: 500, update: function (v) { card.style.setProperty('--pointer-d', v); } });
      tween({ ease: inn, duration: 1500, to: 50, update: function (v) { card.style.setProperty('--pointer-angle', (b - a) * (v / 100) + a + 'deg'); } });
      tween({ ease: out, delay: 1500, duration: 2250, from: 50, to: 100, update: function (v) { card.style.setProperty('--pointer-angle', (b - a) * (v / 100) + a + 'deg'); } });
      tween({ ease: inn, delay: 2500, duration: 1500, from: 100, to: 0, update: function (v) { card.style.setProperty('--pointer-d', v); } });
    };
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var px = clamp(100 * x / r.width, 0, 100), py = clamp(100 * y / r.height, 0, 100);
      var dx = x - r.width / 2, dy = y - r.height / 2;
      var kx = dx ? r.width / 2 / Math.abs(dx) : Infinity, ky = dy ? r.height / 2 / Math.abs(dy) : Infinity;
      var edge = clamp(1 / Math.min(kx, ky), 0, 1);
      var ang = dx || dy ? Math.atan2(dy, dx) * 180 / Math.PI + 90 : 0;
      if (ang < 0) ang += 360;
      card.style.setProperty('--pointer-x', r3(px) + '%');
      card.style.setProperty('--pointer-y', r3(py) + '%');
      card.style.setProperty('--pointer-angle', r3(ang) + 'deg');
      card.style.setProperty('--pointer-d', r3(edge * 100));
      if (fine && !reduced) {
        card.style.transform = 'perspective(900px) rotateX(' + r3((50 - py) / 50 * 7) + 'deg) rotateY(' + r3((px - 50) / 50 * 7) + 'deg) scale(1.02)';
      }
    });
    card.addEventListener('pointerleave', function () {
      card.style.transform = '';
      card.style.setProperty('--pointer-d', 0);
    });
    if (!reduced && 'IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { o.disconnect(); setTimeout(sweep, 300 + (+card.dataset.gec || 0) * 250); }
      }, { threshold: 0.4 });
      o.observe(card);
    }
  });

  /* ---------- Sticky stacked service cards tilt as the next one covers them ---------- */
  var scards = $$('.scard');
  var wide = window.matchMedia('(min-width: 1025px)');
  var stackVisible = false;
  var tiltCards = function () {
    if (!scards.length || reduced) return;
    if (!wide.matches || !stackVisible) return;
    var tops = scards.map(function (c) { return c.getBoundingClientRect().top; });
    scards.forEach(function (c, i) {
      var o = 0;
      for (var j = i + 1; j < scards.length; j++) o += clamp(1 - (tops[j] - tops[i]) / 420, 0, 1);
      o = Math.min(o, 3);
      c.style.transform = o ? 'translate(' + o * 8 + 'px,' + o * -18 + 'px) rotate(' + o * 1.6 + 'deg) scale(' + (1 - o * 0.03) + ')' : '';
      c.style.filter = o ? 'brightness(' + (1 - o * 0.12) + ')' : '';
    });
  };
  if (scards.length) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { stackVisible = en.some(function (x) { return x.isIntersecting; }); }, { rootMargin: '200px 0px' }).observe(scards[0].parentNode);
    } else stackVisible = true;
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { tiltCards(); ticking = false; });
    }, { passive: true });
    window.addEventListener('resize', tiltCards);
  }

  /* ---------- Process line draws with scroll ---------- */
  $$('.process').forEach(function (p) {
    var update = function () {
      var r = p.getBoundingClientRect();
      var prog = clamp((window.innerHeight * 0.8 - r.top) / (r.height + window.innerHeight * 0.3), 0, 1);
      p.style.setProperty('--p', reduced ? 1 : prog.toFixed(3));
    };
    window.addEventListener('scroll', rafThrottle(update), { passive: true });
    update();
  });

  /* ---------- Testimonial slider ---------- */
  var slider = $('.t-slider');
  if (slider) {
    var track = $('.t-track', slider);
    var slides = $$('.t-slide', track);
    var clone = slides[0].cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
    var idx = 0, timer = null, gap = 22, step = 0;
    var countEl = $('.t-count b', slider), bar = $('.t-bar i', slider);
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var paint = function () { track.style.transform = 'translateX(' + (-idx * step) + 'px)'; };
    var measure = function () { step = track.parentNode.clientWidth + gap; track.style.transition = 'none'; paint(); track.offsetWidth; track.style.transition = ''; };
    var go = function (n, instant, keepBar) {
      idx = n;
      if (instant) track.style.transition = 'none';
      paint();
      if (instant) { track.offsetWidth; track.style.transition = ''; }
      countEl.textContent = pad(idx % slides.length + 1);
      if (!keepBar) {
        bar.classList.remove('run');
        requestAnimationFrame(function () { requestAnimationFrame(function () { bar.classList.add('run'); }); });
      }
    };
    track.addEventListener('transitionend', function () { if (idx >= slides.length) go(0, true, true); });
    var next = function () { if (idx >= slides.length) go(0, true, true); go(idx + 1); };
    var prev = function () { go(idx === 0 ? slides.length - 1 : idx - 1); };
    var play = function () { clearInterval(timer); if (!reduced) timer = setInterval(next, 4500); };
    $('.t-next', slider).addEventListener('click', function () { next(); play(); });
    $('.t-prev', slider).addEventListener('click', function () { prev(); play(); });
    var downX = null;
    track.addEventListener('pointerdown', function (e) { downX = e.clientX; clearInterval(timer); });
    window.addEventListener('pointerup', function (e) {
      if (downX === null) return;
      var dx = e.clientX - downX; downX = null;
      if (dx < -40) next(); else if (dx > 40) prev();
      play();
    });
    slider.addEventListener('mouseenter', function () { clearInterval(timer); slider.classList.add('paused'); });
    slider.addEventListener('mouseleave', function () { slider.classList.remove('paused'); go(idx % slides.length, idx === slides.length); play(); });
    if (window.ResizeObserver) new ResizeObserver(measure).observe(track.parentNode);
    window.addEventListener('resize', measure);
    measure();
    go(0, true);
    play();
  }

  /* ---------- Filter tabs (team grid) ---------- */
  $$('[data-tabs]').forEach(function (bar) {
    var grid = document.getElementById(bar.dataset.tabs);
    $$('.tab', bar).forEach(function (tab) {
      tab.addEventListener('click', function () {
        $$('.tab', bar).forEach(function (t) { t.classList.toggle('active', t === tab); t.setAttribute('aria-selected', String(t === tab)); });
        var f = tab.dataset.filter;
        $$('[data-category]', grid).forEach(function (card) {
          card.classList.toggle('hide', f !== 'all' && card.dataset.category !== f);
        });
        if (hasGsap) ScrollTrigger.refresh();
      });
    });
  });

  /* ---------- Photo tilt ---------- */
  if (fine && !reduced) {
    $$('[data-tilt]').forEach(function (wrap) {
      var img = $('img', wrap);
      wrap.addEventListener('pointermove', function (e) {
        var r = wrap.getBoundingClientRect();
        img.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(2) + 'deg');
        img.style.setProperty('--rx', (-((e.clientY - r.top) / r.height - 0.5) * 10).toFixed(2) + 'deg');
      });
      wrap.addEventListener('pointerleave', function () { img.style.removeProperty('--ry'); img.style.removeProperty('--rx'); });
    });
  }

  /* ---------- FAQ: one open at a time ---------- */
  $$('.faq-list').forEach(function (list) {
    $$('details', list).forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) $$('details', list).forEach(function (o) { if (o !== d) o.open = false; });
        if (hasGsap) ScrollTrigger.refresh();
      });
    });
  });

  /* ---------- Contact form → Netlify Forms ---------- */
  var contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = document.getElementById('formMessage');
      var show = function (text, kind) { if (msg) { msg.textContent = text; msg.className = 'form-message ' + kind; } };
      var val = function (id) { var f = document.getElementById(id); return f ? f.value.trim() : ''; };
      if (!val('firstName') || !val('lastName') || !val('email') || !val('company') || !val('service') || !val('message')) {
        show('Please complete all required fields.', 'error');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) {
        show('Please enter a valid email address.', 'error');
        return;
      }
      var btn = contactForm.querySelector('.form-submit');
      var fd = new FormData(contactForm);
      if (fd.get('bot-field')) return;
      var payload = {
        _subject: 'New website enquiry: ' + val('firstName') + ' ' + val('lastName') + ' (' + val('company') + ')',
        _template: 'table',
        _captcha: 'false',
        Name: val('firstName') + ' ' + val('lastName'),
        Email: val('email'),
        Phone: val('phone'),
        Company: val('company'),
        Service: (contactForm.service && contactForm.service.selectedIndex > 0) ? contactForm.service.options[contactForm.service.selectedIndex].text : val('service'),
        Budget: val('budget'),
        Message: val('message'),
        Page: location.href
      };
      if (btn) btn.disabled = true;
      fetch('https://formsubmit.co/ajax/hello@uniteddigitalagency.in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          if (!res.ok) throw new Error('Submission failed: ' + res.status);
          return res.json();
        })
        .then(function (data) {
          if (data && String(data.success) === 'false') throw new Error(data.message || 'Not sent');
          if (window.gtag) gtag('event', 'generate_lead', { method: 'contact_form' });
          show('Thank you! Your message has been received. Our leadership team will connect within 24 hours.', 'success');
          contactForm.reset();
          setTimeout(function () { if (msg) msg.className = 'form-message'; }, 6000);
        })
        .catch(function () {
          show('Sorry, something went wrong. Please WhatsApp us on +91 77318 84456 or email hello@uniteddigitalagency.in.', 'error');
        })
        .then(function () { if (btn) btn.disabled = false; });
    });
  }


  /* ---------- Lead click tracking (WhatsApp, call, contact buttons) ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-lead], a[href^="tel:"], a[href*="wa.me/"]');
    if (!a || !window.gtag) return;
    gtag('event', 'generate_lead', { method: a.getAttribute('data-lead') || (a.href.indexOf('tel:') === 0 ? 'phone' : 'whatsapp'), page_path: location.pathname });
  });

  /* ---------- Parallax ([data-parallax="0.15"]) and reading progress ---------- */
  var parallaxEls = $$('[data-parallax]');
  var readBar = $('.read-progress');
  var article = $('.prose');
  var onParallax = function () {
    var vh = window.innerHeight;
    parallaxEls.forEach(function (el) {
      var r = el.parentNode.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var f = parseFloat(el.dataset.parallax) || 0.15;
      el.style.transform = 'translate3d(0,' + ((r.top + r.height / 2 - vh / 2) * -f).toFixed(1) + 'px,0)';
    });
    if (readBar && article) {
      var a = article.getBoundingClientRect();
      readBar.style.setProperty('--p', clamp((vh * 0.3 - a.top) / (a.height - vh * 0.5), 0, 1).toFixed(3));
    }
  };
  if (!reduced && (parallaxEls.length || readBar)) {
    window.addEventListener('scroll', rafThrottle(onParallax), { passive: true });
    onParallax();
  }

  /* ---------- 90-day timeline: line fills, milestones light up ---------- */
  $$('.tl').forEach(function (tl) {
    var items = $$('.tl-item', tl);
    var update = function () {
      var r = tl.getBoundingClientRect(), mark = window.innerHeight * 0.6;
      tl.style.setProperty('--p', reduced ? 1 : clamp((mark - r.top) / r.height, 0, 1).toFixed(3));
      items.forEach(function (it) { it.classList.toggle('on', reduced || it.getBoundingClientRect().top < mark); });
    };
    window.addEventListener('scroll', rafThrottle(update), { passive: true });
    update();
  });

  /* ---------- AI answer demo: type the question, stream the answer ---------- */
  $$('[data-ai-demo]').forEach(function (box) {
    var q = $('.ai-q', box), a = $('.ai-a', box), msg = $('.ai-msg', box), srcs = $$('.ai-src', box);
    var qText = q.textContent.trim();
    var answerHTML = msg.innerHTML;
    var play = function () {
      q.textContent = ''; q.classList.add('caret');
      msg.innerHTML = '<span class="ai-typing"><i></i><i></i><i></i></span>';
      a.classList.remove('show'); srcs.forEach(function (s) { s.classList.remove('show'); });
      var chars = Array.from(qText), i = 0;
      var typeQ = setInterval(function () {
        q.textContent += chars[i++] || '';
        if (i >= chars.length) {
          clearInterval(typeQ); q.classList.remove('caret');
          setTimeout(function () { a.classList.add('show'); }, 300);
          setTimeout(streamAnswer, 1500);
        }
      }, 32);
    };
    var streamAnswer = function () {
      msg.innerHTML = answerHTML;
      var words = [];
      (function wrap(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach(function (p) {
              if (!p) return;
              if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
              var s = document.createElement('span'); s.textContent = p; s.style.opacity = 0; s.style.transition = 'opacity .3s';
              words.push(s); frag.appendChild(s);
            });
            node.replaceChild(frag, c);
          } else if (c.nodeType === 1) wrap(c);
        });
      })(msg);
      var k = 0;
      var t = setInterval(function () {
        if (words[k]) words[k].style.opacity = 1;
        k++;
        if (k >= words.length) {
          clearInterval(t);
          srcs.forEach(function (s, j) { setTimeout(function () { s.classList.add('show'); }, j * 220); });
        }
      }, 55);
    };
    if (reduced || !('IntersectionObserver' in window)) { a.classList.add('show'); srcs.forEach(function (s) { s.classList.add('show'); }); return; }
    var o = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { o.disconnect(); play(); } }, { threshold: 0.45 });
    o.observe(box);
  });

  /* ---------- Marquee rows that speed up and flip with scroll direction ---------- */
  var rows = $$('[data-marquee]');
  if (rows.length && !reduced) {
    var dir = 1, boost = 0, lastSY = window.scrollY;
    var rowState = rows.map(function (row) {
      row.innerHTML += row.innerHTML;
      $$(':scope > *', row).slice(row.children.length / 2).forEach(function (c) { c.setAttribute('aria-hidden', 'true'); });
      return { el: row, x: 0, sign: row.dataset.marquee === 'right' ? 1 : -1, half: row.scrollWidth / 2, on: true };
    });
    // Measure widths only on resize/load (reading scrollWidth every frame forced a layout and stuttered on phones)
    var measure = function () { rowState.forEach(function (s) { s.half = s.el.scrollWidth / 2; }); };
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    // Only animate rows that are on screen
    if ('IntersectionObserver' in window) {
      var mo = new IntersectionObserver(function (en) {
        en.forEach(function (e) { rowState.forEach(function (s) { if (s.el === e.target) s.on = e.isIntersecting; }); });
      }, { rootMargin: '100px 0px' });
      rowState.forEach(function (s) { mo.observe(s.el); });
    }
    window.addEventListener('scroll', function () {
      var dy = window.scrollY - lastSY; lastSY = window.scrollY;
      if (dy) dir = dy > 0 ? 1 : -1;
      boost = Math.min(boost + Math.abs(dy) * 0.08, 14);
    }, { passive: true });
    (function tick() {
      boost *= 0.92;
      rowState.forEach(function (s) {
        if (!s.on) return;
        var half = s.half || (s.half = s.el.scrollWidth / 2);
        s.x += (0.6 + boost) * s.sign * dir;
        if (s.x <= -half) s.x += half;
        if (s.x > 0) s.x -= half;
        s.el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,0,0) skewX(' + (-boost * dir * s.sign * 0.4).toFixed(2) + 'deg)';
      });
      requestAnimationFrame(tick);
    })();
  }

  /* ---------- Email links: on computers without a mail app, offer Gmail / Outlook / copy ---------- */
  (function () {
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (coarse) return; // phones and tablets open their mail app reliably
    var menu = null, lastLink = null;
    var close = function () { if (menu) { menu.remove(); menu = null; if (lastLink) lastLink.setAttribute('aria-expanded', 'false'); } };
    var parse = function (href) {
      var raw = href.replace(/^mailto:/i, ''), q = raw.indexOf('?');
      var to = decodeURIComponent(q < 0 ? raw : raw.slice(0, q)), params = {};
      if (q >= 0) raw.slice(q + 1).split('&').forEach(function (p) { var kv = p.split('='); if (kv[0]) params[kv[0].toLowerCase()] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); });
      var su = params.subject || '', body = params.body || '';
      if (!body && /^(application|careers)/i.test(su)) {
        var team = /^application\s*-\s*/i.test(su) ? su.replace(/^application\s*-\s*/i, '') : '';
        body = 'Hi United Digital Agency team,\n\nI would like to apply ' + (team ? 'for the ' + team + ' team.' : 'for a role at United Digital Agency.') +
          '\n\nName:\nPhone:\nPortfolio / LinkedIn link:\n\nA little about me:\n\n(Please attach your CV.)\n';
      }
      return { to: to, su: su, body: body };
    };
    var open = function (a) {
      close();
      var m = parse(a.getAttribute('href')), enc = encodeURIComponent;
      var gmail = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + enc(m.to) + (m.su ? '&su=' + enc(m.su) : '') + (m.body ? '&body=' + enc(m.body) : '');
      var outlook = 'https://outlook.live.com/mail/0/deeplink/compose?to=' + enc(m.to) + (m.su ? '&subject=' + enc(m.su) : '') + (m.body ? '&body=' + enc(m.body) : '');
      var native = 'mailto:' + m.to + '?' + [m.su ? 'subject=' + enc(m.su) : '', m.body ? 'body=' + enc(m.body) : ''].filter(Boolean).join('&');
      menu = document.createElement('div');
      menu.className = 'mail-pick'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Send an email');
      menu.innerHTML =
        '<span class="mp-to">' + m.to + '</span>' +
        '<a role="menuitem" href="' + gmail + '" target="_blank" rel="noopener"><i class="fas fa-envelope-open-text"></i>Open in Gmail</a>' +
        '<a role="menuitem" href="' + outlook + '" target="_blank" rel="noopener"><i class="fas fa-inbox"></i>Open in Outlook</a>' +
        '<a role="menuitem" href="' + native.replace(/"/g, '&quot;') + '" data-native><i class="fas fa-laptop"></i>Use my email app</a>' +
        '<button type="button" role="menuitem" data-copy><i class="fas fa-copy"></i><span>Copy email address</span></button>';
      document.body.appendChild(menu);
      lastLink = a; a.setAttribute('aria-expanded', 'true');
      var r = a.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
      var x = Math.min(Math.max(12, r.left), window.innerWidth - w - 12);
      var y = r.bottom + 8; if (y + h > window.innerHeight - 12) y = Math.max(12, r.top - h - 8);
      menu.style.left = x + 'px'; menu.style.top = y + 'px'; menu._y = window.scrollY;
      menu.querySelector('a').focus({ preventScroll: true });
      menu.addEventListener('click', function (e) {
        var c = e.target.closest('[data-copy]');
        if (c) {
          e.preventDefault();
          var done = function () { c.querySelector('span').textContent = 'Copied!'; setTimeout(close, 900); };
          if (navigator.clipboard) navigator.clipboard.writeText(m.to).then(done, done); else done();
          return;
        }
        if (e.target.closest('a')) setTimeout(close, 50);
      });
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
      if (a && !a.hasAttribute('data-native')) { e.preventDefault(); if (menu && lastLink === a) close(); else open(a); return; }
      if (menu && !menu.contains(e.target)) close();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu) { var l = lastLink; close(); if (l) l.focus(); } });
    window.addEventListener('resize', close);
    window.addEventListener('scroll', function () {
      if (menu && Math.abs(window.scrollY - (menu._y || 0)) > 60) close();
    }, { passive: true });
  })();

  /* ---------- Footer year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  if (hasGsap) window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
