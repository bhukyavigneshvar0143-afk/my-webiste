export async function onRequestGet({ env, request }) {
  const q = new URL(request.url).searchParams;
  const m = q.get('m') || '@cf/openai/gpt-oss-120b';
  const msgs = [{ role: 'system', content: 'Be brief.' }, { role: 'user', content: 'Say hello in 5 words.' }];
  let out = '';
  try {
    const s = await env.AI.run(m, { messages: msgs, stream: q.get('s') !== '0', max_tokens: 400, reasoning_effort: 'low' });
    out = s instanceof ReadableStream ? await new Response(s).text() : JSON.stringify(s);
  } catch (e) { out = 'ERR ' + e; }
  return new Response(out.slice(0, 4000), { headers: { 'content-type': 'text/plain' } });
}
