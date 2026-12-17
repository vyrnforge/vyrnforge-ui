import { useEffect, useId, useState } from 'react';
import { scenarioLabel, scenarioKey, selectScenario, outputBytes, compareRoutes, deltaLabel, fixtureLines, readableBytes, statusLabel, groupLabel, frameworkObservations } from '../../../../../component-insights-analysis.mjs';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Link } from '@vyrnforge/react/link';
import { ReferenceTable } from './ReferenceTable.tsx';

type Stamp = { revision: string; measuredAt: string; basis?: 'committed-source' | 'documentation-build' | 'reviewed' };
type Coverage = 'measured' | 'partial' | 'notApplicable';
type Counts = { files: number; sloc: number | null; bytes: number; lineStatus: Coverage; byteStatus: Coverage; unavailableLineFiles: number; unknownByteFiles: number };
type SourceGroup = Counts & {dimension:'surface'|'category';id:string};
type Contribution = {id:string;bytes:number};
type Bundle = { component:string; surface: string; route: string; selection: string; cssPolicy: string; peerPolicy: string; exports: string[]; status: string;
  jsBytes: number | null; jsGzipBytes: number | null; jsBrotliBytes: number | null; cssBytes: number | null; cssGzipBytes: number | null; cssBrotliBytes: number | null;
  scenarioId?:string;scenarioVersion?:number;minify?:boolean;imports?:{specifier:string;exports:string[]}[];stylesheets?:string[];
  composition?:{javascript:Contribution[];css:Contribution[]}|null };
export interface ComponentInsightsModel {
  unit: string; title: string; surface: string; exampleCount: number; libraryHref: string;
  surfaces: { id: string; label: string; entrypoints: string[] }[];
  source: (Stamp & Counts & {unknownPaths:number;breakdown?:SourceGroup[]}) | null;
  bundles: (Stamp & { rows: Bundle[] }) | null;
  primaryBundle: Bundle | null;
  history: (Stamp & { baseRevision: string; status: string; baseSloc: number | null; headSloc: number | null; deltaSloc: number | null }) | null;
}
type Encoding='raw'|'gzip'|'brotli';
type ComparedOutputs={javascript:number;css:number};
type Comparison={root:ComparedOutputs;subpath:ComparedOutputs;javascriptDelta:number;cssDelta:number};
type FrameworkRow={surface:ComponentInsightsModel['surfaces'][number];selected:Bundle|null;source:SourceGroup|null;status:string};
const count = new Intl.NumberFormat('en');
const value = (n:number|null) => n===null?'Unavailable':count.format(n);
const bytes = (n:number|null) => n===null?'Unavailable':count.format(n)+' B';
const sections=[['overview','Overview'],['bundle','Bundle analysis'],['dependencies','Dependencies'],['source','Source architecture'],['frameworks','Framework comparison'],['history','History & evolution'],['evidence','Quality & evidence']];
function Revision({sha}:{sha:string}) {
  return <Link href={'https://github.com/vyrnforge/vyrnforge-ui/commit/'+sha}><Code>{sha.slice(0,12)}</Code></Link>;
}
function Provenance({stamp}:{stamp:Stamp}) {
  const basis=stamp.basis==='documentation-build'?'Documentation-build preview (not a packed release benchmark)':stamp.basis==='committed-source'?'Committed component implementation source':'Reviewed public snapshot';
  return <Text as="p" variant="caption" tone="secondary">{basis} · <time dateTime={stamp.measuredAt}>{stamp.measuredAt.slice(0,10)} UTC</time> · revision <Revision sha={stamp.revision} />.</Text>;
}
function Metric({label,observation,detail}:{label:string;observation:string;detail:string}) {
  return <div className="vf-docs-insight-metric"><dt>{label}</dt><dd><span className="vf-docs-insight-value">{observation}</span><Text as="span" variant="caption" tone="secondary">{detail}</Text></dd></div>;
}
function Missing({label}:{label:string}) {
  return <Text as="p" variant="body-sm" tone="secondary">{label}</Text>;
}
function Bar({label,n,max,unit='bytes',series}:{label:string;n:number;max:number;unit?:'bytes'|'lines'|'files';series?:'root'|'subpath'}) {
  const exact=unit==='bytes'?bytes(n):value(n)+' '+unit;
  return <div className="vf-docs-insight-bar" data-vf-insight-series={series}><span>{label}</span><meter aria-label={label} aria-valuetext={exact} min={0} max={Math.max(1,max)} value={n}/><span>{exact}</span></div>;
}
function DependencyComposition({row}:{row:Bundle|null}) {
  if(!row?.composition) return <Missing label="Retained input attribution is not published for this scenario." />;
  return <>
    <Text as="p" variant="body-sm" tone="secondary">Raw emitted output by retained package group, not declared dependencies. Compression cannot be attributed to individual inputs. Unknown package identities are grouped; unattributed output includes bundler overhead.</Text>
    {(['javascript','css'] as const).map(kind=>{
      const groups=row.composition?.[kind]??[];
      const total=kind==='javascript'?row.jsBytes:row.cssBytes;
      return <div key={kind} className="vf-docs-insight-chart">
        <strong>{kind==='javascript'?'JavaScript':'CSS'} · {bytes(total)}</strong>
        {kind==='javascript'&&row.selection==='stylesheet'?<Missing label="JavaScript not selected in this stylesheet fixture." />:groups.length?groups.slice().sort((a,b)=>b.bytes-a.bytes).map(group=><Bar key={group.id} label={groupLabel(group.id)} n={group.bytes} max={total??1}/>):<Missing label="No retained output bytes." />}
      </div>;
    })}
  </>;
}
function AdoptionCost({insights,prefix}:{insights:ComponentInsightsModel;prefix:string}) {
  const id=useId(),rows=insights.bundles?.rows??[];
  const [surface,setSurface]=useState(insights.surface);
  const [selected,setSelected]=useState('');
  const [encoding,setEncoding]=useState<Encoding>('gzip');
  const candidates=rows.filter(row=>row.surface===surface);
  const row=selectScenario(rows,surface,selected,insights.primaryBundle) as Bundle|null;
  const output=outputBytes(row,encoding) as {javascript:number|null;css:number|null};
  const comparison=compareRoutes(rows,row,encoding) as Comparison|null;
  const format=encoding==='raw'?(row?.minify===false?'non-minified':'minified'):encoding;
  const fixture=fixtureLines(row) as string[]|null;
  const cssReduction=comparison&&comparison.root.css>0&&comparison.cssDelta<0?(-comparison.cssDelta/comparison.root.css*100).toFixed(1):null;
  return <>
    <section id={prefix+'-overview'} className="vf-docs-insight-adoption vf-docs-insight-anchor" aria-label="Measured adoption footprint">
      <div className="vf-docs-insight-section-heading"><Text as="h3" variant="heading-sm">Adoption footprint</Text><Text as="p" variant="caption" tone="secondary">Select the exact consumer fixture</Text></div>
      <div className="vf-docs-insight-controls">
        <div className="vf-docs-insight-field"><label htmlFor={id+'-integration'}>Integration</label><NativeSelect id={id+'-integration'} value={surface} onChange={event=>{setSurface(event.currentTarget.value);setSelected('');}}>
          {insights.surfaces.filter(item=>item.entrypoints.length>0).map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
        </NativeSelect></div>
        <div className="vf-docs-insight-field"><label htmlFor={id+'-scenario'}>Import scenario</label><NativeSelect id={id+'-scenario'} value={row?scenarioKey(row):''} disabled={!candidates.length} onChange={event=>setSelected(event.currentTarget.value)}>
          {!candidates.length&&<option value="">No published observations</option>}
          {candidates.map(item=><option key={scenarioKey(item)} value={scenarioKey(item)}>{scenarioLabel(item)}{item.status!=='measured'?' · '+statusLabel(item.status):''}</option>)}
        </NativeSelect></div>
        <div className="vf-docs-insight-field"><label htmlFor={id+'-format'}>Output format</label><NativeSelect id={id+'-format'} value={encoding} onChange={event=>setEncoding(event.currentTarget.value as Encoding)}>
          <option value="gzip">Gzip</option><option value="brotli">Brotli</option><option value="raw">Raw output</option>
        </NativeSelect></div>
      </div>
      <div className="vf-docs-insight-result">
        <dl className="vf-docs-insight-metrics" data-vf-docs-size-headline aria-live="polite">
          <Metric label={'JavaScript · '+format} observation={row?.selection==='stylesheet'?'Not selected':readableBytes(output.javascript)} detail={bytes(output.javascript)} />
          <Metric label={'CSS · '+format} observation={readableBytes(output.css)} detail={bytes(output.css)} />
          <Metric label="Covered source lines" observation={value(insights.source?.sloc??null)} detail={insights.source?insights.source.lineStatus+' lexical coverage · all surfaces':'Owned implementation'} />
        </dl>
        {row?<div className="vf-docs-insight-scenario-context"><span data-vf-insight-status={row.status}>{statusLabel(row.status)}</span><Text as="p" variant="caption" tone="secondary">{scenarioLabel(row)}</Text></div>:<Missing label="No measured fixture for this integration." />}
        {comparison?<section className="vf-docs-insight-comparison" aria-label="Compatible import comparison">
          <div className="vf-docs-insight-section-heading"><div><Text as="h3" variant="heading-sm">Compare import routes</Text><Text as="p" variant="caption" tone="secondary">Matching exports, build, CSS and peer policy · {format} output.</Text></div>{cssReduction!==null&&<div className="vf-docs-insight-finding"><strong>{cssReduction}%</strong><span>less CSS via subpath</span></div>}</div>
          <div className="vf-docs-insight-chart-grid">{(['javascript','css'] as const).map(kind=><div key={kind} className="vf-docs-insight-chart">
            <strong>{kind==='javascript'?'JavaScript':'CSS'}</strong>
            {(['root','subpath'] as const).map(route=><Bar key={route} series={route} label={route==='root'?'Package root':'Component subpath'} n={comparison[route][kind]} max={Math.max(comparison.root[kind],comparison.subpath[kind])}/>)}
            <Text as="p" variant="body-sm">{deltaLabel(kind==='javascript'?comparison.javascriptDelta:comparison.cssDelta)}</Text>
          </div>)}</div>
          <Text as="p" variant="caption" tone="secondary">Observed fixture differences, not universal application savings.</Text>
        </section>:<Missing label="No compatible measured root/subpath pair for this selection." />}
        {fixture?<div className="vf-docs-insight-fixture"><Text as="p" variant="label-md">Exact measured fixture</Text><CodeBlock dir="ltr" tabIndex={0}>{fixture.join('\n')}</CodeBlock><Text as="p" variant="caption" tone="secondary">Retained-export benchmark, not a complete running application.</Text></div>:row&&<Text as="p" variant="body-sm"><Code dir="ltr">{row.exports.join(', ')||'Stylesheet only'}</Code> · Exact fixture specifiers are absent in this older snapshot.</Text>}
        {row&&insights.bundles&&<Provenance stamp={insights.bundles} />}
      </div>
    </section>
    <section id={prefix+'-bundle'} className="vf-docs-insight-section vf-docs-insight-anchor" aria-label="Bundle analysis">
      <Text as="h3" variant="heading-sm">Bundle analysis</Text>
      <Text as="h4" variant="heading-sm">Consumer bundle scenarios</Text>
      <Text as="p" variant="body-sm" tone="secondary">Compare exact observations for the selected integration. Raw means emitted output before compression; minification and peer inclusion are fixture properties. Compressed totals sum separately emitted files.</Text>
      {candidates.length?<ReferenceTable label="Component bundle observations" columns={['Scenario','JavaScript','CSS','Status']} rows={candidates.map(item=>{
        const v=outputBytes(item,encoding) as {javascript:number|null;css:number|null};
        return {key:scenarioKey(item),cells:[<Flow gap="xs">{scenarioLabel(item)}<Code dir="ltr">{item.exports.join(', ')||'Stylesheet'}</Code><Text as="span" variant="caption" tone="secondary">{item.route}</Text></Flow>,bytes(v.javascript),bytes(v.css),statusLabel(item.status)]};
      })}/>:<Missing label="No public bundle measurements for this integration." />}
      {row&&<details className="vf-docs-source-disclosure"><summary>Selected scenario: all output formats</summary><ReferenceTable label="Selected output bytes" columns={['Format','JavaScript','CSS']} rows={(['raw','gzip','brotli'] as const).map(kind=>{
        const v=outputBytes(row,kind) as {javascript:number|null;css:number|null};
        return {key:kind,cells:[kind==='raw'?'Raw':kind==='gzip'?'Gzip':'Brotli',bytes(v.javascript),bytes(v.css)]};
      })}/></details>}
    </section>
    <section id={prefix+'-dependencies'} className="vf-docs-insight-section vf-docs-insight-anchor" aria-label="Dependency intelligence">
      <Text as="h3" variant="heading-sm">Dependencies</Text>
      <DependencyComposition row={row}/>
    </section>
  </>;
}
function SourceArchitecture({source}:{source:ComponentInsightsModel['source']}) {
  const id=useId();
  const [dimension,setDimension]=useState<'surface'|'category'>('surface');
  const [metric,setMetric]=useState<'sloc'|'bytes'|'files'>('sloc');
  if(!source) return <Missing label="Component source measurements are not published." />;
  const groups=source.breakdown?.filter(group=>group.dimension===dimension)??[];
  const maximum=Math.max(1,...groups.map(group=>group[metric]??0));
  return <>
    <dl className="vf-docs-insight-metrics">
      <Metric label="Covered lexical SLOC" observation={value(source.sloc)} detail={source.lineStatus+' line coverage'}/>
      <Metric label="Known admitted files" observation={value(source.files)} detail="Owned implementation"/>
      <Metric label="Covered authored bytes" observation={readableBytes(source.bytes)} detail={bytes(source.bytes)}/>
    </dl>
    <Provenance stamp={source}/>
    <Text as="p" variant="body-sm" tone="secondary">Exclusive authored ownership only. Shared dependency exposure is non-additive and excluded. Source size is not runtime performance or quality.</Text>
    {source.breakdown?<><div className="vf-docs-insight-controls vf-docs-insight-controls-two">
      <div className="vf-docs-insight-field"><label htmlFor={id+'-dimension'}>Group by</label><NativeSelect id={id+'-dimension'} value={dimension} onChange={event=>setDimension(event.currentTarget.value as 'surface'|'category')}><option value="surface">Exclusive integration</option><option value="category">Implementation role</option></NativeSelect></div>
      <div className="vf-docs-insight-field"><label htmlFor={id+'-source-metric'}>Metric</label><NativeSelect id={id+'-source-metric'} value={metric} onChange={event=>setMetric(event.currentTarget.value as 'sloc'|'bytes'|'files')}><option value="sloc">Lexical SLOC</option><option value="bytes">Authored bytes</option><option value="files">Files</option></NativeSelect></div>
    </div><div className="vf-docs-insight-chart">{groups.map(group=>group[metric]===null?<Text key={group.id} as="p" variant="body-sm">{groupLabel(group.id)} · Unavailable</Text>:<Bar key={group.id} label={groupLabel(group.id)} n={group[metric] as number} max={maximum} unit={metric==='sloc'?'lines':metric}/>)}</div>
    <details className="vf-docs-source-disclosure"><summary>Exact source counts and coverage</summary><ReferenceTable label="Source ownership observations" columns={['Group','SLOC','Files','Bytes','Coverage']} rows={groups.map(group=>({key:group.id,cells:[groupLabel(group.id),value(group.sloc),value(group.files),bytes(group.bytes),group.lineStatus+' lines / '+group.byteStatus+' bytes']}))}/></details></>:<Missing label="Exclusive breakdown is unavailable in this older reviewed snapshot." />}
    <Text as="p" variant="caption" tone="secondary">{value(source.unknownPaths)} unclassified repository paths; {value(source.unavailableLineFiles)} owned files without line coverage; {value(source.unknownByteFiles)} without byte coverage. Covered subtotals can be partial.</Text>
  </>;
}
export function ComponentInsightsPanel({insights}:{insights:ComponentInsightsModel}) {
  const prefix='vf-insights-'+insights.unit.replace(':','-');
  const [section,setSection]=useState('overview');
  useEffect(()=>{
    const sync=()=>{const target=window.location.hash.slice(1);setSection(sections.find(([id])=>target===prefix+'-'+id)?.[0]??'overview');};
    sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync);
  },[prefix]);
  const current=insights.surfaces.find(surface=>surface.id===insights.surface);
  const frameworkRows=frameworkObservations(insights) as FrameworkRow[];
  const {source,history}=insights;
  return <Flow as="section" gap="lg" className="vf-docs-workspace-reference vf-docs-component-insights" data-vf-docs-component-insights={insights.unit} aria-label={insights.title+' insights'}>
    <Flow gap="xs" className="vf-docs-insight-intro">
      <div className="vf-docs-insight-eyebrow"><Text as="p" variant="overline" tone="secondary">Component intelligence</Text><span>{current?.label}</span></div>
      <Text as="h2" variant="heading-lg">{insights.title} insights</Text>
      <Text as="p" variant="body-sm" tone="secondary">Understand the cost of adopting {insights.title}: imports, dependencies and implementation evidence.</Text>
    </Flow>
    <nav className="vf-docs-insight-nav" aria-label="Component intelligence sections">{sections.map(([id,label])=><Link key={id} href={'#'+prefix+'-'+id} aria-current={section===id?'location':undefined}>{label}</Link>)}</nav>
    <AdoptionCost key={insights.unit+':'+insights.surface} insights={insights} prefix={prefix}/>
    <section id={prefix+'-source'} className="vf-docs-insight-section vf-docs-insight-anchor" aria-label="Source architecture">
      <Text as="h3" variant="heading-sm">Source architecture</Text>
      <Text as="h4" variant="heading-sm">Measured implementation footprint</Text>
      <SourceArchitecture key={insights.unit} source={source}/>
    </section>
    <section id={prefix+'-frameworks'} className="vf-docs-insight-section vf-docs-insight-anchor" aria-label="Framework comparison">
      <Text as="h3" variant="heading-sm">Framework comparison</Text>
      <Text as="h4" variant="heading-sm">Framework availability</Text>
      <Text as="p" variant="body-sm"><strong>Declared surfaces</strong>: {frameworkRows.filter(item=>item.surface.entrypoints.length>0).length} / {frameworkRows.length}. Separate fixtures below are not ranked: CSS and peer policies may differ.</Text>
      <ReferenceTable label="Framework observations" columns={['Integration','Fixture · gzip','JS','CSS','Exclusive SLOC','Coverage']} rows={frameworkRows.map(item=>{
        const output=outputBytes(item.selected,'gzip') as {javascript:number|null;css:number|null};
        return {key:item.surface.id,cells:[item.surface.label,item.selected?scenarioLabel(item.selected):'No fixture',bytes(output.javascript),bytes(output.css),value(item.source?.sloc??null),item.status]};
      })}/>
      {current&&<details className="vf-docs-source-disclosure"><summary>View {current.label} entrypoints</summary><Flow gap="xs">{current.entrypoints.map(entrypoint=><Code key={entrypoint} dir="ltr">{entrypoint}</Code>)}</Flow></details>}
      <Text as="p" variant="caption" tone="secondary">Declarations are not verified support, maturity or package publication. Exclusive source excludes shared implementation.</Text>
    </section>
    <section id={prefix+'-history'} className="vf-docs-insight-section vf-docs-insight-anchor" aria-label="History and evolution">
      <Text as="h3" variant="heading-sm">History &amp; evolution</Text>
      <Text as="h4" variant="heading-sm">Implementation history</Text>
      {history?<><Provenance stamp={history}/><Text as="p" variant="body-sm">Base <Revision sha={history.baseRevision}/> → head <Revision sha={history.revision}/></Text>
        {history.status==='measured'&&history.baseSloc!==null&&history.headSloc!==null?<><Bar label="Baseline lexical SLOC" n={history.baseSloc} max={Math.max(history.baseSloc,history.headSloc)} unit="lines"/><Bar label="Head lexical SLOC" n={history.headSloc} max={Math.max(history.baseSloc,history.headSloc)} unit="lines"/><Text as="p">Change: {history.deltaSloc!==null&&history.deltaSloc>0?'+':''}{value(history.deltaSloc)} lines{history.baseSloc>0&&history.deltaSloc!==null?' · '+(history.deltaSloc/history.baseSloc*100).toFixed(1)+'%':''}.</Text></>:<Missing label="No compatible lexical comparison."/>}</>:<Missing label="No comparable public historical observations. Trends are not inferred."/>}
    </section>
    <section id={prefix+'-evidence'} className="vf-docs-insight-section vf-docs-insight-anchor" aria-label="Quality and evidence">
      <Text as="h3" variant="heading-sm">Quality &amp; evidence</Text>
      <Text as="p" variant="body-sm">Measurement provenance is shown with each observation. Component-level accessibility, browser, keyboard, framework integration, SSR and packed-artifact results are not yet projected as revision-scoped public evidence.</Text>
      <Text as="p" variant="caption" tone="secondary">No quality score or compliance claim is inferred from bundle size, source size or framework declarations.</Text>
      <Link href={insights.libraryHref}>Compare library-wide insights</Link>
    </section>
  </Flow>;
}
