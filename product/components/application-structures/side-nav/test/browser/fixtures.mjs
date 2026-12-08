const values = ['step', 'page', 'location', 'false', 'date', 'time', 'true', null];
const cases = values.flatMap(value => [undefined, false, true].map(current => ({
  id: `peer-${value ?? 'absent'}-${current ?? 'omitted'}`,
  value,
  current,
})));
const nativeCases = cases.filter(entry => entry.current === undefined);
const nativeLinks = nativeCases.map(({ id, value }) =>
  `<a data-vf-side-nav-link id="${id}" href="#peer-destination"${value === null ? '' : ` aria-current="${value}"`}>${id}</a>`
).join('');
const nativePrimary = '<section data-vf-side-nav-group><h2 data-vf-side-nav-group-label>Workspace</h2><ul data-vf-side-nav-list><li data-vf-side-nav-item><a data-vf-side-nav-link aria-current="page" href="./">Home</a></li><li data-vf-side-nav-item><a data-vf-side-nav-link href="./projects">Projects</a></li></ul></section>';
const nativeMatrix = `<section aria-label="Independent link cases">${nativeLinks}</section><div id="peer-destination">Destination</div>`;

const nativeModern = "<nav data-vf-side-nav aria-label=\"Workspace example\" data-vf-variant=\"subtle\" style=\"max-inline-size: 15rem\">\n  <section data-vf-side-nav-group>\n    <h2 data-vf-side-nav-group-label>Workspace</h2>\n    <ul data-vf-side-nav-list>\n      <li data-vf-side-nav-item>\n        <a data-vf-side-nav-link href=\"#workspace-overview\" aria-current=\"page\">\n          <span data-vf-side-nav-leading aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/></svg></span>\n          <span data-vf-side-nav-label>Overview</span>\n        </a>\n      </li>\n      <li data-vf-side-nav-item>\n        <details data-vf-side-nav-branch>\n          <summary>\n            <span data-vf-side-nav-leading aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><path d=\"M3 7V5h6l2 3h10v11H3z\"/></svg></span>\n            <span data-vf-side-nav-label>Projects</span>\n          </summary>\n          <ul data-vf-side-nav-list>\n            <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#workspace-projects\">All projects</a></li>\n            <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#workspace-mine\">My projects</a></li>\n          </ul>\n        </details>\n      </li>\n      <li data-vf-side-nav-item>\n        <a data-vf-side-nav-link href=\"#workspace-inbox\" aria-label=\"Inbox, 4 unread\">\n          <span data-vf-side-nav-leading aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"m3 6 9 7 9-7\"/></svg></span>\n          <span data-vf-side-nav-label>Inbox</span>\n          <span data-vf-side-nav-trailing aria-hidden=\"true\">4</span>\n        </a>\n      </li>\n    </ul>\n  </section>\n</nav>\n<div id=\"workspace-overview\">Overview destination</div>\n<div id=\"workspace-projects\">Projects destination</div>\n<div id=\"workspace-mine\">My projects destination</div>\n<div id=\"workspace-inbox\">Inbox destination</div>\n";

const nativeHorizontal = "<nav data-vf-side-nav data-vf-orientation=\"horizontal\" data-vf-variant=\"minimal\" aria-label=\"Website navigation\">\n  <ul data-vf-side-nav-list>\n    <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#website-home\" aria-current=\"page\">Home</a></li>\n    <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#website-products\">Products</a></li>\n    <li data-vf-side-nav-item>\n      <details data-vf-side-nav-branch>\n        <summary>More</summary>\n        <ul data-vf-side-nav-list>\n          <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#website-resources\">Resources</a></li>\n          <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#website-support\">Support</a></li>\n        </ul>\n      </details>\n    </li>\n  </ul>\n</nav>\n<div id=\"website-home\">Home destination</div>\n<div id=\"website-products\">Products destination</div>\n<div id=\"website-resources\">Resources destination</div>\n<div id=\"website-support\">Support destination</div>\n";

const nativeBottom = "<div style=\"max-inline-size: 24rem; margin-inline: auto\">\n  <nav data-vf-side-nav data-vf-layout=\"bottom\" aria-label=\"Mobile destinations\">\n    <ul data-vf-side-nav-list>\n      <li data-vf-side-nav-item>\n        <a data-vf-side-nav-link href=\"#bottom-home\" aria-current=\"page\">\n          <span data-vf-side-nav-leading aria-hidden=\"true\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><path d=\"m3 10 9-7 9 7v11h-6v-7H9v7H3z\"/></svg>\n          </span>\n          <span data-vf-side-nav-label>Home</span>\n        </a>\n      </li>\n      <li data-vf-side-nav-item>\n        <a data-vf-side-nav-link href=\"#bottom-search\">\n          <span data-vf-side-nav-leading aria-hidden=\"true\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><circle cx=\"10\" cy=\"10\" r=\"6\"/><path d=\"m15 15 6 6\"/></svg>\n          </span>\n          <span data-vf-side-nav-label>Search</span>\n        </a>\n      </li>\n      <li data-vf-side-nav-item>\n        <a data-vf-side-nav-link href=\"#bottom-inbox\">\n          <span data-vf-side-nav-leading aria-hidden=\"true\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"m3 6 9 7 9-7\"/></svg>\n          </span>\n          <span data-vf-side-nav-label>Inbox</span>\n        </a>\n      </li>\n      <li data-vf-side-nav-item>\n        <a data-vf-side-nav-link href=\"#bottom-account\">\n          <span data-vf-side-nav-leading aria-hidden=\"true\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 22v-2a8 8 0 0 1 16 0v2\"/></svg>\n          </span>\n          <span data-vf-side-nav-label>Account</span>\n        </a>\n      </li>\n    </ul>\n  </nav>\n</div>\n<p id=\"bottom-home\">Home destination</p>\n<p id=\"bottom-search\">Search destination</p>\n<p id=\"bottom-inbox\">Inbox destination</p>\n<p id=\"bottom-account\">Account destination</p>\n";

const nativeMeasuredOverflow = "<style>\n  #vf-measured-navigation { position: relative; inline-size: 100%; max-inline-size: 48rem; }\n  /* Auxiliary application controls are native buttons, not Button-component evidence. */\n  [data-overflow-example-controls] button { background: var(--vf-color-surface); color: var(--vf-color-text); border: 1px solid var(--vf-color-border); }\n  [data-overflow-example-controls] button:disabled { color: var(--vf-color-disabled-foreground); }\n  #vf-measured-navigation [data-overflow-primary] { flex-wrap: wrap; align-items: center; }\n  #vf-measured-navigation [data-overflow-primary] > li { max-inline-size: 100%; }\n  #vf-measured-navigation [data-overflow-more][hidden],\n  #vf-measured-navigation [data-overflow-destinations][hidden] { display: none; }\n  #vf-measured-navigation [data-overflow-destinations] {\n    margin-block-start: var(--vf-space-xs);\n    padding: var(--vf-space-xs);\n    border: 1px solid var(--vf-color-border);\n    border-radius: var(--vf-control-radius);\n    background: var(--vf-color-surface);\n  }\n  #vf-measured-navigation [data-overflow-measure] {\n    position: absolute;\n    inset-inline-start: 0;\n    inset-block-start: 0;\n    inline-size: 0;\n    block-size: 0;\n    overflow: hidden;\n    visibility: hidden;\n    pointer-events: none;\n  }\n  #vf-measured-navigation [data-overflow-measure] > ul {\n    display: flex;\n    flex-wrap: nowrap;\n    align-items: center;\n    inline-size: max-content;\n  }\n  #vf-measured-navigation [data-overflow-measure] > ul > li { flex: none; inline-size: max-content; }\n</style>\n<nav id=\"vf-measured-navigation\" data-vf-side-nav data-vf-orientation=\"horizontal\" aria-label=\"Adaptive website destinations\">\n  <ul data-vf-side-nav-list data-overflow-primary>\n    <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#adaptive-home\" aria-current=\"page\">Home</a></li>\n    <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#adaptive-products\">Products</a></li>\n    <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#adaptive-solutions\">Solutions</a></li>\n    <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#adaptive-resources\">Resources</a></li>\n    <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#adaptive-support\">Support</a></li>\n    <li data-vf-side-nav-item><a data-vf-side-nav-link href=\"#adaptive-account\">Account</a></li>\n    <li data-vf-side-nav-item data-overflow-more hidden>\n      <button type=\"button\" data-vf-side-nav-branch-trigger aria-expanded=\"false\" aria-controls=\"adaptive-overflow-list\">More</button>\n    </li>\n  </ul>\n  <ul id=\"adaptive-overflow-list\" data-vf-side-nav-list data-overflow-destinations hidden></ul>\n</nav>\n<div data-overflow-example-controls hidden>\n  <button type=\"button\" id=\"adaptive-add\">Add reports</button>\n  <button type=\"button\" id=\"adaptive-remove\" disabled>Remove reports</button>\n  <button type=\"button\" id=\"adaptive-rename\">Rename products</button>\n</div>\n<p id=\"adaptive-reports\">Reports destination</p>\n<p id=\"adaptive-home\">Home destination</p>\n<p id=\"adaptive-products\">Products destination</p>\n<p id=\"adaptive-solutions\">Solutions destination</p>\n<p id=\"adaptive-resources\">Resources destination</p>\n<p id=\"adaptive-support\">Support destination</p>\n<p id=\"adaptive-account\">Account destination</p>\n<script type=\"module\">\n  // Application composition: native DOM nodes stay the destination authority.\n  function connectMeasuredNavigation(root) {\n    const primary = root.querySelector('[data-overflow-primary]');\n    const overflow = root.querySelector('[data-overflow-destinations]');\n    const more = primary.querySelector('[data-overflow-more]');\n    const trigger = more.querySelector('button');\n    const readItems = () => [...primary.children].filter(item => item !== more).concat([...overflow.children]);\n    let items = readItems();\n    const view = root.ownerDocument.defaultView;\n    if (!view.ResizeObserver || !view.MutationObserver) return () => {};\n\n    // This example accepts flat authored anchors with plain text/decorative SVG.\n    // Inert copies measure intrinsic widths, not duplicate interactive controls.\n    const measure = root.ownerDocument.createElement('div');\n    measure.setAttribute('data-overflow-measure', '');\n    measure.inert = true;\n    measure.setAttribute('aria-hidden', 'true');\n    const row = root.ownerDocument.createElement('ul');\n    row.setAttribute('data-vf-side-nav-list', '');\n    measure.append(row);\n    root.append(measure);\n    let frame = 0;\n    let connected = true;\n    const setOpen = open => {\n      overflow.hidden = !open;\n      trigger.setAttribute('aria-expanded', String(open));\n    };\n    const clone = node => {\n      const copy = node.cloneNode(true);\n      copy.removeAttribute('id');\n      copy.removeAttribute('hidden');\n      copy.querySelectorAll('[id], [aria-controls]').forEach(child => {\n        child.removeAttribute('id');\n        child.removeAttribute('aria-controls');\n      });\n      return copy;\n    };\n    const rebuild = () => {\n      resize.disconnect();\n      row.replaceChildren(...items.map(clone), clone(more));\n      resize.observe(primary);\n      resize.observe(row);\n      for (const child of row.children) resize.observe(child);\n    };\n    const observeItems = () => {\n      for (const list of [primary, overflow]) mutations.observe(list, { subtree: true, childList: true, attributes: true, characterData: true });\n    };\n    const place = (list, desired) => {\n      desired.forEach((item, index) => {\n        if (list.children[index] !== item) list.insertBefore(item, list.children[index] ?? null);\n      });\n    };\n    const refresh = () => {\n      frame = 0;\n      if (!connected || !root.isConnected || primary.clientWidth === 0) return;\n      const gap = parseFloat(view.getComputedStyle(primary).columnGap) || 0;\n      const widths = [...row.children].map(item => item.getBoundingClientRect().width);\n      const moreWidth = widths.pop();\n      const available = primary.clientWidth;\n      const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);\n      let count = items.length;\n      if (total > available) {\n        count = 0;\n        let occupied = moreWidth;\n        for (const width of widths) {\n          if (occupied + gap + width > available) break;\n          occupied += gap + width;\n          count++;\n        }\n      }\n      const active = root.ownerDocument.activeElement;\n      const focusedItem = items.find(item => item.contains(active));\n      const nextPrimary = items.slice(0, count);\n      const nextOverflow = items.slice(count);\n      const restore = focusedItem && (nextOverflow.includes(focusedItem) ? focusedItem.parentElement !== overflow : focusedItem.parentElement !== primary);\n      if (restore && nextOverflow.includes(focusedItem)) setOpen(true);\n      // Ignore mutations caused by the enhancement itself, not application edits.\n      mutations.disconnect();\n      more.hidden = nextOverflow.length === 0;\n      place(primary, [...nextPrimary, more]);\n      place(overflow, nextOverflow);\n      if (!nextOverflow.length) {\n        setOpen(false);\n        if (active === trigger) nextPrimary.at(-1)?.querySelector('a')?.focus({ preventScroll: true });\n      }\n      if (focusedItem && active instanceof view.HTMLElement && (restore || root.ownerDocument.activeElement !== active)) active.focus({ preventScroll: true });\n      observeItems();\n      root.setAttribute('data-overflow-ready', '');\n    };\n    const schedule = () => { if (connected && !frame) frame = view.requestAnimationFrame(refresh); };\n    const toggle = () => setOpen(overflow.hidden);\n    const escape = event => {\n      if (event.key !== 'Escape' || overflow.hidden || !(overflow.contains(event.target) || event.target === trigger)) return;\n      event.preventDefault();\n      setOpen(false);\n      trigger.focus();\n    };\n    const resize = new view.ResizeObserver(schedule);\n    const mutations = new view.MutationObserver(() => {\n      // The visible prefix followed by the overflow suffix is authored order.\n      items = readItems();\n      rebuild();\n      schedule();\n    });\n    rebuild();\n    observeItems();\n    trigger.addEventListener('click', toggle);\n    root.addEventListener('keydown', escape);\n    root.ownerDocument.fonts?.ready.then(schedule);\n    schedule();\n    return () => {\n      connected = false;\n      view.cancelAnimationFrame(frame);\n      resize.disconnect();\n      mutations.disconnect();\n      trigger.removeEventListener('click', toggle);\n      root.removeEventListener('keydown', escape);\n      const active = root.ownerDocument.activeElement;\n      place(primary, [...items, more]);\n      setOpen(false);\n      more.hidden = true;\n      measure.remove();\n      root.removeAttribute('data-overflow-ready');\n      if (active === trigger) items.at(-1)?.querySelector('a')?.focus({ preventScroll: true });\n      else if (items.some(item => item.contains(active)) && active instanceof view.HTMLElement) active.focus({ preventScroll: true });\n    };\n  }\n  const root = document.querySelector('#vf-measured-navigation');\n  if (root && window.ResizeObserver && window.MutationObserver) {\n    connectMeasuredNavigation(root);\n    document.querySelector('[data-overflow-example-controls]').hidden = false;\n    const primary = root.querySelector('[data-overflow-primary]');\n    const overflow = root.querySelector('[data-overflow-destinations]');\n    const more = primary.querySelector('[data-overflow-more]');\n    const add = document.querySelector('#adaptive-add');\n    const remove = document.querySelector('#adaptive-remove');\n    const rename = document.querySelector('#adaptive-rename');\n    add.addEventListener('click', () => {\n      const item = document.createElement('li');\n      item.setAttribute('data-vf-side-nav-item', '');\n      item.innerHTML = '<a data-vf-side-nav-link href=\"#adaptive-reports\"><span data-vf-side-nav-leading aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\"><path d=\"M4 20V10h4v10m4 0V4h4v16m4 0V8\"/></svg></span><span data-vf-side-nav-label>Reports</span><span data-vf-side-nav-trailing>New</span></a>';\n      // Append to the logical end, including when the suffix is closed.\n      if (overflow.children.length) overflow.append(item);\n      else primary.insertBefore(item, more);\n      add.disabled = true;\n      remove.disabled = false;\n      remove.focus();\n    });\n    remove.addEventListener('click', () => {\n      const link = root.querySelector('a[href=\"#adaptive-reports\"]:not([data-overflow-measure] *)');\n      if (link?.getAttribute('aria-current') === 'page') root.querySelector('a[href=\"#adaptive-home\"]:not([data-overflow-measure] *)')?.setAttribute('aria-current', 'page');\n      link?.closest('li')?.remove();\n      add.disabled = false;\n      remove.disabled = true;\n      add.focus();\n    });\n    rename.addEventListener('click', () => {\n      const link = root.querySelector('a[href=\"#adaptive-products\"]:not([data-overflow-measure] *)');\n      link.textContent = link.textContent === 'Products' ? 'Product management' : 'Products';\n    });\n  }\n</script>\n";

export const browserFixture = {
  component: 'side-nav',
  includeFoundation: true,
  title: 'Side nav browser fixture',
  heading: 'Side nav browser fixture',
  ports: {
    web: { body: `<nav data-vf-side-nav aria-label="Primary">${nativePrimary}</nav>${nativeMatrix}${nativeModern}${nativeHorizontal}${nativeBottom}${nativeMeasuredOverflow}` },
    react: { story: 'createReactStory' },
    vue: { story: 'createVueStory' },
    angular: { story: 'createAngularStory', selector: 'vf-side-nav-test' },
    elements: { story: 'createElementsStory' },
  },
};

function peerProps({ id, value, current }) {
  return { id, href: '#peer-destination', ...(value === null ? {} : { 'aria-current': value }), ...(current === undefined ? {} : { current }) };
}

export async function createReactStory() {
  const { createElement: h } = await import('react');
  const { SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink, SideNavBranch, SideNavBranchTrigger, SideNavBranchContent } = await import('@vyrnforge/react/side-nav');
  return h('div', null,
    h(SideNav, { 'aria-label': 'Primary' },
      h(SideNavGroup, null, h(SideNavGroupLabel, null, 'Workspace'),
        h(SideNavList, null,
          h(SideNavItem, null, h(SideNavLink, { current: true, href: './' }, 'Home')),
          h(SideNavItem, null, h(SideNavLink, { href: './projects' }, 'Projects'))))),
    h('section', { 'aria-label': 'Independent link cases' },
      ...cases.map(entry => h(SideNavLink, { ...peerProps(entry), key: entry.id }, entry.id))),
    h('div', { id: 'peer-destination' }, 'Destination'),
    h(SideNav, { 'aria-label': 'React bottom destinations', layout: 'bottom', collapsed: true, style: { maxInlineSize: '24rem' } },
      h(SideNavList, null, ...['Overview', 'Inbox', 'Settings'].map((label, index) =>
        h(SideNavItem, { key: label }, h(SideNavLink, {
          href: '#peer-destination', current: index === 0,
          leading: h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor' }, h('rect', { x: 3, y: 3, width: 18, height: 18 })),
        }, label))))),
    h(SideNav, { 'aria-label': 'React standard layout', layout: 'standard', 'data-vf-layout': 'bottom' },
      h(SideNavList, null, h(SideNavItem, null, h(SideNavLink, { href: '#peer-destination' }, 'Standard destination')))),
    h(SideNav, { 'aria-label': 'Disclosure navigation', variant: 'outlined', size: 'lg' },
      h(SideNavList, null,
        h(SideNavItem, null,
          h(SideNavBranch, { defaultOpen: false },
            h(SideNavBranchTrigger, null, 'Expand workspaces'),
            h(SideNavBranchContent, null, h(SideNavList, null, h(SideNavItem, null, h(SideNavLink, { href: '#peer-destination' }, 'Workspace destination')))))),
        h(SideNavItem, null,
          h(SideNavBranch, { open: false },
            h(SideNavBranchTrigger, null, 'Controlled closed branch'),
            h(SideNavBranchContent, null, h(SideNavList, null, h(SideNavItem, null, h(SideNavLink, { href: '#peer-destination' }, 'Rejected destination')))))))),
  );
}

export async function createVueStory() {
  const { createSSRApp, h, ref } = await import('vue');
  const { SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink } = await import('@vyrnforge/vue/side-nav');
  return createSSRApp({
    setup() {
      const collapsed = ref(false);
      return () => h('div', null, [
      h(SideNav, { 'aria-label': 'Primary' }, () => h(SideNavGroup, null, () => [
        h(SideNavGroupLabel, null, () => 'Workspace'),
        h(SideNavList, null, () => [
          h(SideNavItem, null, () => h(SideNavLink, { current: true, href: './' }, () => 'Home')),
          h(SideNavItem, null, () => h(SideNavLink, { href: './projects' }, () => 'Projects')),
        ]),
      ])),
      h('section', { 'aria-label': 'Independent link cases' },
        cases.map(entry => h(SideNavLink, { ...peerProps(entry), key: entry.id }, () => entry.id))),
      h('div', { id: 'peer-destination' }, 'Destination'),
      h('button', { type: 'button', onClick: () => { collapsed.value = !collapsed.value; } }, 'Toggle compact navigation'),
      h(SideNav, { 'aria-label': 'Vue authoring', variant: 'outlined', size: 'lg', orientation: 'vertical',
        collapsed: collapsed.value, 'data-vf-collapsed': 'true', style: { maxInlineSize: collapsed.value ? '4rem' : '15rem' } }, {
        default: () => h(SideNavList, null, () => [
          h(SideNavItem, null, () => h(SideNavLink, { current: true, href: '#peer-destination', title: 'Overview' }, {
            leading: () => h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor' }, [h('rect', { x: 3, y: 3, width: 18, height: 18 })]),
            default: () => 'Overview',
          })),
        ]),
      }),
      h(SideNav, { 'aria-label': 'Vue raw hooks', 'data-vf-variant': 'minimal', 'data-vf-orientation': 'horizontal' }, {
        default: () => h(SideNavList, null, () => [
          h(SideNavItem, null, () => h(SideNavLink, { href: '#peer-destination' }, {
            default: () => 'Inbox',
            trailing: () => h('span', null, '4 unread'),
          })),
        ]),
      }),
      ]);
    },
  });
}

export async function createElementsStory({ client }) {
  return {
    body: `<vf-side-nav aria-label="Primary">${nativePrimary}</vf-side-nav>${nativeMatrix}`,
    activate: client ? async () => {
      const { defineSideNavElement } = await import('@vyrnforge/elements/side-nav');
      defineSideNavElement();
    } : undefined,
  };
}

export async function createAngularStory() {
  await import('@angular/compiler');
  const { Component, signal } = await import('@angular/core');
  const { VfSideNavDirective, VfSideNavGroupDirective, VfSideNavGroupLabelDirective, VfSideNavListDirective, VfSideNavItemDirective, VfSideNavLinkDirective } = await import('@vyrnforge/angular/side-nav');
  class App {
    authored = signal('step');
    override = signal(false);
  }
  Component({
    selector: 'vf-side-nav-test',
    standalone: true,
    imports: [VfSideNavDirective, VfSideNavGroupDirective, VfSideNavGroupLabelDirective, VfSideNavListDirective, VfSideNavItemDirective, VfSideNavLinkDirective],
    template: `
      <main><h1>Side nav browser fixture</h1>
      <nav vfSideNav aria-label="Primary">
        <section vfSideNavGroup>
          <h2 vfSideNavGroupLabel>Workspace</h2>
          <ul vfSideNavList>
            <li vfSideNavItem><a vfSideNavLink [vfSideNavCurrent]="true" href="./">Home</a></li>
            <li vfSideNavItem><a vfSideNavLink href="./projects">Projects</a></li>
          </ul>
        </section>
      </nav>
      <nav vfSideNav aria-label="Regression links">
        <ul vfSideNavList>
          <li vfSideNavItem><a vfSideNavLink aria-current="step" href="#destination" id="static-step">Static step</a></li>
          <li vfSideNavItem><a vfSideNavLink aria-current="page" [vfSideNavCurrent]="false" href="#destination" id="static-page">Static page</a></li>
          <li vfSideNavItem><a vfSideNavLink aria-current="location" [vfSideNavCurrent]="false" href="#destination" id="static-location">Static location</a></li>
          <li vfSideNavItem><a vfSideNavLink aria-current="false" href="#destination" id="static-false">Static false</a></li>
          <li vfSideNavItem><a vfSideNavLink href="#destination" id="static-absent">Static absent</a></li>
          <li vfSideNavItem><a vfSideNavLink aria-current="step" [vfSideNavCurrent]="override()" href="#destination" id="static-toggle">Static toggle</a></li>
          <li vfSideNavItem><a vfSideNavLink [aria-current]="authored()" [vfSideNavCurrent]="override()" href="#destination" id="bound">Bound link</a></li>
        </ul>
      </nav>
      <button (click)="override.set(!override())">Toggle override</button>
      <button (click)="authored.set('location')">Author location</button>
      <button (click)="authored.set('page')">Author page</button>
      <button (click)="authored.set('step')">Author step</button>
      <button (click)="authored.set('false')">Author false</button>
      <button (click)="authored.set(null)">Remove authored</button>
      <button (click)="authored.set(undefined)">Unset authored</button>
      <button (click)="authored.set('location'); override.set(false)">Set location and clear override</button>
      <a data-vf-side-nav-link [attr.aria-current]="authored()" href="#destination" id="native-bound">Native bound</a>
      <div id="destination">Destination</div></main>`,
  })(App);
  return App;
}
