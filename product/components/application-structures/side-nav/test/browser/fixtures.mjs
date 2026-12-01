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

export const browserFixture = {
  component: 'side-nav',
  title: 'Side nav browser fixture',
  heading: 'Side nav browser fixture',
  ports: {
    web: { body: `<nav data-vf-side-nav aria-label="Primary">${nativePrimary}</nav>${nativeMatrix}${nativeModern}${nativeHorizontal}${nativeBottom}` },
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
  const { createSSRApp, h } = await import('vue');
  const { SideNav, SideNavGroup, SideNavGroupLabel, SideNavList, SideNavItem, SideNavLink } = await import('@vyrnforge/vue/side-nav');
  return createSSRApp({
    render: () => h('div', null, [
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
    ]),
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
