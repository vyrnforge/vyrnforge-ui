// Repository-only semantic index. Existing Studio profiles own inspector
// values; token tooling owns token names and values. No runtime prop registry.
const entry = (category, kind, purpose, configuration, profile, tokens = []) =>
  Object.freeze({ category, kind, purpose, configuration, ...(profile ? { profile } : {}), tokens: Object.freeze(tokens) });

const contracts = Object.freeze({
  'geometry.control-size': entry('geometry', 'component', 'Applicable nominal control size; omission permits the existing scope/density fallback. The owner selects its geometry recipe.', 'scoped', 'control-size-inherit', ['--vf-control-height-sm', '--vf-control-height-md', '--vf-control-height-lg']),
  'geometry.editor-size': entry('geometry', 'component', 'Visual editor size; separate from native numeric size and intrinsic rows/cols.', 'scoped', 'field-size-inherit', ['--vf-control-height-sm', '--vf-control-height-md', '--vf-control-height-lg']),
  'geometry.control-radius': entry('geometry', 'token', 'Shared ordinary control corner geometry; not a universal radius prop.', 'theme', null, ['--vf-control-radius']),
  'geometry.editor-radius': entry('geometry', 'token', 'Editor radius role with existing control and TextField customization boundaries.', 'theme', null, ['--vf-editor-radius', '--vf-text-field-radius', '--vf-control-radius']),
  'geometry.surface-radius': entry('geometry', 'token', 'Surface corner geometry, independent of control size.', 'theme', null, ['--vf-radius-surface']),
  'geometry.full-width': entry('geometry', 'component', 'Opt into full available editor width, not a native size attribute.', 'instance', 'field-full-width'),
  'geometry.density': entry('geometry', 'scope', 'Independent density preference; not a second nominal size multiplier.', 'scoped', null),
  'typography.control': entry('typography', 'token', 'Control type family, size and weight roles.', 'theme', null, ['--vf-control-font-family', '--vf-control-font-size', '--vf-control-font-weight']),
  'typography.editor-content': entry('typography', 'token', 'Distinct value, placeholder, label, message and affix typography roles.', 'theme', null, ['--vf-editor-value-font', '--vf-editor-placeholder-font', '--vf-text-field-label-font', '--vf-text-field-message-font', '--vf-text-field-affix-font']),
  'typography.editor-alignment': entry('typography', 'component', 'Logical alignment of editable content.', 'instance', 'field-text-align'),
  'appearance.action-variant': entry('appearance', 'component', 'Action emphasis using the existing primary, secondary and ghost vocabulary.', 'instance', 'action-variant'),
  'appearance.editor-variant': entry('appearance', 'component', 'Composed editor appearance, not an action emphasis.', 'instance', 'field-variant'),
  'appearance.native-editor-variant': entry('appearance', 'component', 'Native editor appearance including the existing unstyled option.', 'instance', 'native-field-appearance'),
  'appearance.semantic-paint': entry('appearance', 'token', 'Semantic surface, foreground, border and action colors; state mapping remains owner-specific.', 'theme', null, ['--vf-color-surface', '--vf-color-text', '--vf-color-border', '--vf-color-accent-background', '--vf-color-accent-foreground']),
  'appearance.focus-paint': entry('accessibility', 'token', 'Visible focus color; focus semantics remain part of the owner contract.', 'theme', null, ['--vf-color-focus-ring']),
  'appearance.elevation': entry('appearance', 'token', 'Shared shadow roles and overlay elevation.', 'theme', null, ['--vf-shadow-sm', '--vf-shadow-md', '--vf-shadow-lg', '--vf-shadow-popover']),
  'layout.spacing': entry('layout', 'token', 'Shared spacing scale; padding/gap recipes remain with their owners.', 'theme', null, ['--vf-space-xs', '--vf-space-sm', '--vf-space-md', '--vf-space-lg']),
  'artwork.action-preview': entry('media', 'preview', 'Studio artwork specimen selection, not a universal artwork prop.', 'preview', 'action-artwork'),
  'media.object-fit': entry('media', 'native', 'Native CSS image fit; not a global theme preference.', 'instance', 'image-fit'),
  'media.object-position': entry('media', 'native', 'Native CSS image position.', 'instance', 'image-position'),
  'media.source': entry('media', 'native', 'Native image source URL.', 'instance', 'image-src'),
  'media.source-set': entry('media', 'native', 'Native responsive image candidates.', 'instance', 'image-srcset'),
  'media.source-sizes': entry('media', 'native', 'Native responsive source size hints, not visual control size.', 'instance', 'image-sizes'),
  'media.loading': entry('media', 'native', 'Native image loading strategy, not a busy indicator.', 'instance', 'image-loading'),
  'media.decoding': entry('media', 'native', 'Native image decoding hint.', 'instance', 'image-decoding'),
  'interaction.disabled': entry('interaction', 'native', 'Disable applicable native-backed interaction; preserve owner-specific semantics.', 'instance', 'disabled'),
  'interaction.read-only': entry('interaction', 'component', 'Read-only editing policy, distinct from disabled.', 'instance', 'field-read-only'),
  'interaction.loading': entry('interaction', 'component', 'Owner-supported busy presentation; never a global state.', 'instance', 'control-loading'),
  'forms.required': entry('forms', 'native', 'Required native-backed form participation; not global validation state.', 'instance', 'required'),
  'forms.invalid': entry('forms', 'component', 'Applicable invalid presentation and semantics; not a global setting.', 'instance', 'invalid'),
  'forms.placeholder': entry('forms', 'native', 'Placeholder content, not a substitute for an accessible label.', 'instance', 'field-placeholder'),
  'forms.full-label-placement': entry('forms', 'component', 'Supported outside/floating label placement with outside default.', 'instance', 'field-label-outside'),
  'forms.floating-label-placement': entry('forms', 'component', 'Same label vocabulary with the existing floating default.', 'instance', 'field-label-floating'),
  'forms.helper-content': entry('forms', 'component', 'Contextual field description; not validation state.', 'instance', 'field-helper'),
  'forms.error-content': entry('forms', 'component', 'Field error message; preserve accessible association.', 'instance', 'field-error'),
  'forms.clearable': entry('forms', 'component', 'Applicable clear action; no automatic business policy.', 'instance', 'clearable'),
  'overlay.collection-placement': entry('overlay', 'component', 'Existing collection popup placement choices; collision policy remains separate.', 'instance', 'collection-popup-placement'),
  'overlay.collection-width': entry('overlay', 'component', 'Existing collection popup width policy.', 'instance', 'collection-popup-width'),
  'overlay.backdrop': entry('overlay', 'token', 'Modal backdrop paint, not dismissal policy.', 'theme', null, ['--vf-backdrop-color']),
  'motion.control': entry('motion', 'token', 'Shared timing and easing roles, subject to reduced motion.', 'theme', null, ['--vf-control-motion-duration', '--vf-motion-easing-standard']),
  'motion.feedback': entry('motion', 'token', 'Loading animation timing roles, separate from instance busy state.', 'theme', null, ['--vf-motion-duration-loading-spin', '--vf-motion-duration-loading-shimmer', '--vf-motion-easing-loading']),
  'accessibility.direction-preview': entry('accessibility', 'preview', 'Studio LTR/RTL preview; production direction is the native DOM scope.', 'preview', 'component-direction'),
  'accessibility.naming': entry('accessibility', 'native', 'Accessible name, description and relationships; do not synthesize a universal ARIA prop bag.', 'instance', null),
});

export function propertyContractIds() {
  return Object.keys(contracts);
}

export function propertyContract(id) {
  if (!Object.hasOwn(contracts, id)) throw new Error('Unknown property contract: ' + id);
  const contract = contracts[id];
  return { id, ...contract, tokens: [...contract.tokens] };
}

export function propertyContractProfile(id) {
  const contract = propertyContract(id);
  if (!contract.profile) throw new Error('Property contract has no Studio field: ' + id);
  return contract.profile;
}

// Authored evidence only: a local field may be reusable after review; never
// infer a public API or semantic identity from its spelling or an old profile.
export function projectPropertyContractUsage(configuration) {
  const shared = [], legacy = [], local = [];
  function visit(fields, parent = []) {
    for (const field of fields) {
      if (Object.hasOwn(field, 'contract')) {
        shared.push({ parent, contract: propertyContract(field.contract) });
      } else if (Object.hasOwn(field, 'profile')) {
        legacy.push({ parent, profile: field.profile });
      } else {
        local.push({ parent, key: field.key });
        if (field.kind === 'collection') visit(field.itemFields, [...parent, field.key]);
      }
    }
  }
  visit(configuration?.fields ?? []);
  return { shared, legacy, local };
}
