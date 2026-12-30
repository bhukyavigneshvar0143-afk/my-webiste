export async function onRequestGet({ env, request }) {
  const m = new URL(request.url).searchParams.get('m') || '@cf/openai/gpt-oss-120b';
  const msgs = [{ role: 'user', content: 'Say hello in 5 words.' }];
  const s = m.includes('gpt-oss')
    ? await env.AI.run(m, { instructions: 'Be brief.', input: msgs, reasoning: { effort: 'low' }, stream: true })
    : await env.AI.run(m, { messages: msgs, stream: true });
  const txt = await new Response(s).text();
  return new Response(txt.slice(0, 3000), { headers: { 'content-type': 'text/plain' } });
}
