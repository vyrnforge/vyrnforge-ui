const storedThemeValues = new Set(['light', 'dark', 'system']);
const explicitThemes = new Set(['light', 'dark']);
const themeStorageKey = 'vf-docs-theme';
function readStoredTheme() {
  try {
    const value = localStorage.getItem(themeStorageKey);
    return storedThemeValues.has(value) ? value : null;
  } catch {
    return null;
  }
}

function persistTheme(value) {
  try {
    localStorage.setItem(themeStorageKey, value);
  } catch {
    // Theme persistence is an enhancement; the selected theme still applies to this page.
  }
}

function resolveTheme(value) {
  if (explicitThemes.has(value)) return value;
  if (value === 'system') {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function setTheme(value, { persist = true } = {}) {
  const next = resolveTheme(value);
  document.documentElement.dataset.vfTheme = next;
  if (persist) persistTheme(value);
  return next;
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Fall through to the native selection/copy fallback.
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  const focused = document.activeElement;
  textarea.select();
  try {
    if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
  } finally {
    textarea.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  }
}

function initializeTheme() {
  const control = document.querySelector('select[data-vf-docs-theme]');
  const stored = readStoredTheme();
  const configured = stored ?? document.documentElement.dataset.vfTheme ?? 'light';
  setTheme(configured, { persist: false });
  if (!control) return;

  control.value = configured;
  control.addEventListener('change', () => {
    setTheme(control.value);
  });

  const media = window.matchMedia?.('(prefers-color-scheme: dark)');
  media?.addEventListener('change', () => {
    if (control.value === 'system') setTheme('system', { persist: false });
  });
}

function initializeFrameworkContext() {
  const picker = document.querySelector('select[data-vf-docs-framework]');
  picker?.addEventListener('change', () => {
    const destination = picker.value;
    if (destination) window.location.assign(destination);
  });
}

function initializeNavigation() {
  const shell = document.querySelector('[data-vf-docs-shell]');
  const toggle = document.querySelector('[data-vf-docs-nav-toggle]');
  const navigation = document.getElementById('vf-docs-navigation');
  const main = document.getElementById('main');
  if (!shell || !toggle || !navigation || !main || !window.matchMedia) return;

  const mobile = window.matchMedia('(max-width: 48rem)');
  const setCollapsed = (collapsed) => {
    shell.dataset.vfDocsNavCollapsed = collapsed ? 'true' : 'false';
    toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    navigation.hidden = collapsed;
  };

  const focusDestination = () => {
    const links = [...navigation.querySelectorAll('a[href]')].filter(
      (link) => link.getClientRects().length && getComputedStyle(link).visibility === 'visible',
    );
    const destination = links.find((link) => link.getAttribute('aria-current') === 'page') ?? links[0] ?? main;
    destination.focus();
    if (document.activeElement !== destination) main.focus();
  };

  const syncViewport = () => {
    // Visibility is owned here, not by a media-query display rule: move focus
    // while the departing control still exists in the focusable tree.
    const active = document.activeElement;
    if (mobile.matches) {
      toggle.hidden = false;
      if (navigation.contains(active)) toggle.focus();
      setCollapsed(true);
    } else {
      setCollapsed(false);
      if (active === toggle) focusDestination();
      toggle.hidden = true;
    }
  };

  toggle.addEventListener('click', () => {
    if (!mobile.matches) return;
    const collapsed = shell.dataset.vfDocsNavCollapsed !== 'true';
    if (collapsed) toggle.focus();
    setCollapsed(collapsed);
  });
  mobile.addEventListener('change', syncViewport);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobile.matches &&
      shell.dataset.vfDocsNavCollapsed !== 'true' && navigation.contains(document.activeElement)) {
      setCollapsed(true);
      toggle.focus();
    }
  });
  syncViewport();
}

function initializeSearch() {
  const container = document.querySelector('[data-vf-docs-search-container]');
  const input = document.querySelector('[data-vf-docs-search]');
  const panel = document.querySelector('[data-vf-docs-search-results]');
  const empty = document.querySelector('[data-vf-docs-search-empty]');
  const clear = container?.querySelector('[data-vf-docs-search-clear]');
  const status = container?.querySelector('[data-vf-docs-search-status]');
  const items = [...document.querySelectorAll('[data-vf-docs-search-item]')];
  if (!container || !input || !panel || !empty || !clear || !status) return;

  const close = () => {
    panel.hidden = true;
    for (const item of items) item.hidden = true;
    empty.hidden = true;
    status.textContent = '';
  };

  const update = () => {
    clear.disabled = !input.value || input.disabled || input.readOnly;
    const query = input.value.trim().toLocaleLowerCase();
    if (!query) {
      close();
      return;
    }

    // Rank direct topic matches ahead of incidental words in long guides.
    // Keep source order for equally relevant results and avoid a second search index.
    const rank = (title) => {
      if (title === query) return 0;
      if (title.startsWith(query)) return 1;
      if (title.split(/[^a-z0-9]+/i).some((word) => word.startsWith(query))) return 2;
      if (title.includes(query)) return 3;
      return 4;
    };
    const matches = items
      .map((item, index) => ({ item, index, title: item.dataset.vfDocsSearchTitle ?? '' }))
      .filter(({ item }) => item.dataset.vfDocsSearchText?.includes(query))
      .sort((a, b) => rank(a.title) - rank(b.title) || a.index - b.index)
      .slice(0, 8);
    const visible = new Set(matches.map(({ item }) => item));
    for (const item of items) item.hidden = !visible.has(item);
    // Move selected links into ranked reading/tab order; hidden items remain inert.
    const list = panel.querySelector('ul');
    for (const { item } of matches) list?.append(item);
    empty.hidden = matches.length !== 0;
    panel.hidden = false;
    status.textContent = matches.length === 1 ? '1 documentation result.' : `${matches.length} documentation results.`;
  };

  clear.addEventListener('click', (event) => {
    if (event.defaultPrevented || clear.disabled || input.disabled || input.readOnly) return;
    input.value = '';
    update();
    input.focus();
  });

  input.addEventListener('input', update);
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    close();
    input.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!container.contains(event.target)) close();
  });
  // Native input restoration/autofill can occur before this enhancement attaches.
  update();
}

function initializeCopyButtons() {
  for (const button of document.querySelectorAll('[data-vf-docs-copy]')) {
    const label = button.textContent;
    let pending = false;
    let resetTimer;
    button.addEventListener('click', async () => {
      if (pending) return;
      const example = button.closest('[data-vf-docs-example]');
      const code = example?.querySelector('[data-vf-docs-source]');
      const status = example?.querySelector('[data-vf-docs-copy-status]');
      if (!code) return;
      pending = true;
      window.clearTimeout(resetTimer);
      button.textContent = label;
      button.setAttribute('data-vf-loading', '');
      button.setAttribute('aria-busy', 'true');
      button.setAttribute('aria-disabled', 'true');
      if (status) status.textContent = 'Copying…';
      try {
        await copyText(code.textContent ?? '');
        button.textContent = 'Copied';
        if (status) status.textContent = 'HTML copied to clipboard.';
      } catch {
        const disclosure = code.closest('details');
        if (disclosure) disclosure.open = true;
        if (status) status.textContent = 'Clipboard unavailable. Select and copy the source manually.';
      } finally {
        pending = false;
        button.removeAttribute('data-vf-loading');
        button.removeAttribute('aria-busy');
        button.removeAttribute('aria-disabled');
        resetTimer = window.setTimeout(() => {
          button.textContent = label;
          if (status) status.textContent = '';
        }, 1600);
      }
    });
  }
}

function initializeExampleForms() {
  // Documentation-owned behavior, scoped to the single Button form demonstration.
  // Never intercept forms belonging to other product examples.
  const preview = document.querySelector('[data-vf-docs-example="button/forms"] [data-vf-docs-preview]');
  const form = preview?.querySelector('form');
  if (!form) return;

  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.setAttribute('data-vf-docs-form-feedback', '');
  form.insertAdjacentElement('afterend', status);

  const field = form.querySelector('input[name="example"]');
  const inspect = form.querySelector('button[type="button"]');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    status.textContent = 'Demo form submitted locally. No data was sent.';
  });
  form.addEventListener('reset', () => {
    status.textContent = 'Demo form reset.';
  });
  inspect?.addEventListener('click', () => {
    status.textContent = `Current demo value: ${field?.value ?? ''}.`;
  });
}

initializeTheme();
initializeFrameworkContext();
initializeNavigation();
initializeSearch();
initializeCopyButtons();
initializeExampleForms();
