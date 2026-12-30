/* Tanjiro — United Digital Agency's website assistant.
   Answers from window.TANJIRO_KB (assets/js/tanjiro-kb.js) by weighted keyword matching,
   so it runs entirely in the browser with no API key. */
(function () {
  'use strict';

  var KB = window.TANJIRO_KB || [];
  if (!KB.length) return;

  var PHONE = '+917731884456';
  var PHONE_LABEL = '77318 84456';
  var lang = document.documentElement.getAttribute('lang') || 'en';

  /* ---------- UI text in the three site languages ---------- */
  var TEXT = {
    en: { title: 'Tanjiro', sub: 'AI assistant · online', hello: "Hi! I'm Tanjiro 👋 UDA's AI assistant. Ask me anything — marketing, your business, or any other question.", place: 'Type your question…', send: 'Send', open: 'Chat with Tanjiro', close: 'Close chat', clear: 'Start over', teaser: "Hi! I'm Tanjiro. Need help with marketing?", unsure: 'I am not fully sure. Did you mean one of these?', fallback: "I don't have an answer for that yet. Our team can help you directly:", call: 'Call us', contact: 'Contact form', callback: 'Request a call back', cbName: 'Your name', cbPhone: 'Phone number', cbSend: 'Request call back', cbOk: 'Thanks! Our team will call you within 24 hours.', cbFail: 'Sorry, that did not go through. Please call us on ' + PHONE_LABEL + '.', cbAsk: 'Share your name and number and our team will call you back.', cbBad: 'Please enter your name and a valid phone number.', note: '', more: 'Also ask:', tip: 'Ask Tanjiro anything!' },
    te: { title: 'తంజిరో', sub: 'డిజిటల్ మార్కెటింగ్ అసిస్టెంట్', hello: 'హాయ్! నేను తంజిరో 👋 డిజిటల్ మార్కెటింగ్ లేదా మా సేవల గురించి ఏదైనా అడగండి.', place: 'మీ ప్రశ్న టైప్ చేయండి…', send: 'పంపండి', open: 'తంజిరోతో చాట్ చేయండి', close: 'చాట్ మూసివేయండి', clear: 'మళ్లీ ప్రారంభించండి', teaser: 'హాయ్! నేను తంజిరో. మార్కెటింగ్‌లో సహాయం కావాలా?', unsure: 'నాకు పూర్తిగా ఖచ్చితంగా తెలియదు. మీరు వీటిలో ఒకటి అడిగారా?', fallback: 'దీనికి నా దగ్గర ఇంకా సమాధానం లేదు. మా బృందం నేరుగా సహాయం చేస్తుంది:', call: 'కాల్ చేయండి', contact: 'కాంటాక్ట్ ఫారం', callback: 'కాల్ బ్యాక్ కోరండి', cbName: 'మీ పేరు', cbPhone: 'ఫోన్ నంబర్', cbSend: 'కాల్ బ్యాక్ కోరండి', cbOk: 'ధన్యవాదాలు! మా బృందం 24 గంటల్లో మీకు కాల్ చేస్తుంది.', cbFail: 'క్షమించండి, పంపడం కుదరలేదు. దయచేసి ' + PHONE_LABEL + ' కి కాల్ చేయండి.', cbAsk: 'మీ పేరు, నంబర్ ఇవ్వండి — మా బృందం మీకు కాల్ చేస్తుంది.', cbBad: 'దయచేసి మీ పేరు మరియు సరైన ఫోన్ నంబర్ ఇవ్వండి.', note: 'ప్రస్తుతానికి నేను ఆంగ్లంలో సమాధానం ఇస్తాను.', more: 'ఇవి కూడా అడగండి:', tip: 'తంజిరోని ఏదైనా అడగండి!' },
    hi: { title: 'तंजिरो', sub: 'डिजिटल मार्केटिंग असिस्टेंट', hello: 'नमस्ते! मैं तंजिरो हूँ 👋 डिजिटल मार्केटिंग या हमारी सेवाओं के बारे में कुछ भी पूछें।', place: 'अपना सवाल लिखें…', send: 'भेजें', open: 'तंजिरो से चैट करें', close: 'चैट बंद करें', clear: 'फिर से शुरू करें', teaser: 'नमस्ते! मैं तंजिरो हूँ। मार्केटिंग में मदद चाहिए?', unsure: 'मुझे पूरा यक़ीन नहीं है। क्या आप इनमें से कुछ पूछना चाहते थे?', fallback: 'इसका जवाब मेरे पास अभी नहीं है। हमारी टीम सीधे मदद करेगी:', call: 'कॉल करें', contact: 'संपर्क फ़ॉर्म', callback: 'कॉल बैक माँगें', cbName: 'आपका नाम', cbPhone: 'फ़ोन नंबर', cbSend: 'कॉल बैक माँगें', cbOk: 'धन्यवाद! हमारी टीम 24 घंटे में आपको कॉल करेगी।', cbFail: 'माफ़ कीजिए, भेजा नहीं जा सका। कृपया ' + PHONE_LABEL + ' पर कॉल करें।', cbAsk: 'अपना नाम और नंबर दें, हमारी टीम आपको कॉल करेगी।', cbBad: 'कृपया अपना नाम और सही फ़ोन नंबर दें।', note: 'फ़िलहाल मैं अंग्रेज़ी में जवाब देता हूँ।', more: 'यह भी पूछें:', tip: 'तंजिरो से कुछ भी पूछें!' }
  };
  var L = TEXT[lang] || TEXT.en;
  // Mascot image: replace assets/img/tanjiro.svg (or set window.TANJIRO_IMG) to change the character
  var IMG = window.TANJIRO_IMG || 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=200&h=200&fit=crop&crop=focalpoint&fp-x=0.5&fp-y=0.36&fp-z=1.15&q=80&fm=jpg';

  /* ---------- Text normalisation ---------- */
  var PHRASES = [
    [/search engine optimi[sz]ation/g, 'seo'], [/search engine marketing/g, 'sem'], [/answer engine optimi[sz]ation/g, 'aeo'],
    [/generative engine optimi[sz]ation/g, 'geo'], [/pay per click/g, 'ppc'], [/cost per click/g, 'cpc'], [/cost per lead/g, 'cpl'],
    [/cost per (mille|thousand)/g, 'cpm'], [/click through rate/g, 'ctr'], [/return on ad spend/g, 'roas'], [/return on investment/g, 'roi'],
    [/google my business|google business profile|google business/g, 'gbp'], [/social media/g, 'social'], [/e[\s-]?commerce/g, 'ecommerce'],
    [/online reputation management/g, 'orm'], [/call back|callback|call me/g, 'callback'], [/what's app|whats app/g, 'whatsapp'],
    [/face book/g, 'facebook'], [/you tube/g, 'youtube'], [/linked in/g, 'linkedin'], [/key word/g, 'keyword'], [/land(ing)? page/g, 'landingpage'],
    [/a\/b test(ing)?|ab test(ing)?|split test(ing)?/g, 'abtest'], [/google analytics|ga4/g, 'analytics'], [/tag manager|gtm/g, 'tagmanager'],
    [/search console/g, 'searchconsole'], [/core web vitals/g, 'corewebvitals'], [/bounce rate/g, 'bouncerate'], [/conversion rate/g, 'conversionrate'],
    [/meta ad(d)?s|facebook ad(d)?s|instagram ad(d)?s|fb ad(d)?s/g, 'metaads'], [/google ad(d)?s|adwords/g, 'googleads'], [/youtube ads/g, 'youtubeads'], [/linkedin ads/g, 'linkedinads'],
    [/\b(do|can|will|could) (you|u)\b/g, 'svc'], [/lead gen(eration)?/g, 'leadgen'], [/personal brand(ing)?/g, 'personalbrand'], [/digital marketing/g, 'digitalmarketing'], [/how much/g, 'cost']
  ];
  var SYN = {
    price: 'cost', pricing: 'cost', prices: 'cost', charge: 'cost', charges: 'cost', fee: 'cost', fees: 'cost', budget: 'cost', expensive: 'cost', rate: 'cost', rates: 'cost', package: 'cost', packages: 'cost', quote: 'cost',
    website: 'web', site: 'web', websites: 'web', webpage: 'web', insta: 'instagram', ig: 'instagram', fb: 'facebook', yt: 'youtube',
    optimisation: 'optimize', optimization: 'optimize', optimise: 'optimize', ad: 'ads', advert: 'ads', advertising: 'ads', advertisement: 'ads', advertisements: 'ads', campaign: 'campaigns',
    ppc: 'googleads', sem: 'googleads', reel: 'reels', video: 'videos', clients: 'client', customers: 'customer', leads: 'lead',
    located: 'location', where: 'location', address: 'location', office: 'location', number: 'phone', mobile: 'phone', contact: 'contact', reach: 'contact',
    politics: 'political', politician: 'political', election: 'political', elections: 'political', mla: 'political', mp: 'political', campaigning: 'political',
    hire: 'job', hiring: 'job', jobs: 'job', career: 'job', careers: 'job', vacancy: 'job', internship: 'job', work: 'work',
    long: 'time', duration: 'time', timeline: 'time', soon: 'time', quickly: 'time', fast: 'time',
    adds: 'ads', make: 'build', create: 'build', develop: 'build', creating: 'build', making: 'build',
    hi: 'hello', hey: 'hello', hii: 'hello', namaste: 'hello', thanks: 'thank', thankyou: 'thank', thx: 'thank', bye: 'goodbye'
  };
  var STOP = {};
  ('a an the is are was were be been am i me my we our you your it its of to in on for and or with by at from as do does did can could would should ' +
   'will shall may might must about into what which who whom this that these those there here how why when please tell know want need get give ' +
   'any some much many more most very so just also than then them they he she his her us yourself okay ok sir madam pls plz kindly u ur r provide offer available vs versus whats wats wat wht hows whos wheres').split(' ').forEach(function (w) { STOP[w] = 1; });

  var stem = function (w) {
    if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 4 && /es$/.test(w) && !/(ss|us)es$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
    if (w.length > 5 && /ed$/.test(w)) return w.slice(0, -2);
    return w;
  };
  var tokens = function (s) {
    s = (' ' + String(s).toLowerCase().replace(/[’']/g, '') + ' ');
    PHRASES.forEach(function (p) { s = s.replace(p[0], ' ' + p[1] + ' '); });
    return s.replace(/[^a-z0-9₹+]+/g, ' ').split(' ').filter(function (w) { return w && !STOP[w]; })
      .map(function (w) { return stem(SYN[w] || w); });
  };

  /* ---------- Index ---------- */
  var df = {}, vocab = {};
  KB.forEach(function (e) {
    e._v = (e.q || []).map(function (q) { return tokens(q); });
    e._k = tokens(e.k || '');
    var seen = {};
    e._v.concat([e._k]).forEach(function (ts) { ts.forEach(function (t) { seen[t] = 1; vocab[t] = 1; }); });
    Object.keys(seen).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
  });
  var N = KB.length;
  var idf = function (t) { return Math.log(1 + N / (df[t] || 0.5)); };
  var vocabList = Object.keys(vocab);
  var near = function (a, b) { // edit distance <= 1
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) <= 1;
  };
  var fix = function (t) { // typo tolerance for unknown words
    if (vocab[t] || t.length < 4) return t;
    for (var i = 0; i < vocabList.length; i++) {
      var v = vocabList[i];
      if (near(t, v) || (t.length >= 5 && v.length >= 5 && (v.indexOf(t) === 0 || t.indexOf(v) === 0))) return v;
    }
    return t;
  };

  var search = function (text) {
    var q = tokens(text).map(fix);
    var uq = q.filter(function (t, i) { return q.indexOf(t) === i; });
    if (!uq.length) return [];
    var qW = uq.reduce(function (s, t) { return s + idf(t); }, 0);
    return KB.map(function (e) {
      var best = 0;
      e._v.forEach(function (v) {
        if (!v.length) return;
        var vW = 0, m = 0;
        v.forEach(function (t, i) { if (v.indexOf(t) === i) { vW += idf(t); if (uq.indexOf(t) >= 0) m += idf(t); } });
        var s = (2 * m) / (qW + vW);
        if (s > best) best = s;
      });
      var kHits = e._k.filter(function (t) { return uq.indexOf(t) >= 0; }).reduce(function (s, t) { return s + idf(t); }, 0);
      return { e: e, s: best + Math.min(0.3, 0.6 * kHits / (qW + 1)) };
    }).filter(function (r) { return r.s > 0; }).sort(function (a, b) { return b.s - a.s; });
  };

  /* ---------- Markup ---------- */
  var root = document.createElement('div');
  root.className = 'tj';
  root.innerHTML =
    '<div class="tj-teaser" role="status"><button type="button" class="tj-teaser-x" aria-label="' + L.close + '">&times;</button><span>' + L.teaser + '</span></div>' +
    '<button type="button" class="tj-launch" aria-expanded="false" aria-controls="tjPanel" aria-label="' + L.open + '"><span class="tj-bob" aria-hidden="true"><img class="tj-mascot" src="' + IMG + '" alt="" width="54" height="54" draggable="false"></span><i class="fas fa-xmark tj-x" aria-hidden="true"></i><span class="tj-tip" aria-hidden="true">' + L.tip + '</span></button>' +
    '<section class="tj-panel" id="tjPanel" role="dialog" aria-label="' + L.title + '" aria-modal="false">' +
      '<header class="tj-head"><img class="tj-av" src="' + IMG + '" alt="" width="40" height="40"><div><b>' + L.title + '</b><small><i class="tj-dot"></i>' + L.sub + '</small></div>' +
      '<button type="button" class="tj-icon tj-expand" aria-label="Expand chat" title="Expand"><i class="fas fa-up-right-and-down-left-from-center"></i></button>' +
      '<button type="button" class="tj-icon tj-reset" aria-label="' + L.clear + '" title="' + L.clear + '"><i class="fas fa-rotate-left"></i></button>' +
      '<button type="button" class="tj-icon tj-close" aria-label="' + L.close + '"><i class="fas fa-xmark"></i></button></header>' +
      '<div class="tj-log" aria-live="polite"></div>' +
      '<form class="tj-form" autocomplete="off"><input class="tj-input" type="text" maxlength="2000" placeholder="' + L.place + '" aria-label="' + L.place + '"><button class="tj-send" type="submit" aria-label="' + L.send + '"><i class="fas fa-paper-plane"></i></button></form>' +
    '</section>';
  document.body.appendChild(root);

  var panel = root.querySelector('.tj-panel'), log = root.querySelector('.tj-log'), input = root.querySelector('.tj-input');
  var launch = root.querySelector('.tj-launch'), teaser = root.querySelector('.tj-teaser');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- History survives page changes during a visit ---------- */
  var history = [];
  try { history = JSON.parse(sessionStorage.getItem('tjHistory') || '[]'); } catch (e) {}
  var save = function () { try { sessionStorage.setItem('tjHistory', JSON.stringify(history.slice(-40))); } catch (e) {} };

  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var scroll = function () { log.scrollTop = log.scrollHeight; };

  var render = function (m, animate) {
    var row = document.createElement('div');
    row.className = 'tj-msg ' + (m.who === 'me' ? 'tj-me' : 'tj-bot') + (animate ? ' tj-in' : '');
    var html = '<div class="tj-bubble">' + (m.who === 'me' ? esc(m.text) : m.text) + '</div>';
    if (m.ai) html += '<button type="button" class="tj-copy" aria-label="Copy answer" title="Copy"><i class="far fa-copy"></i></button>';
    if (m.links && m.links.length) {
      html += '<div class="tj-links">' + m.links.map(function (l) {
        var ext = /^(tel:|mailto:|https?:)/.test(l[1]);
        return '<a class="tj-link" href="' + esc(l[1]) + '"' + (ext && /^https?:/.test(l[1]) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(l[0]) + ' <i class="fas fa-arrow-right"></i></a>';
      }).join('') + '</div>';
    }
    if (m.chips && m.chips.length) {
      html += (m.chipsLabel ? '<small class="tj-chips-label">' + esc(m.chipsLabel) + '</small>' : '') +
        '<div class="tj-chips">' + m.chips.map(function (c) { return '<button type="button" class="tj-chip" data-q="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    }
    if (m.form) html += callbackForm();
    row.innerHTML = html;
    log.appendChild(row);
    scroll();
    return row;
  };

  var push = function (m) { history.push(m); save(); return render(m, true); };

  var typing = function () {
    var t = document.createElement('div');
    t.className = 'tj-msg tj-bot tj-in';
    t.innerHTML = '<div class="tj-bubble tj-typing"><i></i><i></i><i></i></div>';
    log.appendChild(t); scroll();
    return t;
  };

  var starters = function () { return (window.TANJIRO_STARTERS || []).slice(0, 5); };

  var botSay = function (m) {
    var t = typing();
    var delay = reduced ? 0 : Math.min(1100, 350 + (m.text || '').length * 6);
    setTimeout(function () { t.remove(); push(m); }, delay);
  };

  var related = function (e) {
    return (e.f || []).map(function (id) {
      var x = KB.filter(function (k) { return k.id === id; })[0];
      return x ? x.q[0] : null;
    }).filter(Boolean).slice(0, 3);
  };

  /* ---------- Answering ---------- */
  // Small talk ("how are you", "ok") is mostly common words the search ignores, so short messages are matched by pattern first
  var smallTalk = function (text) {
    var n = String(text).toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!n || n.split(' ').length > 6) return null;
    return KB.filter(function (e) { return e.re && e.re.test(n); })[0] || null;
  };

  /* ---------- AI answers (Cloudflare Workers AI via /api/tanjiro), FAQ engine as fallback ---------- */
  var md = function (src) {
    var blocks = [];
    var t = esc(src).replace(/&lt;br\s*\/?&gt;/gi, '<br>').replace(/\r/g, '').replace(/```[a-z0-9]*\n?([\s\S]*?)```/gi, function (m, code) { blocks.push(code.replace(/\n$/, '')); return '\n@@CODE' + (blocks.length - 1) + '@@\n'; });
    t = t.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/|tel:|mailto:)[^)\s]+)\)/g, function (m, label, url) {
      var ext = /^https?:/.test(url) && url.indexOf(location.host) < 0;
      return '<a href="' + url + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + label + '</a>';
    });
    t = t.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,;:!?)]|$)/gm, '$1<i>$2</i>').replace(/`([^`\n]+)`/g, '<code>$1</code>');
    var out = [], list = null, table = null;
    var cells = function (line) { return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); }); };
    var endTable = function () { if (table) { out.push('<div class="tj-table"><table>' + table.join('') + '</tbody></table></div>'); table = null; } };
    t.split('\n').forEach(function (line) {
      if (/^\s*\|.*\|\s*$/.test(line)) {
        if (list) { out.push(list.ol ? '</ol>' : '</ul>'); list = null; }
        if (/^\s*\|?\s*:?-{2,}/.test(line.replace(/\|/g, '|'))) return;
        if (!table) { table = ['<thead><tr>' + cells(line).map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>']; return; }
        table.push('<tr>' + cells(line).map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'); return;
      }
      endTable();
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { if (list) { out.push(list.ol ? '</ol>' : '</ul>'); list = null; } out.push('<hr>'); return; }
      var li = line.match(/^\s*(?:[-*\u2022]|\d+[.)])\s+(.*)$/);
      var ol = /^\s*\d+[.)]\s/.test(line);
      if (li) {
        if (!list || list.ol !== ol) { if (list) out.push(list.ol ? '</ol>' : '</ul>'); list = { ol: ol }; out.push(ol ? '<ol>' : '<ul>'); }
        out.push('<li>' + li[1] + '</li>'); return;
      }
      if (list) { out.push(list.ol ? '</ol>' : '</ul>'); list = null; }
      var h = line.match(/^#{1,6}\s+(.*)$/);
      if (h) out.push('<p><b>' + h[1] + '</b></p>');
      else if (line.trim()) out.push('<p>' + line + '</p>');
    });
    if (list) out.push(list.ol ? '</ol>' : '</ul>');
    endTable();
    return out.join('').replace(/<p>@@CODE(\d+)@@<\/p>/g, function (m, i) { return '<pre><code>' + blocks[+i] + '</code></pre>'; });
  };
  var plainText = function (h) { var d = document.createElement('div'); d.innerHTML = h; return (d.textContent || '').trim(); };
  var aiMessages = function () {
    return history.filter(function (m) { return m.text && (m.who === 'me' || m.ai); }).slice(-20)
      .map(function (m) { return { role: m.who === 'me' ? 'user' : 'assistant', content: m.who === 'me' ? m.text : (m.raw || plainText(m.text)) }; });
  };
  var aiAnswer = function (text) {
    var t = typing(), row = null, bubble = null, acc = '', model = '', finished = false, frame = 0;
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 60000);
    var paint = function () {
      frame = 0;
      if (!row) { t.remove(); row = document.createElement('div'); row.className = 'tj-msg tj-bot tj-in tj-streaming'; row.innerHTML = '<div class="tj-bubble"></div>'; log.appendChild(row); bubble = row.firstChild; }
      var caret = '<span class="tj-caret" aria-hidden="true"></span>', h = md(acc);
      bubble.innerHTML = /<\/(p|li)>(<\/(ul|ol)>)?$/.test(h) ? h.replace(/(<\/(?:p|li)>)((?:<\/(?:ul|ol)>)?)$/, caret + '$1$2') : h + caret;
      var nearEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 140;
      if (nearEnd) scroll();
    };
    var finish = function () {
      if (finished) return; finished = true; clearTimeout(timer);
      if (!acc.trim()) { if (row) row.remove(); t.remove(); return kbAnswer(text); }
      if (row) row.remove(); t.remove();
      var firstAi = !history.some(function (h) { return h.ai; });
      push({ who: 'bot', ai: true, raw: acc, text: md(acc), chips: firstAi ? [L.callback] : [] });
      if (window.gtag) gtag('event', 'tanjiro_ai_answer', { model: model });
    };
    fetch('/api/tanjiro', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl ? ctrl.signal : undefined,
      body: JSON.stringify({ stream: true, messages: aiMessages(), lang: lang, page: document.title + ' (' + location.pathname + ')' }) })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        var ct = r.headers.get('content-type') || '';
        if (ct.indexOf('event-stream') < 0 || !r.body || !r.body.getReader) {
          return r.json().then(function (d) { acc = (d && d.reply) || ''; finish(); });
        }
        var reader = r.body.getReader(), dec = new TextDecoder(), buf = '';
        var pump = function () {
          return reader.read().then(function (res) {
            if (res.done) return finish();
            buf += dec.decode(res.value, { stream: true });
            var i;
            while ((i = buf.indexOf('\n\n')) >= 0) {
              var ev = buf.slice(0, i).trim(); buf = buf.slice(i + 2);
              if (ev.indexOf('data:') !== 0) continue;
              var data = ev.slice(5).trim();
              if (data === '[DONE]') return finish();
              try { var j = JSON.parse(data); if (j.model) model = j.model; if (j.t) { acc += j.t; if (!frame) frame = requestAnimationFrame(paint); } } catch (e) {}
            }
            return pump();
          });
        };
        return pump();
      })
      .catch(function () { if (acc.trim()) return finish(); if (finished) return; finished = true; clearTimeout(timer); if (row) row.remove(); t.remove(); kbAnswer(text); });
  };
  var answer = function (text) {
    var cb = search(text)[0];
    if (cb && cb.e.id === 'callback' && cb.s >= 0.6) return botSay({ who: 'bot', text: L.cbAsk, form: true });
    aiAnswer(text);
  };

  var kbAnswer = function (text) {
    var st = smallTalk(text);
    if (st) return botSay({ who: 'bot', text: st.a, links: st.l || [], chips: related(st), chipsLabel: related(st).length ? L.more : '' });
    // Longer messages are real questions: don't let a greeting phrase inside them win
    var res = search(text).filter(function (r) { return !r.e.re; });
    var best = res[0];
    // Detailed "how should a <business> use <channel> for <goal>..." questions: composed from the playbook dataset
    var pb = window.TanjiroPlaybook && window.TanjiroPlaybook.answer(text, best ? best.s : 0);
    if (pb) return botSay({ who: 'bot', text: pb.html, links: pb.links, chips: [L.callback] });
    if (best && best.s >= 0.42) {
      var e = best.e;
      if (e.id === 'callback') return botSay({ who: 'bot', text: L.cbAsk, form: true });
      return botSay({ who: 'bot', text: e.a + (L.note && lang !== 'en' && !history.some(function (h) { return h.noted; }) ? '<br><small class="tj-note">' + L.note + '</small>' : ''), noted: lang !== 'en', links: e.l || [], chips: related(e), chipsLabel: related(e).length ? L.more : '' });
    }
    // Any other marketing question: a composed plan, plus close FAQ matches as follow-ups
    var gen = window.TanjiroPlaybook && window.TanjiroPlaybook.general && window.TanjiroPlaybook.general(text);
    if (gen) {
      var near = res.filter(function (r) { return r.s >= 0.2; }).slice(0, 2).map(function (r) { return r.e.q[0]; });
      return botSay({ who: 'bot', text: gen.html, links: gen.links, chips: near.length ? near : [L.callback], chipsLabel: near.length ? L.more : '' });
    }
    if (best && best.s >= 0.2) {
      return botSay({ who: 'bot', text: L.unsure, chips: res.slice(0, 3).map(function (r) { return r.e.q[0]; }) });
    }
    botSay({ who: 'bot', text: L.fallback, links: [[L.call + ' ' + PHONE_LABEL, 'tel:' + PHONE], [L.contact, 'contact.html']], chips: [L.callback] });
  };

  var ask = function (text) {
    text = String(text || '').trim();
    if (!text) return;
    push({ who: 'me', text: text });
    if (text === L.callback) return botSay({ who: 'bot', text: L.cbAsk, form: true });
    answer(text);
  };

  /* ---------- Call-back mini form (Netlify form "callback") ---------- */
  var callbackForm = function () {
    return '<form class="tj-cb" novalidate><input name="name" type="text" maxlength="80" placeholder="' + L.cbName + '" aria-label="' + L.cbName + '" autocomplete="name">' +
      '<input name="phone" type="tel" maxlength="16" placeholder="' + L.cbPhone + '" aria-label="' + L.cbPhone + '" autocomplete="tel">' +
      '<button type="submit" class="tj-cb-send">' + L.cbSend + '</button><small class="tj-cb-msg" role="alert"></small></form>';
  };
  log.addEventListener('submit', function (ev) {
    var f = ev.target.closest('.tj-cb');
    if (!f) return;
    ev.preventDefault();
    var name = f.name.value.trim(), phone = f.phone.value.trim(), msg = f.querySelector('.tj-cb-msg');
    if (name.length < 2 || !/^[+\d][\d\s-]{8,15}$/.test(phone)) { msg.textContent = L.cbBad; return; }
    var lastQ = history.filter(function (h) { return h.who === 'me'; }).slice(-3).map(function (h) { return h.text; }).join(' | ');
    var body = JSON.stringify({ _subject: 'Callback request: ' + name + ' (' + phone + ')', _template: 'table', _captcha: 'false', Name: name, Phone: phone, Question: lastQ, Page: location.href });
    f.querySelector('button').disabled = true;
    fetch('https://formsubmit.co/ajax/hello@uniteddigitalagency.in', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: body })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { if (d && String(d.success) === 'false') throw new Error('not sent'); if (window.gtag) gtag('event', 'generate_lead', { method: 'chat_callback' }); f.remove(); botSay({ who: 'bot', text: L.cbOk }); })
      .catch(function () { msg.textContent = L.cbFail; f.querySelector('button').disabled = false; });
  });

  log.addEventListener('click', function (ev) {
    var cp = ev.target.closest('.tj-copy');
    if (cp) {
      var txt = cp.parentNode.querySelector('.tj-bubble').innerText;
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { cp.innerHTML = '<i class="fas fa-check"></i>'; setTimeout(function () { cp.innerHTML = '<i class="far fa-copy"></i>'; }, 1500); });
      return;
    }
    var c = ev.target.closest('.tj-chip');
    if (c) ask(c.getAttribute('data-q'));
  });
  root.querySelector('.tj-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var v = input.value; input.value = '';
    ask(v);
  });

  /* ---------- Open / close ---------- */
  var greeted = false;
  var setOpen = function (open) {
    root.classList.toggle('tj-open', open);
    launch.setAttribute('aria-expanded', String(open));
    launch.setAttribute('aria-label', open ? L.close : L.open);
    teaser.classList.remove('show');
    try { sessionStorage.setItem('tjOpen', open ? '1' : '0'); sessionStorage.setItem('tjTeased', '1'); } catch (e) {}
    if (open) {
      if (!greeted) {
        greeted = true;
        if (!history.length) push({ who: 'bot', text: L.hello, chips: starters() });
      }
      setTimeout(function () { input.focus({ preventScroll: true }); scroll(); }, 300);
    }
  };
  history.forEach(function (m) { render(m, false); });
  if (history.length) greeted = true;

  launch.addEventListener('click', function () { setOpen(!root.classList.contains('tj-open')); });
  root.querySelector('.tj-expand').addEventListener('click', function () {
    var big = root.classList.toggle('tj-big');
    this.innerHTML = big ? '<i class="fas fa-down-left-and-up-right-to-center"></i>' : '<i class="fas fa-up-right-and-down-left-from-center"></i>';
    this.setAttribute('aria-label', big ? 'Shrink chat' : 'Expand chat');
    try { sessionStorage.setItem('tjBig', big ? '1' : '0'); } catch (e) {}
    scroll();
  });
  try { if (sessionStorage.getItem('tjBig') === '1') root.querySelector('.tj-expand').click(); } catch (e) {}
  root.querySelector('.tj-close').addEventListener('click', function () { setOpen(false); launch.focus(); });
  root.querySelector('.tj-reset').addEventListener('click', function () {
    history = []; save(); log.innerHTML = ''; push({ who: 'bot', text: L.hello, chips: starters() });
  });
  teaser.addEventListener('click', function (e) {
    if (e.target.closest('.tj-teaser-x')) { teaser.classList.remove('show'); try { sessionStorage.setItem('tjTeased', '1'); } catch (x) {} return; }
    setOpen(true);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('tj-open')) setOpen(false); });

  // Keep wheel/touch scrolling inside the chat from moving the page (Lenis)
  log.setAttribute('data-lenis-prevent', '');

  try {
    if (sessionStorage.getItem('tjOpen') === '1') setOpen(true);
    else if (!sessionStorage.getItem('tjTeased')) setTimeout(function () { if (!root.classList.contains('tj-open')) teaser.classList.add('show'); }, 6000);
  } catch (e) {}

  window.Tanjiro = { ask: function (q) { setOpen(true); ask(q); }, search: search, smallTalk: smallTalk };
})();
