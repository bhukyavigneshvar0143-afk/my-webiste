/* Growth Engine: animated particle funnel for the homepage (section 08).
   Particles travel along curves between nodes declared with data-id / data-to. */
(function () {
  var root = document.getElementById('growthEngine');
  if (!root) return;

  var canvas = root.querySelector('.ge-canvas');
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nodes = {}, links = [], particles = [], dpr = 1, W = 0, H = 0, vertical = false;
  var running = false, live = false, raf = 0, last = 0, spawnFrom = 0;

  Array.prototype.forEach.call(root.querySelectorAll('.ge-col'), function (col) {
    Array.prototype.forEach.call(col.children, function (el, i) { el.style.setProperty('--i', i); });
  });
  Array.prototype.forEach.call(root.querySelectorAll('[data-id]'), function (el) { nodes[el.getAttribute('data-id')] = el; });
  Array.prototype.forEach.call(root.querySelectorAll('[data-to]'), function (el) {
    el.getAttribute('data-to').split(',').forEach(function (to) {
      to = to.trim();
      if (nodes[to]) links.push({ from: el, to: nodes[to], gold: el.classList.contains('ge-core'), next: 0 });
    });
  });

  function box(el, rootRect, scale) {
    var r = el.getBoundingClientRect();
    return { x: (r.left - rootRect.left) / scale, y: (r.top - rootRect.top) / scale, w: r.width / scale, h: r.height / scale };
  }

  function layout() {
    var rr = root.getBoundingClientRect();
    var scale = rr.width / root.offsetWidth || 1;
    W = root.offsetWidth; H = root.offsetHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    vertical = window.innerWidth <= 860;
    links.forEach(function (l) {
      var a = box(l.from, rr, scale), b = box(l.to, rr, scale);
      var isCoreFrom = l.from.classList.contains('ge-core'), isCoreTo = l.to.classList.contains('ge-core');
      var p0, p3, p1, p2;
      if (vertical) {
        var ca = box(l.from.closest('.ge-col'), rr, scale), cb = box(l.to.closest('.ge-col'), rr, scale);
        p0 = { x: a.x + a.w / 2, y: isCoreFrom ? a.y + a.h * 0.92 : ca.y + ca.h + 4 };
        p3 = { x: isCoreTo ? b.x + b.w / 2 : b.x + b.w / 2, y: isCoreTo ? b.y + b.h * 0.08 : cb.y + 8 };
        var dy = (p3.y - p0.y) * 0.5;
        p1 = { x: p0.x, y: p0.y + dy }; p2 = { x: p3.x, y: p3.y - dy };
      } else {
        p0 = { x: a.x + a.w - (isCoreFrom ? a.w * 0.08 : 0), y: a.y + a.h / 2 };
        p3 = { x: b.x + (isCoreTo ? b.w * 0.08 : 0), y: b.y + b.h / 2 };
        var dx = (p3.x - p0.x) * 0.5;
        p1 = { x: p0.x + dx, y: p0.y }; p2 = { x: p3.x - dx, y: p3.y };
      }
      l.p = [p0, p1, p2, p3];
    });
  }

  function pt(p, t) {
    var u = 1 - t;
    return {
      x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x,
      y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y
    };
  }

  function drawLinks(alpha) {
    links.forEach(function (l) {
      if (!l.p) return;
      var p = l.p;
      var g = ctx.createLinearGradient(p[0].x, p[0].y, p[3].x, p[3].y);
      if (l.gold) { g.addColorStop(0, 'rgba(229,185,116,' + 0.10 * alpha + ')'); g.addColorStop(1, 'rgba(229,185,116,' + 0.45 * alpha + ')'); }
      else { g.addColorStop(0, 'rgba(217,168,211,' + 0.08 * alpha + ')'); g.addColorStop(1, 'rgba(217,168,211,' + 0.35 * alpha + ')'); }
      ctx.strokeStyle = g; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); ctx.bezierCurveTo(p[1].x, p[1].y, p[2].x, p[2].y, p[3].x, p[3].y); ctx.stroke();
    });
  }

  var lastHit = new WeakMap();
  function hit(el) {
    var now = performance.now();
    if (now - (lastHit.get(el) || 0) < 280) return;
    lastHit.set(el, now);
    el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
    setTimeout(function () { el.classList.remove('hit'); }, 420);
    var col = el.closest('.ge-col');
    if (col) { col.classList.add('is-hot'); clearTimeout(col._t); col._t = setTimeout(function () { col.classList.remove('is-hot'); }, 900); }
  }

  function spawn(now) {
    links.forEach(function (l) {
      if (now < l.next) return;
      l.next = now + (l.gold ? 650 : 900) + Math.random() * (l.gold ? 700 : 1300);
      particles.push({ l: l, t: 0, dur: (l.gold ? 1500 : 1900) + Math.random() * 700, size: 1.6 + Math.random() * 1.6 });
    });
  }

  function frame(now) {
    if (!running) return;
    var dt = Math.min(now - (last || now), 50); last = now;
    ctx.clearRect(0, 0, W, H);
    drawLinks(1);
    if (live && now > spawnFrom) spawn(now);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = particles.length - 1; i >= 0; i--) {
      var q = particles[i];
      q.t += dt / q.dur;
      if (q.t >= 1) { hit(q.l.to); particles.splice(i, 1); continue; }
      var e = q.t < 0.5 ? 2 * q.t * q.t : 1 - Math.pow(-2 * q.t + 2, 2) / 2; // ease in-out
      var rgb = q.l.gold ? '242,201,132' : '232,170,222';
      for (var k = 6; k >= 0; k--) { // trail
        var tt = Math.max(0, e - k * 0.018), c = pt(q.l.p, tt), a = (1 - k / 7) * 0.5 * Math.min(1, q.t / 0.12, (1 - q.t) / 0.12);
        ctx.fillStyle = 'rgba(' + rgb + ',' + a + ')';
        ctx.beginPath(); ctx.arc(c.x, c.y, q.size * (1 - k / 10), 0, 6.283); ctx.fill();
      }
      var h = pt(q.l.p, e);
      var fade = Math.min(1, q.t / 0.12, (1 - q.t) / 0.12); // fade in/out at the buttons so glows never sit on labels
      var glow = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, q.size * 4.5);
      glow.addColorStop(0, 'rgba(' + rgb + ',' + (0.75 * fade) + ')'); glow.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(h.x, h.y, q.size * 4.5, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + fade + ')'; ctx.beginPath(); ctx.arc(h.x, h.y, q.size * 0.8, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(frame);
  }

  function start() { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function goLive() {
    if (live) return;
    live = true; root.classList.add('is-live');
    setTimeout(function () { root.classList.add('is-settled'); layout(); if (reduce) { ctx.clearRect(0, 0, W, H); drawLinks(1); } }, 1700);
    spawnFrom = performance.now() + 1300;
  }

  layout();
  if (reduce) drawLinks(1);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { goLive(); layout(); start(); } else { stop(); }
      });
    }, { threshold: 0.2 }).observe(root);
  } else { goLive(); start(); }

  var rt;
  function relayout() { clearTimeout(rt); rt = setTimeout(function () { layout(); if (!running) { ctx.clearRect(0, 0, W, H); drawLinks(1); } }, 120); }
  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(root); else window.addEventListener('resize', relayout);
  root.addEventListener('transitionend', function (e) { if (e.target === root) relayout(); });
})();
