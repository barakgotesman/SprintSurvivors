import type { EnemyId } from './enemies';
import type { SpawnStage } from './types';

/** A spawn stage whose weights are checked against the real enemy ids at compile time. */
interface TypedStage extends SpawnStage {
  readonly weights: Readonly<Partial<Record<EnemyId, number>>>;
}

/**
 * Which teammates show up when. The last stage whose `fromSeconds` has passed is the active one,
 * and enemies are drawn from it in proportion to the weights.
 */
export const SPAWN_STAGES: readonly TypedStage[] = [
  { fromSeconds: 0, weights: { junior: 1 } },
  { fromSeconds: 20, weights: { junior: 3, pm: 1 } },
  { fromSeconds: 45, weights: { junior: 4, pm: 2, sales: 1 } },
  { fromSeconds: 90, weights: { junior: 4, pm: 3, sales: 2, manager: 0.5 } },
  { fromSeconds: 135, weights: { junior: 4, pm: 3, sales: 3, manager: 1 } },
];
