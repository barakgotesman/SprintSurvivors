import { describe, expect, it } from 'vitest';
import { ENEMIES, ENEMY_DEFS, ENEMY_IDS, MAX_ENEMY_RADIUS } from './enemies';
import { SPAWN_STAGES } from './waves';
import { STARTING_WEAPON, WEAPONS, WEAPON_IDS } from './weapons';

describe('content', () => {
  it('keeps enemy ids and definitions in the same order', () => {
    expect(ENEMY_DEFS).toHaveLength(ENEMY_IDS.length);
    ENEMY_IDS.forEach((id, index) => {
      expect(ENEMY_DEFS[index]).toBe(ENEMIES[id]);
    });
  });

  it('gives every enemy positive numbers', () => {
    for (const def of ENEMY_DEFS) {
      expect(def.hp).toBeGreaterThan(0);
      expect(def.speed).toBeGreaterThan(0);
      expect(def.radius).toBeGreaterThan(0);
      expect(def.contactDamage).toBeGreaterThan(0);
      expect(def.points).toBeGreaterThan(0);
    }
  });

  it('computes the largest enemy radius', () => {
    expect(MAX_ENEMY_RADIUS).toBe(ENEMIES.manager.radius);
  });

  it('only references real enemies in the spawn table, in time order', () => {
    let previous = -1;
    for (const stage of SPAWN_STAGES) {
      expect(stage.fromSeconds).toBeGreaterThan(previous);
      previous = stage.fromSeconds;
      for (const id of Object.keys(stage.weights)) {
        expect(ENEMY_IDS).toContain(id);
      }
    }
    expect(SPAWN_STAGES[0]?.fromSeconds).toBe(0);
  });

  it('gives every weapon at least one level with sane numbers', () => {
    expect(WEAPON_IDS).toContain(STARTING_WEAPON);
    for (const id of WEAPON_IDS) {
      const levels = WEAPONS[id].levels;
      expect(levels.length).toBeGreaterThan(0);
      for (const level of levels) {
        expect(level.cooldown).toBeGreaterThan(0);
        expect(level.count).toBeGreaterThanOrEqual(1);
        expect(level.lifetime).toBeGreaterThan(0);
      }
    }
  });
});
