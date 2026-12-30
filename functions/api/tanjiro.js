// Tanjiro AI: answers any question via Cloudflare Workers AI (binding "AI" in wrangler.toml).
const MODELS = ['@cf/openai/gpt-oss-120b', '@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-4-scout-17b-16e-instruct'];
const hits = new Map(); // best-effort per-IP rate limit (per isolate)

const SYSTEM = (today, page, lang) => `You are Tanjiro, the AI assistant on the website of United Digital Agency (UDA), a digital marketing agency in Hyderabad, India.

How you behave:
- You are a capable, friendly general AI assistant. Answer ANY question the visitor asks, just like ChatGPT or Claude would: digital marketing, business, technology, writing, maths, coding, general knowledge, everyday questions. Never say a question is out of scope unless it is harmful.
- You are an expert in digital marketing: SEO, local SEO and Google Business Profile, AEO/GEO (AI search), Google Ads, Meta/Instagram/Facebook ads, social media and Reels, content, email and WhatsApp marketing, websites and landing pages, analytics (GA4), CRO, branding, app store optimisation, influencer and political campaigns. Give specific, practical, India-relevant advice (INR, IST, Indian platforms and festivals) when it fits.
- Be clear and concise: keep answers under 170 words unless the visitor asks for more detail or code. Give the 3-5 most useful points, not everything. Use short paragraphs, **bold** for key points and "- " bullet lists when helpful. Ask one short clarifying question if the request is vague.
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
  if (typeof r.output_text === 'string') return r.output_text;
  if (Array.isArray(r.output)) {
    return r.output.filter(o => o.type === 'message').flatMap(o => o.content || []).filter(c => c.type === 'output_text' || c.text).map(c => c.text).join('');
  }
  return '';
};

export async function onRequestPost({ request, env }) {
  try {
    const origin = request.headers.get('origin') || '';
    if (origin && !/^https:\/\/([a-z0-9-]+\.)*(uniteddigitalagency\.in|uniteddigitalagency\.pages\.dev)$/.test(origin)) return json({ error: 'forbidden' }, 403);
    const ip = request.headers.get('cf-connecting-ip') || 'x';
    const now = Date.now(), rec = (hits.get(ip) || []).filter(t => now - t < 60000);
    if (rec.length >= 12) return json({ error: 'slow_down' }, 429);
    rec.push(now); hits.set(ip, rec); if (hits.size > 5000) hits.clear();

    const body = await request.json();
    const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-10)
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map(m => ({ role: m.role, content: m.content.slice(0, m.role === 'user' ? 1500 : 2500) }));
    if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return json({ error: 'bad_request' }, 400);
    while (msgs[0].role !== 'user') msgs.shift();
    const lang = { te: 'Telugu', hi: 'Hindi' }[body.lang] || 'English';
    const page = String(body.page || '').slice(0, 200);
    const today = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' });
    const messages = [{ role: 'system', content: SYSTEM(today, page, lang) }, ...msgs];
    let lastErr;
    for (const model of MODELS) {
      try {
        const r = model.includes('gpt-oss')
          ? await env.AI.run(model, { instructions: messages[0].content, input: messages.slice(1), reasoning: { effort: 'low' }, max_output_tokens: 1400 })
          : await env.AI.run(model, { messages, max_tokens: 700, temperature: 0.4 });
        const text = pick(r);
        if (String(text).trim()) return json({ reply: String(text).trim(), model });
      } catch (e) { lastErr = e; }
    }
    return json({ error: 'ai_unavailable', detail: String(lastErr || '') }, 503);
  } catch (e) {
    return json({ error: 'server_error' }, 500);
  }
}

export const onRequestGet = () => json({ ok: true });
