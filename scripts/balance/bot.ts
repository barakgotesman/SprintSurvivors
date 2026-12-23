import type { Policy, SimCommand, UpgradeChoice } from '@/game/sim';
import { stageDef } from '@/game/content';
import { at } from '@/lib';

/** Teammates closer than this push the bot away. */
const DANGER_RADIUS = 6;
/** Story points closer than this attract the bot a little. */
const PICKUP_RADIUS = 8;
/** How strongly story points pull compared with how strongly teammates push. */
const PICKUP_PULL = 0.15;
/** Softens the push so a teammate at distance zero does not produce infinity. */
const PUSH_SOFTENING = 0.5;

/** Walls within this distance push the bot back toward the middle, like a player avoiding corners. */
const WALL_RANGE = 6;
/** How hard a wall pushes at point-blank range. */
const WALL_PUSH = 1.2;

/**
 * How much the sensible bot likes each card: a mix of area damage, steady damage and survival.
 * Earlier in the list is better. Unknown ids score lowest.
 */
const PRIORITY = [
  'duck',
  'cleanCode',
  'forcePush',
  'laptop',
  'keyboard',
  'stackOverflow',
  'monitor',
  'headphones',
  'espresso',
  'unitTests',
  'standingDesk',
  'slack',
];

/**
 * Picks the card a sensible player would take: the most useful one on offer.
 *
 * @param choices - The cards on offer.
 * @returns The index of the best card.
 */
function bestCard(choices: readonly UpgradeChoice[]): number {
  let best = 0;
  let bestRank = Infinity;
  choices.forEach((choice, index) => {
    const found = PRIORITY.indexOf(choice.id);
    const rank = found < 0 ? PRIORITY.length : found;
    if (rank < bestRank) {
      bestRank = rank;
      best = index;
    }
  });
  return best;
}

/**
 * The command that answers an open Sprint Retro, or nothing when no cards are on offer.
 *
 * @param choices - The cards on offer.
 * @param pick - Which card to take.
 * @returns A choose command, or an empty list.
 */
function chooseCommand(choices: readonly UpgradeChoice[], pick: number): readonly SimCommand[] {
  return choices.length > 0 ? [{ type: 'chooseUpgrade', playerIndex: 0, choiceIndex: pick }] : [];
}

/**
 * How hard the nearest walls on one axis push the bot back toward the middle.
 *
 * @param position - The bot's coordinate on this axis.
 * @param half - Half the room size.
 * @returns A push that is zero away from the walls and grows close to them.
 */
function wallPush(position: number, half: number): number {
  const toLow = position + half;
  const toHigh = half - position;
  const low = toLow < WALL_RANGE ? WALL_PUSH * (1 - toLow / WALL_RANGE) : 0;
  const high = toHigh < WALL_RANGE ? WALL_PUSH * (1 - toHigh / WALL_RANGE) : 0;
  return low - high;
}

/**
 * A sensible bot: it walks away from crowds, drifts toward nearby story points, and takes the most
 * useful card at every level-up. It is not clever; it checks that a careful player can win.
 *
 * @param sim - The simulation to read.
 * @returns A choose command while cards are on offer, otherwise a move command for player 0.
 */
export const sensibleBot: Policy = (sim) => {
  const { world } = sim;
  if (world.choices.length > 0) {
    return chooseCommand(world.choices, bestCard(world.choices));
  }
  const player = world.players[0];
  if (!player?.alive) {
    return [];
  }
  const { enemies, pickups } = world;
  let fx = 0;
  let fy = 0;
  for (let i = 0; i < enemies.highWater; i++) {
    if (enemies.alive[i] === 0) {
      continue;
    }
    const dx = player.x - at(enemies.x, i);
    const dy = player.y - at(enemies.y, i);
    const d2 = dx * dx + dy * dy;
    if (d2 < DANGER_RADIUS * DANGER_RADIUS) {
      const push = 1 / (d2 + PUSH_SOFTENING);
      fx += dx * push;
      fy += dy * push;
    }
  }
  for (let i = 0; i < pickups.highWater; i++) {
    if (pickups.alive[i] === 0) {
      continue;
    }
    const dx = at(pickups.x, i) - player.x;
    const dy = at(pickups.y, i) - player.y;
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < PICKUP_RADIUS) {
      fx += (dx / d) * PICKUP_PULL;
      fy += (dy / d) * PICKUP_PULL;
    }
  }
  const half = stageDef(world.stage).arenaHalf;
  fx += wallPush(player.x, half);
  fy += wallPush(player.y, half);
  const length = Math.hypot(fx, fy);
  if (length === 0) {
    return [];
  }
  return [{ type: 'setIntent', playerIndex: 0, x: fx / length, y: fy / length }];
};

/**
 * A careless player: never moves and always takes the first card offered.
 *
 * @param sim - The simulation to read.
 * @returns A choose command while cards are on offer, otherwise nothing.
 */
export const carelessBot: Policy = (sim) => chooseCommand(sim.world.choices, 0);
