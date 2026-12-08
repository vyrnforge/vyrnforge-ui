import { describe, it, expect } from 'vitest';
import { magnification, measurementFactEnabled } from './inspection.ts';
describe('Studio inspection state', () => {
  it('retains original scale when hidden or when canvas is too small', () => {
    const snapshot = { specimen: { width: 100, height: 20 }, available: 90 };
    expect(magnification(snapshot, '4', true).appliedZoom).toBe(1);
    expect(magnification({ ...snapshot, available: 600 }, '4', false).appliedZoom).toBe(1);
    expect(magnification(null, 'fit', true).canZoom).toBe(false);
  });
  it('fits to available real geometry and respects overlay toggles', () => {
    expect(magnification({ specimen: { width: 100, height: 20 }, available: 396 }, '4', true).appliedZoom).toBe(3);
    expect(measurementFactEnabled({ kind: 'padding' }, { padding: false })).toBe(false);
    expect(measurementFactEnabled({ kind: 'travel' }, { dimensions: true })).toBe(true);
  });
});
