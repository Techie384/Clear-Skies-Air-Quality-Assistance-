export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/' && request.method === 'GET') {
      return new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    if (pathname === '/hero.webp' && request.method === 'GET') {
      return new Response(Uint8Array.from(atob(hero), byte => byte.charCodeAt(0)), {
        headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=86400' },
      });
    }
    if (pathname === '/api/status' && request.method === 'GET') {
      return Response.json({ enabled: Boolean(env.OPENAI_API_KEY) });
    }
    if (pathname !== '/api/ask' || request.method !== 'POST') return new Response('Not found', { status: 404 });
    if (!request.headers.get('oai-authenticated-user-id')) return new Response('Sign-in required', { status: 401 });
    if (!env.OPENAI_API_KEY) return new Response('AI unavailable', { status: 503 });
    try {
      if (Number(request.headers.get('content-length')) > 15000) return new Response('Request too large', { status: 413 });
      const body = await request.text();
      if (body.length > 15000) return new Response('Request too large', { status: 413 });
      const { prompt } = JSON.parse(body);
      if (typeof prompt !== 'string' || !prompt.trim()) return new Response('Missing question', { status: 400 });
      const result = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'gpt-4.1-mini', instructions, input: prompt, max_output_tokens: 500, store: false }),
        signal: AbortSignal.timeout(10000),
      });
      if (!result.ok) return new Response('AI unavailable', { status: 502 });
      const data = await result.json();
      const answer = data.output?.flatMap(item => item.content ?? []).filter(item => item.type === 'output_text').map(item => item.text).join('\n');
      return answer ? Response.json({ answer }) : new Response('AI unavailable', { status: 502 });
    } catch {
      return new Response('Unable to process request', { status: 400 });
    }
  },
};
