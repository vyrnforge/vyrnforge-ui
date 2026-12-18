import { Children, type ReactNode } from 'react';
import type { ActionContent as ActionContentContract } from '../contracts/content.js';

export interface ActionContentProps extends Omit<ActionContentContract<ReactNode>, 'content'> {
  children?: ReactNode;
  loading?: boolean;
}

function hasContent(content: ReactNode): boolean {
  return Children.toArray(content).some((child) => child !== '');
}

function renderContent(content: ReactNode): ReactNode {
  return typeof content === 'string' || typeof content === 'number' ? <bdi>{content}</bdi> : content;
}

function ActionLoader() {
  return <span data-vf-action-loader="" aria-hidden="true" />;
}

export function ActionContent({ children, leading, trailing, loading = false, iconOnly = false }: ActionContentProps) {
  const hasLeading = hasContent(leading);
  const replaceLeading = loading && hasLeading && !iconOnly;

  // Keep the original slots mounted so loading preserves width and the accessible name.
  return (
    <>
      {hasLeading && (
        <span data-vf-action-leading="">
          <span data-vf-action-leading-content="">{renderContent(leading)}</span>
          {replaceLeading && <ActionLoader />}
        </span>
      )}
      {hasContent(children) && <span data-vf-action-content="">{renderContent(children)}</span>}
      {hasContent(trailing) && <span data-vf-action-trailing="">{renderContent(trailing)}</span>}
      {/* A leading component may render null. CSS chooses the visible loader from the mounted slots. */}
      {loading && <ActionLoader />}
    </>
  );
}
