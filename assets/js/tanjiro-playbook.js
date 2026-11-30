/* Tanjiro playbook engine.
   Built from the 1,000,000-record "Digital Marketing FAQ" dataset. Every record in it is one combination of
   20 channels x 10 industries x 10 goals x 10 constraints x 5 stages (x question wording), and the answers are
   assembled from a small set of facts per channel. Instead of shipping 1.5 GB of near-identical text, this file
   holds those facts (~15 KB) and composes the same answer for any combination a visitor asks about. */
(function () {
  'use strict';

  /* Channels: 5 steps in canonical order, what to track, one caveat, aliases and a page link. */
  var CH = [
    { n: 'Local SEO', re: /local seo|google (my )?business|\bgbp\b|google maps|map pack|near me|local search/, l: ['Local SEO', 'services.html#more-services'],
      s: ['keep business name, address, phone, hours and categories accurate', 'complete services, products, photos and business descriptions', 'request honest reviews and respond professionally', 'build consistent local citations and location-relevant website pages', 'track calls, direction requests, website visits and qualified local leads'],
      m: 'calls, direction requests, website clicks, discovery searches and qualified enquiries', c: 'Local rankings depend on relevance, distance and prominence; no one can control every map placement.' },
    { n: 'SEO', re: /\bseo\b|search engine optimi[sz]ation|organic (traffic|ranking|search)|rank(ing)? (on|in) google|google ranking/, l: ['SEO services', 'services.html#seo'],
      s: ['research search intent and relevant keywords', 'improve page titles, headings and useful on-page content', 'strengthen internal links and make important pages easy to crawl', 'earn relevant editorial links through genuinely useful resources', 'review technical health, indexing and Core Web Vitals'],
      m: 'qualified organic clicks, impressions, rankings by query, indexed pages and organic conversions', c: 'Rankings fluctuate and no ethical SEO provider can guarantee a specific position or timeline.' },
    { n: 'Google Ads', re: /google ad|adwords|\bppc\b|pay per click|search ads|\bsem\b/, l: ['Performance marketing', 'services.html#performance'],
      s: ['separate campaigns by objective, audience and search intent', 'organise tightly themed ad groups with relevant landing pages', 'set up conversion tracking before judging performance', 'review search terms and add suitable negative keywords', 'test bidding, creative and landing-page improvements methodically'],
      m: 'impressions, clicks, CTR, cost per click, conversion rate, cost per lead and ROAS', c: 'Performance depends on auction competition, tracking quality, offer strength and landing-page experience.' },
    { n: 'Meta Ads', re: /meta ad|facebook ad|instagram ad|\bfb ad|paid social/, l: ['Performance marketing', 'services.html#performance'],
      s: ['define the conversion event and campaign objective', 'run audience and creative tests with a clear hypothesis', 'show the offer and value proposition early in the creative', 'send people to a fast, mobile-friendly destination', 'check event quality, attribution, frequency and lead quality'],
      m: 'reach, frequency, CPM, link CTR, cost per result, qualified leads and downstream sales', c: 'Platform-reported attribution is not the same as real impact; compare it with your CRM and sales data.' },
    { n: 'YouTube marketing', re: /youtube|\byt\b/, l: ['Content & video', 'services.html#content'],
      s: ['choose a specific viewer problem or promise for each video', 'write a title and thumbnail that accurately represent the content', 'deliver the promised value early and structure the video clearly', 'use chapters, descriptions, playlists and end screens', 'study impressions, click-through rate, retention and returning viewers'],
      m: 'impressions, thumbnail CTR, watch time, average view duration, subscribers and conversions', c: 'A high click-through rate is not useful if viewers leave quickly or the video attracts the wrong audience.' },
    { n: 'Influencer marketing', re: /influencer|creator|ugc/, l: ['Influencer marketing', 'services.html#more-services'],
      s: ['judge audience relevance and authenticity, not just follower count', 'agree deliverables, usage rights, exclusivity and disclosure', 'give creators a clear brief while keeping their natural style', 'use trackable links, codes or campaign landing pages', 'assess content quality, audience response and commercial outcomes'],
      m: 'reach, views, engagement, saves, link clicks, code use, conversions and cost per acquisition', c: 'Require clear sponsorship disclosures and document content usage permissions.' },
    { n: 'Affiliate marketing', re: /affiliate/, l: ['E-commerce marketing', 'services.html#more-services'],
      s: ['select partners whose audience and reputation fit the offer', 'define commission rules, attribution windows and prohibited claims', 'provide accurate product information and approved creatives', 'use transparent tracking links and test attribution', 'review partner-level sales, refunds and customer quality'],
      m: 'clicks, conversion rate, approved sales, commission, refund rate and partner profitability', c: 'Disclose affiliate relationships clearly and follow advertising rules.' },
    { n: 'Email marketing', re: /e-?mail|newsletter/, l: ['WhatsApp & email', 'services.html#more-services'],
      s: ['collect consent and explain what subscribers will receive', 'segment contacts by behaviour, interests or lifecycle stage', 'write a clear subject line and one main call to action', 'test rendering, links, deliverability and mobile readability', 'suppress invalid or unengaged addresses and watch engagement'],
      m: 'delivery rate, bounce rate, clicks, conversions, unsubscribes and revenue per recipient', c: 'Follow privacy and anti-spam laws; never buy lists or send unsolicited bulk email.' },
    { n: 'Marketing automation', re: /automation|automate|workflow|drip/, l: ['Marketing analytics & AI', 'services.html#more-services'],
      s: ['map the customer journey with clear entry and exit conditions', 'keep contact data accurate and permission status visible', 'write useful messages for each lifecycle stage', 'test branches, timing, suppression rules and failures', 'monitor deliverability, conversion and accidental repeat sends'],
      m: 'workflow completion, engagement, conversion, time saved, errors and unsubscribes', c: 'Automation should improve relevance and consistency, not send more irrelevant messages.' },
    { n: 'AI & chatbots', re: /chat ?bot|\bai\b|chatgpt|artificial intelligence|virtual assistant/, l: ['Marketing analytics & AI', 'services.html#more-services'],
      s: ['define the task, audience and acceptable answer boundaries', 'ground answers in approved, current business information', 'test it against realistic customer questions', 'add escalation to a human for unclear or sensitive requests', 'monitor answer quality, resolution rate, privacy and failures'],
      m: 'resolution rate, containment, escalations, answer accuracy, satisfaction and time saved', c: 'Review outputs for accuracy and privacy; AI should never invent prices, guarantees or business facts.' },
    { n: 'Analytics & GA4', re: /analytics|\bga4\b|\butm\b|tag manager|tracking setup|attribution/, l: ['Marketing analytics', 'services.html#more-services'],
      s: ['define the business questions before building reports', 'document events, parameters and conversion definitions', 'use consistent campaign naming and UTM conventions', 'validate events with debugging and real test journeys', 'compare analytics with CRM, e-commerce and finance records'],
      m: 'users, sessions, key events, traffic sources, landing-page performance and conversion paths', c: 'Consent, ad blockers, attribution models and setup errors can create gaps in analytics data.' },
    { n: 'Conversion rate optimisation', re: /conversion rate|\bcro\b|conversion optimi[sz]ation|more conversions|improve conversions/, l: ['Web & landing pages', 'services.html#web'],
      s: ['find the highest-friction step in the conversion journey', 'use analytics and user feedback to form a testable hypothesis', 'prioritise changes by impact, confidence and effort', 'run controlled experiments when traffic allows', 'check guardrail metrics and segments before rolling out'],
      m: 'conversion rate, form completion, checkout completion, revenue per visitor and abandonment', c: 'Do not declare a winner from small samples or change several things at once without a test plan.' },
    { n: 'WordPress', re: /wordpress|\bwp\b/, l: ['Web & app', 'services.html#web'],
      s: ['choose reputable hosting and a maintained theme', 'keep WordPress core, themes and plugins updated', 'keep backups and a tested recovery process', 'limit plugins and user permissions to what is necessary', 'check speed, security, forms and updates after changes'],
      m: 'uptime, load speed, plugin health, security events, form submissions and conversions', c: 'Test updates on a staging copy where possible and always keep a recoverable backup.' },
    { n: 'E-commerce marketing', re: /e-?commerce|online store|online shop|shopify|woocommerce|\bd2c\b|product sales/, l: ['E-commerce marketing', 'services.html#more-services'],
      s: ['make product pages clear with accurate images, pricing and delivery details', 'reduce checkout friction and show costs early', 'segment campaigns by product margin and customer value', 'use lifecycle messages for abandoned carts and post-purchase care', 'analyse returns, repeat purchases and contribution margin'],
      m: 'conversion rate, average order value, cart abandonment, acquisition cost, repeat purchase rate and margin', c: 'Revenue growth is not profit if discounts, fulfilment, returns and acquisition costs are ignored.' },
    { n: 'Lead generation', re: /lead gen|leads?\b|enquir|inquir/, l: ['Lead generation', 'services.html#more-services'],
      s: ['define your ideal customer and qualification criteria', 'match the offer to the audience\'s problem and buying stage', 'use a focused landing page with a low-friction enquiry form', 'route leads fast and record source and follow-up status', 'review lead quality with the sales team, not just form volume'],
      m: 'qualified lead rate, cost per qualified lead, contact rate, appointment rate and lead-to-sale rate', c: 'A cheap lead is not automatically valuable; measure sales acceptance and revenue.' },
    { n: 'Social media marketing', re: /social media|\bsocial\b|instagram|\binsta\b|facebook|linkedin|reels?\b|twitter|\bx\b posts?|followers/, l: ['Social media', 'services.html#social'],
      s: ['choose platforms where your audience is actually active', 'create recurring content pillars tied to audience needs', 'adapt formats and hooks to each platform', 'publish consistently and reply to meaningful conversations', 'review saves, shares, watch time, profile actions and leads'],
      m: 'reach, engagement rate, saves, shares, video retention, profile visits and assisted conversions', c: 'Follower count alone is not a reliable measure of business impact.' },
    { n: 'Content marketing', re: /content|blog|article/, l: ['Content & video', 'services.html#content'],
      s: ['map topics to audience questions and buying stages', 'create an editorial plan with clear owners and deadlines', 'use credible evidence, examples and original insight', 'add relevant internal links and a natural next step', 'refresh content when facts, products or search intent change'],
      m: 'qualified traffic, engaged sessions, content-assisted leads, subscriptions and influenced revenue', c: 'Content compounds over time; judge it over a suitable period, not overnight.' },
    { n: 'Website development', re: /website|web ?site|web design|web development|landing page|\bsite\b/, l: ['Web & app', 'services.html#web'],
      s: ['define user journeys and the main conversion action', 'create clear navigation and an accessible page structure', 'prioritise mobile responsiveness, speed and security', 'write specific service or product information with proof', 'test forms, analytics, redirects and key journeys before launch'],
      m: 'page speed, task completion, form completion, conversion rate, errors and qualified enquiries', c: 'An attractive site still needs usability, accessibility, security and maintenance.' },
    { n: 'Branding', re: /brand(ing)? strategy|branding|brand identity|rebrand|positioning/, l: ['Brand strategy', 'services.html#brand'],
      s: ['clarify audience, category, positioning and differentiation', 'define the brand promise and the proof behind it', 'create voice, visual and messaging guidelines', 'apply the system consistently across every touchpoint', 'collect customer feedback and monitor perception over time'],
      m: 'brand awareness, branded search, consideration, preference, direct traffic and retention', c: 'A logo is only one asset; positioning and customer experience shape the brand.' },
    { n: 'Digital marketing strategy', re: /marketing strategy|marketing plan|digital marketing|online marketing|marketing/, l: ['Strategy consultation', 'services.html#models'],
      s: ['turn business goals into measurable marketing objectives', 'research audience needs, competitors and market conditions', 'select channels by intent, reach and economics', 'allocate budget with a test-and-learn reserve', 'review performance regularly and reallocate based on evidence'],
      m: 'pipeline, customer acquisition cost, conversion rate, revenue, retention and marketing contribution', c: 'Benchmarks are directional; set targets from your own baseline, margins and sales cycle.' }
  ];

  var IND = [
    ['dental clinic', /dental|dentist/], ['clinic or hospital', /clinic|hospital|doctor|healthcare|diagnostic/],
    ['real estate company', /real ?estate|property|properties|builder|realtor|apartments?|villas?|plots?/],
    ['restaurant', /restaurant|cafe|café|food|cloud kitchen|bakery/], ['SaaS business', /saas|software|\bapp\b|tech startup/],
    ['education provider', /school|college|coaching|institute|education|edtech|academy|tuition/],
    ['home-interior company', /interior|home decor|furniture|modular kitchen/], ['fitness studio', /gym|fitness|yoga|studio/],
    ['fashion store', /fashion|clothing|boutique|apparel|jewel|saree/], ['travel business', /travel|tour|hotel|resort|holiday/],
    ['professional services firm', /law firm|legal|lawyer|accountant|\bca\b|consultan|professional services/]
  ];
  var GOAL = [
    ['generate more qualified enquiries', /qualified enquir|more enquir|more leads|get leads|generate leads/],
    ['increase online sales', /online sales|more sales|increase sales|sell more|boost sales/],
    ['improve brand awareness', /brand awareness|awareness|visibility|get noticed/],
    ['reduce acquisition costs', /acquisition cost|reduce (the )?cost|lower (the )?cost|reduce (my |our )?(cpa|cac|cost per lead)/],
    ['reach a new audience', /new audience|reach more|new customers|new market/],
    ['improve customer retention', /retention|retain|loyal/],
    ['increase repeat purchases', /repeat purchase|repeat order|buy again/],
    ['build trust with potential customers', /\btrust|credib/],
    ['measure marketing performance', /measure|track (marketing )?performance|\broi\b|reporting/],
    ['launch a new service', /launch(ing)? (a )?new (service|product)|new service|new product/]
  ];
  var CON = [
    [/limited (monthly )?budget|low budget|small budget|tight budget|no budget|cheap/, 'With a tight budget, start with one channel and one offer, and prove it before adding more spend.'],
    [/without (hiring )?a (large|big) team|small team|no team|by myself|solo/, 'Keep it lean: one clear owner, a simple weekly routine and tools that automate reporting.'],
    [/competitive market|lot of competition|high competition|competitors? (are|is)/, 'In a crowded market, win with a sharper niche, stronger proof and faster response, not just bigger spend.'],
    [/small (existing )?audience|few followers|no audience|small following/, 'With a small audience, borrow reach through search, partners or a modest paid test.'],
    [/(keeping|keep) (the )?current website|existing website|current site/, 'Improve your most important existing pages first; you do not need a redesign to start.'],
    [/limited creative|no designer|few creatives|limited content/, 'Repurpose a few strong assets across formats instead of producing lots of new ones.'],
    [/upcoming launch|before (the |a |our )?launch|pre-?launch/, 'Before launch, set up tracking and record a baseline so you can measure the launch properly.'],
    [/drop in performance|performance (has )?dropped|traffic (has )?dropped|sales (have )?dropped|sudden drop|decline/, 'After a drop, first check tracking, recent changes and seasonality before changing strategy.'],
    [/specific city|one city|my city|local area|in hyderabad|single city/, 'For one city, use location-specific pages, geo-targeting and a complete Google Business Profile.'],
    [/long sales cycle|long buying cycle|takes months to (buy|close)/, 'With a long sales cycle, nurture leads with follow-ups and judge results on pipeline, not first-touch leads.']
  ];
  // offset = which of the 5 steps the stage starts from (matches the dataset's rotation)
  var STAGE = [
    ['scaling', /scal(e|ing)|already works|grow what works|expand/, 4, 'Expand only what has proven itself, and measure carefully as you scale.'],
    ['underperforming', /underperform|not working|isn.?t working|poor results|bad results|no results|failing/, 2, 'Treat this as an ongoing measure-and-optimise cycle, not a one-time fix.'],
    ['lead quality', /lead quality|quality leads|better leads|junk leads|fake leads|poor leads/, 3, 'Start from the audience\'s real need, your offer and the next action you want them to take.'],
    ['repeatable', /repeatable|process|system|routine|sop\b/, 1, 'Use a staged process instead of changing everything at once.'],
    ['start', /just (getting )?start|getting started|beginner|new to|from scratch|start(ing)?\b/, 0, 'Start by tying the channel to one measurable business outcome.']
  ];
  var PLAN = /how (should|can|do|to|would)|step.?by.?step|\bplan\b|strategy|approach|priorit|roadmap|framework|apply|best way|where (do|should) (i|we) start|what should (i|we) do/;

  // Words that signal a marketing question even when no specific channel is named
  var MKT = /market|advertis|\bads?\b|promot|campaign|brand|customer|client|sales?\b|sell|audience|traffic|visib|reach|engagement|followers|viral|funnel|conversion|roi\b|roas|\bcpc\b|\bcpm\b|\bctr\b|cpa\b|cac\b|budget|keyword|backlink|hashtag|caption|post(s|ing)?\b|video|creative|copywrit|landing|online|digital|grow (my|our)|growth|business|startup|competitor|pricing strateg|retention|loyalty|newsletter|seo|sem\b|ppc|whatsapp|telegram|pinterest|tiktok|snapchat|quora|reddit|podcast|webinar|event|pr\b|press release|reputation|review/;

  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };

  // Find the first matching rule, then blank out the matched words so later checks don't reuse them
  var take = function (state, list, reIndex) {
    for (var i = 0; i < list.length; i++) {
      var m = state.t.match(list[i][reIndex]);
      if (m) { state.t = state.t.replace(m[0], ' '); return list[i]; }
    }
    return null;
  };

  var detect = function (text) {
    var st = { t: ' ' + String(text).toLowerCase().replace(/[’']/g, "'") + ' ' };
    // Who is asking ("e-commerce teams", "marketing managers"...) is not the channel being asked about
    st.t = st.t.replace(/e-?commerce teams|in-house marketing teams|marketing managers|marketing teams?/g, ' ');
    var r = {};
    r.con = take(st, CON, 0);
    r.stage = take(st, STAGE, 1);
    r.goal = take(st, GOAL, 1);
    r.ind = take(st, IND, 1);
    for (var i = 0; i < CH.length; i++) { if (CH[i].re.test(st.t)) { r.ch = CH[i]; break; } }
    r.plan = PLAN.test(st.t);
    return r;
  };

  var compose = function (d) {
    var ch = d.ch, stage = d.stage || STAGE[4];
    var steps = [0, 1, 2, 3].map(function (k) { return ch.s[(stage[2] + k) % 5]; });
    var title = ch.n + ' plan' + (d.ind ? ' for a ' + d.ind[0] : '') + (d.goal ? ' to ' + d.goal[0] : '');
    var html = '<b>' + esc(title) + '</b><br>' + esc(stage[3]) +
      '<ol class="tj-steps">' + steps.map(function (s) { return '<li>' + esc(cap(s)) + '</li>'; }).join('') + '</ol>' +
      (d.con ? esc(d.con[1]) + '<br>' : '') +
      '<b>Track:</b> ' + esc(ch.m) + '.<br><small class="tj-note">' + esc(ch.c) + '</small>';
    return { html: html, links: [[ch.l[0] + ' →', ch.l[1]]] };
  };

  window.TanjiroPlaybook = {
    detect: detect,
    // kbScore: best score from the FAQ search. Strong context (industry/goal/constraint/stage) always uses the playbook;
    // a plain "how should I plan X" only uses it when the FAQ has no confident answer.
    answer: function (text, kbScore) {
      var d = detect(text), weakFaq = (kbScore || 0) < 0.6;
      var strong = d.goal || d.con || d.stage;          // a specific situation: the playbook answers it best
      if (!d.ch) {
        if ((d.ind || d.goal) && (strong || (d.plan && weakFaq))) d.ch = CH[CH.length - 1];
        else return null;
      }
      if (strong || ((d.ind || d.plan) && weakFaq)) return compose(d);
      return null;                                      // short questions ("what is SEO") stay with the FAQ
    },
    // Last resort when the FAQ has no confident answer: any marketing-related question still gets a practical plan.
    // Clearly off-topic text returns null so the widget can offer the team instead.
    general: function (text) {
      var d = detect(text);
      if (!d.ch && !d.ind && !d.goal && !d.con && !MKT.test(' ' + String(text).toLowerCase() + ' ')) return null;
      if (!d.ch) d.ch = CH[CH.length - 1];
      if (!d.stage) d.stage = STAGE[STAGE.length - 1];   // no stage given: start from the basics
      return compose(d);
    },
    channels: CH.map(function (c) { return c.n; })
  };
})();
