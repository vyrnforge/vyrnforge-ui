import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { familyChoice } from './studio-configuration.mjs';

// Read literal choices without evaluating product modules in the docs build.
// A reference is confined to a named export in shared/contracts/<file>.ts.
export function resolveFamilyFields(fields, readContract, owner) {
  const sources = new Map();
  return Object.fromEntries(Object.entries(fields).map(([name, field]) => {
    if (!Object.hasOwn(field, 'optionsFrom')) return [name, field];
    const { optionsFrom, inherit, includeDefault, ...editor } = field;
    const fail = () => {
      throw new Error('Invalid family choices for ' + owner + '.' + name + ' from ' + optionsFrom);
    };
    if (editor.kind !== 'choice' || editor.options !== undefined ||
        (inherit !== undefined && inherit !== true) || (includeDefault !== undefined && includeDefault !== true) ||
        (inherit && includeDefault) || typeof optionsFrom !== 'string') fail();
    const match = /^([a-z][a-z0-9-]*)\.([a-zA-Z]\w*)\.([a-zA-Z]\w*)$/.exec(optionsFrom);
    if (!match) fail();
    const [, file, binding, key] = match;
    if (!sources.has(file)) {
      const source = ts.createSourceFile(file + '.ts', readContract(file), ts.ScriptTarget.Latest);
      if (source.parseDiagnostics.length) fail();
      sources.set(file, source);
    }
    const declaration = sources.get(file).statements
      .filter(node => ts.isVariableStatement(node) && (node.declarationList.flags & ts.NodeFlags.Const) &&
        node.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword))
      .flatMap(node => [...node.declarationList.declarations])
      .find(node => ts.isIdentifier(node.name) && node.name.text === binding);
    let object = declaration?.initializer;
    while (object && (ts.isAsExpression(object) || ts.isSatisfiesExpression(object) ||
        ts.isParenthesizedExpression(object))) object = object.expression;
    if (!object || !ts.isObjectLiteralExpression(object)) fail();
    const property = object.properties.find(node => ts.isPropertyAssignment(node) && node.name.text === key);
    if (!property || !ts.isArrayLiteralExpression(property.initializer)) fail();
    const options = property.initializer.elements.map(node => {
      if (!ts.isStringLiteral(node) || !node.text) fail();
      const value = node.text;
      return { value, label: value[0].toUpperCase() + value.slice(1).replaceAll('-', ' ') };
    });
    if (inherit) options.unshift({ value: 'inherit', label: 'Inherit' });
    if (includeDefault) options.unshift({ value: 'default', label: 'Default' });
    if (!options.some(option => option.value === editor.default) ||
        new Set(options.map(option => option.value)).size !== options.length) fail();
    return [name, familyChoice(editor, options)];
  }));
}

export function readFamilyFields(file, owner) {
  const fields = JSON.parse(readFileSync(file, 'utf8'));
  return resolveFamilyFields(fields, name =>
    readFileSync(new URL('../shared/contracts/' + name + '.ts', file), 'utf8'), owner);
}
