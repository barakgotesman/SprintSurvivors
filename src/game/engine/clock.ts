/**
 * Turns uneven frame times into a fixed number of equal simulation steps. The sim always advances
 * in steps of exactly `stepSeconds`; the leftover fraction becomes the interpolation `alpha` the
 * renderer uses to draw between two ticks.
 */
export class FixedStepClock {
  private accumulator = 0;

  /**
   * Creates the clock.
   *
   * @param stepSeconds - Length of one simulation step.
   * @param maxStepsPerFrame - Most steps run in one frame; the rest of the backlog is dropped.
   * @param maxFrameSeconds - Longest frame time believed; longer gaps (a hidden tab) are clamped.
   */
  public constructor(
    private readonly stepSeconds: number,
    private readonly maxStepsPerFrame: number,
    private readonly maxFrameSeconds: number,
  ) {}

  /**
   * Adds a frame's elapsed time and says how many simulation steps to run.
   *
   * @param frameSeconds - Real time since the last frame.
   * @returns The number of fixed steps to run now.
   */
  public advance(frameSeconds: number): number {
    this.accumulator += Math.min(Math.max(frameSeconds, 0), this.maxFrameSeconds);
    let steps = 0;
    while (this.accumulator >= this.stepSeconds && steps < this.maxStepsPerFrame) {
      this.accumulator -= this.stepSeconds;
      steps++;
    }
    if (steps === this.maxStepsPerFrame) {
      // Too far behind: give up the backlog instead of spiralling into ever longer frames.
      // Keep only the fraction of a step, so `alpha` always stays below 1.
      this.accumulator %= this.stepSeconds;
    }
    return steps;
  }

  /**
   * How far the clock is between the last step and the next, for smooth drawing.
   *
   * @returns A number from 0 up to (but not including) 1.
   */
  public get alpha(): number {
    return this.accumulator / this.stepSeconds;
  }

  /** Forgets any leftover time, for example when resuming from a pause. */
  public reset(): void {
    this.accumulator = 0;
  }
}
