import type { SimCommand } from '../commands';
import type { PhysicsPort } from '../ports';
import type { World } from '../state/world';

/** What every system receives besides the world. */
export interface StepContext {
  /** Seconds per tick (always the fixed step). */
  readonly dt: number;
  /** Commands to apply this tick. */
  readonly commands: readonly SimCommand[];
  readonly physics: PhysicsPort;
}

/** A system is one rule of the game. It mutates the world in place. */
export type SystemFn = (world: World, ctx: StepContext) => void;
