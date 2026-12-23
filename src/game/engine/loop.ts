import { TICK_DT } from '@/game/content';
import { FixedStepClock } from './clock';

/** Most simulation steps run in one rendered frame, so a slow device cannot fall into a spiral. */
const MAX_STEPS_PER_FRAME = 5;
/** Longest frame time believed, in seconds; a hidden tab returns after a much longer gap. */
const MAX_FRAME_SECONDS = 0.25;
const MS_PER_SECOND = 1000;

/** What the loop calls. */
export interface LoopCallbacks {
  /** Advance the simulation by one fixed tick. */
  readonly update: () => void;
  /**
   * Draw a frame.
   *
   * @param alpha - Position between the last two ticks, 0 to 1.
   * @param frameSeconds - Real time since the last frame, for visual-only animation.
   */
  readonly render: (alpha: number, frameSeconds: number) => void;
}

/**
 * The game loop: a fixed 60 Hz simulation with interpolated rendering. It pauses itself when the
 * tab is hidden and never runs after `stop`, so a finished run leaves no timer behind.
 */
export class GameLoop {
  private readonly clock = new FixedStepClock(TICK_DT, MAX_STEPS_PER_FRAME, MAX_FRAME_SECONDS);
  private frameHandle = 0;
  private lastTime = 0;
  private running = false;
  private paused = false;

  /**
   * Creates a stopped loop.
   *
   * @param callbacks - The update and render functions.
   */
  public constructor(private readonly callbacks: LoopCallbacks) {}

  /**
   * Whether the loop is paused (by `pause` or by the tab being hidden).
   *
   * @returns True while paused.
   */
  public get isPaused(): boolean {
    return this.paused;
  }

  /** Starts the loop and begins listening for the tab being hidden. */
  public start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTime = performance.now();
    document.addEventListener('visibilitychange', this.onVisibility);
    this.frameHandle = requestAnimationFrame(this.onFrame);
  }

  /** Stops the loop for good and releases the listener. */
  public stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frameHandle);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  /** Pauses the simulation. Frames keep drawing so the screen does not freeze black. */
  public pause(): void {
    this.paused = true;
  }

  /** Resumes after a pause without trying to catch up on the time that passed. */
  public resume(): void {
    this.paused = false;
    this.clock.reset();
    this.lastTime = performance.now();
  }

  /**
   * One browser frame: run the fixed steps that are due, then draw.
   *
   * @param now - Timestamp from the browser in milliseconds.
   */
  private readonly onFrame = (now: number): void => {
    if (!this.running) {
      return;
    }
    const frameSeconds = (now - this.lastTime) / MS_PER_SECOND;
    this.lastTime = now;
    if (!this.paused) {
      const steps = this.clock.advance(frameSeconds);
      for (let i = 0; i < steps; i++) {
        this.callbacks.update();
      }
    }
    this.callbacks.render(this.clock.alpha, frameSeconds);
    this.frameHandle = requestAnimationFrame(this.onFrame);
  };

  /** Pauses when the tab is hidden so the run does not play itself in the background. */
  private readonly onVisibility = (): void => {
    if (document.hidden) {
      this.pause();
    }
  };
}
