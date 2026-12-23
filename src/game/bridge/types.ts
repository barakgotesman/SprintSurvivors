import type { RunSnapshot, RunSummary, WeaponSummary } from '@/game/engine';

/** The HUD's snapshot of the run: the engine's copy of the sim, never the sim itself. */
export type Snapshot = RunSnapshot;
/** How a finished run ended. */
export type Summary = RunSummary;
/** A card offered in the Sprint Retro. */
export type { CardChoice as Card } from '@/game/engine';
/** A weapon in the player's build. */
export type BuildWeapon = WeaponSummary;

/** Where a run is in its life. */
export type RunStatus =
  /** No run yet. */
  | 'idle'
  /** The engine chunk is loading and the sprites are being painted. */
  | 'loading'
  | 'running'
  | 'ended'
  | 'error';

/** Parameters for starting a run (the `startRun` command). */
export interface RunConfig {
  readonly seed: number;
}

/** Settings sent to the engine (the `applySettings` command). */
export interface EngineSettings {
  readonly reducedMotion: boolean;
}

/** Position of the on-screen joystick, read by the joystick view every frame. */
export interface JoystickState {
  readonly active: boolean;
  readonly originX: number;
  readonly originY: number;
  readonly dx: number;
  readonly dy: number;
  readonly radius: number;
}
