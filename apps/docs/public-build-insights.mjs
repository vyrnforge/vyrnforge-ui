import { readPublicMeasurements } from './component-insights.mjs';

export async function readDocumentationMeasurements(root) {
  return { measurements: await readPublicMeasurements(root), origins: {} };
}
