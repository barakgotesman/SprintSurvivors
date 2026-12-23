/** Sets a player's movement direction; the vector is clamped to length 1. */
export interface SetIntentCommand {
  readonly type: 'setIntent';
  readonly playerIndex: number;
  readonly x: number;
  readonly y: number;
}

/** Inputs from outside the sim. The sim only ever changes in response to commands and ticks. */
export type SimCommand = SetIntentCommand;
