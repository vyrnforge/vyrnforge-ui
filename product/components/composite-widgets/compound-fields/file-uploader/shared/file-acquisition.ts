export function acceptDrop(input: HTMLInputElement, files: FileList): void {
  if (files.length === 0 || input.matches(':disabled')) return;
  if (input.multiple || files.length === 1) input.files = files;
  else {
    const transfer = new DataTransfer();
    const first = files.item(0);
    if (!first) return;
    transfer.items.add(first);
    input.files = transfer.files;
  }
  // A drop is a native file acquisition request, not an independent file store.
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

