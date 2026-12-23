import { PASSIVES, PASSIVE_IDS, WEAPONS, WEAPON_IDS } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { itemText, maxLevelOf } from './items';

describe('maxLevelOf', () => {
  it('reads weapon and passive maximums from the content', () => {
    expect(maxLevelOf('laptop')).toBe(WEAPONS.laptop.levels.length);
    expect(maxLevelOf('monitor')).toBe(PASSIVES.monitor.maxLevel);
  });

  it('is 0 for an unknown id', () => {
    expect(maxLevelOf('nope')).toBe(0);
  });
});

describe('itemText', () => {
  it('has a name and description for every weapon and passive', () => {
    for (const id of [...WEAPON_IDS, ...PASSIVE_IDS]) {
      const text = itemText(id);
      expect(text.name.length, id).toBeGreaterThan(0);
      expect(text.name, id).not.toBe(id);
      expect(text.description.length, id).toBeGreaterThan(0);
    }
  });

  it('falls back to the id so a missing string is visible', () => {
    expect(itemText('mystery')).toEqual({ name: 'mystery', description: '' });
  });
});
