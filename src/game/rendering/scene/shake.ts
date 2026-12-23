/** How quickly shake dies down, per second. Higher stops sooner. */
const SHAKE_DECAY = 10;
/** The shake wobbles at these two rates (radians per second), so x and y do not move in lockstep. */
const RATE_X = 71;
const RATE_Y = 89;
/** Shake below this is treated as none. */
const SHAKE_FLOOR = 0.001;

/** A camera offset in world units. */
export interface Offset {
  x: number;
  y: number;
}

/**
 * Lets the shake fade out.
 *
 * @param amplitude - Current shake in world units.
 * @param dt - Seconds since the last frame.
 * @returns The new shake amplitude.
 */
export function decayShake(amplitude: number, dt: number): number {
  const next = amplitude * Math.exp(-SHAKE_DECAY * dt);
  return next < SHAKE_FLOOR ? 0 : next;
}

/**
 * The camera offset for a shake: a fast wobble that is a little different on each axis.
 *
 * @param amplitude - Current shake in world units.
 * @param clock - Seconds since the run started (only used to vary the wobble).
 * @param out - Receives the offset; reused so nothing is allocated.
 * @returns `out`.
 */
export function shakeOffset(amplitude: number, clock: number, out: Offset): Offset {
  out.x = Math.sin(clock * RATE_X) * amplitude;
  out.y = Math.cos(clock * RATE_Y) * amplitude;
  return out;
}
