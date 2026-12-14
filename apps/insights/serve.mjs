import { readFileSync } from 'node:fs';
import { openInsightsOwnerSession } from './history-session.mjs';
import { createInsightsServer } from './local-server.mjs';

let session;
try {
  if (!process.stdin.isTTY || !process.stdout.isTTY || process.env.CI || process.env.GITHUB_ACTIONS || process.argv.length !== 4) {
    throw new Error('Interactive owner operation required');
  }
  const assets = Object.fromEntries([['html', 'index.html'], ['js', 'app.js'], ['css', 'app.css']].map(([key, file]) =>
    [key, readFileSync(new URL('../../dist/insights/' + file, import.meta.url))]));
  session = openInsightsOwnerSession(process.argv[2], process.argv[3]);
  const local = createInsightsServer(session, assets);
  const port = await local.listen();
  // Ephemeral application access code, not a GitHub credential or history anchor.
  // Only printed to the explicitly interactive owner terminal.
  process.stdout.write('Open http://127.0.0.1:' + port + '/ in your local browser.\nOne-session access code: ' + local.code + '\n');
  const stop = () => local.server.close(() => { process.exitCode = 0; });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch {
  session?.close();
  process.stderr.write('Insights could not start. Check the local build, owner-only bundle, retained anchor and supported environment.\n');
  process.exitCode = 1;
}
