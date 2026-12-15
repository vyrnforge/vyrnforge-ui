// Build-time, framework-neutral documentation projection. The public summary
// has already been validated; graph metadata describes declarations only.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { documentationFrameworks } from '../../tooling/docs/framework-documentation.mjs';
import { emptyPublicMeasurements, validatePublicMeasurements } from './public-insights-data.mjs';

export async function readPublicMeasurements(root) {
  try {
    return validatePublicMeasurements(JSON.parse(await readFile(path.join(root,'documentation/site/public-insights-measurements.json'),'utf8')));
  } catch (error) {
    if (error?.code === 'ENOENT') return emptyPublicMeasurements();
    throw new Error('Public Insights measurement summary rejected');
  }
}

const stamp = section => ({revision:section.revision,measuredAt:section.measuredAt});
export function primaryBundleObservation(rows,currentSurface) {
  const candidates=rows.filter(row=>row.surface===currentSurface&&row.route==='subpath'&&row.status==='measured'&&row.minify!==false&&row.peerPolicy!=='included');
  if(currentSurface==='web') return candidates.find(row=>row.cssPolicy==='explicit-web-css')??
    candidates.find(row=>row.selection==='stylesheet')??candidates[0]??null;
  return candidates.find(row=>row.cssPolicy==='automatic-browser-css')??candidates.find(row=>row.cssPolicy==='explicit-web-css')??candidates[0]??null;
}
export function projectComponentInsights(graph, measurements, unit, currentSurface, exampleCount, origins={}) {
  const owner = graph.components.find(candidate => candidate.id === unit);
  if (!owner || !unit.startsWith('component:')) return null;
  const surfaces = Object.values(documentationFrameworks).map(({surface,label})=>({
    id:surface,label,entrypoints:[...new Set(owner.surfaces[surface]?.publicEntrypoints ?? [])].sort(),
  }));
  if (!surfaces.some(surface=>surface.id===currentSurface && surface.entrypoints.length)) return null;
  const source = measurements.source?.components?.find(row=>row.component===unit);
  const history = measurements.history?.components?.find(row=>row.component===unit);
  const bundles = measurements.bundles?.rows.filter(row=>row.component===unit) ?? [];
  return {
    unit,title:owner.title ?? owner.name,surface:currentSurface,exampleCount,surfaces,
    source:source?{...source,...stamp(measurements.source),basis:origins.source??'reviewed',unknownPaths:measurements.source.unknownPaths}:null,
    bundles:bundles.length?{...stamp(measurements.bundles),basis:origins.bundles??'reviewed',rows:bundles}:null,
    primaryBundle:primaryBundleObservation(bundles,currentSurface),
    history:history?{...history,...stamp(measurements.history),basis:'reviewed',baseRevision:measurements.history.baseRevision}:null,
  };
}
