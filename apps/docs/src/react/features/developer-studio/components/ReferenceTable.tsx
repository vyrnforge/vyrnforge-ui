import type { ReactNode } from 'react';

/** Shared documentation table shell. Preserve native table semantics and allow
 * local scrolling instead of causing document-wide overflow. */
export function ReferenceTable({ label, columns, rows }: { label: string; columns: readonly string[]; rows: readonly { key: string | number; cells: readonly ReactNode[] }[] }) {
  return <div className="vf-docs-reference-table-scroll" tabIndex={0} role="region" aria-label={label + ' scroll area'}>
    <table className="vf-docs-reference-table" aria-label={label}>
      <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.key}>{row.cells.map((cell,index) => <td key={index}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}
