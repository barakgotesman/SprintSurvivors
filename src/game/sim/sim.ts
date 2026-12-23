import { TICK_DT } from '@/game/content';
import { applyChoiceCommands } from './choices';
import type { SimCommand } from './commands';
import type { SimEvent } from './events';
import { nullPhysics } from './nullPhysics';
import type { PhysicsPort } from './ports';
import { createWorld } from './state/world';
import type { SimConfig, World } from './state/world';
import { PIPELINE } from './systems/pipeline';

/** A running simulation: its world plus the physics it talks to. */
export interface Sim {
  readonly world: World;
  readonly physics: PhysicsPort;
}

/** Options for a new simulation. */
export interface CreateSimOptions extends SimConfig {
  /** Physics to sync with. Defaults to `nullPhysics`, which keeps the sim fully self-contained. */
  readonly physics?: PhysicsPort;
}

/**
 * Creates a simulation at tick 0.
 *
 * @param options - Seed, player count and an optional physics port.
 * @returns The new simulation.
 */
export function createSim(options: CreateSimOptions): Sim {
  return { world: createWorld(options), physics: options.physics ?? nullPhysics };
}

/**
 * Advances the simulation by one fixed tick. The same seed and the same commands always produce the
 * same result.
 *
 * @param sim - The simulation to advance.
 * @param commands - Commands to apply this tick.
 * @param dt - Seconds per tick; leave at the default except in tests.
 * @returns The events from this tick. The array is reused: read it before the next `step`.
 */
export function step(
  sim: Sim,
  commands: readonly SimCommand[],
  dt: number = TICK_DT,
): readonly SimEvent[] {
  const { world } = sim;
  world.events.length = 0;
  if (world.outcome !== 'running') {
    return world.events;
  }
  if (world.choices.length > 0) {
    // The Sprint Retro is open: the world holds still until a card is picked.
    applyChoiceCommands(world, commands);
    return world.events;
  }
  const ctx = { dt, commands, physics: sim.physics };
  for (const entry of PIPELINE) {
    entry.run(world, ctx);
  }
  return world.events;
}
