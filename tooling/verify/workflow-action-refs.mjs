import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

// The repository uses block YAML mappings for workflow jobs and action steps.
// Inspect both ordinary and list-item keys, including quoted scalar refs.
// This is an intentionally bounded lint rule, not a general YAML parser.
export function requireImmutableExternalActionRefs(source, label) {
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    const key = line.match(/^\s*(?:-\s+)?(?:uses|'uses'|"uses")\s*:\s*(.*)$/);
    if (!key) continue;
    const value = key[1].match(/^(?:"([^"]+)"|'([^']+)'|([^\s#]+))(?:\s+(?:#.*)?)?$/);
    const reference = value?.[1] ?? value?.[2] ?? value?.[3];
    const fail = (reason) => {
      throw new Error('workflow contract: ' + label + ' line ' + (index + 1) + ': ' + reason);
    };
    if (!reference) fail('uses must be a literal single-line action reference');
    if (/^\.\/[^\s#]+$/.test(reference)) continue;
    if (!/^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}$/i.test(reference)) {
      fail('external action must be pinned to a full commit SHA: ' + reference);
    }
  }
}

export async function workflowActionFiles(root = '.') {
  const workflows = path.join(root, '.github/workflows');
  const actions = path.join(root, '.github/actions');
  const files = (await readdir(workflows, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.ya?ml$/i.test(entry.name))
    .map((entry) => path.join(workflows, entry.name));
  for (const entry of await readdir(actions, { recursive: true, withFileTypes: true })) {
    if (entry.isFile() && /^action\.ya?ml$/i.test(entry.name)) {
      files.push(path.join(entry.parentPath, entry.name));
    }
  }
  return files.sort();
}

export async function verifyWorkflowActionRefs(root = '.') {
  const files = await workflowActionFiles(root);
  for (const file of files) requireImmutableExternalActionRefs(await readFile(file, 'utf8'), file);
  return files;
}
