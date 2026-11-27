/* United Digital Agency — English / Telugu / Hindi switch.
   Elements whose English text matches a key in window.UDA_DICT are swapped for the
   chosen language. Runs before site.js so headline animation splits translated text. */
(function () {
  'use strict';

  var LANGS = { en: 'English', te: 'తెలుగు', hi: 'हिन्दी' };
  var IDX = { te: 0, hi: 1 };
  var lang = 'en';
  try { lang = localStorage.getItem('udaLang') || 'en'; } catch (e) {}
  if (!LANGS[lang]) lang = 'en';

  var root = document.documentElement;
  root.setAttribute('lang', lang);

  var norm = function (s) { return s.replace(/\s+/g, ' ').trim(); };

  if (lang !== 'en') {
    var font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+' + (lang === 'te' ? 'Telugu' : 'Devanagari') + ':wght@400;500;600;700;800&display=swap';
    document.head.appendChild(font);

    var dict = window.UDA_DICT || {};
    var pick = function (key) {
      var entry = dict[key];
      return entry ? entry[IDX[lang]] : null;
    };
    var sel = 'title,h1,h2,h3,h4,p,li,summary,label,option,button,a,span,b,small,strong,em,blockquote,text,.faq-body,.scr-title,.scr-desc,.scr-btn,.ai-q,.ai-msg,.fl-chip';
    // Icons, arrows and dots stay in place; only the words around them are translated
    var DECO = 'i,svg,img,.arr,.pulse-dot';
    var isDeco = function (n) { return n.nodeType === 1 && n.matches(DECO); };
    var isBlank = function (n) { return n.nodeType === 3 && !n.textContent.trim(); };
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
      if (el.parentElement && el.parentElement.closest('[data-tr]')) return;
      var kids = Array.prototype.slice.call(el.childNodes);
      var hasDeco = kids.some(isDeco);
      var text = el.textContent;
      if (hasDeco) text = kids.filter(function (n) { return !isDeco(n); }).map(function (n) { return n.textContent; }).join('');
      var key = norm(text);
      if (!key || key.length > 700) return;
      var val = pick(key);
      if (val == null) return;
      if (el.tagName === 'TITLE' || el.tagName === 'text' || el.tagName === 'OPTION') {
        el.textContent = val.replace(/<[^>]+>/g, '');
      } else if (hasDeco) {
        var lead = [], tail = [], i = 0, j = kids.length - 1;
        while (i <= j && (isDeco(kids[i]) || isBlank(kids[i]))) lead.push(kids[i++]);
        while (j >= i && (isDeco(kids[j]) || isBlank(kids[j]))) tail.unshift(kids[j--]);
        var html = function (ns) { return ns.map(function (n) { return n.nodeType === 1 ? n.outerHTML : n.textContent; }).join(''); };
        el.innerHTML = html(lead) + val + html(tail);
      } else {
        el.innerHTML = val;
      }
      el.setAttribute('data-tr', '');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[placeholder]'), function (el) {
      var val = pick(norm(el.getAttribute('placeholder')));
      if (val) el.setAttribute('placeholder', val);
    });
    var md = document.querySelector('meta[name="description"]');
    if (md && pick(md.content)) md.content = pick(md.content);
  }

  /* ---------- Switcher UI ---------- */
  var setLang = function (l) {
    try { localStorage.setItem('udaLang', l); } catch (e) {}
    location.reload();
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
    b.setAttribute('aria-current', String(b.dataset.lang === lang));
    b.addEventListener('click', function () { if (b.dataset.lang !== lang) setLang(b.dataset.lang); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.lang'), function (wrap) {
    var btn = wrap.querySelector('.lang-btn');
    var label = wrap.querySelector('.lang-cur');
    if (label) label.textContent = { en: 'EN', te: 'తె', hi: 'हि' }[lang];
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !wrap.classList.contains('open');
      wrap.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function () { wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') wrap.classList.remove('open'); });
  });
})();
