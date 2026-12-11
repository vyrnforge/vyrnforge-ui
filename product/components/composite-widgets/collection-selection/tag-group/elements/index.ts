import { attachRemovalFocus, groupSelector } from './removal-focus.js';
const removeSelector = 'button[data-vf-tag-group-remove]';

const H: typeof HTMLElement = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);
export class VfTagGroupElement extends H {
  private cleanup: (() => void) | undefined;
  private observer: MutationObserver | undefined;
  connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'list');
    if (!this.hasAttribute('tabindex')) this.tabIndex = -1;
    this.setAttribute('data-vf-tag-group-root', '');
    this.syncItems();
    if (typeof MutationObserver !== 'undefined') {
      this.cleanup = attachRemovalFocus(this, removeSelector);
      this.observer = new MutationObserver(() => this.syncItems());
      this.observer.observe(this, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-vf-tag-group-item'],
      });
    }
  }
  disconnectedCallback(): void {
    this.cleanup?.();
    this.cleanup = undefined;
    this.observer?.disconnect();
    this.observer = undefined;
  }
  private syncItems(): void {
    for (const item of this.querySelectorAll<HTMLElement>('[data-vf-tag-group-item]')) {
      if (item.closest(groupSelector) === this && !item.hasAttribute('role')) item.setAttribute('role', 'listitem');
    }
  }
}
export function defineTagGroupElement(
  tag = 'vf-tag-group',
  registry: CustomElementRegistry | undefined = globalThis.customElements,
) {
  if (!registry) throw new Error('VyrnForge TagGroup registration requires a CustomElementRegistry.');
  if (!registry.get(tag)) registry.define(tag, VfTagGroupElement);
}
