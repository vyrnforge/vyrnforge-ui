// Repository-only semantic index. Existing Studio profiles own inspector
// values; token tooling owns token names and values. No runtime prop registry.
const entry = (category, kind, purpose, configuration, profile, tokens = []) =>
  Object.freeze({ category, kind, purpose, configuration, ...(profile ? { profile } : {}), tokens: Object.freeze(tokens) });

const contracts = Object.freeze({
  'geometry.compact-chip-size': entry('geometry', 'component', 'Compact Chip footprint and removal affordance; existing fixed nominal default, not an inherited ordinary control height.', 'instance', 'control-size'),
  'geometry.identity-size': entry('geometry', 'component', 'Avatar identity footprint with applicable group default; not global control sizing.', 'instance', 'control-size'),
  'geometry.switch-size': entry('geometry', 'component', 'Switch nominal selection drives independent track, thumb and interaction target; existing Studio fixed selection, runtime scoped omission remains separate.', 'scoped', 'control-size'),
  'appearance.chip-variant': entry('appearance', 'component', 'Chip filled or outlined surface, not action emphasis.', 'instance', 'filled-outlined'),
  'appearance.chip-tone': entry('appearance', 'component', 'Chip semantic tone, with mode-specific paint and selection semantics.', 'instance', 'semantic-tone'),
  'interaction.chip-selection': entry('interaction', 'component', 'Selection of a selectable Chip, not generic pressed state or a global preference.', 'instance', 'selected'),
  'interaction.chip-disabled': entry('interaction', 'component', 'Chip mode-dependent disabled policy, including nonnative link and selectable presentation.', 'instance', 'disabled'),
  'typography.chip-wrap': entry('typography', 'component', 'Opt in to wrapping a Chip label; distinct from clipping an editor value.', 'instance', 'wrap-label'),
  'appearance.switch-variant': entry('appearance', 'component', 'Switch filled or outlined track presentation, not Chip surface or action emphasis.', 'instance', 'surface-variant'),
  'interaction.switch-read-only': entry('interaction', 'component', 'Switch remains perceivable and nonmodifiable; preserve its specific native-backed interaction policy.', 'instance', 'field-read-only'),
  'geometry.textarea-autosize': entry('geometry', 'component', 'Textarea content-driven block sizing, independent of nominal editor size and native rows.', 'instance', 'field-autosize'),
  'geometry.textarea-resize': entry('geometry', 'component', 'Textarea native resize policy; native preview option represents omission.', 'instance', 'field-resize'),
  'appearance.native-select-variant': entry('appearance', 'component', 'Native select editor presentation with outlined, filled or underlined choices; platform popup remains native.', 'instance', 'field-variant'),
  'geometry.nominal-control-height': entry('geometry', 'token', 'Nominal height tokens for action and single-line editor recipes, not native choice indicators.', 'theme', null, ['--vf-control-height-sm', '--vf-control-height-md', '--vf-control-height-lg']),
  'geometry.choice-indicator': entry('geometry', 'token', 'Native choice indicator geometry and the separately enforced minimum target.', 'theme', null, ['--vf-space-xs', '--vf-space-lg']),
  'geometry.text-field-radius': entry('geometry', 'token', 'Composed TextField-specific radius override.', 'theme', null, ['--vf-text-field-radius']),
  'typography.editor-base': entry('typography', 'token', 'Shared fallback typography for editors.', 'theme', null, ['--vf-control-font-family', '--vf-control-font-size', '--vf-font-weight-regular', '--vf-line-height-normal']),
  'typography.input-content': entry('typography', 'token', 'Native Input value and placeholder overrides.', 'theme', null, ['--vf-input-value-font', '--vf-input-placeholder-font']),
  'typography.text-field-content': entry('typography', 'token', 'Composed field value, placeholder, label, helper and affix typography.', 'theme', null, ['--vf-text-field-value-font', '--vf-text-field-value-letter-spacing', '--vf-text-field-placeholder-font', '--vf-text-field-placeholder-letter-spacing', '--vf-text-field-label-font', '--vf-text-field-label-letter-spacing', '--vf-text-field-message-font', '--vf-text-field-message-letter-spacing', '--vf-text-field-affix-font', '--vf-text-field-affix-letter-spacing', '--vf-font-family-sans', '--vf-font-weight-medium', '--vf-font-size-xs', '--vf-font-size-sm']),
  'typography.action-content': entry('typography', 'token', 'Action size-specific type scale and line height.', 'theme', null, ['--vf-font-size-sm', '--vf-font-size-md', '--vf-line-height-tight']),
  'appearance.action-paint': entry('appearance', 'token', 'Ordinary action variant foregrounds, backgrounds and interaction paints.', 'theme', null, ['--vf-color-accent-background', '--vf-color-accent-background-hover', '--vf-color-accent-background-pressed', '--vf-color-accent-foreground', '--vf-color-surface', '--vf-color-surface-hover', '--vf-color-surface-pressed', '--vf-color-text', '--vf-color-border-required']),
  'appearance.editor-paint': entry('appearance', 'token', 'Editor surface, text, border and invalid-state roles.', 'theme', null, ['--vf-editor-background', '--vf-editor-border-color', '--vf-color-surface', '--vf-color-surface-hover', '--vf-color-surface-subtle', '--vf-color-text', '--vf-color-text-muted', '--vf-color-border-required', '--vf-color-danger-border']),
  'appearance.text-field-paint': entry('appearance', 'token', 'Composed field-specific paint overrides and status paints.', 'theme', null, ['--vf-text-field-background', '--vf-text-field-border-color', '--vf-color-danger-foreground', '--vf-color-warning-foreground', '--vf-color-success-foreground', '--vf-color-warning-border', '--vf-color-success-border']),
  'appearance.choice-paint': entry('appearance', 'token', 'Native choice indicator surface, accent, border and invalid paint.', 'theme', null, ['--vf-color-surface', '--vf-color-surface-hover', '--vf-color-text-subtle', '--vf-color-border-required', '--vf-color-accent-background', '--vf-color-accent-background-hover', '--vf-color-danger-border']),
  'appearance.choice-mark': entry('appearance', 'token', 'Checked/mixed checkbox mark foreground.', 'theme', null, ['--vf-color-accent-foreground']),
  'appearance.disabled-paint': entry('appearance', 'token', 'Shared disabled semantic paint.', 'theme', null, ['--vf-color-disabled-background', '--vf-color-disabled-foreground', '--vf-color-disabled-border']),
  'layout.action-spacing': entry('layout', 'token', 'Ordinary action spacing inputs, not arbitrary per-instance margins.', 'theme', null, ['--vf-space-xs', '--vf-space-sm']),
  'layout.editor-spacing': entry('layout', 'token', 'Editor padding and supporting content spacing inputs.', 'theme', null, ['--vf-space-2xs', '--vf-space-xs', '--vf-space-sm', '--vf-space-md']),
  'geometry.control-size': entry('geometry', 'component', 'Applicable nominal control size; omission permits the existing scope/density fallback. The owner selects its geometry recipe.', 'scoped', 'control-size-inherit'),
  'geometry.editor-size': entry('geometry', 'component', 'Visual editor size; separate from native numeric size and intrinsic rows/cols.', 'scoped', 'field-size-inherit'),
  'geometry.switch-track': entry('geometry', 'token', 'Switch medium track/thumb dimensions, radius and padding; size recipes and target floor remain owner-owned.', 'theme', null, ['--vf-switch-track-width', '--vf-switch-track-height', '--vf-switch-thumb-size', '--vf-switch-track-radius', '--vf-switch-thumb-radius', '--vf-switch-track-padding', '--vf-control-radius', '--vf-space-2xs']),
  'geometry.switch-target': entry('geometry', 'token', 'Enhanced Switch interaction target uses nominal height tokens independently of painted track.', 'theme', null, ['--vf-control-height-sm', '--vf-control-height-md', '--vf-control-height-lg']),
  'appearance.switch-paint': entry('appearance', 'token', 'Switch checked/unchecked track and thumb roles, border and semantic state fallbacks.', 'theme', null, ['--vf-switch-checked-track-color', '--vf-switch-unchecked-track-color', '--vf-switch-checked-thumb-color', '--vf-switch-thumb-color', '--vf-switch-track-border-color', '--vf-switch-thumb-border-color', '--vf-color-accent-background', '--vf-color-accent-background-hover', '--vf-color-accent-background-pressed', '--vf-color-accent-foreground', '--vf-color-surface', '--vf-color-surface-pressed', '--vf-color-border', '--vf-color-border-required', '--vf-color-text', '--vf-color-text-muted', '--vf-color-success-border', '--vf-color-warning-border', '--vf-color-info-border', '--vf-color-danger-border']),
  'appearance.switch-elevation': entry('appearance', 'token', 'Optional thumb-specific elevation.', 'theme', null, ['--vf-switch-thumb-shadow']),
  'media.switch-artwork': entry('media', 'token', 'Track/thumb artwork sizing, not a generic artwork prop.', 'theme', null, ['--vf-switch-artwork-size']),
  'typography.switch-label': entry('typography', 'token', 'Track-label typography, with shared font family fallback.', 'theme', null, ['--vf-switch-track-label-font', '--vf-control-font-family']),
  'layout.switch-label-gap': entry('layout', 'token', 'Switch outer label gap.', 'theme', null, ['--vf-switch-label-gap', '--vf-space-xs']),
  'motion.switch-loading': entry('motion', 'token', 'Switch busy indicator size and spinner duration overrides.', 'theme', null, ['--vf-loading-indicator-size', '--vf-loading-spinner-duration', '--vf-motion-duration-loading-spin', '--vf-motion-easing-loading']),
  'typography.textarea-content': entry('typography', 'token', 'Textarea-specific value and placeholder font overrides.', 'theme', null, ['--vf-textarea-value-font', '--vf-textarea-placeholder-font']),
  'typography.editor-value': entry('typography', 'token', 'Editor value font and letter spacing without placeholder roles.', 'theme', null, ['--vf-editor-value-font', '--vf-editor-value-letter-spacing']),
  'appearance.native-select-paint': entry('appearance', 'token', 'Native select surface, text, border and invalid-state roles; not OS popup paint.', 'theme', null, ['--vf-editor-background', '--vf-editor-border-color', '--vf-color-surface', '--vf-color-surface-hover', '--vf-color-text', '--vf-color-border-required', '--vf-color-danger-border']),
  'layout.editor-inline-spacing': entry('layout', 'token', 'Native editor inline padding recipe; does not impose vertical padding on native picker.', 'theme', null, ['--vf-space-2xs', '--vf-space-xs', '--vf-space-sm', '--vf-space-md']),
  'typography.collection-field-label': entry('typography', 'token', 'Composed selection field label and message typography, distinct from editable value and affix roles.', 'theme', null, ['--vf-text-field-label-font', '--vf-text-field-label-letter-spacing', '--vf-text-field-message-font', '--vf-text-field-message-letter-spacing', '--vf-font-weight-medium', '--vf-font-size-xs', '--vf-font-size-sm', '--vf-font-family-sans']),
  'appearance.collection-field-paint': entry('appearance', 'token', 'Composed selection trigger and label/message paint; no TextField-specific frame overrides.', 'theme', null, ['--vf-editor-background', '--vf-editor-border-color', '--vf-color-surface', '--vf-color-surface-hover', '--vf-color-surface-subtle', '--vf-color-surface-pressed', '--vf-color-text', '--vf-color-text-muted', '--vf-color-border-required', '--vf-color-danger-border', '--vf-color-danger-foreground']),
  'geometry.collection-popup': entry('geometry', 'token', 'Collection popup/option corner geometry and base option height; positioning and viewport constraints are owner behavior.', 'theme', null, ['--vf-control-radius', '--vf-control-height-sm']),
  'appearance.collection-popup-paint': entry('appearance', 'token', 'Collection popup surface, border, selected, hover, pressed and disabled option paint.', 'theme', null, ['--vf-color-surface', '--vf-color-border', '--vf-color-text', '--vf-color-text-muted', '--vf-color-surface-hover', '--vf-color-surface-pressed', '--vf-color-accent-subtle', '--vf-color-accent-subtle-hover', '--vf-color-disabled-foreground']),
  'appearance.collection-popup-elevation': entry('appearance', 'token', 'Shared selection popup elevation with medium-shadow fallback.', 'theme', null, ['--vf-shadow-popover', '--vf-shadow-md']),
  'layout.collection-popup-spacing': entry('layout', 'token', 'Selection popup inset, option and group spacing.', 'theme', null, ['--vf-space-2xs', '--vf-space-xs', '--vf-space-sm', '--vf-space-md']),
  'motion.collection-popup': entry('motion', 'token', 'Shared popup entry timing; reduced-motion and forced-colors rules remain in CSS.', 'theme', null, ['--vf-motion-duration-enter', '--vf-motion-easing-standard']),
  'geometry.slider-track': entry('geometry', 'token', 'Slider painted track thickness and thumb artwork size, separate from native interaction target.', 'theme', null, ['--vf-slider-track-size', '--vf-slider-thumb-size']),
  'geometry.slider-target': entry('geometry', 'token', 'Nominal native range target heights and focus corner radius; minimum target floor stays owner-owned.', 'theme', null, ['--vf-control-height-sm', '--vf-control-height-md', '--vf-control-height-lg', '--vf-control-radius']),
  'appearance.slider-paint': entry('appearance', 'token', 'Slider fill, handle and rest paint with native range state fallbacks.', 'theme', null, ['--vf-slider-fill-color', '--vf-slider-thumb-color', '--vf-slider-track-color', '--vf-color-accent-background', '--vf-color-accent-background-hover', '--vf-color-accent-background-pressed', '--vf-color-surface-pressed', '--vf-color-border-required', '--vf-color-surface', '--vf-color-danger-border']),
  'typography.slider-labels': entry('typography', 'token', 'Slider marks and optional value bubble typography; not native numeric value semantics.', 'theme', null, ['--vf-slider-mark-label-font', '--vf-slider-value-label-font', '--vf-font-size-xs', '--vf-line-height-normal', '--vf-control-font-family', '--vf-color-text-muted']),
  'layout.slider-marks': entry('layout', 'token', 'Slider tick and label spacing, including default value bubble clearance.', 'theme', null, ['--vf-space-xs', '--vf-space-sm']),
  'appearance.rating-paint': entry('appearance', 'token', 'Rating filled, empty and hover artwork, active cue and disabled artwork paint.', 'theme', null, ['--vf-rating-filled-color', '--vf-rating-empty-color', '--vf-rating-hover-color', '--vf-color-accent-background', '--vf-color-accent-background-hover', '--vf-color-accent-background-pressed', '--vf-color-border-strong', '--vf-color-disabled-foreground', '--vf-color-disabled-border']),
  'layout.rating-spacing': entry('layout', 'token', 'Rating artwork group spacing; target geometry remains independent of ordinary control size.', 'theme', null, ['--vf-rating-gap', '--vf-space-xs']),
  'geometry.rating-focus': entry('geometry', 'token', 'Rating option focus corner radius, not glyph or target size.', 'theme', null, ['--vf-control-radius']),
  'appearance.number-step-paint': entry('appearance', 'token', 'NumberField ghost step buttons and native compound action fallbacks; not general action variant selection.', 'theme', null, ['--vf-control-radius', '--vf-color-surface', '--vf-color-surface-hover', '--vf-color-surface-pressed', '--vf-color-text', '--vf-color-border', '--vf-color-disabled-background', '--vf-color-disabled-foreground', '--vf-color-disabled-border']),
  'geometry.tooltip-bubble': entry('geometry', 'token', 'Tooltip bubble radius, maximum inline width, arrow and anchor clearance, not ordinary control height.', 'theme', null, ['--vf-tooltip-radius', '--vf-tooltip-max-width', '--vf-tooltip-offset', '--vf-tooltip-arrow-size', '--vf-control-radius']),
  'appearance.tooltip-paint': entry('appearance', 'token', 'Tooltip contrasting surface and text paint with small elevation.', 'theme', null, ['--vf-tooltip-background', '--vf-tooltip-foreground', '--vf-color-text', '--vf-color-surface', '--vf-shadow-sm']),
  'typography.tooltip-content': entry('typography', 'token', 'Tooltip size-dependent typography and font override.', 'theme', null, ['--vf-tooltip-font', '--vf-font-size-xs', '--vf-font-size-sm', '--vf-font-size-md', '--vf-font-weight-regular', '--vf-line-height-normal', '--vf-control-font-family']),
  'layout.tooltip-spacing': entry('layout', 'token', 'Tooltip padding, arrow and offset fallback spacing.', 'theme', null, ['--vf-space-2xs', '--vf-space-xs', '--vf-space-sm']),
  'geometry.progress-track': entry('geometry', 'token', 'Native progress thickness and corner geometry, independent of control size.', 'theme', null, ['--vf-progress-size', '--vf-progress-radius']),
  'appearance.progress-paint': entry('appearance', 'token', 'Native progress fill and track colors, retaining system high-contrast behavior.', 'theme', null, ['--vf-progress-color', '--vf-progress-track-color', '--vf-color-accent-background', '--vf-color-border']),
  'geometry.skeleton-placeholder': entry('geometry', 'token', 'Skeleton line and block radius override; circular shape remains circular.', 'theme', null, ['--vf-skeleton-radius', '--vf-radius-surface']),
  'appearance.skeleton-paint': entry('appearance', 'token', 'Skeleton base and shimmer highlight with appearance-sensitive surface fallback.', 'theme', null, ['--vf-skeleton-color', '--vf-skeleton-highlight', '--vf-color-surface', '--vf-color-text', '--vf-color-surface-hover', '--vf-color-surface-pressed']),
  'motion.skeleton-placeholder': entry('motion', 'token', 'Skeleton shimmer or pulse duration and shimmer easing; reduced motion disables animation.', 'theme', null, ['--vf-skeleton-duration', '--vf-motion-duration-loading-shimmer', '--vf-motion-easing-loading']),
  'geometry.loading-indicator': entry('geometry', 'token', 'Loading indicator size and spinner thickness, not busy state or global control size.', 'theme', null, ['--vf-loading-indicator-size', '--vf-loading-indicator-thickness']),
  'appearance.loading-indicator': entry('appearance', 'token', 'Loading indicator and custom artwork colors; spinner track fallback remains distinct.', 'theme', null, ['--vf-loading-color', '--vf-loading-track-color', '--vf-loading-spinner-color', '--vf-loading-spinner-track-color', '--vf-loading-dots-color', '--vf-loading-bars-color', '--vf-loading-pulse-color', '--vf-loading-custom-color', '--vf-color-accent-background', '--vf-color-border', '--vf-color-text']),
  'motion.loading-indicator': entry('motion', 'token', 'Variant-specific duration overrides and shared spinner timing and easing.', 'theme', null, ['--vf-loading-indicator-duration', '--vf-loading-spinner-duration', '--vf-loading-dots-duration', '--vf-loading-bars-duration', '--vf-loading-pulse-duration', '--vf-motion-duration-loading-spin', '--vf-motion-easing-loading']),
  'geometry.fab': entry('geometry', 'token', 'FAB nominal target size, rounded corner override and square/round variants; retains its 44px floor.', 'theme', null, ['--vf-fab-height-sm', '--vf-fab-height-md', '--vf-fab-height-lg', '--vf-fab-radius', '--vf-control-radius']),
  'media.fab-artwork': entry('media', 'token', 'FAB artwork sizing separate from the action target.', 'theme', null, ['--vf-fab-icon-size']),
  'typography.fab-content': entry('typography', 'token', 'FAB-specific label typography and existing shared fallbacks.', 'theme', null, ['--vf-fab-font-family', '--vf-fab-font-size', '--vf-fab-font-weight', '--vf-control-font-family', '--vf-control-font-size', '--vf-control-font-weight', '--vf-font-size-sm', '--vf-font-size-md', '--vf-line-height-tight']),
  'layout.fab-spacing': entry('layout', 'token', 'FAB extended inline inset and gap; icon-only mode still removes padding.', 'theme', null, ['--vf-fab-padding-inline', '--vf-fab-gap', '--vf-space-sm', '--vf-space-md', '--vf-space-lg']),
  'appearance.fab-elevation': entry('appearance', 'token', 'FAB elevation with shared medium fallback; disabled and forced-color state retain no shadow.', 'theme', null, ['--vf-fab-shadow', '--vf-shadow-md']),
  'appearance.fab-tones': entry('appearance', 'token', 'FAB status tones and state contrast; neutral and accent remain existing action paint.', 'theme', null, ['--vf-color-success-background', '--vf-color-success-foreground', '--vf-color-success-border', '--vf-color-danger-background', '--vf-color-danger-foreground', '--vf-color-danger-border', '--vf-color-warning-background', '--vf-color-warning-foreground', '--vf-color-warning-border', '--vf-color-info-background', '--vf-color-info-foreground', '--vf-color-info-border']),
  'geometry.navigation-item': entry('geometry', 'token', 'Navigation item minimum height and radius, with existing explicit nominal size fallback and independent bottom navigation target floor.', 'theme', null, ['--vf-navigation-item-height', '--vf-navigation-item-radius', '--vf-control-height-sm', '--vf-control-height-md', '--vf-control-height-lg', '--vf-control-radius']),
  'layout.navigation-spacing': entry('layout', 'token', 'Navigation item inset, gap, nested indentation and group/list spacing.', 'theme', null, ['--vf-navigation-item-padding-inline', '--vf-navigation-item-gap', '--vf-navigation-nested-indent', '--vf-space-2xs', '--vf-space-xs', '--vf-space-sm', '--vf-space-md', '--vf-space-lg']),
  'typography.navigation-content': entry('typography', 'token', 'Destination, current destination and group-label typography.', 'theme', null, ['--vf-navigation-font-size', '--vf-navigation-font-weight', '--vf-navigation-current-font-weight', '--vf-control-font-family', '--vf-font-size-xs', '--vf-font-size-sm', '--vf-font-weight-regular', '--vf-font-weight-semibold', '--vf-font-weight-bold', '--vf-letter-spacing-wider']),
  'media.navigation-artwork': entry('media', 'token', 'Navigation leading artwork size independent of destination target.', 'theme', null, ['--vf-navigation-icon-size']),
  'appearance.navigation-current': entry('appearance', 'token', 'Current destination indicator width, paint and variant-dependent foreground/background; state remains native navigation semantics.', 'theme', null, ['--vf-navigation-current-indicator-width', '--vf-navigation-current-indicator-color', '--vf-navigation-current-background', '--vf-navigation-current-foreground', '--vf-color-accent-subtle', '--vf-color-accent-background', '--vf-color-accent-foreground', '--vf-color-focus-ring']),
  'appearance.navigation-surface': entry('appearance', 'token', 'Navigation text, group-label, hover and bottom-surface paint.', 'theme', null, ['--vf-color-text', '--vf-color-text-muted', '--vf-color-text-subtle', '--vf-color-border', '--vf-color-surface', '--vf-color-surface-hover']),
  'geometry.control-radius': entry('geometry', 'token', 'Shared ordinary control corner geometry; not a universal radius prop.', 'theme', null, ['--vf-control-radius']),
  'geometry.editor-radius': entry('geometry', 'token', 'Shared editor radius and its ordinary control fallback.', 'theme', null, ['--vf-editor-radius', '--vf-control-radius']),
  'geometry.surface-radius': entry('geometry', 'token', 'Surface corner geometry, independent of control size.', 'theme', null, ['--vf-radius-surface']),
  'geometry.full-width': entry('geometry', 'component', 'Opt into full available editor width, not a native size attribute.', 'instance', 'field-full-width'),
  'geometry.density': entry('geometry', 'scope', 'Independent density preference; not a second nominal size multiplier.', 'scoped', null),
  'typography.control': entry('typography', 'token', 'Control type family, size and weight roles.', 'theme', null, ['--vf-control-font-family', '--vf-control-font-size', '--vf-control-font-weight']),
  'typography.editor-content': entry('typography', 'token', 'Shared editor value and placeholder typography roles.', 'theme', null, ['--vf-editor-value-font', '--vf-editor-placeholder-font', '--vf-editor-value-letter-spacing', '--vf-editor-placeholder-letter-spacing']),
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

// The owner opts into semantic theme roles, not arbitrary token strings.
export function projectThemePropertyContracts(references = []) {
  if (!Array.isArray(references) || new Set(references).size !== references.length) {
    throw new Error('Invalid theme property contract references');
  }
  const roles = references.map(id => {
    const contract = propertyContract(id);
    if (contract.kind !== 'token' || contract.configuration !== 'theme' || !contract.tokens.length) {
      throw new Error('Not a theme property contract: ' + id);
    }
    return contract;
  });
  // Each token is displayed once. The first applicable role supplies its
  // grouping; all roles remain available in the owner contract projection.
  const seen = new Set();
  const tokens = roles.flatMap(role => role.tokens.flatMap(name => {
    if (seen.has(name)) return [];
    seen.add(name);
    return [{ name, category: role.category, contract: role.id }];
  }));
  return { roles, tokens };
}

// A presentation is already part of the owner's existing Studio configuration.
// It is not a new Product Graph owner or an independent token registry. Each
// reviewed presentation declares its own applicable roles; do not silently
// inherit ordinary owner roles when the geometry recipe differs.
export function projectThemePresentationContracts(presentations, configuration) {
  if (presentations === undefined) return {};
  if (!presentations || typeof presentations !== 'object' || Array.isArray(presentations)) {
    throw new Error('Invalid theme presentation contracts');
  }
  const field = configuration?.fields?.find(candidate => candidate.key === 'presentation' && candidate.kind === 'choice');
  const choices = new Set(field?.options?.map(option => option.value) ?? []);
  return Object.fromEntries(Object.entries(presentations).map(([name, references]) => {
    if (!/^[a-z][a-z0-9-]*$/.test(name) || !choices.has(name)) throw new Error('Unknown theme presentation: ' + name);
    const projection = projectThemePropertyContracts(references);
    if (!projection.roles.length) throw new Error('Empty theme presentation contracts: ' + name);
    return [name, projection];
  }));
}
