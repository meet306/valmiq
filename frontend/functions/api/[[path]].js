/**
 * Cloudflare Pages Function proxy for /api/* -> BACKEND_URL.
 * Keeps HttpOnly session and CSRF cookies same-origin on *.pages.dev.
 */
export async function onRequest(context) {
  const { request, env } = context;
  const backendBase = (env.BACKEND_URL || '').replace(/\/+$/, '');

  if (!backendBase) {
    return new Response(
      JSON.stringify({
        detail:
          'BACKEND_URL environment variable is not configured on Cloudflare Pages.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = `${backendBase}${incomingUrl.pathname}${incomingUrl.search}`;

  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.set('x-forwarded-host', incomingUrl.host);
  headers.set('x-forwarded-proto', incomingUrl.protocol.replace(':', ''));

  const init = {
    method: request.method,
    headers,
    redirect: 'manual',
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
  }

  const upstream = await fetch(targetUrl, init);
  const responseHeaders = new Headers();

  for (const [key, value] of upstream.headers.entries()) {
    if (key.toLowerCase() !== 'set-cookie') {
      responseHeaders.append(key, value);
    }
  }

  // Forward all Set-Cookie headers cleanly bound to the Cloudflare Pages origin.
  const cookies =
    typeof upstream.headers.getSetCookie === 'function'
      ? upstream.headers.getSetCookie()
      : [];
  for (const cookie of cookies) {
    const rewritten = cookie.replace(/;\s*Domain=[^;]+/gi, '');
    responseHeaders.append('Set-Cookie', rewritten);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
