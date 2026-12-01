// Shared DOM construction for Native Web and Elements fixtures.
const root = () => document.getElementById('root');
export function mountDom(elements) {
  const region = (part, tag, content = '') => {
    const name = elements ? 'vf-app-shell' + (part ? '-' + part : '') : tag;
    const node = document.createElement(name);
    if (!elements) node.setAttribute('data-vf-app-shell' + (part ? '-' + part : ''), '');
    node.innerHTML = content;
    return node;
  };
  const shell = region('', 'div');
  const header = region('header', 'header', 'Header');
  const body = region('body', 'div');
  const main = region('main', 'main', '<h1>Workspace</h1><button type="button">Main action</button>');
  body.append(main);
  shell.append(header, body);
  root().append(shell);
  let navigation, footer;
  window.vfSetShellState = (state) => {
    if (state.navigation === 'absent') {
      navigation?.remove();
      navigation = undefined;
    } else {
      if (!navigation) {
        navigation = region('navigation', 'aside', '<nav aria-label="Primary"><a href="#workspace">Home</a></nav>');
        body.prepend(navigation);
      }
      navigation.hidden = state.navigation === 'hidden';
    }
    if (state.footer && !footer) {
      footer = region('footer', 'footer', 'Footer');
      shell.append(footer);
    } else if (!state.footer) {
      footer?.remove();
      footer = undefined;
    }
  };
}
