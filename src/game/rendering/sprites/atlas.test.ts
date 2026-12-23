import { describe, expect, it } from 'vitest';
import { DIRECTIONS, characterKey, directionIndex } from './atlas';

describe('directionIndex', () => {
  it('maps the cardinal headings to their directions', () => {
    // Heading 0 is +x (screen right), PI/2 is +y (screen down).
    expect(directionIndex(0)).toBe(0);
    expect(directionIndex(Math.PI / 2)).toBe(DIRECTIONS / 4);
    expect(directionIndex(Math.PI)).toBe(DIRECTIONS / 2);
    expect(directionIndex(-Math.PI / 2)).toBe((DIRECTIONS * 3) / 4);
  });

  it('wraps negative and large headings into range', () => {
    for (const heading of [-7, -3.2, -0.01, 0.01, 3.2, 6.3, 12, 100]) {
      const index = directionIndex(heading);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(DIRECTIONS);
      expect(Number.isInteger(index)).toBe(true);
    }
  });

  it('picks the nearest direction', () => {
    const step = (Math.PI * 2) / DIRECTIONS;
    expect(directionIndex(step * 0.4)).toBe(0);
    expect(directionIndex(step * 0.6)).toBe(1);
  });
});

describe('characterKey', () => {
  it('is unique per character and direction', () => {
    expect(characterKey('junior', 1)).not.toBe(characterKey('junior', 2));
    expect(characterKey('junior', 1)).not.toBe(characterKey('pm', 1));
  });
});
