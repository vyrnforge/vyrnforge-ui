// Explicit owner-local projection. This is NEVER imported by the Pages build.
import { writeFileSync, realpathSync, lstatSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openOwnerHistoryBundle } from '../../tooling/insights/history-synthetic-git.mjs';
import { restoreHistoryReport } from '../../tooling/insights/history-snapshot.mjs';
import { emptyPublicMeasurements, validatePublicMeasurements, isPublicBundleScenario } from './public-insights-data.mjs';

const repository = 'vyrnforge/vyrnforge-ui';
const root = realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const measured = value => value?.status === 'measured';
const stamp = envelope => ({revision:envelope.commitSha,measuredAt:envelope.measuredAt});
const outside = file => {
  const relative = path.relative(root,file);
  return relative === '..' || relative.startsWith('..'+path.sep) || path.isAbsolute(relative);
};
export function projectPublicSnapshots(snapshots, expectedRepository = repository) {
  const output = emptyPublicMeasurements();
  const seen = new Set();
  for (const snapshot of snapshots) {
    const kind = snapshot.content.kind;
    if (snapshot.content.repository !== expectedRepository || seen.has(kind) ||
        !['source','distribution','consumerBundle','change'].includes(kind)) throw new Error('Invalid publication selection');
    seen.add(kind);
    // Existing canonical report reconstruction rechecks the content and attempt.
    const report = restoreHistoryReport(snapshot);
    if (kind === 'source') {
      const r = report.views.includedRuntime;
      output.source = {...stamp(report.measurement),files:r.files,sloc:r.coveredSloc,bytes:r.coveredBytes,
        lineStatus:r.lineStatus,byteStatus:r.byteStatus,unknownPaths:report.measurement.source.coverage.unknownPaths,
        unavailableLineFiles:r.unavailableLineFiles,unknownByteFiles:r.unknownByteFiles};
    } else if (kind === 'distribution') {
      output.distribution = {...stamp(report.context),rows:report.distributions.map(({measurement:m}) => {
        const d = measured(m) ? m.distribution.data : null;
        return {name:m.subject.id,version:d?.version ?? null,status:d?'measured':'unavailable',
          tarballBytes:d?.tarballBytes ?? null,payloadBytes:d?.payloadBytes ?? null};
      })};
    } else if (kind === 'consumerBundle') {
      output.bundles = {...stamp(report.context),rows:report.bundles.filter(({scenario:s})=>isPublicBundleScenario(s))
        .map(({scenario:s,measurement:m})=>{
          const t = measured(m) ? m.consumerBundle.data.totals : null;
          return {component:s.component,surface:s.surface,selection:s.selection,route:s.route,cssPolicy:s.cssPolicy,peerPolicy:s.peerPolicy,
            exports:[...new Set(s.imports.flatMap(i=>i.exports))].sort(),status:t?'measured':'unavailable',jsBytes:t?.javascript.bytes ?? null,jsGzipBytes:t?.javascript.gzipBytes ?? null,
            jsBrotliBytes:t?.javascript.brotliBytes ?? null,cssBytes:t?.css.bytes ?? null,
            cssGzipBytes:t?.css.gzipBytes ?? null,cssBrotliBytes:t?.css.brotliBytes ?? null};
        })};
    } else {
      const m = report.change.source.scopes.find(s=>s.id==='repository:implementation')?.metrics.find(x=>x.name==='authoredSloc');
      const available = measured(m);
      output.history = {...stamp(report.measurement),baseRevision:report.measurement.baseSha,
        status:available?'measured':'unavailable',baseSloc:available?m.base:null,
        headSloc:available?m.head:null,deltaSloc:available?m.delta:null};
    }
  }
  return validatePublicMeasurements(output);
}

export function runPublicProjection(args,env=process.env) {
  let reader;
  try {
    if (env.CI || env.GITHUB_ACTIONS || process.platform !== 'linux' || !process.stdin.isTTY) throw new Error('Local owner operation required');
    const [bundle,anchor,output,...attempts] = args;
    if (!path.isAbsolute(bundle ?? '') || !path.isAbsolute(output ?? '') ||
        attempts.length < 1 || attempts.length > 4 || !attempts.every(id=>/^[a-f0-9]{64}$/u.test(id))) throw new Error('Explicit selection required');
    const actual = realpathSync(bundle), parent = realpathSync(path.dirname(output));
    if (actual !== bundle || !lstatSync(actual).isFile() || !lstatSync(parent).isDirectory() || !outside(actual) || !outside(parent)) throw new Error('Restricted paths required');
    for (const file of [actual,path.dirname(actual),parent]) {
      const stat = lstatSync(file);
      if (stat.uid !== process.getuid() || (stat.mode & 0o077) !== 0) throw new Error('Owner-only directory and bundle required');
    }
    reader = openOwnerHistoryBundle(actual,anchor);
    if (reader.verify() !== true) throw new Error('Unverified history');
    const snapshots = attempts.map(id=>{const s=reader.readSnapshot(id);if(!s)throw new Error('Missing selection');return s;});
    const summary = projectPublicSnapshots(snapshots);
    writeFileSync(path.join(parent,path.basename(output)),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
    return 0;
  } catch {
    console.error('Public Insights projection failed or was refused.');
    return 1;
  } finally { reader?.close(); }
}
if(process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode=runPublicProjection(process.argv.slice(2));
