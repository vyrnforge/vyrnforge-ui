import { useId } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { ThemeScope } from '@vyrnforge/react';
import type { ThemeDefinition } from '@vyrnforge/react';
import { Flow } from '@vyrnforge/react/layout';
import { previewCss } from '../../features/theme-studio/theme-authoring.ts';

interface DraftPreviewScopeProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section';
  theme: ThemeDefinition | null;
  children: ReactNode;
}

/** Shared, documentation-only CSS preview. Reduced-motion foundation rules remain authoritative. */
export function DraftPreviewScope({ theme, as = 'div', children, ...props }: DraftPreviewScopeProps) {
  const id = useId();
  const name = 'vf-preview-' + id.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase();
  if (!theme) return <Flow as={as} {...props}>{children}</Flow>;
  return <ThemeScope as={as} {...props} theme={name}><style>{previewCss(theme, name)}</style>{children}</ThemeScope>;
}
