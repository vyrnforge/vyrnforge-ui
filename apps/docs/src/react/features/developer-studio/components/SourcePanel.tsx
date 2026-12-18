import { memo, useId, useMemo, useRef } from 'react';
import { useClipboardFeedback } from '../../../shared/actions/useClipboardFeedback.ts';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { CodeBlock } from '@vyrnforge/react/code';
import { ThemeScope } from '@vyrnforge/react';
import { sourceTokens } from './source-tokens.ts';
import { Icon } from '@vyrnforge/react/icon';
import { copyIcon } from '@vyrnforge/icons/copy';
import { atomIcon } from '@vyrnforge/icons/atom';
import { codeIcon } from '@vyrnforge/icons/code';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import type { Configuration } from '../../../../../playground-config.mjs';
import { useStudioConfiguration } from '../state/StudioStateProvider.tsx';

interface SourcePanelProps {
  generateSource: (config: Configuration) => string;
  companionSource?: string | undefined;
  developerStudio: boolean;
  ready: boolean;
  compact?: boolean;
}

export function SourcePanel({ generateSource, companionSource, developerStudio, ready, compact = false }: SourcePanelProps) {
  const { config, revision } = useStudioConfiguration();
  const source = useMemo(() => generateSource(config), [generateSource, config]);
  return <SourceCodePanel source={source} revision={revision} companionSource={companionSource} developerStudio={developerStudio} ready={ready} compact={compact} />;
}

interface SourceCodePanelProps extends Omit<SourcePanelProps, 'generateSource'> {
  source: string;
  revision?: number;
  checkedIn?: boolean;
}

/** Shared editor for generated usage and checked-in executable examples. */
export const SourceCodePanel = memo(function SourceCodePanel({ source, revision, companionSource, developerStudio, ready, compact = false, checkedIn = false }: SourceCodePanelProps) {
  const id = useId();
  const sourceRegion = useRef<HTMLPreElement>(null);
  const cssRegion = useRef<HTMLPreElement>(null);
  const { copy, pending, feedback } = useClipboardFeedback(JSON.stringify([revision, source, companionSource]));
  function copySource(isCss = false) {
    if (!ready) return;
    void copy({
      key: isCss ? 'css' : 'source',
      text: isCss ? companionSource ?? '' : source,
      success: isCss ? 'Companion CSS copied.' : checkedIn ? 'React example copied.' : 'React usage copied.',
      fallback: () => {
        const region = isCss ? cssRegion.current : sourceRegion.current;
        region?.focus();
        const selection = window.getSelection();
        if (region && selection) {
          const range = document.createRange();
          range.selectNodeContents(region);
          selection.removeAllRanges();
          selection.addRange(range);
          return 'Source selected. Use your device copy command.';
        }
        return 'Clipboard unavailable. Select and copy the source manually.';
      },
    });
  }
  const copyButton = <Button type="button" size="sm" variant={compact ? 'ghost' : 'outline'} tone="neutral"
    leading={developerStudio ? <Icon icon={copyIcon} /> : undefined} disabled={!ready} loading={pending === 'source'} aria-disabled={pending !== null || undefined} onClick={() => copySource()} aria-label="Copy code">
    {compact ? 'Copy' : 'Copy code'}
  </Button>;
  const heading = <Flow direction="inline" wrap="wrap" align="center" justify="space-between" gap="xs">
        <Flow direction="inline" align="center" gap="xs">
          {developerStudio && <Icon icon={compact ? atomIcon : codeIcon} className={compact ? "vf-studio-react-mark" : undefined} />}
          <Text as="h3" id={id + '-source'} variant={compact ? 'label-md' : 'heading-sm'}>{compact ? 'React TSX' : 'React usage'}</Text>
        </Flow>
        {developerStudio ? <TooltipRoot placement="bottom">
          <TooltipTrigger>{copyButton}</TooltipTrigger>
          <TooltipContent>{checkedIn ? 'Copy the selected checked-in React example.' : 'Copy generated React usage for the current configuration.'}</TooltipContent>
        </TooltipRoot> : copyButton}
      </Flow>;
  return (
    <Flow as="section" className="vf-docs-playground-source" gap="sm" aria-labelledby={id + '-source'}>
      {!(compact && developerStudio) && heading}
      {developerStudio ? <ThemeScope theme="dark" className="vf-docs-studio-editor">
        {compact ? <Flow className="vf-docs-studio-editor-bar vf-docs-studio-editor-bar-integrated">{heading}</Flow> :
          <div className="vf-docs-studio-editor-bar" aria-hidden="true"><span>example.tsx</span><span>Generated · TSX</span></div>}
        <div role="region" aria-label={checkedIn ? 'React example source' : 'Generated React usage'}>
          <CodeBlock ref={sourceRegion} tabIndex={0} dir="ltr" aria-label="React source code">{compact ? source.split('\n').map((line, i, lines) => <span className="vf-docs-code-line" key={i} data-line={i + 1}>{sourceTokens(line).map(token => token.kind === 'plain' ? token.text : <span key={token.offset} data-vf-docs-code-token={token.kind}>{token.text}</span>)}{i < lines.length - 1 ? '\n' : ''}</span>) : sourceTokens(source).map(token => token.kind === 'plain' ? token.text : <span key={token.offset} data-vf-docs-code-token={token.kind}>{token.text}</span>)}</CodeBlock>
        </div>
      </ThemeScope> : <div role="region" aria-label={checkedIn ? 'React example source' : 'Generated React usage'}>
        <CodeBlock ref={sourceRegion} tabIndex={0} dir="ltr" aria-label="React source code">{source}</CodeBlock>
      </div>}
      {companionSource && <details className="vf-docs-source-disclosure">
        <summary>View companion CSS (example.css)</summary>
        <Button type="button" size="sm" variant={compact ? 'ghost' : 'outline'} tone="neutral"
    leading={developerStudio ? <Icon icon={copyIcon} /> : undefined} disabled={!ready} loading={pending === 'css'} aria-disabled={pending !== null || undefined} onClick={() => copySource(true)}>Copy CSS</Button>
        <CodeBlock ref={cssRegion} tabIndex={0} dir="ltr" aria-label="Companion CSS source">{companionSource}</CodeBlock>
      </details>}
      <Text role="status" variant="body-sm" className="vf-docs-playground-feedback">{feedback}</Text>
    </Flow>
  );
});
