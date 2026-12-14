import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellHeader, AppShellBody, AppShellNavigation, AppShellMain } from '@vyrnforge/react/app-shell';
import { SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink } from '@vyrnforge/react/side-nav';
import { Button } from '@vyrnforge/react/button';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Input } from '@vyrnforge/react/input';
import { Skeleton } from '@vyrnforge/react/skeleton';
import { Text } from '@vyrnforge/react/text';
import { Flow, AutoGrid } from '@vyrnforge/react/layout';
import '@vyrnforge/web/styles.css';
import './app.css';

const pages = [
  ['overview', 'Overview', 'source'],
  ['components', 'Component Explorer', 'source'],
  ['packages', 'Package Explorer', 'distribution'],
  ['bundles', 'Bundle Analyzer', 'consumerBundle'],
  ['history', 'History & Revisions', 'change'],
  ['evidence', 'Evidence & Diagnostics', 'source'],
] as const;
type Page = typeof pages[number][0];
type Cell = string | number | boolean | null;
type Row = { key: string; values: Cell[]; detail: string | null };
type Table = { key: string; title: string; columns: string[]; rows: Row[] };
type View = { title: string; description: string; metrics: { label: string; value: Cell; unit: string; status: string }[]; tables: Table[] };
type Attempt = { attemptId: string; kind: string; status: string; commitSha: string; baseSha: string | null; timestamps: string[] };
type AttemptPage = { entries: Attempt[]; nextAfter: string | null; at: string };
const kinds = ['source', 'distribution', 'consumerBundle', 'change', 'captureFailure'];
const number = new Intl.NumberFormat('en-US');
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const display = (v: Cell | undefined) => v == null ? 'Unavailable' : typeof v === 'number' ? number.format(v) : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v;
const currentPage = (): Page => pages.find(x => '#' + x[0] === location.hash)?.[0] ?? 'overview';

async function get<T>(url: string, code: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, cache: 'no-store', credentials: 'omit', headers: { 'x-vf-insights-session': code } });
  if (!response.ok) throw new Error(response.status === 403 ? 'Access refused. Check the current session code.' : 'Unable to read verified history.');
  return await response.json() as T;
}
function Busy({ label }: { label: string }) {
  return <Flow gap="sm" aria-busy="true"><Text as="p" role="status">{label}</Text><Skeleton animation="none" shape="block" className="loading-block" /></Flow>;
}
function DataTable({ table, onDetail }: { table: Table; onDetail: (key: string) => void }) {
  const titleId = useId(), filterId = useId();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ index: number; direction: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);
  const rows = useMemo(() => {
    const search = query.toLowerCase().trim();
    const result = table.rows.filter(r => !search || r.values.some(v => display(v).toLowerCase().includes(search)));
    if (sort) result.sort((a, b) => {
      const x = a.values[sort.index], y = b.values[sort.index];
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
      return sort.direction * (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(display(x), display(y)));
    });
    return result;
  }, [table.rows, query, sort]);
  const last = Math.max(0, Math.ceil(rows.length / 20) - 1), visible = Math.min(page, last);
  const details = table.rows.some(r => r.detail !== null);
  return <section className="panel" aria-labelledby={titleId}>
    <Flow gap="md">
      <div className="table-heading"><Text as="h2" id={titleId} variant="heading-md">{table.title}</Text>
        <label htmlFor={filterId}>Filter rows</label><Input id={filterId} value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} /></div>
      {rows.length === 0 ? <p role="status">{table.rows.length ? 'No matching rows.' : 'No observations available for this scope.'}</p> :
        <div className="table-scroll" role="region" aria-labelledby={titleId} tabIndex={0}>
          <table><thead><tr>{table.columns.map((col, i) => <th key={i} scope="col" aria-sort={sort?.index === i ? (sort.direction === 1 ? 'ascending' : 'descending') : 'none'}>
            <Button onClick={() => { setSort({ index: i, direction: sort?.index === i && sort.direction === 1 ? -1 : 1 }); setPage(0); }}>{col}{sort?.index === i ? (sort.direction === 1 ? ' ↑' : ' ↓') : ''}</Button>
          </th>)}{details && <th scope="col">Detail</th>}</tr></thead>
          <tbody>{rows.slice(visible * 20, visible * 20 + 20).map(r => <tr key={r.key}>{r.values.map((v, i) => i === 0 ? <th key={i} scope="row">{display(v)}</th> : <td key={i} className={typeof v === 'number' ? 'numeric' : undefined}>{display(v)}</td>)}
            {details && <td>{r.detail !== null && <Button aria-label={'Inspect ' + display(r.values[0])} onClick={() => { if (r.detail !== null) onDetail(r.detail); }}>Inspect</Button>}</td>}</tr>)}</tbody></table>
        </div>}
      <div className="row"><span role="status">{rows.length ? number.format(visible * 20 + 1) + '–' + number.format(Math.min(rows.length, visible * 20 + 20)) : '0'} of {number.format(rows.length)} rows</span>
        <Button disabled={visible === 0} onClick={() => setPage(visible - 1)}>Previous</Button><Button disabled={visible >= last} onClick={() => setPage(visible + 1)}>Next</Button></div>
    </Flow>
  </section>;
}

function Workspace({ code, lock }: { code: string; lock: () => void }) {
  const [page, setPage] = useState<Page>(currentPage);
  const [theme, setTheme] = useState('system');
  const [evidenceKind, setEvidenceKind] = useState('source');
  const [queryMode, setQueryMode] = useState('kind');
  const [revision, setRevision] = useState('');
  const [base, setBase] = useState('');
  const [head, setHead] = useState('');
  const [custom, setCustom] = useState('');
  const [cursor, setCursor] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<AttemptPage | null>(null);
  const [choice, setChoice] = useState('');
  const [detail, setDetail] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [listState, setListState] = useState('loading');
  const [viewState, setViewState] = useState('idle');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const entry = pages.find(x => x[0] === page) ?? pages[0];
  const kind = page === 'evidence' ? evidenceKind : entry[2];
  const selected = attempts?.entries.find(x => x.attemptId === choice);
  useEffect(() => {
    const change = () => { setPage(currentPage()); setChoice(''); setDetail(null); setCursor(null); setCustom(''); setQueryMode('kind'); heading.current?.focus(); };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => { document.documentElement.dataset.vfTheme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme; };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => {
    const c = new AbortController();
    setListState('loading'); setAttempts(null); setChoice(''); setDetail(null); setError('');
    const p = new URLSearchParams(custom || ('kind=' + kind));
    if (cursor) p.set('after', cursor);
    get<AttemptPage>('/api/attempts?' + p, code, c.signal).then(data => {
      if (c.signal.aborted) return;
      setAttempts(data); setListState('ready');
    }).catch((err: unknown) => { if (!c.signal.aborted) { setError(err instanceof Error ? err.message : 'Read failed'); setListState('error'); } });
    return () => c.abort();
  }, [code, kind, cursor, custom, reload]);
  useEffect(() => {
    const c = new AbortController();
    setView(null); setViewState(choice ? 'loading' : 'idle');
    if (choice) {
      const p = new URLSearchParams({ id: choice, page });
      if (detail !== null) p.set('detail', detail);
      get<{ view: View | null }>('/api/view?' + p, code, c.signal).then(data => {
        if (c.signal.aborted) return;
        setView(data.view); setViewState('ready');
      }).catch(() => { if (!c.signal.aborted) setViewState('error'); });
    }
    return () => c.abort();
  }, [code, page, choice, detail, reload]);
  function search(event: FormEvent) {
    event.preventDefault();
    const p = queryMode === 'revision' ? new URLSearchParams({revision: revision.trim()}) :
      queryMode === 'comparison' ? new URLSearchParams({base: base.trim(), head: head.trim()}) : new URLSearchParams({kind});
    setCursor(null); setCustom(p.toString()); setReload(n => n + 1);
  }
  function clearQuery() { setCustom(''); setCursor(null); setChoice(''); setDetail(null); }
  return <AppShell>
    <AppShellHeader className="topbar"><div className="brand"><Text as="strong" variant="heading-md">VyrnForge Insights</Text><span>Internal engineering intelligence</span></div>
      <div className="row"><span className="private-label">Private · Offline</span><label htmlFor="theme">Theme</label><NativeSelect id="theme" value={theme} onChange={e => setTheme(e.target.value)}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></NativeSelect><Button onClick={lock}>Lock</Button></div>
    </AppShellHeader>
    <AppShellBody className="insights-body">
      <AppShellNavigation className="sidebar"><SideNav aria-label="Insights destinations"><SideNavGroup><SideNavGroupLabel>Engineering</SideNavGroupLabel><SideNavList>{pages.map(([id, label]) => <SideNavItem key={id}><SideNavLink href={'#' + id} current={page === id}>{label}</SideNavLink></SideNavItem>)}</SideNavList></SideNavGroup></SideNav>
      <p className="side-note">Read-only verified history. No collectors, network refresh, or writes.</p></AppShellNavigation>
      <AppShellMain className="workspace">
        <Flow gap="lg">
          <header><p className="eyebrow">Insights / {entry[1]}</p><h1 ref={heading} tabIndex={-1}>{entry[1]}</h1><p className="muted">Select a stored attempt. Remote freshness is unknown in offline mode.</p></header>
          <section className="panel" aria-label="History selection"><Flow gap="md">
            <div className="row"><strong>Stored history</strong><Button onClick={() => { clearQuery(); setReload(n => n + 1); }}>Reload pinned data</Button></div>
            {page === 'evidence' && <div className="field"><label htmlFor="kind">Measurement kind</label><NativeSelect id="kind" value={evidenceKind} onChange={e => { setEvidenceKind(e.target.value); clearQuery(); }}>{kinds.map(x => <option key={x}>{x}</option>)}</NativeSelect></div>}
            <form onSubmit={search} className="query-form"><div className="field"><label htmlFor="mode">Find attempts by</label><NativeSelect id="mode" value={queryMode} onChange={e => setQueryMode(e.target.value)}><option value="kind">Measurement kind</option><option value="revision">Exact revision</option><option value="comparison">Exact base and head</option></NativeSelect></div>
              {queryMode === 'revision' && <div className="field"><label htmlFor="revision">Commit SHA</label><Input id="revision" required value={revision} onChange={e => setRevision(e.target.value)} /></div>}
              {queryMode === 'comparison' && <><div className="field"><label htmlFor="base">Base SHA</label><Input id="base" required value={base} onChange={e => setBase(e.target.value)} /></div><div className="field"><label htmlFor="head">Head SHA</label><Input id="head" required value={head} onChange={e => setHead(e.target.value)} /></div></>}
              <Button type="submit">Find attempts</Button>
            </form>
            {listState === 'loading' ? <Busy label="Reading verified history…" /> : listState === 'error' ? <p role="alert">{error}</p> : <>
              <div className="field"><label htmlFor="attempt">Stored attempt (not ordered by freshness)</label><NativeSelect id="attempt" value={choice} onChange={e => { setChoice(e.target.value); setDetail(null); }}><option value="">Select an attempt</option>{attempts?.entries.map(a => <option key={a.attemptId} value={a.attemptId}>{a.kind} · {a.status} · {a.commitSha.slice(0, 12)} · {a.timestamps[0] ?? 'Time unavailable'} · {a.attemptId.slice(0, 12)}</option>)}</NativeSelect></div>
              {!attempts?.entries.length && <p role="status">No stored attempts match this query.</p>}
              <div className="row"><Button disabled={!cursor} onClick={() => setCursor(null)}>First page</Button><Button disabled={!attempts?.nextAfter} onClick={() => setCursor(attempts?.nextAfter ?? null)}>Next page</Button><span>{attempts?.entries.length ?? 0} attempts on this page</span></div>
            </>}
            {selected && <dl className="identity"><div><dt>Source revision</dt><dd>{selected.commitSha}</dd></div><div><dt>Base revision</dt><dd>{selected.baseSha ?? 'Not applicable'}</dd></div><div><dt>Measurement status</dt><dd>{selected.status}</dd></div></dl>}
          </Flow></section>
          {viewState === 'loading' ? <Busy label="Restoring validated observation…" /> :
            viewState === 'error' ? <p role="alert">The selected report could not be restored.</p> :
            !view ? <section className="panel"><Text as="h2" variant="heading-md">{choice ? 'View unavailable for this attempt' : 'Select a stored observation'}</Text><p>{choice ? 'Use a compatible report kind, or open Evidence & Diagnostics.' : 'No metrics are displayed until you select a stored attempt. Missing observations are never zero.'}</p></section> :
            <><p>{view.description}</p>{detail !== null && <div className="row"><strong>Inspecting: {detail}</strong><Button onClick={() => setDetail(null)}>Clear detail</Button></div>}
              {!!view.metrics.length && <AutoGrid gap="md" className="metrics">{view.metrics.map(m => <section className="panel metric" key={m.label}><span>{m.label}</span><strong>{display(m.value)}</strong><span>{m.unit} · {m.status}</span></section>)}</AutoGrid>}
              {view.tables.map(t => <DataTable key={choice + ':' + page + ':' + t.key} table={t} onDetail={setDetail} />)}</>}
        </Flow>
      </AppShellMain>
    </AppShellBody>
  </AppShell>;
}
function App() {
  const [code, setCode] = useState('');
  const [draft, setDraft] = useState('');
  return code ? <Workspace code={code} lock={() => { setCode(''); setDraft(''); }} /> :
    <main className="unlock"><section className="panel"><Flow gap="lg"><Text as="h1" variant="heading-lg">VyrnForge Insights</Text><p>Private, read-only engineering history. Enter the one-session access code printed in your local owner terminal. It is not a GitHub credential.</p>
      <form onSubmit={e => { e.preventDefault(); if (/^[a-f0-9]{64}$/.test(draft.trim())) { setCode(draft.trim()); setDraft(''); } }}>
        <Flow gap="md"><label htmlFor="access">Local access code</label><Input id="access" type="password" autoComplete="off" required value={draft} onChange={e => setDraft(e.target.value)} /><Button type="submit" disabled={!/^[a-f0-9]{64}$/.test(draft.trim())}>Open workspace</Button></Flow>
      </form></Flow></section></main>;
}
const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
