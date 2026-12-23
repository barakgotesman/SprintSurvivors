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
 * Walks the player in a steady circle and always takes the first card when the Sprint Retro opens.
 * Not clever, but it exercises movement, spawning, shooting, collisions, pickups and upgrades, and
 * it never needs to look at the world beyond "are cards on offer?".
 *
 * @param sim - The simulation (only read to see whether cards are on offer).
 * @param tick - Ticks run so far.
 * @returns A choose command while cards are on offer, otherwise a move command for player 0.
 */
export const circlePolicy: Policy = (sim, tick): readonly SimCommand[] => {
  if (sim.world.choices.length > 0) {
    return [{ type: 'chooseUpgrade', playerIndex: 0, choiceIndex: 0 }];
  }
  return [
    {
      type: 'setIntent',
      playerIndex: 0,
      x: Math.cos(tick * TURN_PER_TICK),
      y: Math.sin(tick * TURN_PER_TICK),
    },
  ];
};

/** The recorded run the golden-replay test compares against `tests/fixtures/golden-sim.json`. */
export const GOLDEN_SCENARIO = {
  seed: GOLDEN_SEED,
  ticks: GOLDEN_TICKS,
  checkpoints: GOLDEN_CHECKPOINTS,
  policy: circlePolicy,
} as const;
