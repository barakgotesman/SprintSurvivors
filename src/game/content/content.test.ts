import { describe, expect, it } from 'vitest';
import { ENEMIES, ENEMY_DEFS, ENEMY_IDS, MAX_ENEMY_RADIUS } from './enemies';
import type { EnemyDef } from './types';
import { PASSIVES, PASSIVE_IDS } from './passives';
import { PICKUP_KIND_IDS } from './loot';
import { STAGES, stageDef } from './stages';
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
    expect(MAX_ENEMY_RADIUS).toBe(ENEMIES.ceo.radius);
  });

  it('only references real enemies in every stage, with one boss each', () => {
    expect(STAGES.length).toBeGreaterThanOrEqual(5);
    for (const stage of STAGES) {
      for (const id of Object.keys(stage.weights)) {
        expect(ENEMY_IDS).toContain(id);
        const def: EnemyDef = ENEMIES[id as keyof typeof ENEMIES];
        expect(def.boss).toBeUndefined();
      }
      const boss: EnemyDef = ENEMIES[stage.boss];
      expect(boss.boss).toBe(true);
      expect(stage.seconds).toBeGreaterThan(0);
      for (const time of stage.surgeTimes) {
        expect(time).toBeLessThan(stage.seconds);
      }
    }
  });

  it('makes every stage harder, bigger and more generous than the last', () => {
    for (let n = 1; n < STAGES.length; n++) {
      const before = stageDef(n - 1);
      const stage = stageDef(n);
      expect(stage.hpMul).toBeGreaterThan(before.hpMul);
      expect(stage.lootMul).toBeGreaterThan(before.lootMul);
      expect(stage.arenaHalf).toBeGreaterThan(before.arenaHalf);
      expect(ENEMIES[stage.boss].hp).toBeGreaterThan(ENEMIES[before.boss].hp);
    }
  });

  it('has a known pickup kind order', () => {
    expect(PICKUP_KIND_IDS[0]).toBe('gem');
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
