import { PASSIVE_IDS, RUN_SECONDS } from '@/game/content';
import { xpToNext } from '@/game/sim';
import type { Outcome, UpgradeChoice, World } from '@/game/sim';

/** A card offered in the Sprint Retro. */
export type CardChoice = UpgradeChoice;

/** A weapon or passive in the player's build, as the UI shows it. */
export interface WeaponSummary {
  readonly id: string;
  readonly level: number;
}

/**
 * A small copy of the run for the UI, published about ten times a second. React never reads the sim
 * directly (CLAUDE.md section 5), so everything the HUD needs is copied here.
 */
export interface RunSnapshot {
  /** Seconds simulated so far. */
  readonly time: number;
  /** Seconds left in the sprint. */
  readonly timeLeft: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly level: number;
  /** Story points toward the next level, and how many that takes. */
  readonly xp: number;
  readonly xpToNext: number;
  /** Tasks closed (teammates defeated). */
  readonly kills: number;
  readonly enemies: number;
  readonly outcome: Outcome;
  readonly weapons: readonly WeaponSummary[];
  /** Passives in the build (only those with a level above zero). */
  readonly passives: readonly WeaponSummary[];
  /** Cards on offer in the Sprint Retro. Empty while no level-up is waiting. */
  readonly choices: readonly CardChoice[];
  readonly paused: boolean;
}

/** How a finished run ended, for the results screen. */
export interface RunSummary {
  readonly result: 'won' | 'lost';
  /** Seconds survived. */
  readonly time: number;
  readonly kills: number;
  readonly level: number;
  /** Shown on the results screen so a run can be shared and replayed. */
  readonly seed: number;
}

/**
 * Copies what the HUD needs out of the world.
 *
 * @param world - The simulation to read.
 * @param kills - Tasks closed so far (counted from events, since the sim keeps no tally).
 * @param paused - Whether the run is currently paused.
 * @returns A snapshot safe to hand to React.
 */
export function buildSnapshot(world: World, kills: number, paused: boolean): RunSnapshot {
  const player = world.players[0];
  return {
    time: world.time,
    timeLeft: Math.max(0, RUN_SECONDS - world.time),
    hp: Math.max(0, player?.hp ?? 0),
    maxHp: player?.maxHp ?? 1,
    level: world.level,
    xp: world.xp,
    xpToNext: xpToNext(world.level),
    kills,
    enemies: world.enemies.count,
    outcome: world.outcome,
    weapons: (player?.weapons ?? []).map((slot) => ({ id: slot.id, level: slot.level })),
    passives: PASSIVE_IDS.flatMap((id, index) => {
      const level = player?.passives[index] ?? 0;
      return level > 0 ? [{ id, level }] : [];
    }),
    choices: [...world.choices],
    paused,
  };
}

/**
 * Builds the end-of-run summary.
 *
 * @param world - The finished simulation.
 * @param kills - Tasks closed.
 * @returns The summary.
 */
export function buildSummary(world: World, kills: number): RunSummary {
  return {
    result: world.outcome === 'won' ? 'won' : 'lost',
    time: world.time,
    kills,
    level: world.level,
    seed: world.seed,
  };
}
