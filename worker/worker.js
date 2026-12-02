// ChartPro data backend (Cloudflare Worker).
// Keeps the MetaApi token on the server — the ChartPro app only knows this worker's URL.
// It forwards READ-ONLY market-data requests (symbols, prices, candles) and nothing else:
// no account info, no orders, no trading.
//
// Worker secrets / variables to set in Cloudflare (Settings → Variables and Secrets):
//   METAAPI_TOKEN       (secret)  MetaApi account access token
//   METAAPI_ACCOUNT_ID  (secret)  MetaApi account id
//   METAAPI_REGION      (text)    e.g. london or new-york (shown on the MetaApi account card)

const ALLOWED = /^\/(symbols(\/[^/]+\/(specification|current-price|current-candles\/[0-9a-z]+))?|historical-market-data\/symbols\/[^/]+\/timeframes\/[0-9a-z]+\/candles)$/;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': '*' };
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'GET') return json({ message: 'Method not allowed' }, 405);
    const url = new URL(req.url), path = url.pathname;
    if (path === '/' || path === '/status') return json({ ok: true, configured: !!(env.METAAPI_TOKEN && env.METAAPI_ACCOUNT_ID), region: env.METAAPI_REGION || 'new-york' });
    if (!ALLOWED.test(path)) return json({ message: 'Not found' }, 404);
    if (!env.METAAPI_TOKEN || !env.METAAPI_ACCOUNT_ID) return json({ message: 'Backend not configured (METAAPI_TOKEN / METAAPI_ACCOUNT_ID missing)' }, 503);

    const host = path.startsWith('/historical') ? 'mt-market-data-client-api-v1' : 'mt-client-api-v1';
    const target = `https://${host}.${env.METAAPI_REGION || 'new-york'}.agiliumtrade.ai/users/current/accounts/${env.METAAPI_ACCOUNT_ID}${path}${url.search}`;

    // cache so many users share one upstream request (keeps MetaApi usage low)
    const ttl = path === '/symbols' ? 3600 : path.endsWith('/specification') ? 86400 : path.startsWith('/historical') ? (url.searchParams.has('startTime') ? 3600 : 15) : 1;
    const cache = caches.default, key = new Request(target);
    if (ttl > 1) { const hit = await cache.match(key); if (hit) return new Response(hit.body, { status: hit.status, headers: { ...CORS, 'Content-Type': 'application/json', 'X-Cache': 'HIT' } }); }

    const r = await fetch(target, { headers: { 'auth-token': env.METAAPI_TOKEN } });
    const body = await r.text();
    const resp = new Response(body, { status: r.status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttl}` } });
    if (r.ok && ttl > 1) ctx.waitUntil(cache.put(key, resp.clone()));
    return resp;
  },
};
