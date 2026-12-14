import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { pageKinds, projectReport } from './presentation.mjs';

const kinds = new Set(['source', 'distribution', 'consumerBundle', 'change', 'captureFailure']);
const sha = x => /^[a-f0-9]{40}$/.test(x ?? '');
const digest = x => /^[a-f0-9]{64}$/.test(x ?? '');
const security = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
};
function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { ...security, 'Content-Type': type });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}
function validParams(params, allowed) {
  return [...params.keys()].every(key => allowed.includes(key) && params.getAll(key).length === 1);
}
function authorized(value, code) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) &&
    timingSafeEqual(Buffer.from(value), Buffer.from(code));
}

// The only HTTP surface is a local owner session. No raw report, Git argument,
// filesystem path, URL to fetch, write action, or capture operation is exposed.
export function createInsightsServer(session, assets, code = randomBytes(32).toString('hex')) {
  if (!digest(code)) throw new Error('Invalid local access code');
  const staticAssets = new Map([
    ['/', [assets.html, 'text/html; charset=utf-8']],
    ['/app.js', [assets.js, 'text/javascript; charset=utf-8']],
    ['/app.css', [assets.css, 'text/css; charset=utf-8']],
  ]);
  const server = createServer({ maxHeaderSize: 8192, requestTimeout: 10000 }, (req, res) => {
    const address = server.address();
    const host = address && typeof address === 'object' ? '127.0.0.1:' + address.port : '';
    if (req.socket.remoteAddress !== '127.0.0.1' || req.headers.host !== host ||
        (req.headers.origin && req.headers.origin !== 'http://' + host) ||
        (req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site']))) {
      return send(res, 403, { error: 'Local origin required' });
    }
    if (req.method !== 'GET') return send(res, 405, { error: 'Read-only' });
    if (!req.url || req.url.length > 4096 || !req.url.startsWith('/') || req.url.startsWith('//')) {
      return send(res, 400, { error: 'Invalid request' });
    }
    try {
      const url = new URL(req.url, 'http://' + host);
      const p = url.searchParams;
      const asset = staticAssets.get(url.pathname);
      if (asset && !url.search) return send(res, 200, asset[0], asset[1]);
      if (!['/api/attempts', '/api/view'].includes(url.pathname)) return send(res, 404, { error: 'Not found' });
      if (!authorized(req.headers['x-vf-insights-session'], code)) return send(res, 403, { error: 'Local access code required' });
      if (url.pathname === '/api/attempts') {
        const kind = p.get('kind'), revision = p.get('revision'), base = p.get('base'), head = p.get('head');
        const after = p.get('after');
        if (!validParams(p, ['kind', 'revision', 'base', 'head', 'after']) ||
            (after !== null && !digest(after)) ||
            (Number(kind !== null) + Number(revision !== null) + Number(base !== null || head !== null) !== 1) ||
            (kind !== null && !kinds.has(kind)) ||
            (revision !== null && !sha(revision)) ||
            ((base !== null || head !== null) && (!sha(base) || !sha(head)))) {
          return send(res, 400, { error: 'Invalid history query' });
        }
        const options = { limit: 20, after };
        const result = kind !== null ? session.listKind(kind, options) : revision !== null ?
          session.listRevision(revision, options) : session.listComparison(base, head, options);
        return send(res, 200, result);
      }
      const id = p.get('id'), page = p.get('page'), detail = p.get('detail');
      if (!validParams(p, ['id', 'page', 'detail']) || !digest(id) || !Object.hasOwn(pageKinds, page) ||
          (detail !== null && (detail.length > 512 || !detail.length))) {
        return send(res, 400, { error: 'Invalid view query' });
      }
      const record = session.readAttempt(id);
      const view = projectReport(record, page, detail);
      return send(res, 200, { view });
    } catch {
      // Never emit private content, filesystem details, anchors or exceptions to logs.
      return send(res, 500, { error: 'Verified history could not be read; reopen the owner session' });
    }
  });
  server.on('close', () => session.close());
  return { server, code, listen: () => new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve(server.address().port);
    });
  }) };
}
