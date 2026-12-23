import { PASSIVES, PASSIVE_IDS, PLAYER, UPGRADES, WEAPONS, WEAPON_IDS } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { applyChoiceCommands } from './choices';
import { rollChoices } from './offers';
import { createSim, step } from './sim';
import type { PlayerState, World } from './state/world';
import { levelingSystem, xpToNext } from './systems/leveling';
import { makeSim } from './testHelpers';
import { applyChoice, computeStats, passiveLevel, recomputeStats, weaponLevel } from './upgrades';

/**
 * Gets the first player, failing the test if there is none.
 *
 * @param world - The world to read.
 * @returns The first player.
 */
function first(world: World): PlayerState {
  const player = world.players[0];
  if (!player) throw new Error('no player');
  return player;
}

/**
 * Sets a passive to a level and recomputes the player's stats.
 *
 * @param player - The player.
 * @param id - Passive id.
 * @param level - Level to set.
 */
function setPassive(player: PlayerState, id: string, level: number): void {
  player.passives[PASSIVE_IDS.indexOf(id as (typeof PASSIVE_IDS)[number])] = level;
  recomputeStats(player);
}

describe('computeStats', () => {
  it('is neutral with no passives', () => {
    const stats = computeStats(PASSIVE_IDS.map(() => 0));
    expect(stats.fireRate).toBe(1);
    expect(stats.damage).toBe(1);
    expect(stats.extraProjectiles).toBe(0);
    expect(stats.damageReduction).toBe(0);
    expect(stats.speed).toBe(1);
    expect(stats.shieldCharges).toBe(0);
  });

  it('adds each passive per level', () => {
    const player = first(makeSim().world);
    setPassive(player, 'keyboard', 2);
    setPassive(player, 'cleanCode', 3);
    setPassive(player, 'monitor', 2);
    expect(player.stats.fireRate).toBeCloseTo(1 + 2 * PASSIVES.keyboard.perLevel, 6);
    expect(player.stats.damage).toBeCloseTo(1 + 3 * PASSIVES.cleanCode.perLevel, 6);
    expect(player.stats.extraProjectiles).toBe(2);
  });

  it('caps damage reduction so the player can never become immune', () => {
    const stats = computeStats(PASSIVE_IDS.map((id) => (id === 'headphones' ? 99 : 0)));
    expect(stats.damageReduction).toBe(0.6);
  });
});

describe('applyChoice', () => {
  it('adds a new weapon', () => {
    const player = first(makeSim().world);
    applyChoice(player, { kind: 'weapon', id: 'duck', level: 1 });
    expect(weaponLevel(player, 'duck')).toBe(1);
    expect(player.weapons).toHaveLength(2);
  });

  it('raises the level of a weapon already owned', () => {
    const player = first(makeSim().world);
    applyChoice(player, { kind: 'weapon', id: 'laptop', level: 2 });
    expect(weaponLevel(player, 'laptop')).toBe(2);
    expect(player.weapons).toHaveLength(1);
  });

  it('raises a passive and recomputes stats and speed', () => {
    const player = first(makeSim().world);
    applyChoice(player, { kind: 'passive', id: 'standingDesk', level: 2 });
    expect(passiveLevel(player, 'standingDesk')).toBe(2);
    expect(player.speed).toBeCloseTo(PLAYER.speed * (1 + 2 * PASSIVES.standingDesk.perLevel), 6);
  });

  it('Espresso raises max HP and heals', () => {
    const player = first(makeSim().world);
    player.hp = 40;
    applyChoice(player, { kind: 'passive', id: 'espresso', level: 1 });
    expect(player.maxHp).toBe(PLAYER.maxHp + PASSIVES.espresso.perLevel);
    expect(player.hp).toBeGreaterThan(40 + PASSIVES.espresso.perLevel);
  });

  it('Unit Tests gives a shield that starts full', () => {
    const player = first(makeSim().world);
    applyChoice(player, { kind: 'passive', id: 'unitTests', level: 2 });
    expect(player.shieldMax).toBe(2);
    expect(player.shield).toBe(2);
  });

  it('ignores ids that do not exist', () => {
    const player = first(makeSim().world);
    applyChoice(player, { kind: 'weapon', id: 'nope', level: 1 });
    applyChoice(player, { kind: 'passive', id: 'nope', level: 1 });
    expect(player.weapons).toHaveLength(1);
  });
});

describe('rollChoices', () => {
  it('offers three distinct cards at the start', () => {
    const { world } = makeSim();
    const choices = rollChoices(world, first(world));
    expect(choices).toHaveLength(UPGRADES.choicesPerLevel);
    const keys = choices.map((c) => `${c.kind}:${c.id}`);
    expect(new Set(keys).size).toBe(3);
  });

  it('offers owned items at the next level and new items at level 1', () => {
    const { world } = makeSim();
    const player = first(world);
    for (let i = 0; i < 50; i++) {
      for (const choice of rollChoices(world, player)) {
        if (choice.kind === 'weapon' && choice.id === 'laptop') {
          expect(choice.level).toBe(2);
        } else {
          expect(choice.level).toBe(1);
        }
      }
    }
  });

  it('never offers an item that is already at its maximum level', () => {
    const { world } = makeSim();
    const player = first(world);
    applyChoice(player, { kind: 'weapon', id: 'laptop', level: WEAPONS.laptop.levels.length });
    for (let i = 0; i < 100; i++) {
      for (const choice of rollChoices(world, player)) {
        expect(choice.id).not.toBe('laptop');
      }
    }
  });

  it('offers nothing when every item is maxed', () => {
    const { world } = makeSim();
    const player = first(world);
    for (const id of WEAPON_IDS) {
      applyChoice(player, { kind: 'weapon', id, level: WEAPONS[id].levels.length });
    }
    PASSIVE_IDS.forEach((id) => {
      setPassive(player, id, PASSIVES[id].maxLevel);
    });
    expect(rollChoices(world, player)).toEqual([]);
  });

  it('stops offering new passives when the slots are full, but still upgrades owned ones', () => {
    const { world } = makeSim();
    const player = first(world);
    PASSIVE_IDS.slice(0, UPGRADES.maxPassives).forEach((id) => {
      setPassive(player, id, 1);
    });
    const owned = new Set(PASSIVE_IDS.slice(0, UPGRADES.maxPassives));
    for (let i = 0; i < 100; i++) {
      for (const choice of rollChoices(world, player)) {
        if (choice.kind === 'passive') {
          expect(owned.has(choice.id as (typeof PASSIVE_IDS)[number])).toBe(true);
        }
      }
    }
  });

  it('draws the same cards for the same seed', () => {
    const a = makeSim({ seed: 42 }).world;
    const b = makeSim({ seed: 42 }).world;
    expect(rollChoices(a, first(a))).toEqual(rollChoices(b, first(b)));
  });
});

describe('level-up flow', () => {
  it('offers cards when enough story points are collected', () => {
    const { world } = makeSim();
    world.xp = xpToNext(1);
    levelingSystem(world);
    expect(world.level).toBe(2);
    expect(world.choices).toHaveLength(UPGRADES.choicesPerLevel);
    expect(world.events).toContainEqual({ type: 'levelUp', level: 2 });
  });

  it('holds the world still until a card is picked, then carries on', () => {
    const sim = createSim({ seed: 3 });
    sim.world.xp = xpToNext(1);
    step(sim, []);
    expect(sim.world.choices.length).toBeGreaterThan(0);
    const tick = sim.world.tick;
    step(sim, []);
    step(sim, []);
    expect(sim.world.tick).toBe(tick);
    step(sim, [{ type: 'chooseUpgrade', playerIndex: 0, choiceIndex: 0 }]);
    expect(sim.world.choices).toHaveLength(0);
    step(sim, []);
    expect(sim.world.tick).toBe(tick + 1);
  });

  it('applies the chosen card and announces it', () => {
    const sim = createSim({ seed: 3 });
    sim.world.xp = xpToNext(1);
    step(sim, []);
    const choice = sim.world.choices[1];
    if (!choice) throw new Error('no choice');
    const events = step(sim, [{ type: 'chooseUpgrade', playerIndex: 0, choiceIndex: 1 }]);
    expect(events).toContainEqual({ type: 'upgradeChosen', player: 0, id: choice.id });
    const player = first(sim.world);
    const level =
      choice.kind === 'weapon' ? weaponLevel(player, choice.id) : passiveLevel(player, choice.id);
    expect(level).toBe(choice.level);
  });

  it('ignores a pick for a card that does not exist', () => {
    const sim = createSim({ seed: 3 });
    sim.world.xp = xpToNext(1);
    step(sim, []);
    step(sim, [{ type: 'chooseUpgrade', playerIndex: 0, choiceIndex: 7 }]);
    expect(sim.world.choices.length).toBeGreaterThan(0);
  });

  it('ignores picks when nothing is on offer', () => {
    const { world } = makeSim();
    applyChoiceCommands(world, [{ type: 'chooseUpgrade', playerIndex: 0, choiceIndex: 0 }]);
    expect(world.events).toHaveLength(0);
  });

  it('queues several level-ups and offers them one after another', () => {
    const sim = createSim({ seed: 3 });
    sim.world.xp = 200;
    step(sim, []);
    expect(sim.world.pendingLevels).toBeGreaterThan(0);
    const waiting = sim.world.pendingLevels;
    step(sim, [{ type: 'chooseUpgrade', playerIndex: 0, choiceIndex: 0 }]);
    expect(sim.world.choices.length).toBeGreaterThan(0);
    expect(sim.world.pendingLevels).toBe(waiting - 1);
  });
});
