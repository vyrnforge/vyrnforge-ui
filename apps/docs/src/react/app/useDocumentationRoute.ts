import { loadStudioPage } from '../features/developer-studio/recipe-registry.ts';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { PageData, RoutePayload } from './page-model.ts';
import { createNavigationFeedback } from './navigation-feedback.ts';
import type { PlaceholderLayout } from '../shared/preview/LoadingPlaceholder.tsx';

function pagePath(url: URL) {
  return url.pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
}
function samePage(a: URL, b: URL) {
  return pagePath(a) === pagePath(b) && a.search === b.search;
}
function eligible(url: URL, root: URL) {
  if (url.origin !== root.origin || !pagePath(url).startsWith(root.pathname)) return false;
  const suffix = pagePath(url).slice(root.pathname.length);
  return !suffix.startsWith('examples/') && !suffix.startsWith('assets/') && !/\.[^/]+\/$/.test(suffix);
}
function dataUrl(url: URL) {
  const resource = new URL(url);
  resource.pathname = pagePath(resource) + 'page-data.json';
  resource.hash = ''; resource.search = '';
  return resource;
}

async function readPage(url: URL, root: URL, build: string, signal: AbortSignal): Promise<RoutePayload> {
  const response = await fetch(dataUrl(url), { signal, cache: 'no-cache', credentials: 'same-origin' });
  if (!response.ok) throw new Error('Documentation route not available');
  const result = await response.json() as RoutePayload;
  if (result.build !== build || typeof result.page?.view !== 'string' ||
      typeof result.page.links?.home !== 'string' || typeof result.page.links?.self !== 'string' ||
      typeof result.title !== 'string' || typeof result.description !== 'string' || !Array.isArray(result.styles) ||
      new URL(result.page.links.home, url).href !== root.href ||
      pagePath(new URL(result.page.links.self, url)) !== pagePath(url)) {
    throw new Error('Incompatible documentation payload');
  }
  return result;
}

function waitForStyle(link: HTMLLinkElement, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); link.removeEventListener('load', loaded); link.removeEventListener('error', failed); signal.removeEventListener('abort', failed); };
    const loaded = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error('Documentation stylesheet unavailable')); };
    const timer = window.setTimeout(failed, 10000);
    link.addEventListener('load', loaded, { once: true });
    link.addEventListener('error', failed, { once: true });
    signal.addEventListener('abort', failed, { once: true });
    if (signal.aborted) failed();
  });
}

/** Only this application owns route transport. Static pages and real hrefs
 * remain the fallback for no JS, standalone examples, other ports and failures. */
export function useDocumentationRoute(initialPage: PageData) {
  const [state, setState] = useState({ page: initialPage, revision: 0 });
  const [feedback] = useState(createNavigationFeedback);
  useEffect(() => {
    const build = document.getElementById('vf-react-page-data')?.dataset.build;
    const shell = document.getElementById('vf-react-root');
    if (!build || !shell) return;
    const buildId = build;
    const root = new URL(initialPage.links.home, location.href);
    const initialUrl = new URL(location.href);
    let current = initialUrl;
    const layoutFor = (url: URL): PlaceholderLayout => {
      const destination = pagePath(url);
      if (destination === pagePath(new URL(initialPage.links.builder, initialUrl))) return 'theme';
      if (destination === pagePath(new URL(initialPage.links.icon.library, initialUrl))) return 'icons';
      const relative = destination.slice(root.pathname.length);
      if (!relative.endsWith('/learn/') && relative !== 'components/' && relative !== 'patterns/' && (relative.startsWith('components/') || relative.startsWith('patterns/'))) return 'studio';
      return 'guide';
    };
    let request: AbortController | null = null;
    let committedStyles = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'));
    // Pin resolved asset URLs before history changes the document base.
    // Otherwise moving a reused relative link requests it at the new route depth.
    for (const link of committedStyles) link.href = link.href;
    const styleBoundary = document.createComment('documentation route styles');
    const finalStyle = committedStyles.at(-1);
    if (finalStyle) finalStyle.after(styleBoundary); else document.head.append(styleBoundary);
    const positions = new Map<string, [number, number]>();
    // A bounded per-document cache keeps back/forward navigation on the same
    // loaded build fast without retaining an entire documentation catalog.
    const cache = new Map<string, RoutePayload>();
    cache.set(pagePath(current), { build: buildId, page: initialPage, title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
      styles: committedStyles.map(link => link.href) });
    const cachePage = (url: URL, payload: RoutePayload) => {
      const key = pagePath(url);
      cache.delete(key); cache.set(key, payload);
      if (cache.size > 8) { const oldest = cache.keys().next().value; if (oldest !== undefined) cache.delete(oldest); }
    };
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';

    function remember() { positions.set(current.href, [window.scrollX, window.scrollY]); }
    function finish(url: URL, pop: boolean) {
      const main = document.getElementById('main');
      main?.focus({ preventScroll: true });
      const position = pop ? positions.get(url.href) : undefined;
      if (position) window.scrollTo(...position);
      else if (url.hash) {
        try { document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView(); } catch { window.scrollTo(0, 0); }
      } else window.scrollTo(0, 0);
    }

    async function navigate(url: URL, pop = false, label = '') {
      request?.abort();
      if (samePage(current, url)) { remember(); current = url; request = null; feedback.set(''); document.getElementById('main')?.removeAttribute('aria-busy'); if (pop) finish(url, true); return; }
      remember();
      const controller = new AbortController();
      request = controller;
      const main = document.getElementById('main');
      main?.setAttribute('aria-busy', 'true');
      const message = label ? 'Loading ' + label + '…' : 'Loading page…';
      const layout = layoutFor(url);
      feedback.set(message, layout);
      // No minimum-visible duration: cached and quick routes commit immediately.
      const progressTimer = window.setTimeout(() => {
        if (request === controller && !controller.signal.aborted) feedback.set(message, layout, 'progress');
      }, 150);
      const skeletonTimer = window.setTimeout(() => {
        // Keep previously scrolled content and current focus visible. The progress bar remains global.
        if (request === controller && !controller.signal.aborted && (main?.getBoundingClientRect().top ?? -1) >= 0) {
          feedback.set(message, layout, 'skeleton');
        }
      }, 400);
      let timedOut = false;
      let fallback = false;
      const deadline = window.setTimeout(() => { timedOut = true; controller.abort(); }, 15000);
      const staged: HTMLLinkElement[] = [];
      let committed = false;
      try {
        const destination = new URL(url);
        destination.pathname = pagePath(url);
        const next = cache.get(pagePath(destination)) ?? await readPage(destination, root, buildId, controller.signal);
        const wanted = next.styles.map(href => {
          const asset = new URL(href, destination);
          if (asset.origin !== root.origin || !asset.pathname.endsWith('.css')) throw new Error('Invalid stylesheet route');
          return asset.href;
        });
        if (new Set(wanted).size !== wanted.length) throw new Error('Duplicate stylesheets');
        const waits: Promise<void>[] = [];
        const nextStyles = wanted.map(href => {
          const existing = committedStyles.find(link => link.href === href);
          if (existing) return existing;
          const link = document.createElement('link');
          link.rel = 'stylesheet'; link.href = href; link.media = 'not all';
          staged.push(link);
          waits.push(waitForStyle(link, controller.signal));
          document.head.append(link);
          return link;
        });
        await Promise.all([...waits, loadStudioPage(next.page.links.studioPage)]);
        if (controller.signal.aborted) {
          if (timedOut) throw new Error('Documentation navigation timed out');
          return;
        }
        if (!pop) history.pushState(null, '', destination.href);
        current = destination;
        // Preserve identical stylesheet nodes. Commit only when route-specific
        // styles are ready, then retire the previous page's exclusive assets.
        if (nextStyles.length !== committedStyles.length || nextStyles.some((link, index) => link !== committedStyles[index])) {
          for (const link of committedStyles) if (!nextStyles.includes(link)) link.remove();
          let boundary: Node = styleBoundary;
          for (const link of [...nextStyles].reverse()) {
            link.media = '';
            if (link.nextSibling !== boundary) document.head.insertBefore(link, boundary);
            boundary = link;
          }
        }
        committedStyles = nextStyles; committed = true;
        cachePage(destination, next);
        document.title = next.title;
        document.querySelector('meta[name="description"]')?.setAttribute('content', next.description);
        flushSync(() => setState(old => ({ page: next.page, revision: old.revision + 1 })));
        finish(destination, pop);
      } catch {
        if (request === controller && (!controller.signal.aborted || timedOut)) {
          // Keep feedback visible while the browser takes over native navigation.
          fallback = true;
          feedback.set('Opening page…', layout, 'progress');
          if (pop) location.reload(); else location.assign(url.href);
        }
      } finally {
        window.clearTimeout(deadline);
        window.clearTimeout(progressTimer);
        window.clearTimeout(skeletonTimer);
        if (!committed) staged.forEach(link => link.remove());
        if (request === controller) {
          request = null;
          if (!fallback) { feedback.set(''); main?.removeAttribute('aria-busy'); }
        }
      }
    }

    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!target || !shell.contains(target) || (target.target && target.target !== '_self') || target.hasAttribute('download') || target.relList.contains('external')) return;
      const href = target.getAttribute('href');
      if (!href) return;
      const url = new URL(href, current);
      if (!eligible(url, root)) return;
      if (samePage(current, url)) {
        if (request) {
          request.abort(); request = null; feedback.set('');
          document.getElementById('main')?.removeAttribute('aria-busy');
          // Preserve native anchor scrolling, but avoid reloading the active page.
          if (!url.hash) event.preventDefault();
        }
        return;
      }
      if (pagePath(current) === pagePath(url)) return;
      event.preventDefault();
      const label = (target.getAttribute('aria-label') ?? target.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
      void navigate(url, false, label);
    };
    const pop = () => {
      const url = new URL(location.href);
      if (!eligible(url, root)) { location.reload(); return; }
      void navigate(url, true);
    };
    const hash = () => { if (samePage(current, new URL(location.href))) current = new URL(location.href); };
    document.addEventListener('click', click);
    window.addEventListener('popstate', pop);
    window.addEventListener('hashchange', hash);
    return () => {
      request?.abort(); request = null;
      feedback.set('');
      document.getElementById('main')?.removeAttribute('aria-busy');
      document.removeEventListener('click', click);
      window.removeEventListener('popstate', pop);
      window.removeEventListener('hashchange', hash);
      styleBoundary.remove();
      history.scrollRestoration = previousRestoration;
    };
  }, [initialPage, feedback]);
  return { ...state, feedback };
}
