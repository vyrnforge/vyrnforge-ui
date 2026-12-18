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

// Resolve exported aliases through component and family internals without
// publishing those private module paths or depending on declaration formatting.
export function publicButtonTypesFromSource(entry) {
  const program = ts.createProgram([entry], {
    module: ts.ModuleKind.NodeNext, target: ts.ScriptTarget.ESNext,
    jsx: ts.JsxEmit.ReactJSX, strict: true, exactOptionalPropertyTypes: true, types: [],
  });
  const checker = program.getTypeChecker();
  const module = checker.getSymbolAtLocation(program.getSourceFile(entry));
  const declarations = [];
  for (const symbol of checker.getExportsOfModule(module)) {
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    if (!(target.flags & ts.SymbolFlags.Type)) continue;
    const type = checker.getDeclaredTypeOfSymbol(target);
    const name = symbol.name;
    if (name.endsWith('Props')) {
      const fields = checker.getPropertiesOfType(type).filter(prop =>
        !prop.declarations?.length || prop.declarations.some(node => !program.isSourceFileFromExternalLibrary(node.getSourceFile())));
      const props = fields.map(prop => {
        const value = checker.getTypeOfSymbolAtLocation(prop, target.declarations[0]);
        const optional = Boolean(prop.flags & ts.SymbolFlags.Optional);
        const text = checker.typeToString(value, undefined, ts.TypeFormatFlags.NoTruncation).replace(/\bReactNode\b/g, 'React.ReactNode');
        return '  ' + prop.name + (optional ? '?' : '') + ': ' + text.replace(/ \| undefined$/, '') + ';';
      });
      declarations.push('export interface ' + name + ' extends React.ButtonHTMLAttributes<HTMLButtonElement> {\n' + props.join('\n') + '\n}');
    } else {
      const value = type.isUnion() ? type.types.map(item => checker.typeToString(item)).join(' | ') : checker.typeToString(type);
      declarations.push('export type ' + name + ' = ' + value + ';');
    }
  }
  return declarations.join('\n\n');
}
