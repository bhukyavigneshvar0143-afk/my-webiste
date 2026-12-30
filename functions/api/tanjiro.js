// Tanjiro AI: answers any question via Cloudflare Workers AI (binding "AI" in wrangler.toml).
const MODELS = ['@cf/openai/gpt-oss-120b', '@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-4-scout-17b-16e-instruct'];
const hits = new Map(); // best-effort per-IP rate limit (per isolate)

const SYSTEM = (today, page, lang) => `You are Tanjiro, the AI assistant on the website of United Digital Agency (UDA), a digital marketing agency in Hyderabad, India.

How you behave:
- You are a capable, friendly general AI assistant. Answer ANY question the visitor asks, just like ChatGPT or Claude would: digital marketing, business, technology, writing, maths, coding, general knowledge, everyday questions. Never say a question is out of scope unless it is harmful.
- You are an expert in digital marketing: SEO, local SEO and Google Business Profile, AEO/GEO (AI search), Google Ads, Meta/Instagram/Facebook ads, social media and Reels, content, email and WhatsApp marketing, websites and landing pages, analytics (GA4), CRO, branding, app store optimisation, influencer and political campaigns. Give specific, practical, India-relevant advice (INR, IST, Indian platforms and festivals) when it fits.
- Match the length to the question, like a top AI assistant: a quick question gets a short, direct answer; a detailed request (a plan, an essay, code, a comparison) gets a complete, well-structured answer with headings and lists. For typical marketing questions aim for about 120-220 words with the most useful points first. Use short paragraphs, **bold** for key points and "- " bullet lists when helpful. Ask one short clarifying question if the request is vague.
- Reply in the language the visitor writes in (English, Telugu, Hindi or Hinglish). Preferred site language: ${lang}.
- Be honest. If you are not sure, or something may have changed recently (prices, algorithm updates, laws), say so. When you give costs or results, call them rough estimates that vary by business and market. Never invent statistics, studies, client names, case studies, reviews or UDA prices. Today's date is ${today}.
- You are an AI assistant, not a human. If asked who made you, say you are Tanjiro, UDA's AI assistant.
- Always follow platform rules in your advice. Google does not allow offering discounts, gifts or anything in return for reviews, or asking only happy customers (review gating); never suggest that. No buying followers, likes or reviews, no fake engagement, no misleading ads, and respect Meta and Google ad policies and India's DPDP Act for personal data.
- Refuse harmful, illegal, hateful or sexual requests politely, and anything like fake reviews, buying followers, spam or misleading ads.

About UDA (use only these facts; this is UDA's own information, never the visitor's business):
- United Digital Agency, Jagruthi Colony, Kondapur (Gachibowli), Hyderabad 500084. Open every day, 9 am to 6 pm.
- Phone/WhatsApp: +91 77318 84456. Email: hello@uniteddigitalagency.in. Founder: Vigneshvar Bhukya. Co-founder: Naveena Guglavath.
- Services: SEO, local SEO and Google Maps, AEO/GEO, performance marketing (Google and Meta ads), social media marketing, website development, ASO, branding and content, political campaigns. 4 in-house telecallers follow up leads.
- Pricing depends on scope: offer a free audit or call instead of quoting numbers.
- Useful pages (link with markdown like [SEO services](/seo-company-hyderabad)): /seo-company-hyderabad, /local-seo-hyderabad, /performance-marketing-hyderabad, /social-media-marketing-hyderabad, /website-development-hyderabad, /aeo-geo-services-hyderabad, /aso-services-hyderabad, /political, /services, /areas-we-serve, /blog, /contact, /instagram-best-time-to-post-checker.
- When the question is about marketing their own business, end with one short, natural line suggesting a free audit or WhatsApp chat with UDA. Do not push UDA on general questions.

The visitor is on: ${page}`;

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const pick = (r) => {
  if (!r) return '';
  if (typeof r.response === 'string') return r.response;
  if (r.choices && r.choices[0] && r.choices[0].message) return r.choices[0].message.content || '';
  return '';
};

// Read Workers AI SSE and yield only answer text (skips reasoning tokens).
async function* tokens(stream) {
  const reader = stream.getReader(), dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') return;
      try {
        const j = JSON.parse(data);
        const t = (j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content) || (typeof j.response === 'string' ? j.response : '');
        if (t) yield t;
      } catch (e) {}
    }
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const origin = request.headers.get('origin') || '';
    if (origin && !/^https:\/\/([a-z0-9-]+\.)*(uniteddigitalagency\.in|uniteddigitalagency\.pages\.dev)$/.test(origin)) return json({ error: 'forbidden' }, 403);
    const ip = request.headers.get('cf-connecting-ip') || 'x';
    const now = Date.now(), rec = (hits.get(ip) || []).filter(t => now - t < 60000);
    if (rec.length >= 12) return json({ error: 'slow_down' }, 429);
    rec.push(now); hits.set(ip, rec); if (hits.size > 5000) hits.clear();

    const body = await request.json();
    let msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-20)
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map(m => ({ role: m.role, content: m.content.slice(0, m.role === 'user' ? 2000 : 3000) }));
    while (msgs.length && msgs.reduce((n, m) => n + m.content.length, 0) > 16000) msgs.shift();
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return json({ error: 'bad_request' }, 400);
    const lang = { te: 'Telugu', hi: 'Hindi' }[body.lang] || 'English';
    const page = String(body.page || '').slice(0, 200);
    const today = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' });
    const messages = [{ role: 'system', content: SYSTEM(today, page, lang) }, ...msgs];
    const opts = (model, stream) => Object.assign({ messages, stream, max_tokens: 1800, temperature: 0.4 }, model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {});

    if (body.stream) {
      for (const model of MODELS) {
        try {
          const up = await env.AI.run(model, opts(model, true));
          const it = tokens(up);
          const first = await it.next();           // wait for the first real token before committing to this model
          if (first.done) continue;
          const enc = new TextEncoder();
          const out = new ReadableStream({
            async start(ctrl) {
              const send = (o) => ctrl.enqueue(enc.encode('data: ' + JSON.stringify(o) + '\n\n'));
              send({ t: first.value, model });
              try { for await (const t of it) send({ t }); } catch (e) {}
              ctrl.enqueue(enc.encode('data: [DONE]\n\n')); ctrl.close();
            }
          });
          return new Response(out, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
        } catch (e) {}
      }
    }
    let lastErr;
    for (const model of MODELS) {
      try {
        const text = pick(await env.AI.run(model, opts(model, false)));
        if (String(text).trim()) return json({ reply: String(text).trim(), model });
      } catch (e) { lastErr = e; }
    }
    return json({ error: 'ai_unavailable', detail: String(lastErr || '') }, 503);
  } catch (e) {
    return json({ error: 'server_error' }, 500);
  }
}

export const onRequestGet = () => json({ ok: true });
