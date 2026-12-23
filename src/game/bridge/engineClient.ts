import type { RunController } from '@/game/engine';
import { useRunStore } from './runStore';
import type { EngineSettings, JoystickState, RunConfig } from './types';

/** Joystick state reported while no run is active. */
const IDLE_JOYSTICK: JoystickState = {
  active: false,
  originX: 0,
  originY: 0,
  dx: 0,
  dy: 0,
  radius: 1,
};

/**
 * The one door between React and the game engine. It is the only file that imports the engine, and
 * it does so lazily, so the menu bundle never contains Three.js or the simulation. React sends
 * commands through these methods and reads results from the run store.
 */
class EngineClient {
  private controller: RunController | undefined;
  /** Bumped on every start and stop, so a slow start that was cancelled cleans up after itself. */
  private token = 0;
  private settings: EngineSettings = {
    reducedMotion: false,
    screenShake: true,
    damageNumbers: true,
  };

  /**
   * Starts a run on a canvas (the `startRun` command). Any run in progress is stopped first.
   *
   * @param canvas - The canvas to draw into.
   * @param config - Run parameters.
   */
  public async startRun(canvas: HTMLCanvasElement, config: RunConfig): Promise<void> {
    this.stop();
    const token = ++this.token;
    useRunStore.getState().begin();
    try {
      const { RunController: Controller } = await import('@/game/engine');
      if (token !== this.token) {
        return;
      }
      const controller = await Controller.start(
        canvas,
        { seed: config.seed, demo: config.demo ?? false },
        {
          onSnapshot: (snapshot) => {
            useRunStore.getState().setSnapshot(snapshot);
          },
          // Level-up choices arrive with the progression phase; for now the level just counts up.
          onLevelUp: () => undefined,
          onEnd: (summary) => {
            useRunStore.getState().finish(summary);
          },
          onError: (error) => {
            useRunStore.getState().fail(error.message);
          },
        },
        this.settings,
      );
      if (token !== this.token) {
        controller.teardown();
        return;
      }
      this.controller = controller;
      useRunStore.getState().markRunning();
    } catch (error) {
      if (token === this.token) {
        useRunStore.getState().fail(error instanceof Error ? error.message : String(error));
      }
    }
  }

  /** Stops the current run, or cancels one that is still loading (the `stop` command). */
  public stop(): void {
    this.token++;
    this.controller?.teardown();
    this.controller = undefined;
  }

  /** Pauses the run (the `pause` command). */
  public pause(): void {
    this.controller?.pause();
  }

  /** Resumes the run (the `resume` command). */
  public resume(): void {
    this.controller?.resume();
  }

  /**
   * Picks a card in the Sprint Retro (the `chooseUpgrade` command).
   *
   * @param index - Which card, from 0 to 2.
   */
  public chooseUpgrade(index: number): void {
    this.controller?.chooseUpgrade(index);
  }

  /**
   * Sends settings to the engine (the `applySettings` command). The engine never imports a store.
   *
   * @param settings - The new settings.
   */
  public applySettings(settings: EngineSettings): void {
    this.settings = settings;
    this.controller?.applySettings(settings);
  }

  /**
   * Where to draw the on-screen joystick right now. The joystick view reads this every frame
   * instead of going through the ten-per-second snapshot, so it never lags the thumb.
   *
   * @returns The joystick state, or an idle one when no run is active.
   */
  public joystick(): JoystickState {
    return this.controller?.joystick() ?? IDLE_JOYSTICK;
  }
}

/** The single engine client the whole UI shares. */
export const engine = new EngineClient();
