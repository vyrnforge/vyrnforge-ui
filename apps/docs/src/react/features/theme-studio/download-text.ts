/** Browser-only user-triggered text export; not a React renderer. */
export function downloadText(source: string, filename: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([source], { type: mimeType }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
