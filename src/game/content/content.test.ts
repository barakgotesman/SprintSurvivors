import { describe, expect, it } from 'vitest';
import { ENEMIES, ENEMY_DEFS, ENEMY_IDS, MAX_ENEMY_RADIUS } from './enemies';
import { PASSIVES, PASSIVE_IDS } from './passives';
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

  it('gives every weapon at least one level with positive numbers', () => {
    expect(WEAPON_IDS).toContain(STARTING_WEAPON);
    for (const id of WEAPON_IDS) {
      const levels = WEAPONS[id].levels;
      expect(levels.length).toBeGreaterThan(0);
      for (const level of levels) {
        for (const [name, value] of Object.entries(level)) {
          expect(value, `${id}.${name}`).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('never makes a weapon weaker as it levels up', () => {
    for (const id of WEAPON_IDS) {
      let previous = 0;
      for (const level of WEAPONS[id].levels) {
        expect(level.damage, `${id} damage`).toBeGreaterThanOrEqual(previous);
        previous = level.damage;
      }
    }
  });

  it('covers every behavior kind with at least one weapon', () => {
    const kinds = new Set(WEAPON_IDS.map((id) => WEAPONS[id].behavior));
    expect([...kinds].sort()).toEqual(['orbit', 'projectile', 'shockwave', 'zone']);
  });

  it('gives every passive a real maximum level and effect size', () => {
    expect(PASSIVE_IDS.length).toBeGreaterThanOrEqual(8);
    for (const id of PASSIVE_IDS) {
      expect(PASSIVES[id].maxLevel).toBeGreaterThanOrEqual(1);
      expect(PASSIVES[id].perLevel).toBeGreaterThan(0);
    }
  });
});
