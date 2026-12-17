import { VfDialogElement } from '@vyrnforge/elements/dialog';
export type DrawerPlacement = 'start' | 'end' | 'top' | 'bottom';
export class VfDrawerElement extends VfDialogElement {
  static override readonly observedAttributes = [...VfDialogElement.observedAttributes, 'placement'];
  connectedCallback(): void {
    super.connectedCallback();
    this.#syncDrawer();
  }
  attributeChangedCallback(): void {
    super.attributeChangedCallback();
    if (this.isConnected) this.#syncDrawer();
  }
  get placement(): DrawerPlacement {
    const value = this.getAttribute('placement');
    return value === 'start' || value === 'top' || value === 'bottom' ? value : 'end';
  }
  #syncDrawer(): void {
    const dialog = this.dialog;
    if (!dialog) return;
    dialog.setAttribute('data-vf-drawer-root', '');
    dialog.setAttribute('data-vf-placement', this.placement);
  }
}
export function defineDrawerElement(registry: CustomElementRegistry | undefined = globalThis.customElements): void {
  if (!registry) throw new Error('VyrnForge Drawer registration requires a CustomElementRegistry.');
  if (!registry.get('vf-drawer')) registry.define('vf-drawer', VfDrawerElement);
}
