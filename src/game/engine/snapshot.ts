import { PASSIVE_IDS, STAGES, stageDef } from '@/game/content';
import { xpToNext } from '@/game/sim';
import type { Outcome, UpgradeChoice, World } from '@/game/sim';

/** A card offered in the Sprint Retro. */
export type CardChoice = UpgradeChoice;

/** A weapon or passive in the player's build, as the UI shows it. */
export interface WeaponSummary {
  readonly id: string;
  readonly level: number;
}

/** The stage boss as the HUD shows it. */
export interface BossSummary {
  /** Key into the teammate names. */
  readonly id: string;
  readonly hp: number;
  readonly maxHp: number;
}

/**
 * A small copy of the run for the UI, published about ten times a second. React never reads the sim
 * directly (CLAUDE.md section 5), so everything the HUD needs is copied here.
 */
export interface RunSnapshot {
  /** Seconds simulated so far. */
  readonly time: number;
  /** Stage being played, 1-based, out of `stageCount`, and its key into the stage names. */
  readonly stage: number;
  readonly stageCount: number;
  readonly stageName: string;
  /** Seconds until this stage's boss walks in (zero once it has). */
  readonly stageTimeLeft: number;
  /** The boss while it is alive: its id and health, otherwise undefined. */
  readonly boss: BossSummary | undefined;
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
  /** Stages whose boss was closed, the stage reached (1-based) and how many there are. */
  readonly stagesCleared: number;
  readonly stageReached: number;
  readonly stageCount: number;
  readonly kills: number;
  readonly level: number;
  /** Shown on the results screen so a run can be shared and replayed. */
  readonly seed: number;
}

/**
 * The living boss's health for the HUD.
 *
 * @param world - The simulation to read.
 * @returns The boss, or undefined when none is alive.
 */
function bossSummary(world: World): BossSummary | undefined {
  if (world.bossSlot < 0 || world.enemies.alive[world.bossSlot] === 0) {
    return undefined;
  }
  return {
    id: stageDef(world.stage).boss,
    hp: Math.max(0, world.enemies.hp[world.bossSlot] ?? 0),
    maxHp: world.bossMaxHp,
  };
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
  const stage = stageDef(world.stage);
  return {
    time: world.time,
    stage: world.stage + 1,
    stageCount: STAGES.length,
    stageName: stage.nameKey,
    stageTimeLeft: world.bossSpawned ? 0 : Math.max(0, stage.seconds - world.stageTime),
    boss: bossSummary(world),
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
    stagesCleared: world.stagesCleared,
    stageReached: world.stage + 1,
    stageCount: STAGES.length,
    kills,
    level: world.level,
    seed: world.seed,
  };
}
