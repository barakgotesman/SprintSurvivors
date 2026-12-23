import { describe, expect, it } from 'vitest';
import { PIPELINE } from './pipeline';

describe('PIPELINE', () => {
  it('keeps the tick order from CLAUDE.md section 4.3', () => {
    // Changing this list changes the game: update CLAUDE.md and the golden fixture with it.
    expect(PIPELINE.map((entry) => entry.name)).toEqual([
      'recordPrevious',
      'applyCommands',
      'movement',
      'targeting',
      'spatialHash',
      'steering',
      'spatialHashAfterSteering',
      'physicsSync',
      'weapons',
      'projectiles',
      'damage',
      'deaths',
      'pickups',
      'leveling',
      'spawning',
      'timeline',
      'runEnd',
    ]);
  });

  it('has a unique name for every step', () => {
    const names = PIPELINE.map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);
  });
});
