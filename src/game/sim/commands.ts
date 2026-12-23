/** Sets a player's movement direction; the vector is clamped to length 1. */
export interface SetIntentCommand {
  readonly type: 'setIntent';
  readonly playerIndex: number;
  readonly x: number;
  readonly y: number;
}

/** Picks one of the cards offered in the Sprint Retro. Ignored when nothing is on offer. */
export interface ChooseUpgradeCommand {
  readonly type: 'chooseUpgrade';
  readonly playerIndex: number;
  /** Index into the offered choices (0 to 2). */
  readonly choiceIndex: number;
}

/** Inputs from outside the sim. The sim only ever changes in response to commands and ticks. */
export type SimCommand = SetIntentCommand | ChooseUpgradeCommand;
