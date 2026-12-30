/* Growth Journey (section 08): 3D scroll stage.
   Each card rises from a tilted, deep position to flat as it scrolls into view;
   the rail fills with section progress; cards tilt gently with the pointer. */
(function () {
  var root = document.getElementById('growthJourney');
  if (!root) return;
  var cards = [].slice.call(root.querySelectorAll('.gj-card'));
  var dots = [].slice.call(root.querySelectorAll('.gj-rail b'));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  if (reduce) { root.style.setProperty('--p', 1); dots.forEach(function (d) { d.classList.add('on'); }); return; }
  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight, wide = window.innerWidth > 1100;
    var r = root.getBoundingClientRect();
    var p = clamp((vh * 0.8 - r.top) / (r.height * 0.75));
    root.style.setProperty('--p', p.toFixed(3));
    cards.forEach(function (c, i) {
      var cr = c.getBoundingClientRect();
      var t = clamp((vh * 0.98 - cr.top) / (vh * 0.42) - (wide ? i * 0.22 : 0));
      t = ease(t);
      c.style.setProperty('--t', t.toFixed(3));
      if (dots[i]) dots[i].classList.toggle('on', t > 0.92 && p > i / (cards.length - 1) - 0.02);
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
  if (window.matchMedia('(hover: hover)').matches) {
    cards.forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var b = c.getBoundingClientRect();
        var x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
        c.style.setProperty('--my', (x * 10).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (-y * 8).toFixed(2) + 'deg');
      });
      c.addEventListener('pointerleave', function () { c.style.setProperty('--my', '0deg'); c.style.setProperty('--mx', '0deg'); });
    });
  }
})();
