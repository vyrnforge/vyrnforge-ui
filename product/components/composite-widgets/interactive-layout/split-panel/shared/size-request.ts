export function bounds(min: number, max: number): [number, number] {
  const lower = Math.max(0, Math.min(100, Number.isFinite(min) ? min : 10));
  return [lower, Math.max(lower, Math.min(100, Number.isFinite(max) ? max : 90))];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : 50));
}

export function requestedSize(
  event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'isComposing'>,
  current: number,
  min: number,
  max: number,
  rtl: boolean,
): number | null {
  if (event.isComposing) return null;
  if (event.key === 'Home') return min;
  if (event.key === 'End') return max;
  const delta = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
  if (!delta) return null;
  return clamp(current + delta * (rtl ? -1 : 1) * (event.shiftKey ? 10 : 1), min, max);
}
