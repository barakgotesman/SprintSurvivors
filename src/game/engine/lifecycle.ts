import { GameRenderer } from '@/game/rendering';
import { createSim, step } from '@/game/sim';
import type { SimCommand, SimEvent, Sim } from '@/game/sim';
import { InputController } from '@/input';
import type { JoystickView } from '@/input';
import { demoDirection } from './demo';
import { GameLoop } from './loop';
import { buildSnapshot, buildSummary } from './snapshot';
import type { RunSnapshot, RunSummary } from './snapshot';

/** Minimum time between snapshots for the UI, in milliseconds (about ten per second). */
const SNAPSHOT_INTERVAL_MS = 100;

/** Settings the engine reacts to, sent from the UI as a command. */
export interface RunSettings {
  readonly reducedMotion: boolean;
  readonly screenShake: boolean;
  readonly damageNumbers: boolean;
}

/** What a new run needs. */
export interface RunOptions {
  /** Seed for every random choice in the run. */
  readonly seed: number;
  readonly playerCount?: number;
  /**
   * Demo mode for the menu background: an autopilot walks and picks cards, the player cannot die,
   * the run restarts when it ends, and no input or end-of-run report is used.
   */
  readonly demo?: boolean;
}

/** What the engine tells the UI. The UI never reads the sim directly. */
export interface RunCallbacks {
  /** A fresh snapshot, about ten times a second and on every pause or resume. */
  readonly onSnapshot: (snapshot: RunSnapshot) => void;
  /** The player gained a level. */
  readonly onLevelUp: (level: number) => void;
  /** The run was won or lost. Called once. */
  readonly onEnd: (summary: RunSummary) => void;
  /** Something broke. The engine has already torn itself down. */
  readonly onError: (error: Error) => void;
}

/**
 * One run, from "start" to "teardown": it owns the simulation, the renderer, the input and the
 * loop, and talks to the UI only through callbacks and a few commands. Teardown is idempotent, so
 * leaving a screen twice is harmless and no loop or listener is left behind.
 */
export class RunController {
  private sim: Sim;
  private readonly loop: GameLoop;
  private readonly input: InputController | undefined;
  private readonly demo: boolean;
  private readonly demoMove = { x: 0, y: 0 };
  private readonly resizeObserver: ResizeObserver;
  private kills = 0;
  private ended = false;
  private tornDown = false;
  private lastSnapshotAt = 0;
  /** A card the player picked, applied on the next tick (the sim reads commands in `step`). */
  private pendingPick = -1;

  /**
   * Use `RunController.start`; the constructor expects a ready renderer.
   *
   * @param canvas - The canvas being drawn into.
   * @param renderer - The ready renderer.
   * @param options - Seed and player count.
   * @param callbacks - Where to report to.
   */
  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly renderer: GameRenderer,
    private readonly options: RunOptions,
    private readonly callbacks: RunCallbacks,
  ) {
    this.demo = options.demo ?? false;
    this.sim = createSim({ seed: options.seed, playerCount: options.playerCount ?? 1 });
    // The demo plays itself, so it must not listen for keys or touches meant for the menu.
    this.input = this.demo ? undefined : new InputController(canvas);
    this.loop = new GameLoop({
      update: () => {
        this.guard(() => {
          this.update();
        });
      },
      render: (alpha, seconds) => {
        this.guard(() => {
          this.render(alpha, seconds);
        });
      },
    });
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(canvas);
    this.resize();
    this.loop.start();
  }

  /**
   * Creates the renderer (this paints the sprites, so it takes a moment) and starts the run.
   *
   * @param canvas - The canvas to draw into.
   * @param options - Seed and player count.
   * @param callbacks - Where to report to.
   * @param settings - Current settings.
   * @returns The running controller.
   * @throws {Error} When WebGL is unavailable.
   */
  public static async start(
    canvas: HTMLCanvasElement,
    options: RunOptions,
    callbacks: RunCallbacks,
    settings: RunSettings,
  ): Promise<RunController> {
    // The renderer's context-loss callbacks need the controller, which needs the renderer.
    const ref: { current?: RunController } = {};
    const renderer = await GameRenderer.create(canvas, {
      reducedMotion: settings.reducedMotion,
      screenShake: settings.screenShake,
      damageNumbers: settings.damageNumbers,
      onContextLost: () => {
        ref.current?.pause();
      },
      onContextRestored: () => {
        ref.current?.resume();
      },
    });
    ref.current = new RunController(canvas, renderer, options, callbacks);
    return ref.current;
  }

  /**
   * Whether the run is paused.
   *
   * @returns True while paused.
   */
  public get paused(): boolean {
    return this.loop.isPaused;
  }

  /**
   * Where to draw the on-screen joystick.
   *
   * @returns The joystick's current state.
   */
  public joystick(): JoystickView {
    return (
      this.input?.joystick() ?? {
        active: false,
        originX: 0,
        originY: 0,
        dx: 0,
        dy: 0,
        radius: 1,
      }
    );
  }

  /** Pauses the simulation and tells the UI right away. */
  public pause(): void {
    this.loop.pause();
    this.publish();
  }

  /** Resumes after a pause (does nothing once the run has ended). */
  public resume(): void {
    if (this.ended) {
      return;
    }
    this.loop.resume();
    this.publish();
  }

  /**
   * Applies changed settings to the running engine.
   *
   * @param settings - The new settings.
   */
  public applySettings(settings: RunSettings): void {
    this.renderer.setReducedMotion(settings.reducedMotion);
    this.renderer.setScreenShake(settings.screenShake);
    this.renderer.setDamageNumbers(settings.damageNumbers);
  }

  /**
   * Picks a card in the Sprint Retro (the `chooseUpgrade` command). It takes effect on the next
   * tick, which the loop runs even though the world is holding still.
   *
   * @param index - Which card, from 0 to 2.
   */
  public chooseUpgrade(index: number): void {
    this.pendingPick = index;
  }

  /** Stops the loop and frees everything. Safe to call more than once. */
  public teardown(): void {
    if (this.tornDown) {
      return;
    }
    this.tornDown = true;
    this.loop.stop();
    this.resizeObserver.disconnect();
    this.input?.dispose();
    this.renderer.dispose();
  }

  /** Fits the renderer to the canvas size. */
  private readonly resize = (): void => {
    this.renderer.resize(
      this.canvas.clientWidth,
      this.canvas.clientHeight,
      window.devicePixelRatio,
    );
  };

  /** One fixed tick: read input, step the sim, react to what happened. */
  private update(): void {
    const intent = this.demo ? this.autopilot() : (this.input?.intent() ?? { x: 0, y: 0 });
    const commands: SimCommand[] = [
      { type: 'setIntent', playerIndex: 0, x: intent.x, y: intent.y },
    ];
    if (this.demo && this.sim.world.choices.length > 0) {
      this.pendingPick = 0;
    }
    if (this.pendingPick >= 0) {
      commands.push({ type: 'chooseUpgrade', playerIndex: 0, choiceIndex: this.pendingPick });
      this.pendingPick = -1;
    }
    const events = step(this.sim, commands);
    this.renderer.handleEvents(events);
    this.react(events);
  }

  /**
   * Counts kills, announces level-ups and detects the end of the run.
   *
   * @param events - Events from the tick that just ran.
   */
  private react(events: readonly SimEvent[]): void {
    for (const event of events) {
      if (event.type === 'enemyKilled') {
        this.kills++;
      } else if (event.type === 'levelUp') {
        this.callbacks.onLevelUp(event.level);
        this.publish();
      } else if (event.type === 'upgradeChosen') {
        this.publish();
      }
    }
    if (this.demo) {
      this.keepDemoGoing();
      return;
    }
    if (!this.ended && this.sim.world.outcome !== 'running') {
      this.ended = true;
      this.publish();
      this.callbacks.onEnd(buildSummary(this.sim.world, this.kills));
    }
  }

  /**
   * The demo player's movement. Also keeps the demo player alive: this is a menu background, so
   * nobody should ever see a defeat behind the title.
   *
   * @returns The direction to walk.
   */
  private autopilot(): { x: number; y: number } {
    const player = this.sim.world.players[0];
    if (player) {
      player.hp = player.maxHp;
    }
    return demoDirection(this.sim.world.tick, this.demoMove);
  }

  /** Starts a fresh demo run when the current one is over, so the menu scene never stops. */
  private keepDemoGoing(): void {
    if (this.sim.world.outcome !== 'running') {
      this.sim = createSim({ seed: this.options.seed + this.sim.world.tick });
    }
  }

  /**
   * Draws a frame and publishes a snapshot when one is due.
   *
   * @param alpha - Position between the last two ticks.
   * @param seconds - Real time since the last frame.
   */
  private render(alpha: number, seconds: number): void {
    this.renderer.render(this.sim.world, alpha, seconds);
    const now = performance.now();
    if (!this.demo && now - this.lastSnapshotAt >= SNAPSHOT_INTERVAL_MS) {
      this.publish();
    }
  }

  /** Sends a snapshot to the UI. */
  private publish(): void {
    this.lastSnapshotAt = performance.now();
    this.callbacks.onSnapshot(buildSnapshot(this.sim.world, this.kills, this.loop.isPaused));
  }

  /**
   * Runs engine code and turns any exception into a clean shutdown and an error for the UI, so a
   * bug never leaves a loop running behind an error screen.
   *
   * @param work - The code to run.
   */
  private guard(work: () => void): void {
    try {
      work();
    } catch (error) {
      this.teardown();
      this.callbacks.onError(error instanceof Error ? error : new Error(String(error)));
    }
  }
}
