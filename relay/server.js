// ChartPro relay — runs on Botkeep (or any Node host), free 24/7.
//
//   ChartPro apps ──GET /api/...──►  relay  ◄──long-poll── ChartPro Agent (Windows + MT5)
//
// The agent (next to MetaTrader 5) connects OUT to this relay, so the Windows machine needs
// no open ports. Apps only get read-only chart data; the broker login never leaves MT5.
//
// Environment:
//   PORT       set by the host (Botkeep assigns one)
//   AGENT_KEY  long random secret; the same value is entered once in ChartPro Agent
//   TELEGRAM_TOKEN  (optional) Telegram bot token for signal notifications; or put it in scanner.json
'use strict';
const http = require('http');
const { URL } = require('url');

const PORT = +process.env.PORT || 3000;
const AGENT_KEY = process.env.AGENT_KEY || '';
const ALLOWED = new Set(['/api/status', '/api/symbols', '/api/candles', '/api/ticks']);
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': '*' };

let queue = [];                 // jobs waiting for the agent
const pending = new Map();      // id -> {resolve, timer}
const inflight = new Map();     // cache key -> promise (one upstream request for many viewers)
const cache = new Map();        // cache key -> {until, status, body}
let waiters = [];               // agent polls waiting for work
let agentSeen = 0, agentInfo = null, nextId = 1;

function ttlFor(path, q) {
  if (path === '/api/symbols') return 10 * 60e3;
  if (path === '/api/status') return 2e3;
  if (path === '/api/ticks') return 2e3;
  if (path === '/api/candles') return q.get('end') ? 60 * 60e3 : (+q.get('count') || 0) <= 3 ? 900 : 10e3;
  return 1e3;
}
const agentOnline = () => Date.now() - agentSeen < 40e3;

function ask(pathAndQuery) {
  return new Promise(resolve => {
    const id = nextId++;
    const timer = setTimeout(() => { pending.delete(id); queue = queue.filter(j => j.id !== id); resolve({ status: 504, body: JSON.stringify({ error: agentOnline() ? 'Agent did not answer in time' : 'Data agent is offline (MT5 computer is off or ChartPro Agent is not running)' }) }); }, 15e3);
    pending.set(id, { resolve, timer });
    queue.push({ id, path: pathAndQuery });
    const w = waiters; waiters = []; w.forEach(fn => fn());
  });
}

function send(res, status, body, extra = {}) {
  res.writeHead(status, { ...CORS, 'Content-Type': 'application/json', ...extra });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > 20e6) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8'))); req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), path = u.pathname;
    if (req.method === 'OPTIONS') return send(res, 204, '');

    // ---- agent side (needs the key)
    if (path.startsWith('/agent/')) {
      if (!AGENT_KEY || u.searchParams.get('key') !== AGENT_KEY) return send(res, 401, { error: 'bad key' });
      agentSeen = Date.now();
      if (path === '/agent/poll' && req.method === 'GET') {
        const give = () => { const jobs = queue.splice(0, 30); send(res, 200, jobs); };
        if (queue.length) return give();
        let done = false; const t = setTimeout(() => { if (!done) { done = true; waiters = waiters.filter(f => f !== wake); send(res, 200, []); } }, 25e3);
        const wake = () => { if (!done) { done = true; clearTimeout(t); give(); } };
        waiters.push(wake); req.on('close', () => { done = true; clearTimeout(t); waiters = waiters.filter(f => f !== wake); });
        return;
      }
      if (path === '/agent/reply' && req.method === 'POST') {
        const replies = JSON.parse(await readBody(req) || '[]');
        for (const r of replies) { const p = pending.get(r.id); if (p) { clearTimeout(p.timer); pending.delete(r.id); p.resolve({ status: r.status || 200, body: r.body }); } }
        return send(res, 200, { ok: true });
      }
      if (path === '/agent/hello' && req.method === 'POST') { agentInfo = JSON.parse(await readBody(req) || '{}'); return send(res, 200, { ok: true }); }
      return send(res, 404, { error: 'not found' });
    }

    // ---- app side (read-only chart data)
    if (path === '/api/signals' && req.method === 'GET') return send(res, 200, scanner ? scanner.publicState(u.searchParams.get('history') === '1') : { ok: false, error: 'Signal scanner is not installed on the relay' });
    if (path === '/' || path === '/health') return send(res, 200, { ok: true, agent: agentOnline(), mt5: agentInfo && agentInfo.connected, server: agentInfo && agentInfo.server, version: 1 });
    if (req.method !== 'GET' || !ALLOWED.has(path)) return send(res, 404, { error: 'not found' });
    if (!agentOnline() && path !== '/api/status') return send(res, 503, { error: 'Data agent is offline (MT5 computer is off or ChartPro Agent is not running)' });
    const key = path + '?' + [...u.searchParams].sort().map(([k, v]) => k + '=' + v).join('&');
    const hit = cache.get(key);
    if (hit && hit.until > Date.now()) return send(res, hit.status, hit.body, { 'X-Cache': 'HIT' });
    let p = inflight.get(key);
    if (!p) {
      p = ask(key).then(r => { if (r.status === 200) cache.set(key, { until: Date.now() + ttlFor(path, u.searchParams), status: r.status, body: r.body }); return r; }).finally(() => inflight.delete(key));
      inflight.set(key, p);
    }
    const r = await p; send(res, r.status, r.body);
  } catch (e) { try { send(res, 500, { error: String(e.message || e) }); } catch (_) {} }
});
setInterval(() => { const now = Date.now(); for (const [k, v] of cache) if (v.until < now) cache.delete(k); }, 60e3);
server.keepAliveTimeout = 30e3; server.headersTimeout = 35e3;
server.listen(PORT, () => console.log(`ChartPro relay listening on ${PORT}${AGENT_KEY ? '' : '  (WARNING: AGENT_KEY not set — agent cannot connect)'}`));

// ---- signal scanner (scanner.js next to this file): Ma'am's strategy on XM candles, 24/7, Telegram + /api/signals
let scanner = null;
try { scanner = require('./scanner').start({ ask, online: agentOnline, dir: __dirname }); console.log('Signal scanner running'); }
catch (e) { if (e.code !== 'MODULE_NOT_FOUND') console.log('Signal scanner failed to start:', e.message); }
