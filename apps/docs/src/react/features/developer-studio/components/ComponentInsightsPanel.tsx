import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code } from '@vyrnforge/react/code';
import { Link } from '@vyrnforge/react/link';
import { ReferenceTable } from './ReferenceTable.tsx';

type Stamp = { revision: string; measuredAt: string; basis?: 'committed-source' | 'documentation-build' | 'reviewed' };
type Coverage = 'measured' | 'partial' | 'notApplicable';
type Counts = { files: number; sloc: number | null; bytes: number; lineStatus: Coverage; byteStatus: Coverage; unknownPaths: number; unavailableLineFiles: number; unknownByteFiles: number };
type Bundle = { surface: string; route: string; selection: string; cssPolicy: string; peerPolicy: string; exports: string[]; status: string;
  jsBytes: number | null; jsGzipBytes: number | null; jsBrotliBytes: number | null; cssBytes: number | null; cssGzipBytes: number | null; cssBrotliBytes: number | null };
export interface ComponentInsightsModel {
  unit: string; title: string; surface: string; exampleCount: number; libraryHref: string;
  surfaces: { id: string; label: string; entrypoints: string[] }[];
  source: (Stamp & Counts) | null;
  bundles: (Stamp & { rows: Bundle[] }) | null;
  primaryBundle: Bundle | null;
  history: (Stamp & { baseRevision: string; status: string; baseSloc: number | null; headSloc: number | null; deltaSloc: number | null }) | null;
}
const count = new Intl.NumberFormat('en');
const value = (n: number | null) => n === null ? 'Unavailable' : count.format(n);
const bytes = (n: number | null) => n === null ? 'Unavailable' : count.format(n) + ' B';
function Revision({sha}: {sha:string}) {
  return <Link href={'https://github.com/vyrnforge/vyrnforge-ui/commit/'+sha}><Code>{sha.slice(0,12)}</Code></Link>;
}
function Provenance({stamp}: {stamp:Stamp}) {
  const basis = stamp.basis==='documentation-build'?'Documentation-build preview (not a packed release benchmark)':stamp.basis==='committed-source'?'Committed public source':'Reviewed public snapshot';
  return <Text as="p" variant="body-sm" tone="secondary">{basis} · <time dateTime={stamp.measuredAt}>{stamp.measuredAt.slice(0,10)} UTC</time> · revision <Revision sha={stamp.revision} />.</Text>;
}
function Metric({label,observation,detail}: {label:string;observation:string;detail:string}) {
  return <div className="vf-docs-insight-metric">
    <dt>{label}</dt><dd><span className="vf-docs-insight-value">{observation}</span><Text as="span" variant="caption" tone="secondary">{detail}</Text></dd>
  </div>;
}
function Missing({label}: {label:string}) {
  return <div className="vf-docs-insight-unavailable"><Text as="strong" variant="label-md">{label}</Text><Text as="span" variant="body-sm" tone="secondary">Not published</Text></div>;
}
function ByteSeries({raw,gzip,brotli}: {raw:number|null;gzip:number|null;brotli:number|null}) {
  return <dl className="vf-docs-insight-byte-series"><div><dt>Raw</dt><dd>{bytes(raw)}</dd></div><div><dt>Gzip</dt><dd>{bytes(gzip)}</dd></div><div><dt>Brotli</dt><dd>{bytes(brotli)}</dd></div></dl>;
}
export function ComponentInsightsPanel({insights}: {insights:ComponentInsightsModel}) {
  const current = insights.surfaces.find(surface=>surface.id===insights.surface);
  const available = insights.surfaces.filter(surface=>surface.entrypoints.length).length;
  const {source,bundles,history,primaryBundle} = insights;
  return <Flow as="section" gap="lg" className="vf-docs-workspace-reference vf-docs-component-insights" data-vf-docs-component-insights={insights.unit} aria-label={insights.title+' insights'}>
    <Flow gap="xs" className="vf-docs-insight-intro">
      <Text as="p" variant="overline" tone="secondary">Component intelligence · {current?.label}</Text>
      <Text as="h2" variant="heading-lg">{insights.title} insights</Text>
      <Text as="p" variant="body-sm" tone="secondary">See the measured cost of using this component. Bundle sizes describe a specific minified import, not the current playground configuration or the cost of an entire application.</Text>
    </Flow>
    <dl className="vf-docs-insight-metrics" data-vf-docs-size-headline>
      <Metric label="JavaScript · gzip" observation={primaryBundle?.selection==='stylesheet'?'Not selected':bytes(primaryBundle?.jsGzipBytes??null)} detail="Selected subpath import" />
      <Metric label="CSS · gzip" observation={bytes(primaryBundle?.cssGzipBytes??null)} detail="Styles emitted by that scenario" />
      <Metric label="Covered source lines" observation={value(source?.sloc??null)} detail={source?source.lineStatus+' lexical coverage':'Owned implementation'} />
    </dl>
    {primaryBundle && bundles && <Flow gap="xs">
      <Text as="p" variant="body-sm"><Code dir="ltr">{primaryBundle.exports.length?primaryBundle.exports.join(', '):'Stylesheet only'}</Code> · {current?.label} · subpath · {primaryBundle.cssPolicy} · {primaryBundle.peerPolicy==='external'?'React externalized in React scenarios':'Peer policy: '+primaryBundle.peerPolicy}</Text>
      <Provenance stamp={bundles} />
    </Flow>}
    <Flow gap="sm" className="vf-docs-insight-section">
      <Text as="h3" variant="heading-sm">Measured implementation footprint</Text>
      {source ? <>
        <Provenance stamp={source} />
        <dl className="vf-docs-insight-metrics">
          <Metric label="Covered lexical SLOC" observation={value(source.sloc)} detail={source.lineStatus+' line coverage'} />
          <Metric label="Known admitted files" observation={value(source.files)} detail="Owned implementation" />
          <Metric label="Covered authored bytes" observation={bytes(source.bytes)} detail={source.byteStatus+' byte coverage'} />
        </dl>
        <Text as="p" variant="caption" tone="secondary">{value(source.unknownPaths)} unclassified repository paths; {value(source.unavailableLineFiles)} owned files without line coverage; {value(source.unknownByteFiles)} without byte coverage. Covered subtotals are not complete totals when coverage is partial.</Text>
      </> : <Missing label="Component source size" />}
      <Text as="h3" variant="heading-sm">Consumer bundle scenarios</Text>
      {bundles ? <>
        <Provenance stamp={bundles} />
        <Text as="p" variant="body-sm" tone="secondary">Selected minified single-component scenarios. Compare root and subpath rows with the same selection and policy. React is externalized in React scenarios; other retained dependencies may contribute to the observed size. JavaScript and CSS are separate; compression totals are per emitted file, not combined transfer cost.</Text>
        <ReferenceTable label="Component bundle observations" columns={['Surface / route','Selection / exports','CSS / peer policy','JavaScript','CSS','Status']} rows={bundles.rows.map((row,index)=>({key:index,cells:[
          <Flow gap="xs">{insights.surfaces.find(s=>s.id===row.surface)?.label ?? row.surface}<Text as="span" variant="caption" tone="secondary">{row.route}</Text></Flow>,
          <Flow gap="xs">{row.selection}{row.exports.length>0&&<Code dir="ltr">{row.exports.join(', ')}</Code>}</Flow>,
          row.cssPolicy+' / '+row.peerPolicy,<ByteSeries raw={row.jsBytes} gzip={row.jsGzipBytes} brotli={row.jsBrotliBytes} />,<ByteSeries raw={row.cssBytes} gzip={row.cssGzipBytes} brotli={row.cssBrotliBytes} />,row.status
        ]}))} />
      </> : <Missing label="Component bundle measurements" />}
      <Text as="h3" variant="heading-sm">Implementation history</Text>
      {history ? <>
        <Provenance stamp={history} />
        <Text as="p" variant="body-sm">Base <Revision sha={history.baseRevision} /> → head <Revision sha={history.revision} /></Text>
        {history.status==='measured'?<dl className="vf-docs-insight-metrics">
          <Metric label="Base lexical SLOC" observation={value(history.baseSloc)} detail="Comparable source" />
          <Metric label="Head lexical SLOC" observation={value(history.headSloc)} detail="Comparable source" />
          <Metric label="Change" observation={history.deltaSloc!==null&&history.deltaSloc>0?'+'+value(history.deltaSloc):value(history.deltaSloc)} detail="Lexical SLOC difference" />
        </dl>:<Missing label="Compatible component comparison" />}
      </>:<Missing label="Component history" />}
      {(!source||!bundles||!history)&&<Text as="p" variant="caption" tone="secondary">Missing observations are not zero. Historical and packed-release measurements require a reviewed public snapshot. No private history is exposed.</Text>}
    </Flow>
    <Flow gap="sm" className="vf-docs-insight-section">
      <Text as="h3" variant="heading-sm">Framework availability</Text>
      <dl className="vf-docs-insight-metrics">
      <Metric label="Declared surfaces" observation={available+' / '+insights.surfaces.length} detail="Public entrypoint declarations" />
      <Metric label="Public entrypoints" observation={value(current?.entrypoints.length ?? null)} detail={current?.label ?? 'Current surface'} />
      <Metric label="Documented examples" observation={value(insights.exampleCount)} detail={current?.label ?? 'Current surface'} />
    </dl>
      <div className="vf-docs-insight-coverage" aria-hidden="true">{insights.surfaces.map(surface=><span key={surface.id} data-declared={surface.entrypoints.length?'true':'false'} />)}</div>
      <ul className="vf-docs-insight-surfaces" role="list">{insights.surfaces.map(surface=><li key={surface.id} data-current={surface.id===insights.surface?'true':undefined}>
        <Text as="span" variant="label-md">{surface.label}</Text>
        <Text as="span" variant="body-sm" tone="secondary">{surface.entrypoints.length?surface.entrypoints.length+' declared '+(surface.entrypoints.length===1?'entrypoint':'entrypoints'):'Not declared'}{surface.id===insights.surface?' · Current docs':''}</Text>
      </li>)}</ul>
      {current && <details className="vf-docs-source-disclosure"><summary>View {current.label} entrypoints</summary><Flow gap="xs">{current.entrypoints.map(entrypoint=><Code key={entrypoint} dir="ltr">{entrypoint}</Code>)}</Flow></details>}
      <Text as="p" variant="caption" tone="secondary">Declarations are not test evidence, framework maturity or package publication.</Text>
    </Flow>
    <Link href={insights.libraryHref}>Compare library-wide insights</Link>
  </Flow>;
}
