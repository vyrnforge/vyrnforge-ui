import ts from 'typescript';

// API Extractor expands Vue's inferred Defaults generic as a type literal.
// TypeScript can emit the same required primitive keys in a different order when
// unrelated declarations enter its program. Only that generated map is unordered.
function normalize(report) {
  const text = report.replace(/\r\n/g, '\n');
  const marker = '\n```ts\n';
  const fence = text.indexOf(marker);
  if (fence < 0 || text.indexOf(marker, fence + marker.length) >= 0) return null;
  const start = fence + marker.length;
  const end = text.indexOf('\n```', start);
  if (end < 0) return null;
  const code = text.slice(start, end);
  const source = ts.createSourceFile('vue-api-report.ts', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  if (source.parseDiagnostics.length) return null;
  const imported = source.statements.some((node) => {
    if (!ts.isImportDeclaration(node) || node.moduleSpecifier.text !== 'vue') return false;
    const bindings = node.importClause?.namedBindings;
    return bindings && ts.isNamedImports(bindings) &&
      bindings.elements.some((entry) => !entry.propertyName && entry.name.text === 'DefineComponent');
  });
  if (!imported) return null;

  const edits = [];
  function visit(node) {
    // Vue 3.5 DefineComponent has 20 generic arguments; Defaults is argument 12.
    if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName) &&
      node.typeName.text === 'DefineComponent' && node.typeArguments?.length === 20) {
      const defaults = node.typeArguments[11];
      if (ts.isTypeLiteralNode(defaults) && defaults.members.length > 1) {
        const members = [...defaults.members];
        const declarations = members.map((member) => member.getText(source));
        const names = members.map((member) => ts.isPropertySignature(member) &&
          ts.isIdentifier(member.name) && !member.questionToken && !member.modifiers?.length &&
          (member.type?.kind === ts.SyntaxKind.BooleanKeyword || member.type?.kind === ts.SyntaxKind.StringKeyword) ? member.name.text : null);
        const first = members[0].getStart(source);
        const last = members.at(-1).end;
        // Refuse comments, methods, index signatures, duplicate keys, optional
        // or readonly modifiers, other types, and noncanonical formatting.
        if (names.every(Boolean) && new Set(names).size === names.length &&
          declarations.every((declaration) => /^[A-Za-z_$][\w$]*: (?:boolean|string);$/.test(declaration)) &&
          defaults.getText(source) === `{\n${declarations.join('\n')}\n}` &&
          code.slice(first, last) === declarations.join('\n')) {
          const ordered = [...declarations].sort().join('\n');
          if (ordered !== code.slice(first, last)) edits.push({ start: first, end: last, text: ordered });
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  let normalized = code;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    normalized = normalized.slice(0, edit.start) + edit.text + normalized.slice(edit.end);
  }
  return { text: text.slice(0, start) + normalized + text.slice(end), reordered: edits.length > 0 };
}

export function equivalentVueDefaultPropOrder(accepted, generated) {
  const before = normalize(accepted);
  const after = normalize(generated);
  return Boolean(before && after && (before.reordered || after.reordered) && before.text === after.text &&
    accepted.replace(/\r\n/g, '\n') !== generated.replace(/\r\n/g, '\n'));
}
