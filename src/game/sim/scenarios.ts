import type { SimCommand } from './commands';
import type { Policy } from './headless';

/** How fast the scripted player turns, in radians per tick. */
const TURN_PER_TICK = 0.01;
/** Seed used by the golden replay. */
const GOLDEN_SEED = 0x5eed;
/** Ticks the golden replay runs (30 seconds at 60 Hz). */
const GOLDEN_TICKS = 1800;
/** Ticks at which the golden replay records its state hash. */
const GOLDEN_CHECKPOINTS = [0, 60, 300, 600, 1200, 1800] as const;

/**
 * Walks the player in a steady circle. Not clever, but it exercises movement, spawning, shooting,
 * collisions and pickups, and it never needs to look at the world, so it is fully scripted.
 *
 * @param _sim - Unused: the script does not read the world.
 * @param tick - Ticks run so far.
 * @returns A move command for player 0.
 */
export const circlePolicy: Policy = (_sim, tick): readonly SimCommand[] => [
  {
    type: 'setIntent',
    playerIndex: 0,
    x: Math.cos(tick * TURN_PER_TICK),
    y: Math.sin(tick * TURN_PER_TICK),
  },
];

/** The recorded run the golden-replay test compares against `tests/fixtures/golden-sim.json`. */
export const GOLDEN_SCENARIO = {
  seed: GOLDEN_SEED,
  ticks: GOLDEN_TICKS,
  checkpoints: GOLDEN_CHECKPOINTS,
  policy: circlePolicy,
} as const;
