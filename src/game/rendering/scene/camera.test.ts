import { describe, expect, it } from 'vitest';
import { interpolate, viewSizeFor } from './camera';

describe('viewSizeFor', () => {
  it('shows about 10 units across a phone in portrait', () => {
    const view = viewSizeFor(390, 844);
    expect(view.width).toBeCloseTo(390 / view.pixelsPerUnit, 6);
    expect(view.width).toBeGreaterThan(9);
    expect(view.width).toBeLessThan(11);
    expect(view.height).toBeGreaterThan(view.width);
  });

  it('zooms in on big screens but never past the limit', () => {
    const desktop = viewSizeFor(1920, 1080);
    expect(desktop.pixelsPerUnit).toBe(56);
    const tiny = viewSizeFor(200, 300);
    expect(tiny.pixelsPerUnit).toBe(36);
  });

  it('always covers the whole screen', () => {
    for (const [w, h] of [
      [390, 844],
      [844, 390],
      [1280, 720],
      [768, 1024],
    ] as const) {
      const view = viewSizeFor(w, h);
      expect(view.width * view.pixelsPerUnit).toBeCloseTo(w, 4);
      expect(view.height * view.pixelsPerUnit).toBeCloseTo(h, 4);
    }
  });
});

describe('interpolate', () => {
  it('blends between ticks', () => {
    expect(interpolate(10, 20, 0)).toBe(10);
    expect(interpolate(10, 20, 1)).toBe(20);
    expect(interpolate(10, 20, 0.25)).toBe(12.5);
  });
});
