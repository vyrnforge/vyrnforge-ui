const aliases: Record<string, string> = {
  add: 'plus new create', close: 'x dismiss cancel', check: 'tick done confirm',
  'check-circle': 'success verified complete', 'error-circle': 'failure invalid',
  search: 'find magnifier magnifying-glass', settings: 'gear preferences configure',
  trash: 'delete remove bin', edit: 'pencil modify', 'eye-off': 'hide hidden visibility',
  eye: 'show visible visibility', bookmark: 'favorite mark', heart: 'love favorite',
  'log-out': 'logout sign-out', 'external-link': 'open new-tab', user: 'person profile',
  users: 'people team', mail: 'email envelope', 'more-horizontal': 'ellipsis options',
  'more-vertical': 'kebab options', 'arrow-left': 'back previous', 'arrow-right': 'next forward',
};

function normalize(text: string) {
  return text.toLowerCase().replace(/[\s_-]+/g, '');
}

export function matchesIcon(name: string, query: string) {
  const term = normalize(query);
  return normalize(name).includes(term) ||
    (aliases[name] ?? '').split(' ').some(alias => normalize(alias).includes(term));
}

export function iconLabel(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1).replaceAll('-', ' ');
}
