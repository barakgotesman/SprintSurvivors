import type { EnemyId } from './enemies';
import type { StageDef } from './types';

/** A stage whose weights and boss are checked against the real enemy ids at compile time. */
interface TypedStage extends StageDef {
  readonly weights: Readonly<Partial<Record<EnemyId, number>>>;
  readonly boss: EnemyId;
}

/**
 * The five stages of the sprint, in order. Each one is a new room with new teammates, tougher
 * numbers, a bigger payout and a boss. Closing the boss clears the stage, and closing the last one
 * (the CEO) wins the run.
 */
export const STAGES: readonly TypedStage[] = [
  {
    nameKey: 'backlog',
    seconds: 40,
    arenaHalf: 20,
    weights: { junior: 4, pm: 1 },
    spawnScale: 1,
    hpMul: 1,
    speedMul: 1,
    damageMul: 1,
    lootMul: 1,
    boss: 'teamLead',
    surgeTimes: [18, 32],
    tint: [1, 1, 1],
    accent: [0.45, 0.85, 1],
  },
  {
    nameKey: 'design',
    seconds: 45,
    arenaHalf: 24,
    weights: { junior: 3, pm: 2, designer: 3, sales: 1 },
    spawnScale: 0.88,
    hpMul: 1.5,
    speedMul: 1.04,
    damageMul: 1.2,
    lootMul: 1.5,
    boss: 'designLead',
    surgeTimes: [15, 32],
    tint: [0.82, 1.08, 1.12],
    accent: [0.4, 1, 0.9],
  },
  {
    nameKey: 'qa',
    seconds: 50,
    arenaHalf: 27,
    weights: { junior: 2, pm: 2, designer: 2, qa: 4, sales: 2 },
    spawnScale: 0.78,
    hpMul: 2.2,
    speedMul: 1.08,
    damageMul: 1.45,
    lootMul: 2,
    boss: 'qaLead',
    surgeTimes: [14, 30, 44],
    tint: [0.9, 1.12, 0.86],
    accent: [0.55, 1, 0.5],
  },
  {
    nameKey: 'sync',
    seconds: 55,
    arenaHalf: 30,
    weights: { pm: 2, designer: 2, qa: 3, sales: 3, manager: 2 },
    spawnScale: 0.7,
    hpMul: 3.2,
    speedMul: 1.12,
    damageMul: 1.7,
    lootMul: 2.6,
    boss: 'director',
    surgeTimes: [12, 28, 44],
    tint: [1.14, 0.94, 0.82],
    accent: [1, 0.7, 0.35],
  },
  {
    nameKey: 'board',
    seconds: 60,
    arenaHalf: 34,
    weights: { pm: 2, designer: 2, qa: 3, sales: 3, manager: 4 },
    spawnScale: 0.62,
    hpMul: 4.4,
    speedMul: 1.16,
    damageMul: 2,
    lootMul: 3.4,
    boss: 'ceo',
    surgeTimes: [10, 25, 40, 54],
    tint: [1.02, 0.82, 1.16],
    accent: [1, 0.5, 0.85],
  },
];

/**
 * Looks up a stage, clamping so a stray index can never read past the table.
 *
 * @param index - Zero-based stage index.
 * @returns The stage definition.
 * @throws {Error} When no stages are defined.
 */
export function stageDef(index: number): TypedStage {
  const stage = STAGES[Math.min(Math.max(0, index), STAGES.length - 1)];
  if (!stage) {
    throw new Error('No stages are defined');
  }
  return stage;
}

/** Extra seconds allowed per stage for the boss fight when sizing a headless run. */
const BOSS_FIGHT_ALLOWANCE = 45;

/**
 * An upper bound on how long a full run lasts: every stage timer plus time to close each boss. The
 * headless bots and the soak test use it as their tick budget.
 */
export const RUN_TIME_BUDGET: number = STAGES.reduce(
  (total, stage) => total + stage.seconds + BOSS_FIGHT_ALLOWANCE,
  0,
);
