// Selection previews are sandboxed (opaque origin); only send a non-sensitive theme enum.
export function syncSelectionPreviewTheme(frame: Element) {
  if (!(frame instanceof HTMLIFrameElement)) return;
  frame.contentWindow?.postMessage({ type: 'vf-selection-preview-theme',
    theme: document.documentElement.dataset.vfTheme }, '*');
}
