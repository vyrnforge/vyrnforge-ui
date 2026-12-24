/**
 * Documentation-only, framework-neutral field metadata.
 * @typedef {string | boolean | number} ScalarValue
 * @typedef {{id: string, values: Record<string, ScalarValue>}} CollectionItem
 * @typedef {ScalarValue | readonly CollectionItem[]} Value
 * @typedef {Record<string, Value>} Configuration
 * @typedef {{key: string, label: string, description?: string, default: Value,
 *   kind: 'text' | 'boolean' | 'number' | 'choice' | 'collection',
 *   itemFields?: readonly Field[], minItems?: number, maxItems?: number, itemLabelKey?: string,
 *   itemPreviewOwnedKeys?: readonly string[], normalizeItems?: (items: readonly CollectionItem[], config: Configuration) => readonly CollectionItem[],
 *   options?: readonly {value: string, label: string}[],
 *   editor?: 'select' | 'icon', suggestedLabel?: { source: string, format: (value: string) => string },
 *   visual?: 'indicator-content' | 'pill-variant' | 'leading-adornment' | 'avatar-content' | 'avatar-shape' | 'avatar-spacing' | 'image-ratio' | 'image-fit' | 'image-position' | 'typography-role' | 'text-tone' | 'action-variant' | 'control-size' | 'shape' | 'tone' | 'placement' | 'artwork' | 'action-presentation',
 *   min?: number, max?: number, minFor?: (config: Configuration) => number, maxFor?: (config: Configuration) => number, step?: number,
 *   stepFor?: (config: Configuration) => number | 'any', normalizeNumber?: (value: number, config: Configuration) => number,
 *   available?: (config: Configuration) => boolean, hideWhenUnavailable?: boolean}} Field
 * @typedef {{label: string, values: Configuration, kind?: 'presentation'}} Preset
 */

/** @param {readonly Field[]} fields */
export function defaultsFor(fields) {
  return Object.fromEntries(fields.map(field => [field.key, Array.isArray(field.default)
    ? field.default.map(item => ({ id: item.id, values: { ...item.values } })) : field.default]));
}

/** Resolve numeric bounds once for normalization and every inspector renderer.
 * Lower bound wins when a recipe supplies an inverted interval, preserving the
 * previous maxFor clamping rule. Recipes declare dependencies before dependents.
 * @param {Field} field
 * @param {Configuration} config
 */
export function numericFieldBounds(field, config) {
  const min = field.minFor ? Math.max(field.min ?? -Infinity, field.minFor(config)) : field.min;
  const upper = field.maxFor ? Math.min(field.max ?? Infinity, field.maxFor(config)) : field.max;
  const max = min === undefined || upper === undefined ? upper : Math.max(min, upper);
  return { min, max };
}

/** Resolve the editor increment without forcing a quantization policy on static steps.
 * @param {Field} field
 * @param {Configuration} config
 */
export function numericFieldStep(field, config) {
  return field.stepFor?.(config) ?? field.step;
}

/**
 * Normalize the same configuration consumed by preview and source adapters.
 * Inactive fields return to their defaults; a hidden value cannot leak into source.
 * @param {readonly Field[]} fields
 * @param {Configuration} values
 * @returns {Configuration}
 */
export function normalizeConfiguration(fields, values) {
  const result = defaultsFor(fields);
  for (const field of fields) {
    const value = values[field.key];
    if (field.kind === 'collection') {
      const normalized = normalizeCollection(field, value);
      if (normalized) result[field.key] = normalized;
    } else if (field.kind === 'choice') {
      if (field.options?.some(option => option.value === value)) result[field.key] = value;
    } else if (field.kind === 'boolean' && typeof value === 'boolean') {
      result[field.key] = value;
    } else if (field.kind === 'text' && typeof value === 'string') {
      result[field.key] = value;
    } else if (field.kind === 'number' && typeof value === 'number' && Number.isFinite(value)) {
      // An explicitly integral field uses the same rounding rule whether its bounds
      // are static or dependent. Preserve fractional fields and unconstrained values.
      const numeric = field.step === 1 ? Math.round(value) : value;
      result[field.key] = Math.min(field.max ?? Infinity, Math.max(field.min ?? -Infinity, numeric));
    }
  }
  // Dependent numeric bounds are resolved after all authored fields have been read.
  for (const field of fields) {
    if (field.kind === 'number' && (field.minFor || field.maxFor)) {
      const { min, max } = numericFieldBounds(field, result);
      const value = Number(result[field.key]);
      result[field.key] = Math.max(min ?? -Infinity, Math.min(max ?? Infinity, field.step === 1 ? Math.round(value) : value));
    }
  }
  // Only monotonic disabling is supported; dependencies must have valid defaults.
  for (let pass = 0; pass < fields.length; pass++) {
    let changed = false;
    for (const field of fields) {
      if (field.available && !field.available(result) && !sameConfigurationValue(result[field.key], field.default)) {
        result[field.key] = field.default;
        changed = true;
      }
    }
    if (!changed) break;
  }
  // Apply opt-in domain normalization after inactive controlling fields reset.
  // Static HTML step hints retain their existing semantics; only an explicit
  // recipe rule delegates numeric policy to the actual component contract.
  for (const field of fields) {
    if (field.kind !== 'number' || !field.normalizeNumber || field.available?.(result) === false) continue;
    const { min, max } = numericFieldBounds(field, result);
    const value = Number(result[field.key]);
    const normalized = field.normalizeNumber(value, result);
    if (Number.isFinite(normalized)) result[field.key] = Math.max(min ?? -Infinity, Math.min(max ?? Infinity, normalized));
  }
  // Reconcile recipe-specific item invariants after scalar fields have been read.
  for (const field of fields) {
    const items = result[field.key];
    if (field.kind === 'collection' && field.normalizeItems && isCollectionValue(items)) {
      const normalized = normalizeCollection(field, field.normalizeItems(items, result));
      if (normalized) result[field.key] = normalized;
    }
  }
  return result;
}

/** @param {readonly Field[]} fields @param {Configuration} values @param {Configuration} patch */
export function changeConfiguration(fields, values, patch) {
  return normalizeConfiguration(fields, { ...values, ...patch });
}

/** Serialize authored strings as JSX expressions, not interpolated markup. */
export function jsxText(value) {
  return '{' + JSON.stringify(value) + '}';
}

/** Resolve declared groups against actual fields. Fail loudly on lost/duplicate keys.
 * An unclassified field remains discoverable in Other; the field metadata is authoritative.
 * @param {readonly Field[]} fields
 * @param {readonly {label:string, keys:readonly string[]}[]} sections
 */
export function configurationGroups(fields, sections) {
  const keys = new Set(fields.map(field => field.key));
  if (keys.size !== fields.length) throw new Error('Duplicate inspector field key');
  const seen = new Set();
  const groups = sections.map((section, index) => {
    for (const key of section.keys) {
      if (!keys.has(key) || seen.has(key)) throw new Error('Invalid inspector field: ' + key);
      seen.add(key);
    }
    return { id: 'group-' + index, label: section.label, keys: section.keys };
  });
  const other = fields.filter(field => !seen.has(field.key)).map(field => field.key);
  if (other.length) groups.push({ id: 'other', label: 'Other', keys: other });
  return groups;
}

/** Project visible fields in authored group order. Empty groups have no
 * inspector category. The same projection drives compact and full views.
 * @param {readonly Field[]} fields
 * @param {readonly {label:string, keys:readonly string[]}[]} sections
 * @param {readonly Field[]} visible
 */
export function visibleConfigurationGroups(fields, sections, visible) {
  const byKey = new Map(visible.map(field => [field.key, field]));
  return configurationGroups(fields, sections).flatMap(group => {
    const items = group.keys.flatMap(key => {
      const field = byKey.get(key);
      return field ? [field] : [];
    });
    return items.length ? [{...group, keys: items.map(field => field.key), items}] : [];
  });
}

/**
 * Bind executable recipe-local field rules to a portable configuration.
 * Metadata remains serializable; executable constraints never enter the page model.
 */
export function bindStudioConfiguration(configuration, rules = {}) {
  return { ...configuration, fields: bindFieldRules(configuration.fields, rules), configurationRules: rules };
}

// Collection member rules use the same binding, validation and normalization
// as root fields. Keep executable rules in the recipe, not portable metadata.
function bindFieldRules(fields, rules) {
  const byKey = new Map(fields.map(field => [field.key, field]));
  for (const [key, rule] of Object.entries(rules)) {
    const field = byKey.get(key);
    if (!field || !rule || typeof rule !== 'object' || Array.isArray(rule) ||
        Object.keys(rule).some(name => !['available', 'minFor', 'maxFor', 'hideWhenUnavailable', 'normalizeItems', 'stepFor', 'normalizeNumber', 'itemRules'].includes(name)) ||
        (rule.available !== undefined && typeof rule.available !== 'function') ||
        (rule.minFor !== undefined && (typeof rule.minFor !== 'function' || field.kind !== 'number')) ||
        (rule.maxFor !== undefined && (typeof rule.maxFor !== 'function' || field.kind !== 'number')) ||
        (rule.stepFor !== undefined && (typeof rule.stepFor !== 'function' || field.kind !== 'number')) ||
        (rule.normalizeNumber !== undefined && (typeof rule.normalizeNumber !== 'function' || field.kind !== 'number')) ||
        (rule.hideWhenUnavailable !== undefined && typeof rule.hideWhenUnavailable !== 'boolean') ||
        (rule.normalizeItems !== undefined && (typeof rule.normalizeItems !== 'function' || field.kind !== 'collection')) ||
        (rule.itemRules !== undefined && (field.kind !== 'collection' || !rule.itemRules || typeof rule.itemRules !== 'object' || Array.isArray(rule.itemRules)))) {
      throw new Error('Invalid Studio field rule: ' + key);
    }
  }
  return fields.map(field => {
    const {itemRules,...localRules} = rules[field.key] ?? {};
    return { ...field, ...localRules, ...(itemRules ? {itemFields:bindFieldRules(field.itemFields ?? [],itemRules)} : {}) };
  });
}

// The collection shape is portable data, never framework-specific elements or callbacks.
/** @param {Value | undefined} value @returns {value is readonly CollectionItem[]} */
export function isCollectionValue(value) { return Array.isArray(value); }

/** @param {Field} field @param {string} id @returns {CollectionItem} */
export function createCollectionItem(field, id) {
  return { id, values: /** @type {Record<string, ScalarValue>} */ (defaultsFor(field.itemFields ?? [])) };
}

/** @param {Field} field @param {unknown} value @returns {CollectionItem[] | null} */
function normalizeCollection(field, value) {
  if (!Array.isArray(value) || value.length < (field.minItems ?? 1) || value.length > (field.maxItems ?? 8)) return null;
  const ids = new Set();
  const result = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' ||
        !/^[a-z][a-z0-9-]{0,63}$/.test(item.id) || ids.has(item.id) ||
        !item.values || typeof item.values !== 'object' || Array.isArray(item.values)) return null;
    ids.add(item.id);
    result.push({ id: item.id, values: normalizeConfiguration(field.itemFields ?? [], item.values) });
  }
  return result;
}

/** @param {Value | undefined} a @param {Value | undefined} b */
export function sameConfigurationValue(a, b) {
  return a === b || (isCollectionValue(a) && isCollectionValue(b) && JSON.stringify(a) === JSON.stringify(b));
}
