import { useEffect, useId, useRef } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Link } from '@vyrnforge/react/link';
import { SvgIcon } from '@vyrnforge/react/icon';
import type { StudioMember } from '../model.ts';

/** Schematic, decorative component anatomy; the compiler owns identity. */
function CapabilityGlyph({ unit }: { unit: string }) {
  return <SvgIcon size="lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {unit === 'presentation:fab' ? <><circle cx="12" cy="12" r="9" /><path d="M8 12h8m-4-4v8" /></> :
      unit === 'component:toggle-button' ? <><rect x="3" y="6" width="18" height="12" rx="3" /><path d="m8 12 3 3 5-6" /></> :
      unit === 'component:toggle-group' ? <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M9 6v12m6-12v12m-11-6 1.5 1.5L8 10" /></> :
      unit === 'pattern:button-group' ? <><rect x="2" y="6" width="6" height="12" rx="1" /><rect x="9" y="6" width="6" height="12" rx="1" /><rect x="16" y="6" width="6" height="12" rx="1" /></> :
      unit === 'component:split-button' ? <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M14 6v12M5 12h6m5-1 2 2 2-2" /></> :
      unit === 'component:app-shell' ? <><rect x="2" y="2" width="20" height="20" rx="2" /><path d="M2 7h20M8 7v15M4 11h2m-2 4h2m-2 4h2M11 11h8m-8 4h5" /></> :
      unit === 'pattern:settings-navigation' ? <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M9 3v18M4 7h3M4 12h3M4 17h3M12 8h7m-7 4h4m-4 4h7" /></> :
      unit === 'component:layout' ? <><rect x="2" y="2" width="9" height="8" rx="1" /><rect x="13" y="2" width="9" height="8" rx="1" /><rect x="2" y="12" width="20" height="10" rx="1" /></> :
      unit === 'component:divider' ? <><path d="M2 12h8m4 0h8" /><path d="M12 10v4" /></> :
      unit === 'component:split-panel' ? <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M12 3v18m-3-11-2 2 2 2m6-4 2 2-2 2" /></> :
      unit === 'pattern:loading' ? <><path d="M21 12a9 9 0 1 1-9-9" /><path d="M12 3h.01m5 1.5h.01m3.5 4h.01" /></> :
      unit === 'component:progress' ? <><rect x="2" y="8" width="20" height="8" rx="4" /><path d="M6 12h7" strokeWidth="4" /></> :
      unit === 'component:skeleton' ? <><circle cx="6" cy="6" r="4" /><rect x="12" y="3" width="10" height="6" rx="2" /><rect x="2" y="13" width="20" height="3" rx="1.5" /><rect x="2" y="19" width="14" height="3" rx="1.5" /></> :
      unit === 'component:alert' ? <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M6 9v3m0 3h.01M10 9h8m-8 4h6" /></> :
      unit === 'component:toast' ? <><rect x="4" y="8" width="18" height="12" rx="2" /><path d="M8 12h8m-8 4h5M2 4h12m4 0h3" /></> :
      unit === 'component:status-indicator' ? <><circle cx="5" cy="12" r="2.5" fill="currentColor" /><path d="M11 12h10" /></> :
      unit === 'pattern:banner' ? <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M2 9h20M5 6h10m-10 7h13m-13 4h8" /></> :
      unit === 'pattern:inline-feedback' ? <><rect x="2" y="4" width="20" height="9" rx="2" /><path d="M5 8h9M3 17h13m3-1v2" /></> :
      unit === 'pattern:empty-state' ? <><rect x="2" y="2" width="20" height="20" rx="2" strokeDasharray="2 2" /><path d="M8 8h8v5H8zM6 17h12" /></> :
      unit === 'pattern:feedback-composition' ? <><rect x="2" y="2" width="20" height="8" rx="2" /><path d="M5 6h10m3-1v2M12 10v4" /><rect x="2" y="14" width="9" height="8" rx="2" /><rect x="13" y="14" width="9" height="8" rx="2" /></> :
      unit === 'component:side-nav' ? <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M9 3v18M4 7h3M4 12h3M4 17h3M12 7h7m-7 5h5" /></> :
      unit === 'component:link' ? <><path d="M9 15l6-6m-5-2 3-3a4 4 0 0 1 6 6l-3 3m-2 4-3 3a4 4 0 0 1-6-6l3-3" /></> :
      unit === 'component:pagination' ? <><path d="m5 9-3 3 3 3m14-6 3 3-3 3" /><rect x="8" y="7" width="8" height="10" rx="2" /><path d="M11 10h2v4" /></> :
      unit === 'component:disclosure' ? <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M2 10h20M5 6h8m3 0 2 2 2-2M5 14h12m-12 3h8" /></> :
      unit === 'component:accordion' ? <><rect x="2" y="2" width="20" height="20" rx="2" /><path d="M2 8h20M2 16h20M5 5h8m3-1 2 2 2-2M5 12h12M5 19h8m3-1 2 2 2-2" /></> :
      unit === 'component:file-input' ? <><rect x="2" y="7" width="20" height="10" rx="2" /><path d="M9 7v10m-5-5h3m5 0h7" /></> :
      unit === 'component:file-uploader' ? <><rect x="2" y="2" width="20" height="14" rx="2" strokeDasharray="2 2" /><path d="M12 12V6m-3 3 3-3 3 3M5 20h14" /></> :
      unit === 'component:slider' ? <><path d="M3 12h18" /><circle cx="10" cy="12" r="3" fill="currentColor" /></> :
      unit === 'component:range-slider' ? <><path d="M3 12h18" /><circle cx="7" cy="12" r="3" fill="currentColor" /><circle cx="17" cy="12" r="3" fill="currentColor" /></> :
      unit === 'component:rating' ? <path d="m12 3 2.7 5.7 6.3.8-4.6 4.4 1.1 6.1-5.5-3-5.5 3 1.1-6.1L3 9.5l6.3-.8L12 3Z" /> :
      unit === 'component:checkbox' ? <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="m8 12 3 3 5-6" /></> :
      unit === 'component:radio' ? <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" /></> :
      unit === 'component:switch' ? <><rect x="2" y="6" width="20" height="12" rx="6" /><circle cx="16" cy="12" r="4" fill="currentColor" stroke="none" /></> :
      unit === 'component:segmented-control' ? <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M12 6v12" /><rect x="3" y="7" width="8" height="10" rx="1" fill="currentColor" fillOpacity=".22" /></> :
      unit === 'pattern:checkbox-group' ? <>{[3,10,17].map((y,i)=><g key={y}><rect x="3" y={y} width="4" height="4" rx=".7" /><path d={'M10 '+(y+2)+'h11'} />{i===0&&<path d="m4 5 1 1 2-2" />}</g>)}</> :
      unit === 'pattern:radio-group' ? <>{[5,12,19].map((y,i)=><g key={y}><circle cx="5" cy={y} r="2.5" />{i===1&&<circle cx="5" cy={y} r="1" fill="currentColor" />}<path d={'M10 '+y+'h11'} /></g>)}</> :
      unit === 'component:native-select' ? <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 12h7m3-2 2 2 2-2" /></> :
      unit === 'component:select' ? <><rect x="2" y="2" width="20" height="7" rx="2" /><path d="M6 5h6m4-1 2 2 2-2" /><rect x="2" y="11" width="20" height="11" rx="2" /><path d="M6 14h10m-10 4h8" /></> :
      unit === 'component:combobox' ? <><rect x="2" y="2" width="20" height="8" rx="2" /><path d="M5 4v4m3-2h8m2-1 2 1-2 1" /><rect x="2" y="12" width="20" height="10" rx="2" /><path d="M6 15h12m-12 4h7" /></> :
      unit === 'component:multi-select' ? <><rect x="2" y="2" width="20" height="7" rx="2" /><path d="M5 5h4m3 0h4" /><rect x="2" y="11" width="20" height="11" rx="2" /><path d="m5 14 1 1 2-2m2 1h8m-13 4 1 1 2-2m2 1h6" /></> :
      unit === 'component:listbox' ? <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M5 7h14M5 12h14M5 17h14" /><rect x="4" y="10" width="16" height="4" rx="1" fill="currentColor" fillOpacity=".18" /></> :
      unit === 'component:input' ? <><rect x="2" y="7" width="20" height="10" rx="2" /><path d="M6 10v4m3-2h7" /></> :
      unit === 'component:textarea' ? <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M6 7h12M6 11h9M6 15h6m5 3 2-2" /></> :
      unit === 'component:text-field' ? <><path d="M3 3h9M3 21h14" /><rect x="2" y="6" width="20" height="11" rx="2" /><path d="M6 11h10" /></> :
      unit === 'component:password-field' ? <><rect x="2" y="7" width="20" height="10" rx="2" /><circle cx="6" cy="12" r=".8" /><circle cx="10" cy="12" r=".8" /><path d="M13 12q4-6 8 0-4 6-8 0Z" /></> :
      unit === 'component:search-field' ? <><rect x="2" y="7" width="20" height="10" rx="2" /><circle cx="7" cy="11" r="2.5" /><path d="m9 13 2 2m3-3h5" /></> :
      unit === 'component:number-field' ? <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M8 6v12m8-12v12M4 12h2m12 0h2m-1-1v2m-7-4v6" /></> :
      unit === 'component:otp-field' ? <>{[2,7,12,17].map(x=><rect key={x} x={x} y="8" width="4" height="8" rx="1" />)}<path d="M4 12h.01M9 12h.01" /></> :
      unit === 'component:menu' ? <><rect x="3" y="2" width="18" height="5" rx="1" /><path d="m16 4 2 2 2-2" /><rect x="3" y="9" width="18" height="13" rx="2" /><path d="M7 12h10M7 16h7M7 19h10" /></> :
      unit === 'component:menubar' ? <><rect x="2" y="3" width="20" height="6" rx="1" /><path d="M8 3v6m7-6v6" /><rect x="2" y="10" width="12" height="11" rx="1" /><path d="M5 13h6m-6 4h6" /></> :
      unit === 'component:context-menu' ? <><path d="M3 3v15l4-4 3 6 3-1-3-6h6L3 3z" /><rect x="12" y="5" width="10" height="11" rx="1" /><path d="M15 8h4m-4 3h4" /></> :
      unit === 'component:toolbar' ? <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M9 8v8m6-8v8M5 10h1m-1 4h1m6-4h1m-1 4h1m5-4h2m-2 4h2" /></> :
      unit === 'component:popover' ? <><rect x="3" y="14" width="18" height="6" rx="2" /><path d="M5 3h14v8h-5l-2 3-2-3H5zM8 7h8" /></> :
      unit === 'component:tooltip' ? <><rect x="8" y="15" width="8" height="6" rx="2" /><path d="M3 3h18v8h-6l-3 3-3-3H3zM7 7h10" /></> :
      unit === 'component:preview-card' ? <><rect x="4" y="3" width="16" height="14" rx="2" /><circle cx="8" cy="8" r="2" /><path d="M12 7h5m-5 4h5M5 14h12M6 21h12" /></> :
      unit === 'component:dialog' ? <><rect x="2" y="3" width="20" height="18" rx="2" strokeDasharray="2 3" /><rect x="5" y="6" width="14" height="12" rx="2" /><path d="M8 10h8m-8 4h4" /></> :
      unit === 'component:alert-dialog' ? <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M12 7v5m0 2h.01M7 17h3m4 0h3" /></> :
      unit === 'component:drawer' ? <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M13 3v18m3-13h3m-3 4h3" /></> :
      unit === 'component:backdrop' ? <><rect x="3" y="4" width="18" height="16" rx="2" fill="currentColor" fillOpacity=".2" /><path d="m4 12 8-8m-8 14L18 4m-8 16L21 9m-5 11 5-5" /></> :
      unit === 'component:badge' ? <><rect x="3" y="7" width="15" height="13" rx="3" /><circle cx="18" cy="6" r="4" fill="currentColor" stroke="none" /></> :
      unit === 'component:chip' ? <><rect x="2" y="7" width="20" height="10" rx="5" /><path d="M6 12h6m4-2 4 4m0-4-4 4" /></> :
      unit === 'component:tag-group' ? <><rect x="2" y="4" width="12" height="7" rx="3" /><rect x="10" y="13" width="12" height="7" rx="3" /><path d="M5 7.5h5m3 9h5" /></> :
      unit === 'component:image' ? <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="15.5" cy="8.5" r="1.5" /><path d="m3 16 5-5 5 5 3-3 5 5" /></> :
      unit === 'presentation:avatar-group' ? <><circle cx="9" cy="8" r="3" /><path d="M3 19v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m1 2a5 5 0 0 1 4 5v1" /></> :
      unit === 'component:avatar' ? <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="9" r="3" /><path d="M6 18c1-3 3-4 6-4s5 1 6 4" /></> :
      unit === 'component:icon' ? <><path d="m12 3 2.5 5.5 6 .8-4.4 4.2 1 6-5.1-2.9-5.1 2.9 1-6-4.4-4.2 6-.8Z" /></> :
      unit === 'component:text' ? <><path d="M4 5h16M12 5v14m-4 0h8" /></> :
      unit === 'component:code' ? <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-12-2 14" /></> :
      unit === 'component:kbd' ? <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 9h1m3 0h1m3 0h1M8 15h8" /></> :
      <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M8 12h8" /></>}
  </SvgIcon>;
}
interface ExplorerProps {
  members: readonly StudioMember[]; active: StudioMember; currentUnit: string; familyLabel: string;
  explorer: boolean; ready: boolean; select: (unit: string) => void; rail?: boolean | undefined;
  presentationShortcuts?: readonly { id: string; label: string; unit: string; purpose: string; active: boolean; select: () => void }[] | undefined;
}
export function CapabilityExplorer({ members, active, currentUnit, familyLabel, explorer, ready, select, rail = false, presentationShortcuts = [] }: ExplorerProps) {
  const id = useId();
  const railRef = useRef<HTMLDivElement>(null);
  const activePresentation = presentationShortcuts.find(shortcut => shortcut.active)?.id;
  // Keep the selected capability fully visible when the rail becomes horizontal.
  // Scroll the rail itself, not the page, and do not move keyboard focus.
  useEffect(() => {
    const group = railRef.current;
    if (!rail || !ready || !group) return;
    const selected = group.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!selected) return;
    const reveal = () => {
      if (group.scrollWidth <= group.clientWidth + 1) return;
      const bounds = group.getBoundingClientRect();
      const item = selected.getBoundingClientRect();
      const left = bounds.left + group.clientLeft;
      const right = left + group.clientWidth;
      if (item.width > group.clientWidth) return;
      if (item.left < left - 1) group.scrollLeft += item.left - left;
      else if (item.right > right + 1) group.scrollLeft += item.right - right;
    };
    // Container queries can switch the rail between a column and a row.
    // A rapid wide/narrow resize may end at the original observed size,
    // while the intermediate layout has already reset its scroll position.
    // Coalesce both viewport and element resize notifications, then reveal
    // against the settled layout without scrolling an ancestor or moving focus.
    let frame: number | undefined;
    const scheduleReveal = () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = undefined;
        reveal();
      });
    };
    const observer = new ResizeObserver(scheduleReveal);
    observer.observe(group);
    observer.observe(selected);
    window.addEventListener('resize', scheduleReveal);
    reveal();
    scheduleReveal();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', scheduleReveal);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [rail, ready, active.unit, activePresentation]);
  const label = familyLabel.replace(/ family$/, '') + ' capability';
  const isActive = (member: StudioMember) => member.unit === active.unit && !presentationShortcuts.some(shortcut=>shortcut.active && member.unit === shortcut.unit);
  const compactNames: Record<string, string> = { 'component:toggle-button': 'ToggleButton', 'component:toggle-group': 'ToggleGroup', 'component:split-button': 'SplitButton' };
  return <Flow gap="xs" className={rail ? 'vf-docs-family-rail' : undefined}>
    {explorer ? <Flow gap="xs">
      <Text as="span" id={id} variant="label-md" className={rail ? 'vf-docs-rail-heading' : undefined}>{rail ? 'Capabilities' : label}</Text>
      <Flow ref={railRef} direction="inline" wrap="wrap" gap="xs" role="group" aria-label={rail ? label : undefined} aria-labelledby={rail ? undefined : id} className="vf-docs-capability-explorer">
        {members.map(member => <Button key={member.unit} type="button" size="md" variant={isActive(member) ? 'secondary' : 'ghost'}
          aria-pressed={isActive(member)} data-vf-docs-capability={member.unit} disabled={!ready} onClick={() => select(member.unit)}
          aria-label={rail ? compactNames[member.unit] ?? member.title : undefined} aria-describedby={rail ? id + '-' + member.unit : undefined}>
          {rail ? <span className="vf-docs-family-rail-label">
            <span className="vf-docs-capability-glyph" aria-hidden="true"><CapabilityGlyph unit={member.unit} /></span>
            <Text as="span" variant="label-md">{compactNames[member.unit] ?? member.title}</Text>
            <span className="vf-docs-capability-description" id={id + '-' + member.unit}>{member.purpose}</span>
          </span> : member.title}</Button>)}
        {rail && presentationShortcuts.map(shortcut => <Button key={shortcut.id} type="button" size="md" variant={shortcut.active ? 'secondary' : 'ghost'}
          aria-pressed={shortcut.active} data-vf-docs-capability-presentation={shortcut.id} disabled={!ready}
          onClick={shortcut.select} aria-label={shortcut.label} aria-describedby={id + '-' + shortcut.id + '-purpose'}>
          <span className="vf-docs-family-rail-label">
            <span className="vf-docs-capability-glyph" aria-hidden="true"><CapabilityGlyph unit={'presentation:' + shortcut.id} /></span>
            <Text as="span" variant="label-md">{shortcut.label}</Text>
            <span className="vf-docs-capability-description" id={id + '-' + shortcut.id + '-purpose'}>{shortcut.purpose}</span>
          </span>
        </Button>)}
      </Flow>
    </Flow> : <Flow gap="xs">
      <label htmlFor={id} data-vf-text="" data-vf-text-variant="label-md">{label}</label>
      <NativeSelect id={id} value={active.unit} disabled={!ready} onChange={event => select(event.currentTarget.value)}>
        {members.map(member => <option key={member.unit} value={member.unit}>{member.title}</option>)}
      </NativeSelect>
    </Flow>}
    {!rail && <Text as="p" variant="body-sm">{active.purpose}</Text>}
    {!explorer && <Text as="p" variant="body-sm" tone="secondary">Changing capability starts that capability with its own default configuration.</Text>}
    {!rail && active.unit !== currentUnit && <Link href={active.href} aria-label={'Read the focused guide for ' + active.title}>{'Read the focused guide for ' + active.title}</Link>}
  </Flow>;
}
