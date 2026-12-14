import { test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createInsightsServer } from './local-server.mjs';

test('loopback host, origin, method, session and bounded query admission', async () => {
  let reads = 0, closed = false;
  const session = {
    listKind(kind, options) { reads++; return { entries: [], nextAfter: null, kind, options }; },
    readAttempt() { reads++; return null; },
    close() { closed = true; },
  };
  const { server, code, listen } = createInsightsServer(session, { html: 'local', js: '', css: '' });
  const port = await listen();
  const call = (path, headers = {}, method = 'GET') => new Promise((resolve, reject) => {
    const req = request({ hostname: '127.0.0.1', port, path, headers, method }, res => {
      let body = ''; res.on('data', x => { body += x; }); res.on('end', () => resolve({ status: res.statusCode, body, headers: res.headers }));
    });
    req.on('error', reject); req.end();
  });
  const auth = { 'x-vf-insights-session': code };
  try {
    const home = await call('/');
    assert.equal(home.status, 200);
    assert.equal(home.headers['cache-control'], 'no-store');
    assert.match(home.headers['content-security-policy'], /frame-ancestors 'none'/);
    assert.equal((await call('/api/attempts?kind=source')).status, 403);
    assert.equal((await call('/api/attempts?kind=source', { ...auth, host: 'other.example' })).status, 403);
    assert.equal((await call('/api/attempts?kind=source', { ...auth, origin: 'https://other.example' })).status, 403);
    assert.equal((await call('/api/attempts?kind=source', { ...auth, 'sec-fetch-site': 'cross-site' })).status, 403);
    assert.equal((await call('/api/attempts?kind=source', auth, 'POST')).status, 405);
    assert.equal((await call('/api/attempts?kind=source&kind=change', auth)).status, 400);
    assert.equal((await call('/api/attempts?kind=source&path=secret', auth)).status, 400);
    assert.equal((await call('/api/attempts?revision=HEAD', auth)).status, 400);
    assert.equal((await call('/api/attempts?kind=source&after=bad', auth)).status, 400);
    assert.equal((await call('/api/view?id=bad&page=overview', auth)).status, 400);
    assert.equal((await call('/secret', auth)).status, 404);
    assert.equal(reads, 0);
    assert.equal((await call('/api/attempts?kind=source', auth)).status, 200);
    assert.equal(reads, 1);
    assert.equal((await call('/api/view?id=' + 'a'.repeat(64) + '&page=overview', auth)).body, '{"view":null}');
    assert.equal(reads, 2);
  } finally { await new Promise(resolve => { server.close(resolve); }); }
  assert.equal(closed, true);
});
