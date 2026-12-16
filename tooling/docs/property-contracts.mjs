// Repository-only semantic index. Existing Studio profiles own inspector
// values; token tooling owns token names and values. No runtime prop registry.
const entry = (category, kind, purpose, configuration, profile, tokens = []) =>
  Object.freeze({ category, kind, purpose, configuration, ...(profile ? { profile } : {}), tokens: Object.freeze(tokens) });

const contracts = Object.freeze({
  'appearance.readable-text-tone': entry('appearance', 'component', 'Shared readable semantic foreground roles and omitted/inherited Text color; primary/accent and secondary/muted are aliases. On-accent foreground requires an accent surface; not Badge or Chip surface severity.', 'instance', 'readable-text-tone'),
  'appearance.artwork-text-tone': entry('appearance', 'component', 'Same readable semantic foreground roles for monochrome Icon artwork; retain accent-colored specimen default. Primary/accent and secondary/muted are public aliases, not extra colors.', 'instance', 'artwork-text-tone'),
  'typography.text-role': entry('typography', 'component', 'Shared public TextVariant vocabulary; Text has a body-md default independent of its semantic HTML element.', 'instance', 'typography-role'),
  'typography.optional-text-role': entry('typography', 'component', 'Shared TextVariant vocabulary on inline Code; default omits the optional property and preserves native code typography. Not a CodeBlock property.', 'instance', 'typography-role-optional'),
  'geometry.compact-chip-size': entry('geometry', 'component', 'Compact Chip footprint and removal affordance; existing fixed nominal default, not an inherited ordinary control height.', 'instance', 'control-size'),
  'geometry.identity-size': entry('geometry', 'component', 'Avatar identity footprint with applicable group default; not global control sizing.', 'instance', 'control-size'),
  'geometry.switch-size': entry('geometry', 'component', 'Switch nominal selection drives independent track, thumb and interaction target; existing Studio fixed selection, runtime scoped omission remains separate.', 'scoped', 'control-size'),
  'appearance.chip-variant': entry('appearance', 'component', 'Chip filled or outlined surface, not action emphasis.', 'instance', 'filled-outlined'),
  'appearance.feedback-severity': entry('appearance', 'component', 'Shared semantic feedback severity independent from live announcement policy; preserve the Alert specimen default.', 'instance', 'feedback-severity'),
  'appearance.status-severity': entry('appearance', 'component', 'Shared feedback severity with neutral represented by omission of the optional StatusIndicator prop, not an extra severity enum member.', 'instance', 'status-severity'),
  'appearance.chip-tone': entry('appearance', 'component', 'Chip semantic tone, with mode-specific paint and selection semantics.', 'instance', 'semantic-tone'),
  'interaction.chip-selection': entry('interaction', 'component', 'Selection of a selectable Chip, not generic pressed state or a global preference.', 'instance', 'selected'),
  'interaction.chip-disabled': entry('interaction', 'component', 'Chip mode-dependent disabled policy, including nonnative link and selectable presentation.', 'instance', 'disabled'),
  'typography.chip-wrap': entry('typography', 'component', 'Opt in to wrapping a Chip label; distinct from clipping an editor value.', 'instance', 'wrap-label'),
  'appearance.switch-color': entry('appearance', 'component', 'Switch checked-track semantic color, with state-specific paint and the real color property; not the Chip or Badge tone contract.', 'instance', 'switch-color'),
  'appearance.switch-variant': entry('appearance', 'component', 'Switch filled or outlined track presentation, not Chip surface or action emphasis.', 'instance', 'surface-variant'),
  'interaction.switch-read-only': entry('interaction', 'component', 'Switch remains perceivable and nonmodifiable; preserve its specific native-backed interaction policy.', 'instance', 'field-read-only'),
  'geometry.textarea-autosize': entry('geometry', 'component', 'Textarea content-driven block sizing, independent of nominal editor size and native rows.', 'instance', 'field-autosize'),
  'geometry.textarea-fixed-rows': entry('geometry', 'native', 'Fixed native textarea row count; preserve the standalone Studio specimen subset and default, not the full runtime range.', 'instance', 'textarea-fixed-rows'),
  'geometry.textarea-fixed-rows-compact': entry('geometry', 'native', 'Fixed native textarea row count including the existing one-row composed TextField specimen; preserve the supported Studio subset.', 'instance', 'textarea-fixed-rows-compact'),
  'geometry.textarea-min-rows-two': entry('geometry', 'component', 'Autosize minimum row bound with existing standalone Studio default two; runtime omission is separate.', 'instance', 'textarea-min-rows-two'),
  'geometry.textarea-min-rows-one': entry('geometry', 'component', 'Autosize minimum row bound with existing composed TextField Studio default one; runtime omission is separate.', 'instance', 'textarea-min-rows-one'),
  'geometry.textarea-max-rows-eight': entry('geometry', 'component', 'Autosize maximum row bound with existing standalone Studio default eight; runtime omission is separate.', 'instance', 'textarea-max-rows-eight'),
  'geometry.textarea-max-rows-six': entry('geometry', 'component', 'Autosize maximum row bound with existing composed TextField Studio default six; runtime omission is separate.', 'instance', 'textarea-max-rows-six'),
  'geometry.textarea-resize': entry('geometry', 'component', 'Textarea native resize policy; native preview option represents omission.', 'instance', 'field-resize'),
  'appearance.native-select-variant': entry('appearance', 'component', 'Native select editor presentation with outlined, filled or underlined choices; platform popup remains native.', 'instance', 'field-variant'),
  'geometry.nominal-control-height': entry('geometry', 'token', 'Nominal height tokens for action and single-line editor recipes, not native choice indicators.', 'theme', null, ['--vf-control-height-sm', '--vf-control-height-md', '--vf-control-height-lg']),
  'geometry.choice-indicator': entry('geometry', 'token', 'Native choice indicator geometry and the separately enforced minimum target.', 'theme', null, ['--vf-space-xs', '--vf-space-md', '--vf-space-lg']),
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
  'geometry.navigation-size': entry('geometry', 'component', 'SideNav nominal destination geometry; Studio retains explicit medium selection, not an ordinary action prop.', 'instance', 'control-size'),
  'media.icon-size': entry('media', 'component', 'Nominal icon artwork size used by Icon and Rating artwork; interaction target remains independently owned.', 'instance', 'control-size'),
  'geometry.tabs-size': entry('geometry', 'component', 'Tabs list painted tab geometry via the documented data-vf-tabs-size marker; omission uses the existing component default.', 'instance', 'control-size-default'),
  'geometry.tooltip-size': entry('geometry', 'component', 'Tooltip content padding and typography, independent of trigger size.', 'instance', 'control-size'),
  'geometry.badge-size': entry('geometry', 'component', 'Badge count/dot footprint with existing medium default, independent of target geometry.', 'instance', 'control-size'),
  'geometry.list-size': entry('geometry', 'component', 'List row/content sizing, with existing medium default.', 'instance', 'control-size'),
  'geometry.slider-size': entry('geometry', 'component', 'Slider track/thumb nominal size; omission retains base artwork and density-driven target geometry.', 'instance', 'control-size-inherit'),
  'geometry.slider-tooltip-size': entry('geometry', 'component', 'Nested Slider tooltip size option, not Slider target or trigger size; shared choice vocabulary with its own binding/default.', 'instance', 'tooltip-size'),
  'geometry.loading-size': entry('geometry', 'component', 'Loading pattern indicator nominal size with existing medium default; not busy state or control height.', 'instance', 'control-size'),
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
  'geometry.control-radius': entry('geometry', 'token', 'Shared ordinary control corner geometry; not a universal radius prop.', 'theme', null, ['--vf-control-radius']),
  'geometry.editor-radius': entry('geometry', 'token', 'Shared editor radius and its ordinary control fallback.', 'theme', null, ['--vf-editor-radius', '--vf-control-radius']),
  'geometry.surface-radius': entry('geometry', 'token', 'Surface corner geometry, independent of control size.', 'theme', null, ['--vf-radius-surface']),
  'layout.orientation-horizontal': entry('layout', 'component', 'Supported horizontal or vertical orientation with a horizontal default; the owner retains its layout, keyboard and ARIA semantics.', 'instance', 'control-orientation-horizontal'),
  'layout.orientation-vertical': entry('layout', 'component', 'Supported horizontal or vertical orientation with a vertical default; preserve owner-specific responsive and interaction policy.', 'instance', 'control-orientation-vertical'),
  'layout.group-orientation': entry('layout', 'component', 'Button Group composed layout axis, with existing capitalized choice labels and horizontal default; not a new runtime group API.', 'instance', 'group-orientation'),
  'geometry.full-width': entry('geometry', 'component', 'Opt into full available editor width, not a native size attribute.', 'instance', 'field-full-width'),
  'geometry.density': entry('geometry', 'scope', 'Independent density preference; not a second nominal size multiplier.', 'scoped', null),
  'typography.control': entry('typography', 'token', 'Control type family, size and weight roles.', 'theme', null, ['--vf-control-font-family', '--vf-control-font-size', '--vf-control-font-weight']),
  'typography.editor-content': entry('typography', 'token', 'Shared editor value and placeholder typography roles.', 'theme', null, ['--vf-editor-value-font', '--vf-editor-placeholder-font', '--vf-editor-value-letter-spacing', '--vf-editor-placeholder-letter-spacing']),
  'typography.editor-alignment': entry('typography', 'component', 'Logical alignment of editable content.', 'instance', 'field-text-align'),
  'appearance.action-variant': entry('appearance', 'component', 'Action emphasis using the existing primary, secondary and ghost vocabulary.', 'instance', 'action-variant'),
  'appearance.group-action-variant': entry('appearance', 'component', 'Group-owned action emphasis for ordinary Button members only; retain the secondary default and distinct ToggleButton pressed-state presentation.', 'instance', 'group-action-variant'),
  'appearance.editor-variant': entry('appearance', 'component', 'Composed editor appearance, not an action emphasis.', 'instance', 'field-variant'),
  'appearance.native-editor-variant': entry('appearance', 'component', 'Native editor appearance including the existing unstyled option.', 'instance', 'native-field-appearance'),
  'appearance.semantic-paint': entry('appearance', 'token', 'Semantic surface, foreground, border and action colors; state mapping remains owner-specific.', 'theme', null, ['--vf-color-surface', '--vf-color-text', '--vf-color-border', '--vf-color-accent-background', '--vf-color-accent-foreground']),
  'appearance.focus-paint': entry('accessibility', 'token', 'Visible focus color; focus semantics remain part of the owner contract.', 'theme', null, ['--vf-color-focus-ring']),
  'appearance.elevation': entry('appearance', 'token', 'Shared shadow roles and overlay elevation.', 'theme', null, ['--vf-shadow-sm', '--vf-shadow-md', '--vf-shadow-lg', '--vf-shadow-popover']),
  'layout.spacing': entry('layout', 'token', 'Shared spacing scale; padding/gap recipes remain with their owners.', 'theme', null, ['--vf-space-xs', '--vf-space-sm', '--vf-space-md', '--vf-space-lg']),
  'forms.native-action-type': entry('forms', 'native', 'Native button, submit and reset behavior on action controls; default button prevents accidental form submission.', 'instance', 'native-action-type'),
  'artwork.trailing-action-example': entry('media', 'preview', 'Place composed artwork after a visible action label; not a public trailing boolean.', 'preview', 'trailing-action'),
  'artwork.action-preview': entry('media', 'preview', 'Studio artwork specimen selection, not a universal artwork prop.', 'preview', 'action-artwork'),
  'media.object-fit': entry('media', 'native', 'Native CSS image fit; not a global theme preference.', 'instance', 'image-fit'),
  'media.object-position': entry('media', 'native', 'Native CSS image position.', 'instance', 'image-position'),
  'media.source': entry('media', 'native', 'Native image source URL.', 'instance', 'image-src'),
  'media.source-set': entry('media', 'native', 'Native responsive image candidates.', 'instance', 'image-srcset'),
  'media.source-sizes': entry('media', 'native', 'Native responsive source size hints, not visual control size.', 'instance', 'image-sizes'),
  'media.loading': entry('media', 'native', 'Native image loading strategy, not a busy indicator.', 'instance', 'image-loading'),
  'media.decoding': entry('media', 'native', 'Native image decoding hint.', 'instance', 'image-decoding'),
  'forms.framework-selection-example': entry('forms', 'preview', 'Authored framework selection specimen; Listbox uses scalar or array membership according to its mode, MultiSelect uses array membership. Not a public selected string prop.', 'preview', 'framework-selection-example'),
  'interaction.framework-option-disabled-example': entry('interaction', 'preview', 'Disable the Vue option in the authored framework specimen, not the collection root or the documentation framework.', 'preview', 'framework-option-disabled-example'),
  'interaction.disabled': entry('interaction', 'native', 'Disable applicable native-backed interaction; preserve owner-specific semantics.', 'instance', 'disabled'),
  'interaction.read-only': entry('interaction', 'component', 'Read-only editing policy, distinct from disabled.', 'instance', 'field-read-only'),
  'interaction.loading': entry('interaction', 'component', 'Owner-supported busy presentation; never a global state.', 'instance', 'control-loading'),
  'forms.range-minimum': entry('forms', 'component', 'Numeric lower bound for the native Slider or paired RangeSlider specimen; not a rating count or a text length.', 'instance', 'range-minimum'),
  'forms.range-maximum': entry('forms', 'component', 'Numeric upper bound for the native Slider or paired RangeSlider specimen; runtime normalization remains owner-specific.', 'instance', 'range-maximum'),
  'forms.slider-step': entry('forms', 'native', 'Native range input increment or any; preserve the existing Slider specimen subset.', 'instance', 'slider-step'),
  'forms.interval-step': entry('forms', 'component', 'Positive numeric RangeSlider interval increment; no native any option in the public paired-control contract.', 'instance', 'interval-step'),
  'forms.required': entry('forms', 'native', 'Required native-backed form participation; not global validation state.', 'instance', 'required'),
  'forms.invalid': entry('forms', 'component', 'Applicable invalid presentation and semantics; not a global setting.', 'instance', 'invalid'),
  'forms.file-multiple': entry('forms', 'native', 'Native file input multiple-selection policy, including a composed uploader backed by that same input; no upload queue or transport behavior.', 'instance', 'file-multiple'),
  'forms.file-accept-hint': entry('forms', 'native', 'Native accept chooser hint; any represents omission. Not file validation, drop filtering, authorization or transfer policy.', 'instance', 'file-accept'),
  'forms.initial-text': entry('forms', 'native', 'Authored initial uncontrolled text value; not a live value editor or controlled state.', 'instance', 'field-initial-text'),
  'forms.text-input-type': entry('forms', 'native', 'Common supported text-like input type subset; owner-specific types and multiline applicability remain separate.', 'instance', 'field-type'),
  'forms.collection-example-label': entry('forms', 'preview', 'Country-selection specimen label; preserve actual native label association or composed accessible field label.', 'preview', 'collection-label'),
  'forms.collection-example-placeholder': entry('forms', 'preview', 'Unselected country-selection specimen hint; native select uses an empty option, composed selectors use their placeholder API. Not an accessible name.', 'preview', 'collection-placeholder'),
  'forms.collection-example-initial': entry('forms', 'preview', 'Initial country choice in the authored specimen, including unselected; preserve the owner selection shape and controlled/uncontrolled policy.', 'preview', 'collection-initial'),
  'forms.collection-rich-example': entry('forms', 'preview', 'Include descriptive content on authored collection options, using actual option data; not a universal rich prop.', 'preview', 'collection-rich'),
  'forms.collection-grouped-example': entry('forms', 'preview', 'Compose grouped option examples using the owner-supported group data or grouping callback; not a universal grouped prop.', 'preview', 'collection-grouped'),
  'media.field-leading-example': entry('media', 'preview', 'Include authored icon in the actual field leading slot; not a public leadingIcon boolean.', 'preview', 'field-leading-icon'),
  'forms.field-prefix': entry('forms', 'component', 'Visible text before the editable value; shared TextField and NumberField affix contract, not part of the submitted value.', 'instance', 'field-prefix'),
  'forms.field-suffix': entry('forms', 'component', 'Visible text after the editable value; shared TextField and NumberField affix contract, not part of the submitted value.', 'instance', 'field-suffix'),
  'interaction.controlled-editor-example': entry('interaction', 'preview', 'Demonstrate controlled versus uncontrolled NumberField editing in preview and generated source; not a public controlled boolean.', 'preview', 'controlled-usage'),
  'interaction.controlled-source-example': entry('interaction', 'preview', 'Choose controlled versus default-value or default-open generated usage; the live Studio specimen remains managed by the workspace. Not a public controlled boolean.', 'preview', 'controlled-source'),
  'interaction.disclosure-open': entry('interaction', 'component', 'Expand or collapse the in-flow disclosure panel, distinct from transient overlay focus and dismissal behavior.', 'instance', 'open-state'),
  'interaction.rating-clearable': entry('interaction', 'component', 'Allow an interactive Rating to clear its score through repeat selection; not an editor clear button.', 'instance', 'clearable'),
  'media.navigation-leading-example': entry('media', 'preview', 'Include authored icons in SideNavLink leading slots; retain the existing collapse eligibility and default-on navigation specimen.', 'preview', 'command-artwork'),
  'interaction.toggle-group-member-selected': entry('interaction', 'preview', 'Edit membership in the ToggleGroup root value through an authored member; not an item selected prop.', 'preview', 'selected'),
  'appearance.chip-member-tone-example': entry('appearance', 'preview', 'Resolve a TagGroup specimen member tone to its own Chip tone or the authored group default; inherit is not a Chip public tone.', 'preview', 'member-tone-inherit'),
  'forms.action-member-label-example': entry('forms', 'preview', 'Author child action content in Button Group or SplitButton specimens; no universal label prop.', 'preview', 'member-action-label'),
  'media.tab-leading-example': entry('media', 'preview', 'Include real Icon children in authored tab labels, not a Tabs artwork prop.', 'preview', 'leading-icons'),
  'media.avatar-source-example': entry('media', 'preview', 'Select authored Avatar source mode, including unavailable source to demonstrate fallback; bind actual src and responsive image attributes.', 'preview', 'image-source-with-failure'),
  'appearance.badge-tone': entry('appearance', 'component', 'Noninteractive Badge tone restricted to neutral, accent and danger; not Chip or FAB tone.', 'instance', 'indicator-tone'),
  'layout.badge-anchor-origin': entry('layout', 'component', 'Badge anchorOrigin expressed as vertical and logical horizontal components, not popup or Float placement.', 'instance', 'indicator-placement'),
  'media.image-source-example': entry('media', 'preview', 'Select an authored sample or custom Image URL; actual src and native responsive attributes remain independent.', 'preview', 'image-source'),
  'media.image-aspect-ratio': entry('media', 'native', 'Native CSS aspect-ratio on an Image; natural omits the style override and is not a CSS value.', 'instance', 'image-ratio'),
  'appearance.fab-tone': entry('appearance', 'component', 'FAB-specific semantic tone with accent default and six supported public values.', 'instance', 'fab-tone'),
  'appearance.fab-variant': entry('appearance', 'component', 'FAB action emphasis supports primary and secondary, not ordinary Button ghost.', 'instance', 'fab-variant'),
  'layout.fab-placement-example': entry('layout', 'preview', 'Choose inline FAB or a real Float wrapper with logical corner placement; not a FAB placement prop.', 'preview', 'fab-placement'),
  'forms.placeholder': entry('forms', 'native', 'Placeholder content, not a substitute for an accessible label.', 'instance', 'field-placeholder'),
  'forms.full-label-placement': entry('forms', 'component', 'Supported outside/floating label placement with outside default.', 'instance', 'field-label-outside'),
  'forms.floating-label-placement': entry('forms', 'component', 'Same label vocabulary with the existing floating default.', 'instance', 'field-label-floating'),
  'forms.helper-content': entry('forms', 'component', 'Contextual field description; not validation state.', 'instance', 'field-helper'),
  'forms.error-content': entry('forms', 'component', 'Field error message; preserve accessible association.', 'instance', 'field-error'),
  'forms.clearable': entry('forms', 'component', 'Applicable clear action; no automatic business policy.', 'instance', 'clearable'),
  'overlay.anchored-placement': entry('overlay', 'component', 'Preferred placement of a shared anchored overlay; actual collision and trigger behavior remain owner-specific.', 'instance', 'anchored-placement'),
  'overlay.open-state': entry('overlay', 'component', 'Explicit open state of an interactive overlay; preserve owner-specific trigger, dismissal and focus policy.', 'instance', 'open-state'),
  'media.command-leading-artwork': entry('media', 'component', 'Show existing leading command artwork in the executable composition; not a root component prop.', 'instance', 'command-artwork'),
  'typography.command-descriptions': entry('typography', 'component', 'Show command item description content and accessible descriptions in the authored composition.', 'instance', 'command-descriptions'),
  'typography.command-shortcut-labels': entry('typography', 'component', 'Show illustrative command shortcut labels without registering keyboard shortcuts.', 'instance', 'command-shortcuts'),
  'layout.command-separator': entry('layout', 'component', 'Include the real separator part in command or toolbar composition.', 'instance', 'command-separator'),
  'appearance.command-destructive-example': entry('appearance', 'component', 'Include the existing destructive-tone example command; no domain operation is executed.', 'instance', 'command-danger'),
  'interaction.command-disabled-example': entry('interaction', 'component', 'Disable the authored Archive command item, not the entire command surface.', 'instance', 'command-disabled-archive'),
  'overlay.modal-title': entry('overlay', 'component', 'Title content rendered through the actual modal title part.', 'instance', 'modal-title'),
  'overlay.modal-description': entry('overlay', 'component', 'Description content rendered through the actual modal description part.', 'instance', 'modal-message'),
  'layout.modal-header': entry('layout', 'component', 'Include the optional modal header composition while preserving the accessible title and description.', 'instance', 'modal-header'),
  'layout.modal-footer': entry('layout', 'component', 'Include the optional modal footer composition while retaining the close or decision actions.', 'instance', 'modal-footer'),
  'layout.modal-section-dividers': entry('layout', 'component', 'Enable the actual header and footer divider presentation when those parts are present.', 'instance', 'modal-dividers'),
  'layout.modal-scroll-example': entry('layout', 'component', 'Compose longer example body content with an accessible scrolling region; not a root property.', 'instance', 'modal-long-content'),
  'overlay.modal-backdrop-dismiss': entry('overlay', 'component', 'Actual opt-in backdrop dismissal for supported non-alert modal owners; preserve alert dialog policy.', 'instance', 'modal-backdrop-dismiss'),
  'overlay.modal-initial-focus-example': entry('overlay', 'preview', 'Demonstrate native initial focus or an authored focus target through the actual modal initialFocusRef contract.', 'preview', 'modal-initial-focus'),
  'overlay.modal-dismiss-request-example': entry('overlay', 'preview', 'Demonstrate consumer-owned veto of Escape and backdrop dismissal requests while preserving the explicit close action.', 'preview', 'modal-dismiss-request'),
  'overlay.collection-placement': entry('overlay', 'component', 'Existing collection popup placement choices; collision policy remains separate.', 'instance', 'collection-popup-placement'),
  'overlay.collection-min-width': entry('overlay', 'component', 'Preferred collection popup minimum width; inherit omits the explicit bound and preserves collision constraints.', 'instance', 'collection-popup-min-width'),
  'overlay.collection-max-width': entry('overlay', 'component', 'Collection popup maximum width; inherit omits the explicit bound. Actual available space and collision handling remain owner-controlled.', 'instance', 'collection-popup-max-width'),
  'overlay.collection-max-height': entry('overlay', 'component', 'Collection popup maximum height; inherit omits the override and preserves scrolling and collision behavior.', 'instance', 'collection-popup-max-height'),
  'overlay.collection-width': entry('overlay', 'component', 'Existing collection popup width policy.', 'instance', 'collection-popup-width'),
  'overlay.backdrop': entry('overlay', 'token', 'Modal backdrop paint, not dismissal policy.', 'theme', null, ['--vf-backdrop-color']),
  'motion.control': entry('motion', 'token', 'Shared timing and easing roles, subject to reduced motion.', 'theme', null, ['--vf-control-motion-duration', '--vf-motion-easing-standard']),
  'motion.feedback': entry('motion', 'token', 'Loading animation timing roles, separate from instance busy state.', 'theme', null, ['--vf-motion-duration-loading-spin', '--vf-motion-duration-loading-shimmer', '--vf-motion-easing-loading']),
  'accessibility.direction-preview': entry('accessibility', 'preview', 'Shared Studio environment owns inherited, LTR and RTL preview direction; production direction remains the native DOM scope and applicable owner API. No component inspector field.', 'preview', null),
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
