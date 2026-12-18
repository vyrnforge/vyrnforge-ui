import * as catalog from '@vyrnforge/icons';
// Documentation-only groupings, not an icon registry. Actual names, artwork and
// supported treatment/shape combinations always come from public catalog exports.
const groups = {
  'Text formatting': ['bold', 'italic', 'underline', 'strikethrough', 'align-left', 'align-center', 'align-right', 'wrap-text'],
  'Actions & editing': [
    'add', 'check', 'close', 'copy', 'download', 'edit', 'filter', 'minus',
    'log-out', 'more-horizontal', 'more-vertical', 'print', 'redo', 'refresh', 'save',
    'search', 'send', 'share', 'trash', 'undo', 'upload',
  ],
  'Navigation & layout': [
    'arrow-down', 'arrow-left', 'arrow-right', 'arrow-up',
    'chevron-down', 'chevron-left', 'chevron-right', 'chevron-up',
    'external-link', 'home', 'link', 'location', 'maximize', 'menu',
    'minimize', 'pin', 'button-group', 'cube', 'grip-horizontal', 'layers', 'monitor',
    'panel-top', 'smartphone', 'split-button', 'tablet', 'toggle-switch',
  ],
  'Communication & sound': [
    'bell', 'mail', 'message', 'microphone', 'microphone-off',
    'phone', 'volume', 'volume-off',
  ],
  'Files & data': [
    'attachment', 'chart-bar', 'chart-line', 'cloud', 'code',
    'database', 'file', 'file-text', 'folder', 'folder-open', 'grid',
    'image', 'list', 'table', 'terminal',
  ],
  'Status & security': [
    'check-circle', 'error-circle', 'help-circle', 'info', 'key',
    'lock', 'shield', 'shield-check', 'unlock', 'warning',
  ],
  'People & commerce': ['cart', 'credit-card', 'tag', 'user', 'users'],
  'Media & favorites': [
    'camera', 'heart', 'lightning', 'pause', 'play', 'sparkles',
    'star', 'stop',
  ],
  'General & settings': [
    'bookmark', 'calendar', 'clock', 'eye', 'eye-off', 'globe',
    'atom', 'moon', 'palette', 'settings', 'sun', 'wifi',
  ],
};
const categoryOf = new Map<string,string>(
  Object.entries(groups).flatMap(([category, names]) => names.map((name): [string,string] => [name, category])),
);
export const iconEntries = Object.entries(catalog)
  .filter(([exportName, definition]) => exportName.endsWith('Icon') &&
    definition && typeof definition.name === 'string' && definition.variants)
  .map(([exportName, definition]) => ({
    name: definition.name,
    exportName,
    definition,
    category: categoryOf.get(definition.name) ?? 'Other',
  }))
  .sort((left, right) => left.name.localeCompare(right.name));

