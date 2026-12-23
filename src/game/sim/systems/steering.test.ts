import { ENEMIES, SCALING, TICK_DT } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { addEnemy, makeCtx, makeSim } from '../testHelpers';
import type { Sim } from '../sim';
import { spatialHashSystem } from './spatialHash';
import { steeringSystem } from './steering';
import { targetingSystem } from './targeting';

/**
 * Runs the targeting, hash and steering steps the way the pipeline does.
 *
 * @param sim - The simulation to advance.
 */
function steer(sim: Sim): void {
  targetingSystem(sim.world);
  spatialHashSystem(sim.world);
  steeringSystem(sim.world, makeCtx());
}

describe('steeringSystem', () => {
  it('moves an enemy toward its target at its own speed', () => {
    const sim = makeSim();
    const slot = addEnemy(sim.world, 'junior', 10, 0);
    steer(sim);
    const expected = 10 - ENEMIES.junior.speed * SCALING.speedBase * TICK_DT;
    expect(sim.world.enemies.x[slot]).toBeCloseTo(expected, 4);
    expect(sim.world.enemies.y[slot]).toBeCloseTo(0, 6);
  });

  it('speeds up as a stage goes on', () => {
    const early = makeSim();
    const late = makeSim();
    late.world.stageTime = 30;
    const a = addEnemy(early.world, 'junior', 10, 0);
    const b = addEnemy(late.world, 'junior', 10, 0);
    steer(early);
    steer(late);
    expect(late.world.enemies.x[b]).toBeLessThan(early.world.enemies.x[a] ?? 0);
  });

  it('stops when it is touching the player', () => {
    const sim = makeSim();
    const slot = addEnemy(sim.world, 'junior', 0.9, 0);
    steer(sim);
    expect(sim.world.enemies.x[slot]).toBeCloseTo(0.9, 6);
  });

  it('does nothing when there is no player to chase', () => {
    const sim = makeSim();
    const player = sim.world.players[0];
    if (!player) throw new Error('no player');
    player.alive = false;
    const slot = addEnemy(sim.world, 'junior', 10, 0);
    steer(sim);
    expect(sim.world.enemies.x[slot]).toBe(10);
  });

  it('pushes overlapping enemies apart', () => {
    const sim = makeSim();
    const a = addEnemy(sim.world, 'junior', 12, 0);
    const b = addEnemy(sim.world, 'junior', 12.3, 0);
    const before = (sim.world.enemies.x[b] ?? 0) - (sim.world.enemies.x[a] ?? 0);
    steer(sim);
    const after = (sim.world.enemies.x[b] ?? 0) - (sim.world.enemies.x[a] ?? 0);
    expect(after).toBeGreaterThan(before);
  });

  it('separates exactly stacked enemies deterministically by slot order', () => {
    const sim = makeSim();
    const a = addEnemy(sim.world, 'junior', 12, 5);
    const b = addEnemy(sim.world, 'junior', 12, 5);
    steer(sim);
    expect(sim.world.enemies.x[a]).not.toBe(sim.world.enemies.x[b]);
    expect(Number.isFinite(sim.world.enemies.x[a])).toBe(true);
  });
});
