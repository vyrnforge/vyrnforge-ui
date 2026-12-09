import ts from 'typescript';

/** Index the actual declarations supplied by the existing public-source projection.
 * No checker or fabricated inherited props/defaults: keep inherited contracts as
 * written and retain the source for details not represented by this index. */
export function projectStudioApi(source) {
  if (!source) return [];
  const file = ts.createSourceFile('public.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const rows = [];
  for (const node of file.statements) {
    if (!node.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (ts.isInterfaceDeclaration(node)) {
      const owner = node.name.text;
      for (const clause of node.heritageClauses ?? []) {
        rows.push({ owner, name: 'extends', type: clause.types.map(type => type.getText(file)).join(', '), requirement: 'Inherited contract' });
      }
      for (const member of node.members) {
        if (!(ts.isPropertySignature(member) || ts.isMethodSignature(member)) || !member.name || !member.type) continue;
        const description = ts.getJSDocCommentsAndTags(member).filter(ts.isJSDoc).map(doc =>
          typeof doc.comment === 'string' ? doc.comment : '').filter(Boolean).join(' ');
        rows.push({ owner, name: member.name.getText(file), type: ts.isMethodSignature(member) ? member.getText(file).trim().replace(/;$/, '') : member.type.getText(file),
          requirement: member.questionToken ? 'Optional' : 'Required', ...(description ? { description } : {}) });
      }
    } else if (ts.isTypeAliasDeclaration(node)) {
      rows.push({ owner: node.name.text, name: 'type', type: node.type.getText(file), requirement: 'Type alias' });
    }
  }
  return rows;
}
