import type { SimCommand } from './commands';
import { rollChoices } from './offers';
import type { World } from './state/world';
import { applyChoice } from './upgrades';

/**
 * Offers the next waiting level-up's cards. A level with nothing left to offer (everything maxed)
 * is skipped, so the run never stalls waiting for a pick that cannot happen.
 *
 * @param world - The world to update.
 */
export function offerPending(world: World): void {
  const player = world.players.find((p) => p.alive) ?? world.players[0];
  while (player && world.choices.length === 0 && world.pendingLevels > 0) {
    world.pendingLevels--;
    world.choices = rollChoices(world, player);
  }
}

/**
 * Handles `chooseUpgrade` commands while cards are on offer: applies the pick, announces it, and
 * moves on to the next waiting level-up if there is one. Invalid picks are ignored.
 *
 * @param world - The world to update.
 * @param commands - This tick's commands.
 */
export function applyChoiceCommands(world: World, commands: readonly SimCommand[]): void {
  for (const command of commands) {
    if (command.type !== 'chooseUpgrade') {
      continue;
    }
    const player = world.players[command.playerIndex];
    const choice = world.choices[command.choiceIndex];
    if (!player || !choice) {
      continue;
    }
    applyChoice(player, choice);
    world.choices = [];
    world.events.push({ type: 'upgradeChosen', player: player.index, id: choice.id });
    offerPending(world);
    return;
  }
}
