import type { SimCommand } from './commands';
import { createSim, step } from './sim';
import type { Sim } from './sim';
import { stateHash } from './stateHash';

/** Decides what to do each tick. Bots and scripted scenarios are policies. */
export type Policy = (sim: Sim, tick: number) => readonly SimCommand[];

/** Options for a headless run. */
export interface HeadlessOptions {
  readonly seed: number;
  /** Maximum ticks to run; the run stops earlier if it is won or lost. */
  readonly ticks: number;
  readonly playerCount?: number;
  /** Chooses commands each tick. Defaults to "do nothing". */
  readonly policy?: Policy;
  /** Tick counts at which to record a state hash (0 means before the first tick). */
  readonly checkpoints?: readonly number[];
  /** Called once on the fresh simulation before tick 0, for tests that need a special start. */
  readonly setup?: (sim: Sim) => void;
}

/** What a headless run produced. */
export interface HeadlessResult {
  readonly sim: Sim;
  /** Ticks actually simulated. */
  readonly ticksRun: number;
  /** State hash at each requested checkpoint that the run reached, keyed by tick. */
  readonly hashes: Readonly<Record<number, number>>;
  readonly stats: {
    readonly kills: number;
    readonly levelUps: number;
    readonly peakEnemies: number;
    readonly peakProjectiles: number;
    readonly peakPickups: number;
  };
}

/**
 * A policy that issues no commands.
 *
 * @returns An empty command list.
 */
const idle: Policy = () => [];

/**
 * Runs a whole sprint (or part of one) with no rendering and no real physics. Used by tests, the
 * golden-replay check and the balance bot.
 *
 * @param options - Seed, tick budget, policy and checkpoints.
 * @returns The final simulation, hashes at the checkpoints, and summary statistics.
 */
export function runHeadless(options: HeadlessOptions): HeadlessResult {
  const sim = createSim({ seed: options.seed, playerCount: options.playerCount ?? 1 });
  options.setup?.(sim);
  const policy = options.policy ?? idle;
  const wanted = new Set(options.checkpoints ?? []);
  const hashes: Record<number, number> = {};
  let kills = 0;
  let levelUps = 0;
  let peakEnemies = 0;
  let peakProjectiles = 0;
  let peakPickups = 0;
  let ticksRun = 0;
  if (wanted.has(0)) {
    hashes[0] = stateHash(sim.world);
  }
  while (ticksRun < options.ticks && sim.world.outcome === 'running') {
    const events = step(sim, policy(sim, ticksRun));
    ticksRun++;
    for (const event of events) {
      kills += event.type === 'enemyKilled' ? 1 : 0;
      levelUps += event.type === 'levelUp' ? 1 : 0;
    }
    peakEnemies = Math.max(peakEnemies, sim.world.enemies.count);
    peakProjectiles = Math.max(peakProjectiles, sim.world.projectiles.count);
    peakPickups = Math.max(peakPickups, sim.world.pickups.count);
    if (wanted.has(ticksRun)) {
      hashes[ticksRun] = stateHash(sim.world);
    }
  }
  return {
    sim,
    ticksRun,
    hashes,
    stats: { kills, levelUps, peakEnemies, peakProjectiles, peakPickups },
  };
}
