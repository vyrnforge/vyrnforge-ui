import ts from 'typescript';

/** Index the actual declarations supplied by the existing public-source projection.
 * No checker or fabricated inherited props/defaults: keep inherited contracts as
 * written and retain the source for details not represented by this index. */
export function projectStudioApi(source, { inventory = false } = {}) {
  if (!source) return [];
  const file = ts.createSourceFile('public.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const rows = [];
  function members(owner, nodes, context = {}) {
    for (const member of nodes) {
      if (!(ts.isPropertySignature(member) || ts.isMethodSignature(member) ||
          (inventory && (ts.isPropertyDeclaration(member) || ts.isMethodDeclaration(member) ||
            ts.isGetAccessorDeclaration(member) || ts.isSetAccessorDeclaration(member)))) ||
          !member.name || !member.type) continue;
      if (member.modifiers?.some(modifier => [
        ts.SyntaxKind.PrivateKeyword, ts.SyntaxKind.ProtectedKeyword, ts.SyntaxKind.StaticKeyword,
      ].includes(modifier.kind)) || ts.isPrivateIdentifier(member.name)) continue;
      const description = ts.getJSDocCommentsAndTags(member).filter(ts.isJSDoc).map(doc =>
        typeof doc.comment === 'string' ? doc.comment : '').filter(Boolean).join(' ');
      const callable = ts.isMethodSignature(member) || ts.isMethodDeclaration(member) ||
        ts.isGetAccessorDeclaration(member) || ts.isSetAccessorDeclaration(member);
      rows.push({ owner, name: member.name.getText(file), type: callable ? member.getText(file).trim().replace(/;$/, '') : member.type.getText(file),
        requirement: context.branch ? 'Branch declaration' : member.questionToken ? 'Optional' : 'Required',
        ...(context.branch ? { optionalInBranch: Boolean(member.questionToken) } : {}),
        ...context, ...(description ? { description } : {}) });
    }
  }
  // Preserve union/intersection provenance; a branch-local member is not an
  // unconditional prop. References (including Omit/Pick) are not resolved.
  function aliasMembers(owner, node, branch = '') {
    if (ts.isParenthesizedTypeNode(node)) return aliasMembers(owner, node.type, branch);
    if (ts.isIntersectionTypeNode(node) || ts.isUnionTypeNode(node)) {
      const operator = ts.isUnionTypeNode(node) ? 'union' : 'intersection';
      node.types.forEach((part, i) => aliasMembers(owner, part, branch + '/' + operator + ':' + i));
    } else if (ts.isTypeLiteralNode(node)) {
      members(owner, node.members, branch ? { branch } : {});
    }
  }
  for (const node of file.statements) {
    if (!node.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (ts.isInterfaceDeclaration(node)) {
      const owner = node.name.text;
      for (const clause of node.heritageClauses ?? []) {
        rows.push({ owner, name: 'extends', type: clause.types.map(type => type.getText(file)).join(', '), requirement: 'Inherited contract' });
      }
      members(owner, node.members);
    } else if (ts.isTypeAliasDeclaration(node)) {
      rows.push({ owner: node.name.text, name: 'type', type: node.type.getText(file), requirement: 'Type alias' });
      if (inventory) aliasMembers(node.name.text, node.type);
    } else if (inventory && ts.isClassDeclaration(node) && node.name) {
      const owner = node.name.text;
      for (const clause of node.heritageClauses ?? []) {
        rows.push({ owner, name: clause.token === ts.SyntaxKind.ImplementsKeyword ? 'implements' : 'extends',
          type: clause.types.map(type => type.getText(file)).join(', '), requirement: 'Inherited contract' });
      }
      members(owner, node.members);
    } else if (inventory && ts.isVariableStatement(node)) {
      for (const declaration of node.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name) && declaration.type) rows.push({ owner: declaration.name.text, name: 'type',
          type: declaration.type.getText(file), requirement: 'Declared export' });
      }
    }
  }
  return rows;
}
