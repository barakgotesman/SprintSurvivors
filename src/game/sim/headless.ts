import type { SimCommand } from './commands';
import type { SimEvent } from './events';
import { createSim, step } from './sim';
import type { Sim } from './sim';
import { stateHash } from './stateHash';
import type { World } from './state/world';

/** Decides what to do each tick. Bots and scripted scenarios are policies. */
export type Policy = (sim: Sim, tick: number) => readonly SimCommand[];

/** Options for a headless run. */
export interface HeadlessOptions {
  readonly seed: number;
  /** Maximum simulated ticks to run; the run stops earlier if it is won or lost. */
  readonly ticks: number;
  readonly playerCount?: number;
  /** Chooses commands each tick. Defaults to "do nothing". */
  readonly policy?: Policy;
  /** Tick counts at which to record a state hash (0 means before the first tick). */
  readonly checkpoints?: readonly number[];
  /** Called once on the fresh simulation before tick 0, for tests that need a special start. */
  readonly setup?: (sim: Sim) => void;
}

/** Summary numbers collected while a run plays. */
export interface RunStats {
  readonly kills: number;
  readonly levelUps: number;
  readonly peakEnemies: number;
  readonly peakProjectiles: number;
  readonly peakPickups: number;
}

/** What a headless run produced. */
export interface HeadlessResult {
  readonly sim: Sim;
  /** Ticks actually simulated (the world's own tick count; paused Retro steps do not count). */
  readonly ticksRun: number;
  /** State hash at each requested checkpoint that the run reached, keyed by tick. */
  readonly hashes: Readonly<Record<number, number>>;
  readonly stats: RunStats;
}

/**
 * Extra loop iterations allowed beyond the tick budget. While the Sprint Retro is open the world
 * holds still, so a policy that never answers it would otherwise loop forever.
 */
const ITERATION_SLACK = 1000;

/**
 * A policy that issues no commands.
 *
 * @returns An empty command list.
 */
const idle: Policy = () => [];

/** Collects the summary numbers of a run as it plays. */
class Tally {
  private kills = 0;
  private levelUps = 0;
  private peakEnemies = 0;
  private peakProjectiles = 0;
  private peakPickups = 0;

  /**
   * Counts one tick's events and updates the peak entity counts.
   *
   * @param world - The world after the tick.
   * @param events - The tick's events.
   */
  public record(world: World, events: readonly SimEvent[]): void {
    for (const event of events) {
      this.kills += event.type === 'enemyKilled' ? 1 : 0;
      this.levelUps += event.type === 'levelUp' ? 1 : 0;
    }
    this.peakEnemies = Math.max(this.peakEnemies, world.enemies.count);
    this.peakProjectiles = Math.max(this.peakProjectiles, world.projectiles.count);
    this.peakPickups = Math.max(this.peakPickups, world.pickups.count);
  }

  /**
   * The collected numbers.
   *
   * @returns The run statistics.
   */
  public stats(): RunStats {
    return {
      kills: this.kills,
      levelUps: this.levelUps,
      peakEnemies: this.peakEnemies,
      peakProjectiles: this.peakProjectiles,
      peakPickups: this.peakPickups,
    };
  }
}

/**
 * Runs a whole sprint (or part of one) with no rendering and no real physics. Used by tests, the
 * golden-replay check and the balance bots. The tick budget counts simulated ticks, so answering a
 * Sprint Retro does not use up time.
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
  const tally = new Tally();
  const maxIterations = options.ticks * 2 + ITERATION_SLACK;
  let iterations = 0;
  if (wanted.has(0)) {
    hashes[0] = stateHash(sim.world);
  }
  while (
    sim.world.tick < options.ticks &&
    sim.world.outcome === 'running' &&
    iterations < maxIterations
  ) {
    const before = sim.world.tick;
    tally.record(sim.world, step(sim, policy(sim, before)));
    iterations++;
    // Only record when a tick really ran: while the Sprint Retro is open the world does not move.
    if (sim.world.tick !== before && wanted.has(sim.world.tick)) {
      hashes[sim.world.tick] = stateHash(sim.world);
    }
  }
  return { sim, ticksRun: sim.world.tick, hashes, stats: tally.stats() };
}
