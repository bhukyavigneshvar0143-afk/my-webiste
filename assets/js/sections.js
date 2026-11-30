/* Page-specific interactive sections. Every block is guarded by element presence, so this file is safe on any page. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var throttle = (window.UDA && window.UDA.rafThrottle) || function (fn) { return fn; };

  // Content height changes (tabs, filters) shift pinned sections further down: re-measure once things settle
  var relayoutTimer;
  var relayout = function () {
    clearTimeout(relayoutTimer);
    relayoutTimer = setTimeout(function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }, 250);
  };

  // Restart a CSS entrance animation on an element
  var replay = function (el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  var whenVisible = function (el, fn, threshold) {
    if (!('IntersectionObserver' in window)) return fn();
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); fn(); }
    }, { threshold: threshold || 0.05, rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
  };

  /* ---------- Staggered entrances ---------- */
  $$('[data-stg]').forEach(function (g) {
    Array.prototype.forEach.call(g.children, function (c, i) { c.style.setProperty('--i', i); });
    if (reduced || !('IntersectionObserver' in window)) return;
    g.classList.add('stg');
    whenVisible(g, function () { g.classList.add('on'); });
  });

  /* ---------- Tanjiro shortcuts: any [data-tj-ask] opens the chat with that question ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tj-ask]');
    if (!b || !window.Tanjiro) return;
    e.preventDefault();
    window.Tanjiro.ask(b.getAttribute('data-tj-ask'));
  });

  /* ---------- About: manifesto words light up as you scroll ---------- */
  $$('[data-manifesto]').forEach(function (p) {
    var words = [];
    var wrap = function (node, hl) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span');
            s.className = 'w' + (hl ? ' hl' : '');
            s.textContent = part;
            words.push(s);
            frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) {
          wrap(n, hl || n.tagName === 'EM');
        }
      });
    };
    wrap(p, false);
    if (reduced) { words.forEach(function (w) { w.classList.add('lit'); }); return; }
    var last = -1;
    var update = function () {
      var r = p.getBoundingClientRect(), vh = window.innerHeight;
      var prog = (vh * 0.85 - r.top) / (r.height + vh * 0.35);
      var n = Math.round(Math.max(0, Math.min(1, prog)) * words.length);
      if (n === last) return;
      last = n;
      words.forEach(function (w, i) { w.classList.toggle('lit', i < n); });
    };
    window.addEventListener('scroll', throttle(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- About: values orbit ---------- */
  $$('[data-orbit]').forEach(function (o) {
    var nodes = $$('.orbit-node', o);
    var panel = $('.orbit-panel', o.closest('section'));
    if (!nodes.length || !panel) return;
    var cur = -1, timer = null;
    var set = function (i) {
      if (i === cur) return;
      cur = i;
      nodes.forEach(function (n, j) { n.classList.toggle('is-on', j === i); n.setAttribute('aria-pressed', String(j === i)); });
      $('.op-num', panel).textContent = (i < 9 ? '0' : '') + (i + 1);
      $('h3', panel).textContent = nodes[i].getAttribute('data-t');
      $('p', panel).textContent = nodes[i].getAttribute('data-d');
      replay(panel, 'swap');
    };
    var stop = function () { clearInterval(timer); timer = null; };
    nodes.forEach(function (n, i) { n.addEventListener('click', function () { stop(); set(i); }); });
    set(0);
    if (!reduced) whenVisible(o, function () { timer = setInterval(function () { set((cur + 1) % nodes.length); }, 4000); }, 0.3);
  });

  /* ---------- Shared tab logic (services finder, political message lab) ---------- */
  var tabs = function (list, tabSel, onSelect) {
    var t = $$(tabSel, list);
    var select = function (i, focus) {
      t.forEach(function (b, j) { b.setAttribute('aria-selected', String(j === i)); b.tabIndex = j === i ? 0 : -1; });
      if (focus) t[i].focus();
      onSelect(t[i], i);
    };
    t.forEach(function (b, i) {
      b.addEventListener('click', function () { select(i); });
      b.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (k) { e.preventDefault(); select((i + k + t.length) % t.length, true); }
      });
    });
    return { tabs: t, select: select };
  };

  /* ---------- Services: goal finder ---------- */
  $$('[data-finder]').forEach(function (f) {
    var bar = $('.finder-tabs', f), ind = $('.finder-ind', f), panels = $$('.finder-panel', f);
    var moveInd = function () {
      var on = $('[aria-selected="true"]', bar);
      if (!on || !ind) return;
      ind.style.width = on.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    };
    var api = tabs(bar, '.finder-tab', function (b) {
      var g = b.getAttribute('data-g');
      panels.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-g') === g); });
      moveInd();
      if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: b.offsetLeft - 24, behavior: reduced ? 'auto' : 'smooth' });
      relayout();
    });
    api.select(0);
    window.addEventListener('resize', moveInd);
    window.addEventListener('load', moveInd);
  });

  /* ---------- Political: message lab ---------- */
  $$('[data-lab]').forEach(function (lab) {
    var fields = { issue: $('[data-f="issue"]', lab), msg: $('[data-f="msg"]', lab), fmt: $('[data-f="fmt"]', lab) };
    var api = tabs($('.lab-issues', lab), '.lab-issue', function (b) {
      fields.issue.textContent = b.getAttribute('data-issue');
      fields.msg.textContent = b.getAttribute('data-msg');
      fields.fmt.innerHTML = '';
      b.getAttribute('data-fmt').split('|').forEach(function (x) {
        var li = document.createElement('li'); li.textContent = x; fields.fmt.appendChild(li);
      });
      replay(lab, 'swap');
      relayout();
    });
    api.select(0);
  });

  /* ---------- Careers: flip cards (hover on desktop, tap or keyboard anywhere) ---------- */
  $$('.flip').forEach(function (c) {
    var toggle = function () { var on = c.classList.toggle('is-flipped'); c.setAttribute('aria-pressed', String(on)); };
    c.addEventListener('click', toggle);
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });

  /* ---------- Careers: find your team ---------- */
  $$('[data-fit]').forEach(function (fit) {
    var opts = $$('.fit-opt', fit), empty = $('.fit-empty', fit), res = $$('.fit-res', fit);
    opts.forEach(function (o) {
      o.addEventListener('click', function () {
        var team = o.getAttribute('data-team');
        opts.forEach(function (x) { x.setAttribute('aria-pressed', String(x === o)); });
        empty.hidden = true;
        res.forEach(function (r) { r.hidden = r.getAttribute('data-team') !== team; });
      });
    });
  });

  /* ---------- Contact: brief builder ---------- */
  $$('[data-brief]').forEach(function (bf) {
    var out = $('.brief-text', bf), meter = $('.bp-meter', bf), use = $('[data-brief-use]', bf);
    var groups = $$('.brief-group', bf);
    var pick = {};
    var shown = '', typing = null;

    var compose = function () {
      var g = pick.goal, s = pick.service, t = pick.timing, b = pick.budget;
      if (!g && !s && !t && !b) return '';
      var lines = ['Hi United Digital Agency team,', ''];
      var first = 'I’m looking for help' + (g ? ' to ' + g.label : '') + '.';
      if (s) first += ' I’m most interested in ' + s.label + '.';
      lines.push(first);
      var more = [];
      if (t) more.push(t.value === 'exploring' ? 'I’m exploring options for now' : 'I’d like to start ' + t.label);
      if (b) more.push(b.value ? 'my estimated budget is ' + b.label : 'I’m not sure about budget yet');
      if (more.length) lines.push(more.join(', and ').replace(/^./, function (c) { return c.toUpperCase(); }) + '.');
      lines.push('', 'Could we set up a discovery call?');
      return lines.join('\n');
    };

    // Type only the part that changed, so edits feel live without retyping everything
    var render = function () {
      var target = compose();
      var n = 0;
      while (n < shown.length && n < target.length && shown[n] === target[n]) n++;
      clearInterval(typing);
      if (!target) { shown = ''; out.innerHTML = '<span class="bp-ph">Your message will appear here as you pick options…</span>'; return; }
      if (reduced) { shown = target; out.textContent = target; return; }
      shown = shown.slice(0, n);
      typing = setInterval(function () {
        if (shown.length >= target.length) { clearInterval(typing); out.textContent = shown; return; }
        shown = target.slice(0, shown.length + 3);
        out.textContent = shown;
        var c = document.createElement('span'); c.className = 'caret'; out.appendChild(c);
      }, 16);
    };

    var update = function () {
      var filled = Object.keys(pick).filter(function (k) { return pick[k]; }).length;
      meter.style.setProperty('--p', (filled / groups.length).toFixed(2));
      use.disabled = !filled;
      render();
    };

    groups.forEach(function (g) {
      var key = g.getAttribute('data-key');
      $$('.bopt', g).forEach(function (b) {
        b.addEventListener('click', function () {
          var on = b.getAttribute('aria-pressed') !== 'true';
          $$('.bopt', g).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', String(on));
          pick[key] = on ? { value: b.getAttribute('data-v') || '', label: b.getAttribute('data-l') || b.textContent.trim().toLowerCase() } : null;
          update();
        });
      });
    });

    use.addEventListener('click', function () {
      var form = document.querySelector('form[name="contact"]');
      if (!form) return;
      var setVal = function (sel, v) {
        var el = form.querySelector(sel);
        if (!el || v == null) return;
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      if (pick.service) setVal('#service', pick.service.value);
      if (pick.budget && pick.budget.value) setVal('#budget', pick.budget.value);
      setVal('#message', compose());
      var target = form.closest('section') || form;
      if (window.UDA && window.UDA.lenis) window.UDA.lenis.scrollTo(target, { offset: -90, duration: 1.1 });
      else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      setTimeout(function () { var f = form.querySelector('#firstName'); if (f) f.focus({ preventScroll: true }); }, 1100);
    });
    update();
  });

  /* ---------- Contact: spotlight tiles follow the pointer ---------- */
  $$('.reach-tile').forEach(function (t) {
    t.addEventListener('pointermove', function (e) {
      var r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Blog: myth vs fact switches ---------- */
  $$('[data-myths]').forEach(function (wrap) {
    var cards = $$('.myth', wrap);
    var setCard = function (c, on) {
      c.classList.toggle('is-fact', on);
      $('.myth-sw', c).setAttribute('aria-pressed', String(on));
      $('.myth-tag', c).textContent = on ? 'Fact' : 'Myth';
    };
    cards.forEach(function (c) {
      $('.myth-sw', c).addEventListener('click', function () { setCard(c, !c.classList.contains('is-fact')); });
    });
    var all = $('[data-myth-all]', wrap.closest('section'));
    if (all) all.addEventListener('click', function () {
      var on = cards.some(function (c) { return !c.classList.contains('is-fact'); });
      cards.forEach(function (c, i) { setTimeout(function () { setCard(c, on); }, reduced ? 0 : i * 90); });
      all.innerHTML = on ? '<i class="fas fa-rotate-left"></i> Show all myths' : '<i class="fas fa-wand-magic-sparkles"></i> Reveal all facts';
    });
  });

  /* ---------- Blog: glossary search and filters ---------- */
  $$('[data-gloss]').forEach(function (g) {
    var input = $('[data-gloss-q]', g), count = $('.gloss-count', g), empty = $('.gloss-empty', g);
    var items = $$('.gl', g), filters = $$('.gf', g);
    var cat = 'all';
    var apply = function () {
      var q = (input.value || '').trim().toLowerCase(), n = 0;
      items.forEach(function (it) {
        var ok = (cat === 'all' || (' ' + it.getAttribute('data-cat') + ' ').indexOf(' ' + cat + ' ') > -1) &&
          (!q || it.textContent.toLowerCase().indexOf(q) > -1);
        var was = !it.classList.contains('hide');
        it.classList.toggle('hide', !ok);
        if (ok && !was) replay(it, 'pop');
        if (ok) n++;
      });
      count.textContent = n + (n === 1 ? ' term' : ' terms');
      empty.hidden = n > 0;
      // "Ask Tanjiro" in the no-results message asks about the term the visitor typed
      var ask = $('[data-tj-ask]', empty);
      if (ask && q) ask.setAttribute('data-tj-ask', 'What is ' + input.value.trim() + '?');
      relayout();
    };
    input.addEventListener('input', apply);
    filters.forEach(function (f) {
      f.addEventListener('click', function () {
        cat = f.getAttribute('data-cat');
        filters.forEach(function (x) { x.setAttribute('aria-pressed', String(x === f)); });
        apply();
      });
    });
    apply();
  });

  /* ---------- Articles: self-check with score ring ---------- */
  $$('[data-check]').forEach(function (box) {
    var sec = box.closest('section');
    var inputs = $$('input[type="checkbox"]', box);
    var result = $('.check-result', sec), ring = $('.ck-ring', sec), score = $('.ck-ring b', sec);
    var verdict = $('.ck-verdict', sec), advice = $('.ck-advice', sec);
    var mode = box.getAttribute('data-mode') || 'score';
    var read = function (attr) { return (box.getAttribute(attr) || '|').split('|'); };
    var update = function (bump) {
      var on = inputs.filter(function (i) { return i.checked; });
      inputs.forEach(function (i) { i.closest('.check-item').classList.toggle('on', i.checked); });
      ring.style.setProperty('--p', (on.length / inputs.length).toFixed(3));
      score.textContent = on.length + '/' + inputs.length;
      var v;
      if (!on.length) v = read('data-v-none');
      else if (mode === 'tally') {
        var a = on.filter(function (i) { return i.getAttribute('data-side') === 'a'; }).length;
        var b = on.length - a;
        v = read(a > b ? 'data-v-a' : b > a ? 'data-v-b' : 'data-v-both');
      } else {
        var bands = (box.getAttribute('data-bands') || '2,4').split(',').map(Number);
        v = read(on.length <= bands[0] ? 'data-v0' : on.length <= bands[1] ? 'data-v1' : 'data-v2');
      }
      verdict.textContent = v[0];
      advice.textContent = v[1];
      if (bump && !reduced) replay(result, 'bump');
    };
    inputs.forEach(function (i) { i.addEventListener('change', function () { update(true); }); });
    update(false);
  });
})();
