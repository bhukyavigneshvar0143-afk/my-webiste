/* United Digital Agency — home page scroll choreography */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var introDelay = (window.UDA && window.UDA.introDelay) || 0;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  // Layout position ignoring transforms, so animated x/y never feed back into targets
  var pageTop = function (el) { var t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
  var pageLeft = function (el) { var l = 0; while (el) { l += el.offsetLeft; el = el.offsetParent; } return l; };

  /* ---------- 1. Hero service chips: pop out, then fly into the CTA on scroll ---------- */
  var chips = $$('.hchip');
  var morph = $('.morph-btn');
  if (hasGsap && chips.length && !reduced) {
    chips.forEach(function (chip) {
      gsap.set($('.hc-ic', chip), { scale: 0 });
      gsap.set($('.hc-bar', chip), { clipPath: 'inset(0 100% 0 0)', opacity: 0 });
    });
    var intro = gsap.timeline({ delay: introDelay + 0.6, onComplete: bindChipScroll });
    chips.forEach(function (chip, i) {
      intro.to($('.hc-ic', chip), { scale: 1, duration: 0.6, ease: 'back.out(1.8)' }, i * 0.08)
        .to($('.hc-bar', chip), { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 0.9, ease: 'power3.out' }, i * 0.08 + 0.35);
    });

    function bindChipScroll() {
      if (!morph) return;
      chips.forEach(function (chip, i) {
        // A scattered landing point around the button so they converge rather than stack
        var spread = [-90, -40, 20, 70, -60, 40][i % 6];
        gsap.timeline({
          scrollTrigger: {
            trigger: '.home-hero', start: 'top top',
            endTrigger: morph, end: 'top 80%',
            scrub: 0.6, invalidateOnRefresh: true
          }
        })
          .to($('.hc-bar', chip), { clipPath: 'inset(0 100% 0 0)', opacity: 0, duration: 0.25, ease: 'none' }, 0)
          .to(chip, {
            x: function () { return pageLeft(morph) + morph.offsetWidth / 2 - (pageLeft(chip) + 26) + spread * 0.4; },
            y: function () { return pageTop(morph) + morph.offsetHeight / 2 - (pageTop(chip) + 26) + spread; },
            rotate: i % 2 ? 200 : -200,
            ease: 'power1.in', duration: 1
          }, 0)
          .to(chip, { scale: 0.4, opacity: 0, duration: 0.18, ease: 'none' }, 0.82);
      });
    }
  }

  /* ---------- 2. Rocket drifts up and away as the hero scrolls out ---------- */
  if (hasGsap && !reduced && $('.home-hero')) {
    gsap.to('.hero-rocket', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.home-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-word', { yPercent: 30, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.home-hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------- 3. Morphing CTA: a dot that opens into the pill ---------- */
  if (hasGsap && morph && !reduced) {
    var w = function () { return morph.offsetWidth; };
    gsap.fromTo(morph,
      { clipPath: function () { return 'inset(0 0 0 ' + (w() - 60) + 'px round 999px)'; }, x: function () { return -(w() / 2 - 30); } },
      {
        clipPath: 'inset(0 0 0 0px round 999px)', x: 0, ease: 'power2.inOut',
        scrollTrigger: { trigger: morph, start: 'top 82%', end: 'top 55%', scrub: 0.6, invalidateOnRefresh: true }
      });
    gsap.from($('.morph-label', morph), { opacity: 0, x: 20, ease: 'none', scrollTrigger: { trigger: morph, start: 'top 70%', end: 'top 55%', scrub: true } });
  }

  /* ---------- 4. Phones gliding along an arc ---------- */
  function PhoneArc(container) {
    this.el = container;
    this.all = $$('.phone', container);
    this.glow = $('.phone-frame-glow', container);
    this.slot = 0;
    this.running = false;
    this.started = false;
    this.settings();
    this.observe();
    var self = this, lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      self.settings();
      if (self.started) self.place(0);
    });
  }
  PhoneArc.prototype = {
    settings: function () {
      var vw = window.innerWidth;
      this.W = this.el.clientWidth; this.H = this.el.clientHeight; // measured once, not every frame
      this.count = vw < 768 ? 5 : 7;
      this.amp = vw < 768 ? 60 : vw <= 1200 ? 120 : 150;
      this.phones = this.all.slice(0, this.count);
      this.all.forEach(function (p, i) { p.style.display = i < this.count ? '' : 'none'; }, this);
      var c = this.pos(0.5);
      if (this.glow) { this.glow.style.left = c.x + 'px'; this.glow.style.top = c.y + 'px'; }
    },
    // t: 0 = right edge, 1 = left edge, along an upward arc
    pos: function (t) {
      var W = this.W, H = this.H;
      var x = W + 120 - t * (W + 240);
      var a = Math.max(0, Math.min(1, t)) * Math.PI;
      var y = H / 2 - Math.sin(a) * this.amp + this.amp * 0.35;
      return { x: x, y: y };
    },
    // Position with transforms only (no left/top), so every frame stays on the compositor — smooth on phones
    depth: function (p, x, y) {
      var W = this.W || this.el.clientWidth;
      var d = Math.min(Math.abs(x - W / 2) / (W / 2), 1);
      p.style.setProperty('--d', d.toFixed(3));
      p.style.setProperty('--b', Math.min(1, Math.max(0, (d - 0.05) * 8)).toFixed(3));
      p.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%, -50%) scale(' + (1 - d * 0.24).toFixed(3) + ')';
      p.style.zIndex = String(100 - Math.round(d * 50));
    },
    tFor: function (i, offset) { var n = this.count; return ((i + offset) % n) / (n - 1); },
    set: function (p, c) { this.depth(p, c.x, c.y); },
    place: function (offset) {
      var self = this;
      this.phones.forEach(function (p, i) { p.style.opacity = 1; self.set(p, self.pos(self.tFor(i, offset))); });
    },
    animate: function (from, to, dur, done) {
      var self = this, t0 = performance.now();
      (function frame(now) {
        var k = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
        self.phones.forEach(function (p, i) {
          var f = from[i], g = to[i];
          self.set(p, self.pos(f + (g - f) * e));
        });
        if (k < 1) requestAnimationFrame(frame); else if (done) done();
      })(t0);
    },
    reveal: function () {
      var self = this;
      var to = this.phones.map(function (p, i) { return self.tFor(i, 0); });
      var from = to.map(function (t) { return t - 0.85; });
      this.phones.forEach(function (p) { p.style.opacity = 1; });
      this.animate(from, to, reduced ? 0 : 2200, function () { setTimeout(function () { self.loop(); }, 900); });
    },
    loop: function () {
      var self = this;
      if (!this.running || reduced) { this.waiting = true; return; }
      this.waiting = false;
      var n = this.count;
      var from = [], to = [];
      this.phones.forEach(function (p, i) {
        var cur = self.tFor(i, self.slot), nxt = self.tFor(i, self.slot + 1);
        // The phone leaving on the left re-enters from beyond the right edge
        if (nxt < cur) cur = -1 / (n - 1);
        from.push(cur); to.push(nxt);
      });
      this.animate(from, to, 900, function () {
        self.slot = (self.slot + 1) % n;
        setTimeout(function () { self.loop(); }, 1100);
      });
    },
    observe: function () {
      var self = this;
      if (!('IntersectionObserver' in window)) { this.running = true; this.started = true; this.reveal(); return; }
      new IntersectionObserver(function (en) {
        var e = en[0];
        self.running = e.isIntersecting;
        if (e.isIntersecting && e.intersectionRatio >= 0.35 && !self.started) { self.started = true; self.reveal(); }
        else if (e.isIntersecting && self.started && self.waiting) self.loop();
      }, { threshold: [0, 0.35] }).observe(this.el);
    }
  };
  var phonesEl = $('.phones');
  if (phonesEl) new PhoneArc(phonesEl);

  /* ---------- 5. Industries: pinned horizontal scroll with image parallax ---------- */
  var ind = $('.ind');
  var indST = null;
  // Pins must be measured top-to-bottom: refresh before the pillars pin when industries sits above it, after it otherwise
  var pillarsEl = $('.pillars');
  var indPriority = (ind && pillarsEl && (ind.compareDocumentPosition(pillarsEl) & Node.DOCUMENT_POSITION_FOLLOWING)) ? 1 : -1;
  if (hasGsap && ind && !reduced) {
    gsap.matchMedia().add('(min-width: 901px)', function () {
      var track = $('.ind-track', ind);
      var bar = $('.ind-progress', ind);
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      var move = gsap.to(track, {
        x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: {
          trigger: $('.ind-pin', ind), start: 'top top', end: function () { return '+=' + dist(); },
          pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: indPriority,
          onUpdate: function (st) { if (bar) bar.style.setProperty('--p', st.progress.toFixed(3)); }
        }
      });
      $$('.ind-card', ind).forEach(function (card) {
        gsap.fromTo($('img', card), { xPercent: -6 }, {
          xPercent: 6, ease: 'none',
          scrollTrigger: { trigger: card, containerAnimation: move, start: 'left right', end: 'right left', scrub: true }
        });
      });
      indST = move.scrollTrigger;
      return function () { indST = null; gsap.set(track, { clearProps: 'transform' }); };
    });
  }

  /* Industries arrows: page-scroll one card while pinned, otherwise slide the swipe strip */

  if (ind) {
    var iTrack = $('.ind-track', ind), iPrev = $('.ind-prev', ind), iNext = $('.ind-next', ind);
    var cardStep = function () {
      var cards = $$('.ind-card', iTrack);
      return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 300;
    };
    var setDisabled = function (atStart, atEnd) {
      if (iPrev) iPrev.setAttribute('aria-disabled', String(atStart));
      if (iNext) iNext.setAttribute('aria-disabled', String(atEnd));
    };
    var syncArrows = function () {
      if (indST) setDisabled(window.scrollY <= indST.start + 4, window.scrollY >= indST.end - 4);
      else setDisabled(iTrack.scrollLeft <= 4, iTrack.scrollLeft + iTrack.clientWidth >= iTrack.scrollWidth - 4);
    };
    var go = function (dir) {
      var step = cardStep();
      if (indST) {
        var idx = Math.round((window.scrollY - indST.start) / step) + dir;
        var target = Math.min(indST.end, Math.max(indST.start, indST.start + idx * step));
        if (window.UDA && window.UDA.lenis) window.UDA.lenis.scrollTo(target, { duration: 0.9 });
        else window.scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' });
      } else {
        iTrack.scrollBy({ left: dir * step, behavior: reduced ? 'auto' : 'smooth' });
      }
    };
    if (iPrev) iPrev.addEventListener('click', function () { go(-1); });
    if (iNext) iNext.addEventListener('click', function () { go(1); });
    var syncLater = (window.UDA && window.UDA.rafThrottle) ? window.UDA.rafThrottle(syncArrows) : syncArrows;
    window.addEventListener('scroll', syncLater, { passive: true });
    iTrack.addEventListener('scroll', syncLater, { passive: true });
    window.addEventListener('resize', syncArrows);
    syncArrows();
  }

  /* ---------- 6. Bento tiles drift at different speeds ---------- */
  if (hasGsap && !reduced) {
    gsap.matchMedia().add('(min-width: 1025px)', function () {
      $$('.bento > *').forEach(function (tile, i) {
        gsap.fromTo(tile, { y: [40, 90, 20, 70][i % 4] }, {
          y: 0, ease: 'none',
          scrollTrigger: { trigger: '.bento', start: 'top bottom', end: 'center center', scrub: 0.8 }
        });
      });
    });
  }

  /* ---------- 7. Pillars: pinned fan of cards that peel away with scroll ---------- */
  var pillars = $('.pillars');
  if (hasGsap && pillars && !reduced) {
    var mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', function () {
      var cards = $$('.fan-card', pillars);
      var dots = $$('.fan-dots i', pillars);
      var n = cards.length, ANG = 7;
      cards.forEach(function (c, i) {
        gsap.set(c, { rotate: -i * ANG, x: i * 18, y: i * 10, zIndex: n - i, scale: 1 - i * 0.03 });
      });
      var tl = gsap.timeline({
        scrollTrigger: {
          trigger: '.pillars-pin', start: 'top top', end: '+=' + (n - 1) * 520,
          pin: true, scrub: 0.8, anticipatePin: 1,
          onUpdate: function (st) {
            var p = st.progress * (n - 1);
            dots.forEach(function (d, i) { d.style.setProperty('--f', Math.max(0, Math.min(1, p - i + 1)).toFixed(3)); });
          }
        }
      });
      for (var k = 0; k < n - 1; k++) {
        // Deal the top card off to the right while it stays opaque, so text never overlaps
        tl.to(cards[k], { x: '135%', y: -80, rotate: 22, duration: 0.75, ease: 'power2.in' }, k)
          .set(cards[k], { opacity: 0 }, k + 0.75);
        for (var j = k + 1; j < n; j++) {
          var depth = j - k - 1;
          tl.to(cards[j], { rotate: -depth * ANG, x: depth * 18, y: depth * 10, scale: 1 - depth * 0.03, duration: 1, ease: 'power2.inOut' }, k);
        }
      }
      if (dots[0]) dots[0].style.setProperty('--f', 1);
      return function () { cards.forEach(function (c) { gsap.set(c, { clearProps: 'all' }); }); };
    });
  }
})();
