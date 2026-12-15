import { selectScenario,scenarioKey } from './component-insights-analysis.mjs';
import { scenarioOptions,renderNativeAdoption,renderNativeDependencies,renderNativeBundleRows } from './native-insights-adoption.mjs';
// Progressive enhancement only: the HTML contains a measured default and exact
// static observations without scripting. Only validated public projection data
// is embedded; all generated text is escaped by the shared native renderer.
for(const section of document.querySelectorAll('[data-vf-docs-component-insights]')) {
  const payload=section.querySelector('[data-vf-insight-payload]');
  const controls=section.querySelector('[data-vf-insight-controls]');
  const integration=section.querySelector('[data-vf-insight-integration]');
  const scenario=section.querySelector('[data-vf-insight-scenario]');
  const encoding=section.querySelector('[data-vf-insight-encoding]');
  const result=section.querySelector('[data-vf-insight-result]');
  const dependencies=section.querySelector('[data-vf-insight-dependencies]');
  const table=section.querySelector('[data-vf-insight-bundle-rows]');
  if(!payload||!controls||!integration||!scenario||!encoding||!result||!dependencies||!table) continue;
  let insights;
  try { insights=JSON.parse(payload.textContent); } catch { continue; }
  const rows=insights.bundles?.rows??[];
  function update(reset=false) {
    const row=selectScenario(rows,integration.value,reset?'':scenario.value,insights.primaryBundle);
    if(reset) scenario.innerHTML=scenarioOptions(rows,integration.value,row);
    scenario.disabled=!row;
    if(row) scenario.value=scenarioKey(row);
    result.innerHTML=renderNativeAdoption(insights,row,encoding.value);
    dependencies.innerHTML=renderNativeDependencies(row);
    table.innerHTML=renderNativeBundleRows(insights,integration.value,encoding.value);
  }
  integration.addEventListener('change',()=>update(true));
  scenario.addEventListener('change',()=>update());
  encoding.addEventListener('change',()=>update());
  update(true);
  controls.hidden=false;
  const nav=[...section.querySelectorAll('.vf-docs-insight-nav a')];
  const updateLocation=()=>{const active=nav.find(link=>link.hash===location.hash)??nav[0];for(const link of nav){if(link===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}};
  window.addEventListener('hashchange',updateLocation);updateLocation();
}
