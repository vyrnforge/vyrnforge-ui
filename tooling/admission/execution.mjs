// A stage is a barrier; each lane is sequential, and independent lanes may run
// concurrently. All promises settle before failure is reported.
const isLibraryBrowser = args => args.includes('tooling/testing/run-browser-matrix.mjs');
const isDocsBrowser = args => args.includes('apps/docs/run-browser.mjs');
const isPostBuild = args => isLibraryBrowser(args) || isDocsBrowser(args)
  || args.includes('vitest') || args.includes('test:shared')
  || args.includes('verify-exports') || args.includes('verify:packages')
  || args.includes('test:consumer');

export function validationStages(commands, baseline = [], { parallel = false } = {}) {
  const stages = [];
  if (baseline.length) stages.push({name: 'baseline', lanes: [baseline]});
  if (!parallel) {
    if (commands.length) stages.push({name: 'validation', lanes: [commands]});
    return stages;
  }
  const build = commands.filter(args => !isPostBuild(args));
  const consumer = commands.filter(args => args.includes('test:consumer'));
  const library = commands.filter(isLibraryBrowser);
  const other = commands.filter(args => isPostBuild(args) && !isLibraryBrowser(args) && !args.includes('test:consumer'));
  if (build.length) stages.push({name: 'native-and-static', lanes: [build]});
  if (consumer.length) stages.push({name: 'packed-consumer', lanes: [consumer]});
  // The library ports still run sequentially (fixture tree is shared). The
  // documentation server uses a distinct port and reads a different artifact.
  const lanes = [library, other].filter(lane => lane.length);
  if (lanes.length) stages.push({name: 'built-evidence', lanes});
  return stages;
}

export async function executeStages(stages, run, { report = [] } = {}) {
  for (const stage of stages) {
    const outcomes = await Promise.allSettled(stage.lanes.map(async lane => {
      for (const args of lane) {
        const row = {stage: stage.name, command: args, status: 'running'};
        report.push(row);
        const start = performance.now();
        try {
          await run(args, { env: isDocsBrowser(args) ? { VYRNFORGE_DOCS_PORT: '4183' } : {} });
          row.status = 'passed';
        } catch (error) {
          row.status = 'failed';
          row.error = error instanceof Error ? error.message : String(error);
          throw error;
        } finally {
          row.durationMs = Math.round(performance.now() - start);
        }
      }
    }));
    const failures = outcomes.filter(outcome => outcome.status === 'rejected');
    if (failures.length) throw new AggregateError(failures.map(outcome => outcome.reason), failures.map(outcome => String(outcome.reason)).join('; '));
  }
  return report;
}
